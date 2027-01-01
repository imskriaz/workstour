import assert from "node:assert/strict";
import { resolve } from "node:path";
import { adaptRender } from "../core/quality.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { juteCamera } from "./jute-camera.mjs";
import {
  audit,
  chooseFloor,
  logOutFromLanding,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "teaching-radio-touch" : "teaching-radio";
const quality = touch ? "auto" : "high";
const press = (locator) => (touch ? locator.tap() : locator.click());
const site = siteOf("visitor-centre");
const floors = site.floors.filter(
  (floor) => floor.registerSlug === "teaching-block",
);
const fixtures = floors.map((floor) => {
  const desk = floor.doorPost.fixtures.find(({ form }) => form === "desk");
  const radio = floor.doorPost.fixtures.find(({ form }) => form === "radio");
  assert.equal(radio.on, desk.form, floor.code);
  assert.equal(radio.y, desk.y + desk.size[1], floor.code);
  return { floor, desk, radio, title: `${radio.name}  ·  ${radio.code}` };
});

await audit(
  name,
  async ({ page, mark, report }) => {
    assert.deepEqual(
      floors.map(({ code }) => code),
      ["C23F3", "C23F4", "C23F5"],
    );
    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    let render;
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      render = { ...config.render, quality };
      await route.fulfill({ response, json: { ...config, render } });
    });
    await page.addInitScript(
      (titles) => {
        const fill = CanvasRenderingContext2D.prototype.fillText;
        window.radioPlaques = [];
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
          if (titles.includes(text)) window.radioPlaques.push(text);
          return fill.call(this, text, ...args);
        };
      },
      fixtures.map(({ title }) => title),
    );
    await page.goto(`${origin}/?campus=${site.slug}`);
    await logOutFromLanding(page, { touch });
    await press(page.locator("#open-signin"));
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await press(page.locator("#enter"));
    await enterPark(page, { touch });
    await waitFor(
      page,
      (t, slug) => t.campus === slug && t.calls > 0,
      site.slug,
    );

    const device = await page.evaluate(() => ({
      threads: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
    }));
    report.render = {
      setting: quality,
      tier: adaptRender(render, device).tier,
    };
    assert.equal(report.render.tier, touch ? "low" : "high");
    report.frames = [];
    report.radios = [];
    const aim = await juteCamera(page, touch);
    const shot = async (floor, view) => {
      const file = `${name}-${floor.code}-${view}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };

    for (const { floor, desk, radio, title } of fixtures) {
      const building = site.building(floor.division);
      const y = floor.level * STOREY_HEIGHT;
      const deskFront = building.z + desk.z + desk.size[2] / 2;
      const face = [
        building.x + radio.x,
        y + radio.y + radio.bodyHeight / 2,
        building.z + radio.z + radio.size[2] * 0.49,
      ];
      const stance = (t) => {
        assert.equal(t.position[1], y, `${floor.code} gallery elevation`);
        assert.equal(t.floor, null, "The visitor stayed outside the door");
        assert.equal(t.floorGuard?.floor, floor.id);
        return t;
      };
      const walk = async (key, reached, target) => {
        await page.keyboard.down(key);
        try {
          await waitFor(page, reached, target);
        } finally {
          await page.keyboard.up(key);
        }
        await waitFor(page, (t) => t.walkingSpeed < 0.04);
        return stance(await telemetry(page));
      };

      const previous = await telemetry(page);
      await press(page.locator("#open-minimap"));
      await chooseFloor(page, floor, { touch });
      await press(page.locator("#go-to-door"));
      await waitFor(
        page,
        (t, [arrivals, id]) =>
          t.events["door:arrived"] === arrivals + 1 &&
          t.floorGuard?.floor === id,
        [previous.events["door:arrived"] ?? 0, floor.id],
      );
      const arrival = stance(await telemetry(page));
      const eye = y + arrival.eyeHeight;
      // Walk out past the guard before crossing the gallery in front of the desk.
      await aim(arrival.position[0], eye, deskFront + 4);
      const gallery = await walk(
        "ArrowUp",
        (t, z) => t.position[2] >= z,
        deskFront + 2,
      );
      await aim(face[0] - 2, eye, gallery.position[2]);
      const far = await walk(
        "ArrowUp",
        (t, x) => t.position[0] <= x,
        face[0] + 0.05,
      );
      await aim(...face);
      await shot(floor, "approach");
      await aim(far.position[0], eye, building.z + desk.z);
      const near = await walk(
        "ArrowUp",
        (t, z) => t.position[2] <= z,
        // Allow a telemetry interval and braking distance before the desk.
        deskFront + 1.35,
      );
      assert.ok(near.position[2] > deskFront + 0.3);
      assert.ok(near.position[2] < far.position[2] - 0.45);
      await aim(...face);
      await shot(floor, "near");
      const held = await telemetry(page);
      await page.waitForTimeout(500);
      const still = stance(await telemetry(page));
      assert.deepEqual(still.position, held.position);
      assert.equal(still.heading, held.heading);
      assert.equal(still.pitch, held.pitch);
      await shot(floor, "held");
      for (const [view, offset] of [
        ["pan-left", -0.24],
        ["pan-right", 0.18],
      ]) {
        await aim(...face, offset);
        await shot(floor, view);
      }

      await aim(...face, 0.065);
      const pixel = await screenPoint(page, ...face);
      assert.ok(Math.abs(pixel[0] - page.viewportSize().width / 2) > 12);
      if (!touch) {
        await page.mouse.move(...pixel);
        await waitFor(
          page,
          (t, prompt) => t.hover?.prompt === prompt,
          `${radio.code} · Read about the ${radio.name.toLowerCase()}`,
        );
      }
      const before = stance(await telemetry(page));
      assert.deepEqual(before.card, arrival.card);
      assert.deepEqual(before.floorGuard, arrival.floorGuard);
      if (touch) await page.touchscreen.tap(...pixel);
      else await page.mouse.click(...pixel);
      await waitFor(
        page,
        (t, uses) =>
          t.events["control:used"] === uses + 1 && t.fieldOfView < 55,
        before.events["control:used"] ?? 0,
      );
      const after = stance(await telemetry(page));
      assert.deepEqual(after.card, before.card);
      assert.deepEqual(after.floorGuard, before.floorGuard);
      assert.equal(after.doorOpen, before.doorOpen);
      for (const event of [
        "card:read",
        "door:opened",
        "door:crossed",
        "floor:entered",
        "crew:addressed",
      ])
        assert.equal(after.events[event], before.events[event], event);
      report.radios.push({
        code: radio.code,
        floorY: y,
        faceY: face[1],
        title,
      });
      assert.deepEqual(
        await page.evaluate(() => window.radioPlaques),
        report.radios.map(({ title }) => title),
      );
      await shot(floor, "radio-plaque");

      await aim(near.position[0], eye, building.z + desk.z);
      await walk("ArrowDown", (t, z) => t.position[2] >= z, far.position[2]);
      await aim(...face);
      await shot(floor, "retreated");
      mark(
        `${floor.code} at ${y} m. Arrow keys approached and left the desk, and an off-centre ${touch ? "tap" : "click"} read ${radio.code}. The reader, door and guard state stayed the same.`,
      );
    }
  },
  { touch },
);
