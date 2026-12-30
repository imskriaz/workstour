// The guard post at a floor's door: every piece is selected at its own shape
// and opens its card, by mouse or finger, and one by keyboard. One floor for
// each way the wall and the post are built.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { floorPostOf } from "../core/floor-post.js";
import { siteOf } from "../shared/site.js";
import { juteCamera } from "./jute-camera.mjs";
import {
  audit,
  chooseFloor,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = "floor-post" + (touch ? "-touch" : ""),
  quality = touch ? "auto" : "high";
const FLOORS = [
  // The mill's own deeper wall, a plain standard post, and an Offices post
  // whose papers join the pieces it already had. C23F3 is the next active
  // Offices installation and keeps its own evidence slice.
  ["jute-mill", 0],
  ["spinning", 0],
  ["visitor-centre", 1],
  ["visitor-centre", 2],
  ["visitor-centre", 3],
];

await audit(
  name,
  async ({ page, mark, report }) => {
    const press = (locator) => (touch ? locator.tap() : locator.click()),
      hit = (x, y) =>
        touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y),
      shot = (label) =>
        page.screenshot({ path: resolve(results, `${name}-${label}.png`) });
    if (touch)
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }),
      );
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch(),
        config = await response.json();
      await route.fulfill({
        response,
        json: { ...config, render: { ...config.render, quality } },
      });
    });
    report.posts = {};
    for (const [slug, index] of FLOORS) {
      const site = siteOf(slug),
        floor = site.floors[index],
        building = site.building(floor.division),
        post = floorPostOf(floor, building),
        url = `${origin}/?campus=${slug}`;
      await signIn(page, "demo", "demo", { touch, url });
      await waitFor(page, (t, s) => t.campus === s && t.calls > 0, slug, 60000);
      await press(page.locator("#open-minimap"));
      await chooseFloor(page, floor, { touch });
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] >= 1, null, 60000);
      const aim = await juteCamera(page, touch);
      const desk = post.objects.find(({ form }) => form === "desk");
      // A desk is taken by the front edge of its top, not between its legs,
      // and the stool by the side that stands out behind the desk.
      const at = ({ form, x, y = 0, z, size: [width, height, depth] }) => [
        building.x + x - (form === "stool" ? width * 0.4 : 0),
        y + ({ desk: height - 0.02, stool: height * 0.93 }[form] ?? height / 2),
        building.z + z + (form === "desk" ? depth / 2 : 0),
      ];
      await shot(`${floor.code}-door`);
      // Walk up to the desk, to stand before it.
      const [standX, , standZ] = at(desk),
        stand = [standX, 0, standZ + 0.95];
      await aim(...stand, 0.065);
      await hit(...(await screenPoint(page, ...stand)));
      await waitFor(
        page,
        (t, [x, , z]) =>
          t.walkingSpeed < 0.04 &&
          Math.hypot(t.position[0] - x, t.position[2] - z) < 0.5,
        stand,
      );
      await aim(...at(desk), 0.05);
      await shot(`${floor.code}-post`);
      // Nothing on the post may flicker while the camera is still: the frames
      // are kept for the eye, a guard beside it being free to move.
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(250);
        await shot(`${floor.code}-still-${i}`);
      }
      const read = [];
      for (const piece of post.added) {
        const point = at(piece);
        await aim(...point, 0.07);
        const pixel = await screenPoint(page, ...point);
        assert.ok(
          Math.abs(pixel[0] - page.viewportSize().width / 2) > 8,
          "off centre",
        );
        await hit(...pixel);
        await waitFor(
          page,
          (t, code) => t.readingObject === code,
          piece.code,
          6000,
        ).catch(async () => {
          await shot(`${floor.code}-${piece.kind}-missed`);
          throw Error(
            `${piece.code} ${piece.name}: the press opened ${(await telemetry(page)).readingObject}`,
          );
        });
        await page.waitForTimeout(500);
        if (slug === FLOORS[0][0] || piece.on)
          await shot(`${floor.code}-${piece.kind}`);
        await page.keyboard.press("Escape");
        await waitFor(page, (t) => t.readingObject === null);
        read.push(piece.kind);
      }
      const first = post.added[0];
      await aim(...at(first));
      await page.keyboard.press("e");
      await waitFor(page, (t, c) => t.readingObject === c, first.code, 6000);
      await page.keyboard.press("Escape");
      const { calls, triangles } = await telemetry(page);
      report.posts[floor.code] = { read, calls, triangles };
      mark(
        `${floor.code}: read ${read.length} pieces by ${touch ? "touch" : "mouse"} and one by keyboard.`,
      );
    }
  },
  { touch },
);
