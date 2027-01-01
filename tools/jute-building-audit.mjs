import assert from "node:assert/strict";
import { resolve } from "node:path";
import { H } from "../shared/campus.js";
import { juteCamera } from "./jute-camera.mjs";
import { siteOf } from "../shared/site.js";
import {
  audit,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "jute-building-touch" : "jute-building";
const press = (page, selector) =>
  touch ? page.locator(selector).tap() : page.locator(selector).click();
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

async function ground(page, lookAt, x, z) {
  await lookAt(x, 0, z);
  await hit(page, ...(await screenPoint(page, x, 0, z)));
  await waitFor(
    page,
    (t, [x, z]) =>
      Math.hypot(x - t.position[0], z - t.position[2]) < 1.1 &&
      t.walkingSpeed < 0.03,
    [x, z],
    60000,
  );
}

// Walk out the way a visitor clicks: onto the verge in front of the gate,
// then along it in legs a visitor can see, then to the point. A single
// click 145 m away grazes the ground and is rightly taken by the first
// fence in the way.
async function stride(page, lookAt, site, x, z) {
  // The verge south of the last road: walkers keep off the carriageway,
  // where delivery trucks run.
  const road = site.roads.eastWest.at(-1) + 6,
    leg = 40;
  await ground(page, lookAt, site.gate.x, road);
  let at = site.gate.x;
  while (Math.abs(x - at) > leg) {
    at += Math.sign(x - at) * leg;
    await ground(page, lookAt, at, road);
  }
  await ground(page, lookAt, x, road);
  await ground(page, lookAt, x, z);
}

await audit(
  name,
  async ({ page, mark, report }) => {
    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      config.render.quality = touch ? "auto" : "high";
      await route.fulfill({ response, json: config });
    });
    const lookAt = await juteCamera(page, touch);
    const shot = (suffix) =>
      page.screenshot({ path: resolve(results, `${name}-${suffix}.png`) });
    const site = siteOf("jute-mill"),
      workshop = site.buildings.find(
        (building) => building.style === "jute-workshop",
      ),
      weaving = site.buildings.find(
        (building) => building.style === "jute-weaving",
      ),
      floor = site.floor(weaving.last);
    // Stand on the north-south road nearest the workshop: the clear ground
    // beside it, whichever side the campus layout puts that road.
    const side = site.roads.northSouth.reduce((a, b) =>
      Math.abs(b - workshop.x) < Math.abs(a - workshop.x) ? b : a,
    );

    await page.goto(origin + "/?campus=jute-mill");
    await logOutFromLanding(page);
    await press(page, "#open-signin");
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await press(page, "#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.calls > 0);
    await stride(page, lookAt, site, side, workshop.z + 38);
    await lookAt(workshop.x, 4.7, workshop.z + 5);
    await shot("workshop-distant");
    await ground(page, lookAt, side, workshop.z + 29);
    await lookAt(workshop.x, 4.7, workshop.z + 5);
    await shot("workshop-near");
    const stationary = (await telemetry(page)).position;
    await page.waitForTimeout(650);
    assert.deepEqual((await telemetry(page)).position, stationary);
    await shot("workshop-hold");
    await lookAt(workshop.x + 7, 5.7, workshop.z + 5);
    await shot("workshop-pan");
    await ground(page, lookAt, side, workshop.z + 38);
    await lookAt(workshop.x, 4.7, workshop.z + 5);
    await shot("workshop-retreat");
    mark(
      "Selected ground to approach and retreat past the workshop’s detail boundary, held the camera still, and panned across its gable.",
    );

    await page.goto(
      `${origin}/?campus=jute-mill&floor=${floor.code}&visit=continue`,
    );
    await page.locator("#go-to-door").waitFor();
    await press(page, "#go-to-door");
    await waitFor(page, (t) => t.events["door:arrived"] === 1);
    const landing = await telemetry(page);
    const height = floor.level * H;
    assert.equal(landing.position[1], +height.toFixed(2));
    assert.equal(landing.floor, null);
    const { width, height: screenHeight } = page.viewportSize();
    await hit(page, width / 2 + 9, screenHeight / 2 + 5);
    await waitFor(
      page,
      (t) =>
        t.card.last === "granted" &&
        !t.card.busy &&
        t.doorOpen > 0.95 &&
        t.events["door:opened"] === 1,
    );
    await lookAt(weaving.x, height + 1.61, weaving.z + 5);
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, { id, z }) =>
          t.floor === id && t.sector === id && t.position[2] < z + 9.2,
        { id: floor.id, z: weaving.z },
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    await waitFor(page, (t) => t.walkingSpeed < 0.03 && t.doorOpen < 0.001);
    await lookAt(weaving.x - 1, height + 5.85, weaving.z + 2.3);
    await shot("weaving-roof");
    await page.waitForTimeout(650);
    await shot("weaving-roof-hold");
    await lookAt(weaving.x + 9, height + 5.6, weaving.z + 1.8);
    await shot("weaving-roof-pan");
    const inRoom = await telemetry(page);
    assert.equal(inRoom.floor, floor.id);
    assert.equal(
      inRoom.events["door:opened"],
      1,
      "A camera drag opened a control",
    );
    mark(
      "Used the C2F12 card reader off-centre and walked under the raised roof after the door closed.",
    );
    report.quality = touch ? "auto → low (2 browser threads)" : "high";
    report.workshop = {
      address: site.floor(workshop.first).address,
      distance: Math.hypot(
        stationary[0] - workshop.x,
        stationary[2] - workshop.z,
      ),
    };
    report.weaving = { address: floor.address, position: inRoom.position };
  },
  { touch },
);
