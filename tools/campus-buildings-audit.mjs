import assert from "node:assert/strict";
import { resolve } from "node:path";
import { siteOf } from "../shared/site.js";
import { TRUCK } from "../shared/traffic.js";
import { juteCamera } from "./jute-camera.mjs";
import {
  chooseFloor,
  audit,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  signIn,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "campus-buildings-touch" : "campus-buildings";
const press = (page, selector) =>
  touch ? page.locator(selector).tap() : page.locator(selector).click();
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

await audit(
  name,
  async ({ page, mark, report }) => {
    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch(),
        config = await response.json();
      config.render.quality = touch ? "auto" : "high";
      await route.fulfill({ response, json: config });
    });
    const lookAt = await juteCamera(page, touch);
    const shot = (suffix) =>
      page.screenshot({ path: resolve(results, `${name}-${suffix}.png`) });
    const cases = touch
      ? [
          ["container-depot", "depot"],
          ["loom-cluster", "loom-pavilion"],
          ["man-made-fibre", "extrusion"],
          ["embroidery-printing", "print"],
          ["woven-fabric-mill", "weaving"],
        ]
      : [
          ["loom-cluster", "loom-pavilion"],
          ["nonwovens-technical", "nonwoven"],
          ["spinning", "spinning"],
          ["testing-laboratory", "clean-lab"],
        ];
    report.quality = touch ? "auto → low, 2 browser threads" : "high";
    report.views = [];

    async function walk(x, z, crossing) {
      await lookAt(x, 0, z, 0.065);
      const [sx, sy] = await screenPoint(page, x, 0, z);
      const start = await telemetry(page);
      const chosen = start.events["ground:chosen"] ?? 0;
      if (crossing) {
        // From the C21 reader the first road crosses the sightline at
        // right angles. Catch the next truck, even after a slow sign-in.
        const lane = crossing.roads.eastWest[0] - TRUCK.lane;
        const gap = Math.abs(start.position[2] - lane);
        const interval = crossing.loop.length / (TRUCK.count * TRUCK.cruise);
        await waitFor(
          page,
          (t, limit) => t.truckDistance <= limit,
          Math.hypot(gap, 1.5),
          Math.ceil(interval * 1500),
        );
        await hit(page, sx, sy);
        await shot("truck");
        await waitFor(page, (t, limit) => t.truckDistance > limit, gap + 4);
        const blocked = await telemetry(page);
        assert.equal(blocked.events["ground:chosen"] ?? 0, chosen);
        assert.deepEqual(blocked.position, start.position);
        report.crossing = {
          start: start.position,
          goal: [x, z],
          pixel: [sx, sy],
        };
        mark(
          "A passing truck intercepted the selection from the C21F2 landing.",
        );
      }
      await hit(page, sx, sy);
      await waitFor(
        page,
        (t, [x, z]) =>
          Math.hypot(t.position[0] - x, t.position[2] - z) < 0.95 &&
          t.walkingSpeed < 0.04,
        [x, z],
        30000,
      );
      const end = await telemetry(page);
      assert.equal(end.events["ground:chosen"], chosen + 1);
      if (crossing) {
        report.crossing.end = end.position;
        mark(
          "One selection at the same pixel reached the far side after the truck cleared.",
        );
      }
    }

    for (const [index, [slug, profile]] of cases.entries()) {
      const site = siteOf(slug),
        building = site.buildings.find(
          (block) => block.form.profile === profile,
        ),
        floor = site.floor(building.first);
      assert.ok(floor);
      const url = `${origin}/?campus=${slug}&floor=${floor.code}${index ? "&visit=continue" : ""}`;
      if (index === 0) {
        try {
          await signIn(page, "demo", "demo", { touch, url });
        } catch (error) {
          // A slow park load can race the shared helper's fallback navigation.
          if (
            !error.message.includes("is interrupted by another navigation to")
          )
            throw error;
          const target = new URL(url);
          await page.waitForURL(
            (location) =>
              location.pathname.startsWith("/visit/") &&
              location.search === target.search,
          );
        }
      } else await page.goto(url);
      await waitFor(
        page,
        (t, expected) => t.campus === expected && t.calls > 0,
        slug,
      );
      await page.locator("#go-to-door").waitFor();
      await press(page, "#go-to-door");
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
      assert.equal((await telemetry(page)).floor, null);

      if (index === 0 || slug === "loom-cluster") {
        const crossing = slug === "loom-cluster" ? site : null;
        await walk(building.x + 1.3, building.z + 32, crossing);
        await lookAt(
          building.x,
          4 * (building.last - building.first + 1),
          building.z,
        );
        const view = (label) => shot(index ? "c21-" + label : label);
        await view("approach");
        await page.waitForTimeout(580);
        await view("hold");
        await lookAt(
          building.x + 7,
          4 * (building.last - building.first + 1),
          building.z,
        );
        await view("pan");
        await walk(building.x + 1.3, building.z + 47);
        await lookAt(
          building.x,
          4 * (building.last - building.first + 1),
          building.z,
        );
        await view("distant");
        assert.ok((await telemetry(page)).position[2] - building.z > 45);
        await walk(building.x + 1.3, building.z + 32);
        await lookAt(
          building.x,
          4 * (building.last - building.first + 1),
          building.z,
        );
        await view("returned");
        mark(
          "Crossed the workshop detail boundary in both directions, and inspected the roof with the camera stationary and panning.",
        );
        await press(page, "#open-minimap");
        await chooseFloor(page, floor, { touch });
        await press(page, "#go-to-door");
        await waitFor(page, (t) => t.events["door:arrived"] === 2);
        const { width, height } = page.viewportSize();
        await hit(page, width / 2 + 9, height / 2 + 5);
        await waitFor(
          page,
          (t) =>
            t.card.last === "granted" &&
            !t.card.busy &&
            t.events["door:opened"] === 1,
        );
        await lookAt(building.x, 1.61, building.z + 5);
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(
            page,
            (t, id) => t.sector === id && t.floor === id,
            floor.id,
          );
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        mark(
          "Selected the physical card reader off centre and used the keyboard to enter the floor past the new envelope.",
        );
      } else {
        await walk(building.x + 1.3, building.z + 33);
        await lookAt(
          building.x,
          4 * (building.last - building.first + 1),
          building.z,
        );
        await shot(profile);
      }
      report.views.push({
        slug,
        profile,
        roof: building.form.roof,
        address: floor.address,
      });
    }
  },
  { touch },
);
