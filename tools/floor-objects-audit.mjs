// Every object placed on a fitted floor is walked to, selected off the middle
// of the view and read, by mouse or finger, and one of them by keyboard.
//   node tools/floor-objects-audit.mjs --floor=C23F6 [--finger]
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { recordVariantFor } from "../core/record-pages.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { siteOf } from "../shared/site.js";
import { floorRoute } from "./floor-route.mjs";
import { enterFloor } from "./floor-walk.mjs";
import {
  audit,
  origin,
  results,
  chooseFloor,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const option = (key) =>
    process.argv.find((a) => a.startsWith(`--${key}=`))?.split("=")[1],
  touch = process.argv.includes("--finger"),
  code = option("floor") ?? "C23F6",
  objectCode = option("object"),
  name = `floor-objects-${code}${objectCode ? "-" + objectCode : ""}${touch ? "-touch" : ""}`,
  quality = touch ? "auto" : "high",
  site = siteOf("visitor-centre"),
  floor = site.floors.find((f) => f.code === code),
  building = site.building(floor.division);

await audit(
  name,
  async ({ page, mark, report }) => {
    const route = floorRoute(site, floor),
      { work: allWork } = floorObjectsOf(floor, building),
      work = allWork.filter((item) => !objectCode || item.code === objectCode),
      hit = (x, y) =>
        touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y),
      shot = (label) =>
        page.screenshot({
          path: resolve(results, `${name}-${label}.jpg`),
          quality: 85,
        });
    if (touch)
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }),
      );
    assert.ok(work.length, "The named floor object must exist");
    await page.route("**/api/config", async (r) => {
      const response = await r.fetch(),
        config = await response.json();
      await r.fulfill({
        response,
        json: { ...config, render: { ...config.render, quality } },
      });
    });
    await signIn(page, "demo", "demo", {
      touch,
      url: `${origin}/?campus=${site.slug}`,
    });
    await page.locator("#open-minimap").waitFor({ state: "visible" });
    await (touch
      ? page.locator("#open-minimap").tap()
      : page.locator("#open-minimap").click());
    await chooseFloor(page, floor, { touch });
    const { width } = page.viewportSize(),
      { aim, walk } = await enterFloor(page, { site, floor, touch });
    const read = async (item, act) => {
      await act();
      await waitFor(page, (t, c) => t.readingObject === c, item.code, 6000);
      const form = recordVariantFor(item.kind, item.recordVariant);
      if (form) {
        const sheet = page.locator(".info-page canvas:visible");
        await sheet.waitFor({ timeout: 6000 });
        assert.equal(
          await sheet.getAttribute("aria-label"),
          ["Practice page.", form.page.heading, ...form.page.lines].join(" "),
        );
        mark(
          item.code +
            " " +
            form.title +
            " matched the selected page and practice entry",
        );
      }
    };
    report.read = [];
    report.missed = [];
    const seen = new Set();
    const visiblePoint = async (item) => {
      const {
        position: [x, y, z],
        eyeHeight,
      } = await telemetry(page);
      const point = route.pointFrom(item, [x, y + eyeHeight, z]);
      assert.ok(point, `${item.code} is visible from ${[x, y, z]}`);
      return point;
    };
    for (const item of work) {
      // By finger, one of each form; the mouse opens them all.
      if (touch && seen.has(item.form)) continue;
      const spot = route.approach(item);
      assert.ok(spot, item.code + " has a place to stand");
      let check = "walking";
      try {
        const { position } = await telemetry(page);
        const legs = route.path([position[0], position[2]], spot.stand);
        assert.ok(legs, `No path from ${position} to ${spot.stand}`);
        for (const leg of legs) {
          check = `walking to ${leg}`;
          await walk(...leg);
        }
        check = "aiming";
        const point = await visiblePoint(item);
        await aim(...point, 0.07);
        if (!seen.has(item.form)) await shot(`${item.code}-${item.kind}`);
        const pixel = await screenPoint(page, ...point);
        // Mouse checks deliberately select from an off-centre point. A finger
        // tap may legitimately land at the centre of a small mounted object,
        // so keep the interaction check focused on the tap and object read.
        if (!touch) assert.ok(Math.abs(pixel[0] - width / 2) > 8, "off centre");
        check = `selecting at ${pixel.map(Math.round)}`;
        await read(item, () => hit(...pixel));
        if (!seen.has(item.form)) {
          await page.waitForTimeout(450);
          await shot(`${item.code}-card`);
        }
        seen.add(item.form);
        report.read.push(item.code);
      } catch (error) {
        const { position, hover, readingObject } = await telemetry(page);
        const miss = `${item.code} ${item.kind}, ${check}: ${error.message}`;
        report.missed.push({ miss, position, hover, readingObject });
        console.log("missed", miss, { position, hover, readingObject });
        await shot(`${item.code}-missed`).catch(() => {});
      }
      await page.keyboard.press("Escape");
      await waitFor(page, (t) => t.readingObject === null);
    }
    assert.deepEqual(report.missed, []);
    mark(
      `${code}: walked to and read ${report.read.length} of ${work.length} objects by ${touch ? "touch, one of each form" : "mouse"}.`,
    );
    const last = work.find(({ code }) => code === report.read.at(-1));
    await aim(...(await visiblePoint(last)));
    await page.locator("#world canvas").focus();
    await read(last, () => page.keyboard.press("e"));
    await page.keyboard.press("Escape");
    mark("Read one by keyboard.");
    const { calls, triangles } = await telemetry(page);
    report.scene = { calls, triangles };
  },
  { touch },
);
