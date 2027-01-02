// The ride from the visitor centre to the dye house, whose gate road once ran
// through trees, poles and a homestead (request 302). Nothing drawn may stand
// in the car's way, and the roadside must hold still while the car does.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  audit,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";
import { juteCamera } from "./jute-camera.mjs";
import { WORLD } from "../core/world.js";
import { regionalRoute } from "../shared/region-road.js";
import { siteOf } from "../shared/site.js";

const touch = process.argv.includes("--finger"),
  name = "road-scenery" + (touch ? "-touch" : "");

// The share of pixels that differ visibly between two saved pictures.
async function differing(page, ...labels) {
  const pictures = labels.map(
    (label) =>
      "data:image/jpeg;base64," +
      readFileSync(resolve(results, label + ".jpg")).toString("base64"),
  );
  return page.evaluate(async (sources) => {
    const [a, b] = await Promise.all(
      sources.map(async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      }),
    );
    let changed = 0;
    for (let i = 0; i < a.length; i += 4)
      if (
        Math.abs(a[i] - b[i]) +
          Math.abs(a[i + 1] - b[i + 1]) +
          Math.abs(a[i + 2] - b[i + 2]) >
        60
      )
        changed++;
    return changed / (a.length / 4);
  }, pictures);
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const source = siteOf(WORLD.arrival.slug),
      destination = siteOf("commission-dye-house"),
      route = regionalRoute(source.slug, destination.slug),
      press = (target) =>
        touch ? page.locator(target).tap() : page.locator(target).click(),
      frame = (label) =>
        page.screenshot({
          path: resolve(results, `${name}-${label}.jpg`),
          quality: 85,
        });
    await page.route("**/api/config", async (request) => {
      const response = await request.fetch(),
        json = await response.json();
      json.render.quality = touch ? "auto" : "high";
      await request.fulfill({ response, json });
    });
    // Twice the cart's rated speed leaves time to look at the roadside.
    await page.addInitScript(() => localStorage.setItem("park.roadPace", "2"));
    await signIn(page, undefined, undefined, { touch, url: origin });
    await frame("gate");
    await press("#open-minimap");
    await press("#atlas [data-map-directory-toggle]");
    await page.locator("#atlas [data-map-search]").fill(destination.slug);
    await press(
      `#atlas [data-map-directory] [data-pick-campus="${destination.slug}"]`,
    );
    await press("#atlas [data-map-visit]");
    await waitFor(page, (t) => t.shuttle.stop === 0);
    const point = async (...at) => {
      const [x, y] = await screenPoint(page, ...at);
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    const near = source.carts.pickupPoint(0);
    for (const [x, z] of [
      [source.entryApproach.x, source.gate.z + 1.1],
      [near.curbX, near.curbZ],
    ]) {
      await point(x, 0, z);
      await waitFor(
        page,
        (t, [x, z]) =>
          t.walkingSpeed === 0 &&
          Math.hypot(t.position[0] - x, t.position[2] - z) < 0.4,
        [x, z],
        60000,
      );
    }
    const c = Math.cos(near.heading),
      s = Math.sin(near.heading),
      marker = [
        near.bayX - 0.596 * c + 0.1 * s,
        0.8,
        near.bayZ + 0.596 * s + 0.1 * c,
      ];
    await (
      await juteCamera(page, touch)
    )(...marker);
    await point(...marker);
    await waitFor(page, (t) => t.regional?.phase === "road", null, 60000);
    mark("Boarded the cart by its visible seat and left through the gate.");

    report.frames = [];
    const shots = 14;
    let held = false;
    for (let i = 1; i < shots; i++) {
      const metres = (route.length * i) / shots;
      if (metres > route.length - 60) break;
      await waitFor(
        page,
        (t, at) => t.regional?.distance >= at || t.regional?.checking,
        metres,
        90000,
      );
      const { regional, shuttle } = await telemetry(page);
      report.frames.push({
        metres: +regional.distance.toFixed(1),
        at: [shuttle.x, shuttle.z],
      });
      await frame(String(i).padStart(2, "0"));
      if (held || i < shots / 2) continue;
      // Stopped on the open road, two pictures a second apart agree.
      held = true;
      await press("#exit-cart");
      await waitFor(
        page,
        (t) =>
          t.regional?.paused &&
          t.regional.speed === 0 &&
          // The notice has changed from braking to waiting.
          t.regional.status.startsWith("Journey paused"),
      );
      await page.waitForTimeout(300);
      const before = (await telemetry(page)).regional.distance;
      await frame("hold-a");
      await page.waitForTimeout(1000);
      await frame("hold-b");
      report.held = await differing(page, name + "-hold-a", name + "-hold-b");
      assert.ok(
        report.held < 0.004,
        `${(report.held * 100).toFixed(2)}% of the still picture changed`,
      );
      assert.equal((await telemetry(page)).regional.distance, before);
      // The same button, now named for it, goes on with the trip.
      await page.locator('#exit-cart[title="Resume trip"]').waitFor();
      await press("#exit-cart");
      await waitFor(page, (t) => t.regional && !t.regional.paused);
      await page.locator('#exit-cart[title="Pause trip"]').waitFor();
      mark("Stopped on the open road and went on again.");
    }
    await waitFor(
      page,
      (t, slug) => t.campus === slug && t.regional === null,
      destination.slug,
      120000,
    );
    await frame("arrived");
    mark(
      `Drove ${Math.round(route.length)} m to ${destination.name} and stopped at its gate berth.`,
    );
  },
  { touch },
);
