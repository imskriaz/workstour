// Every object placed on a fitted floor is walked to, selected off the middle
// of the view and read, by mouse or finger, and one of them by keyboard.
//   node tools/floor-objects-audit.mjs --floor=C23F6 [--finger]
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { floorObjectsOf } from "../core/floor-objects.js";
import { siteOf } from "../shared/site.js";
import { floorRoute } from "./floor-route.mjs";
import { enterFloor } from "./floor-walk.mjs";
import {
  audit,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const option = (key) =>
    process.argv.find((a) => a.startsWith(`--${key}=`))?.split("=")[1],
  touch = process.argv.includes("--finger"),
  code = option("floor") ?? "C23F6",
  name = `floor-objects-${code}${touch ? "-touch" : ""}`,
  quality = touch ? "auto" : "high",
  site = siteOf("visitor-centre"),
  floor = site.floors.find((f) => f.code === code),
  building = site.building(floor.division);

await audit(
  name,
  async ({ page, mark, report }) => {
    const route = floorRoute(site, floor),
      { work } = floorObjectsOf(floor, building),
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
      url: `${origin}/?campus=${site.slug}&floor=${code}`,
    });
    const { width } = page.viewportSize(),
      { aim, walk } = await enterFloor(page, { site, floor, touch });
    const read = async (item, point, act) => {
      await act();
      await waitFor(
        page,
        (t, c) => t.readingObject === c,
        item.code,
        6000,
      ).catch(async (cause) => {
        await shot(`${item.code}-missed`);
        const t = await telemetry(page);
        throw Error(
          `${item.code} ${item.name} opened ${t.readingObject}, ${JSON.stringify(t.hover)}`,
          { cause },
        );
      });
    };
    report.read = [];
    report.missed = [];
    const seen = new Set();
    for (const item of work) {
      // By finger, one of each form; the mouse opens them all.
      if (touch && seen.has(item.form)) continue;
      const spot = route.approach(item);
      assert.ok(spot, item.code + " has a place to stand");
      try {
        const { position } = await telemetry(page);
        for (const leg of route.path([position[0], position[2]], spot.stand))
          await walk(...leg);
        await aim(...spot.point, 0.07);
        if (!seen.has(item.form)) await shot(`${item.code}-${item.kind}`);
        const pixel = await screenPoint(page, ...spot.point);
        assert.ok(Math.abs(pixel[0] - width / 2) > 8, "off centre");
        await read(item, spot.point, () => hit(...pixel));
        await page.waitForTimeout(450);
        if (!seen.has(item.form)) await shot(`${item.code}-card`);
        seen.add(item.form);
        report.read.push(item.code);
      } catch (error) {
        report.missed.push(`${item.code} ${item.kind}: ${error.message}`);
        console.log(
          "missed",
          item.code,
          item.kind,
          error.message.slice(0, 200),
        );
      }
      await page.keyboard.press("Escape");
      await waitFor(page, (t) => t.readingObject === null);
    }
    assert.deepEqual(report.missed, []);
    mark(
      `${code}: walked to and read ${report.read.length} of ${work.length} objects by ${touch ? "touch, one of each form" : "mouse"}.`,
    );
    const last = work.find(({ code }) => code === report.read.at(-1)),
      spot = route.approach(last);
    await aim(...spot.point);
    await read(last, spot.point, () => page.keyboard.press("e"));
    await page.keyboard.press("Escape");
    mark("Read one by keyboard.");
    const { calls, triangles } = await telemetry(page);
    report.scene = { calls, triangles };
  },
  { touch },
);
