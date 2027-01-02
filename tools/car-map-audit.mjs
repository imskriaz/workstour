// The car's screen is a map and nothing else: a press on a building or a
// campus, there or in the atlas, sends the car to it (request 308).
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  inCar,
  origin,
  padFinger,
  pressCarMap,
  sendCar,
  results,
  screenPoint,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";
import { juteCamera } from "./jute-camera.mjs";
import { WORLD } from "../core/world.js";
import { DIVISIONS, FLOORS } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";

const touch = process.argv.includes("--finger"),
  name = "car-map" + (touch ? "-touch" : "");

await audit(
  name,
  async ({ page, mark, report }) => {
    const site = siteOf(WORLD.arrival.slug),
      press = (target) =>
        touch ? page.locator(target).tap() : page.locator(target).click(),
      frame = (label) =>
        page.screenshot({
          path: resolve(results, `${name}-${label}.jpg`),
          quality: 88,
        }),
      point = async (...at) => {
        const [x, y] = await screenPoint(page, ...at);
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      },
      riding = () => telemetry(page).then((t) => t.shuttle);
    // The view has come to rest on the car's screen.
    const settled = async () => {
      await waitFor(page, (t) => t.shuttle.riding && t.fieldOfView < 53);
      for (let last = 0, now; ; last = now) {
        now = (await telemetry(page)).fieldOfView;
        if (Math.abs(now - last) < 0.02) return;
        await page.waitForTimeout(200);
      }
    };
    const select = (key) => pressCarMap(page, key, { touch });
    const travel = (slug) => sendCar(page, "campus/" + slug, { touch });

    await signIn(page, undefined, undefined, { touch, url: origin });
    const near = site.carts.pickupPoint(0);
    for (const [x, z] of [
      [site.entryApproach.x, site.gate.z + 1.1],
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
    const seat = inCar(await riding(), -0.596, 0.8, 0.1);
    await (
      await juteCamera(page, touch)
    )(...seat);
    await point(...seat);
    await settled();
    await frame("campus");
    const words = (await riding()).keys;
    assert.ok(
      words.every((key) => /^(dept|floor|zoom)\//.test(key)),
      `the car's screen holds more than its map: ${words.join(" ")}`,
    );
    mark("Boarded the car. Its screen holds the campus map alone.");

    // One press on a building sets the car off, and its floors open beside it.
    const { grants } = await page.evaluate(() =>
        fetch("/api/session").then((r) => r.json()),
      ),
      floorsOf = (d) => FLOORS.slice(d.first - 1, d.last),
      building = site.buildings
        .map(({ id }) => DIVISIONS[id - 1])
        .find((d) => d.last > d.first),
      open = floorsOf(building).filter((f) => grants.includes(f.id)),
      locked = floorsOf(building).find((f) => !grants.includes(f.id));
    await select("dept/" + building.id);
    await waitFor(
      page,
      (t, [stop, floor]) =>
        t.shuttle.target === stop && t.shuttle.destination === floor,
      [building.id, open[0]?.id ?? null],
    );
    await frame("floors");
    report.building = {
      code: building.code,
      open: open.map((f) => f.code),
      locked: locked?.code ?? null,
    };
    if (locked) {
      await select("floor/" + locked.id);
      await page.waitForTimeout(300);
      assert.notEqual((await riding()).destination, locked.id);
      await frame("locked");
    }
    mark(`One press on ${building.code} sent the car there.`);

    // Another campus, from the map of the whole park.
    await select("zoom/park");
    await waitFor(page, (t) => t.shuttle.keys.includes("zoom/campus"));
    await frame("park");
    await travel("commission-dye-house");
    await waitFor(
      page,
      (t) => t.regional?.destination === "commission-dye-house",
    );
    await page.waitForTimeout(500);
    await frame("trip");
    mark("Another campus asked first, and Go started the trip to it.");

    // This campus, on the same map, gives the trip up; nobody is put out.
    await select("zoom/park");
    await waitFor(page, (t) => t.shuttle.keys.includes("zoom/trip"));
    await select("campus/" + site.slug);
    await waitFor(page, (t) => t.regional === null && t.shuttle.riding);
    // The same campus can be chosen again.
    await select("zoom/park");
    await waitFor(page, (t) => t.shuttle.keys.includes("zoom/campus"));
    await travel("commission-dye-house");
    await waitFor(
      page,
      (t) => t.regional?.destination === "commission-dye-house",
    );
    mark("Gave the trip up on the map, stayed aboard, and chose it again.");

    // Before the gate, a building chosen in the atlas keeps the car here.
    await press("#open-minimap");
    await page.waitForTimeout(1200);
    await frame("atlas");
    const other = site.buildings
      .map(({ id }) => DIVISIONS[id - 1])
      .find((d) => d.id !== building.id);
    const target = page
      .locator(`#atlas .map-target[data-building="${other.id}"]`)
      .first();
    if (touch) await target.tap();
    else await target.click();
    await page.locator("#atlas").waitFor({ state: "hidden" });
    await waitFor(
      page,
      (t, stop) => t.regional === null && t.shuttle.target === stop,
      other.id,
    );
    mark("One press in the atlas sent the car to that building instead.");

    // The wheel, by its button; the pedals are beside the park, not on the map.
    await press("#drive-cart");
    if (!touch) await page.locator("#cart-drive").waitFor();
    await waitFor(page, (t) => t.shuttle.control === "manual", null, 60000);
    const from = await riding();
    const finger = touch && (await padFinger(page));
    if (touch) {
      await page.locator('#move-stick[data-mode="drive"]').waitFor();
      assert.ok(await page.locator("#cart-drive").isHidden());
      await finger.to(0, -30);
    } else await press('[data-cart="pedal/forward"]');
    await waitFor(
      page,
      (t, a) => Math.hypot(t.shuttle.x - a.x, t.shuttle.z - a.z) > 2,
      { x: from.x, z: from.z },
    );
    await frame("driving");
    if (touch) await finger.lift();
    else await press('[data-cart="pedal/brake"]');
    await waitFor(page, (t) => t.shuttle.speed < 0.01);
    // A place chosen while driving takes the wheel back, and the button
    // offers it again. A car that was barely off its lane is on automatic
    // within a frame; one further off is still returning.
    await select("dept/" + building.id);
    await waitFor(page, (t, id) => t.shuttle.goal === id, building.id, 5000);
    report.takenBack = (await riding()).control;
    assert.notEqual(report.takenBack, "manual");
    // The bar is refreshed a few times a second, on its own beat.
    await page
      .locator('#drive-cart[aria-pressed="false"]')
      .waitFor({ timeout: 1000 });
    await press("#drive-cart");
    await waitFor(page, (t) => t.shuttle.control === "manual");
    if (!touch) {
      // By keyboard, Space presses the button it is on; elsewhere it brakes.
      await page.locator('[data-cart="pedal/forward"]').focus();
      await page.keyboard.press("Space");
      await waitFor(page, (t) => t.shuttle.gear === 1);
      for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
      await page.keyboard.press("Space");
      await waitFor(
        page,
        (t) => t.shuttle.gear === 0 && t.shuttle.speed < 0.01,
      );
    }
    // The steering wheel itself gives the car back. On a phone the pedals
    // stand before it, and the button does the same.
    if (touch) await press("#drive-cart");
    else await point(({ shuttle: car }) => inCar(car, -0.29, 1.14, -0.56));
    await waitFor(page, (t) => t.shuttle.control === "auto", null, 60000);
    mark("Took the wheel, drove, braked and gave the wheel back.");
  },
  { touch },
);
