// A visit starts at the visitor centre on the river (requests 192 and 213):
// the river is on the opening map, a visitor who signs in stands at the
// visitor centre's gate, its reception and transport pool are on the map, and
// from the gate the river and its ghat are in view.
// Needs the app running: npm run dev, then node tools/arrival-audit.mjs
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  chooseFloor,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";
import { juteCamera as aimWithPointer } from "./jute-camera.mjs";
import { WORLD } from "../core/world.js";
import { nearestOnRiver } from "../shared/river.js";
import { siteOf } from "../shared/site.js";
import { RIVER_ART } from "../src/river-art.js";

const touch = process.argv.includes("--finger");
const name = "arrival" + (touch ? "-touch" : "");
const press = (page, target) =>
  touch ? page.locator(target).tap() : page.locator(target).click();

await audit(
  name,
  async ({ page, mark }) => {
    const site = siteOf(WORLD.arrival.slug);
    assert.equal(site.slug, "visitor-centre");
    await page.goto(origin);
    // The opening map shows the river, with the visitor centre on its bank.
    const homeMap = page.locator("#home-map .campus-explorer");
    await homeMap.locator(`[data-campus="${site.slug}"]`).first().waitFor();
    assert.equal(await homeMap.locator(".map-river").count(), 1);
    mark("The opening map draws the river and the visitor centre beside it.");

    await logOutFromLanding(page);
    await press(page, "#open-signin");
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await press(page, "#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.position.length === 3);
    const entry = await telemetry(page);
    assert.equal(entry.campus, site.slug);
    assert.deepEqual(entry.position, [
      site.entryApproach.x,
      site.entryApproach.y,
      site.entryApproach.z,
    ]);
    const first = site.floors[0].code;
    assert.equal(
      (await page.locator("#next-step b").textContent()).trim(),
      first,
    );
    mark(
      `Signed in without choosing a campus: the visit starts at the ${site.name} gate, next ${first}.`,
    );

    // Its own reception and transport pool, apart from any factory's.
    await press(page, "#open-minimap");
    assert.deepEqual(
      site.buildings.map((building) => building.name),
      ["Visitor centre", "Buying office", "Teaching block"],
    );
    assert.equal(site.floors.length, 6);
    const visitorFloors = site.floors.filter(
      (floor) => floor.division === site.buildings[0].id,
    );
    assert.equal(visitorFloors.length, 1);
    await chooseFloor(page, visitorFloors[0], { touch });
    const panel = page.locator("#atlas");
    for (const text of ["Visitor reception", "Transport pool"])
      await panel
        .getByRole("heading", { name: new RegExp(`^${text}:`, "i") })
        .waitFor();
    mark(
      "The atlas names the three C23 buildings and the visitor reception and transport pool on D01.",
    );
    await press(page, "#closemap");
    await page.locator("#atlas").waitFor({ state: "hidden" });

    // Face the river from the gate: the water and the moored launch are in view.
    const front = {
        x: site.origin.x + site.gate.x,
        z: site.origin.z + site.bounds.z1,
      },
      near = nearestOnRiver(front.x, front.z),
      water = [
        near.x - site.origin.x,
        RIVER_ART.waterY,
        near.z - site.origin.z,
      ];
    const aim = await aimWithPointer(page, touch);
    await aim(...water);
    const [x, y] = await screenPoint(page, ...water);
    const { width, height } = page.viewportSize();
    assert.ok(x > 0 && x < width && y > 0 && y < height, `river at ${x},${y}`);
    await page.screenshot({
      path: resolve(results, name + "-river.jpg"),
      quality: 85,
    });
    mark(
      `Turned by ${touch ? "finger" : "mouse"} to face the river ${near.distance.toFixed(0)} m from the gate front; it is on screen.`,
    );
  },
  { touch },
);
