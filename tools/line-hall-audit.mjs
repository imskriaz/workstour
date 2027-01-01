import assert from "node:assert/strict";
import { resolve } from "node:path";
import { juteCamera } from "./jute-camera.mjs";
import { siteOf } from "../shared/site.js";
import { lineHallOf } from "../core/line-layout.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { floorDetail } from "../server/floors.js";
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

// The spinning shed, where the ring frames have their band: in through the floor door by card and along the
// walkway by the arrow key, into one open hall where all 25 ring frames of
// the register stand, with no separate teaching room. Select a frame to
// read about it, speak to the crew member minding it, then walk back to
// the door.
const touch = process.argv.includes("--finger");
const name = touch ? "line-hall-touch" : "line-hall";
const press = (page, selector) =>
  touch ? page.locator(selector).tap() : page.locator(selector).click();
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

async function ground(page, lookAt, x, z) {
  // From far off, one pixel of the screen spans more than a metre of floor,
  // so a long walk along the shed goes in stages, as a visitor's would.
  const from = (await telemetry(page)).position;
  if (Math.hypot(x - from[0], z - from[2]) > 24)
    await ground(page, lookAt, (x + from[0]) / 2, (z + from[2]) / 2);
  await lookAt(x, 0, z);
  const [sx, sy] = await screenPoint(page, x, 0, z);
  // Off the centre of the screen, as a visitor's click is.
  await hit(page, sx, sy);
  await waitFor(
    page,
    (t, [x, z]) =>
      Math.hypot(x - t.position[0], z - t.position[2]) < 1.2 &&
      t.walkingSpeed < 0.03,
    [x, z],
    60000,
  );
}

await audit(
  name,
  async ({ page, mark, report }) => {
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      config.render.quality = touch ? "auto" : "high";
      await route.fulfill({ response, json: config });
    });
    const lookAt = await juteCamera(page, touch);
    const shot = (suffix) =>
      page.screenshot({ path: resolve(results, `${name}-${suffix}.png`) });
    const site = siteOf("spinning"),
      // The ring frames stand in their band of the spinning shed.
      shed = site.buildings.find((b) =>
        b.line?.groups.some((g) => g.section === "ring-spinning"),
      ),
      floor = site.floor(shed.first),
      { line } = shed;
    assert.ok(line, "the ring spinning section stands in a line hall");
    // Machine positions in the building's frame, as the park draws them.
    const hall = lineHallOf(shed),
      frames = hall.groups.find((g) => g.kind === "ring-frame");
    assert.equal(frames.items.length, 25);
    report.measurements = {
      lineHall: { width: line.width, depth: line.depth, area: line.area },
      shell: { halfWidth: shed.shell.halfWidth, north: shed.shell.north },
    };

    await page.goto(origin + "/?campus=spinning");
    await logOutFromLanding(page);
    await press(page, "#open-signin");
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await press(page, "#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.calls > 0);
    await page.goto(
      `${origin}/?campus=spinning&floor=${floor.code}&visit=continue`,
    );
    await page.locator("#go-to-door").waitFor();
    await press(page, "#go-to-door");
    await waitFor(page, (t) => t.events["door:arrived"] === 1);
    const { width, height } = page.viewportSize();
    await hit(page, width / 2 + 9, height / 2 + 5);
    await waitFor(
      page,
      (t) => t.card.last === "granted" && !t.card.busy && t.doorOpen > 0.95,
    );
    // Through the floor door and along the walkway by key.
    await lookAt(shed.x, 1.61, shed.z);
    await page.keyboard.down("ArrowUp");
    await waitFor(page, (t, z) => t.position[2] < z, shed.z + 8, 20000);
    await page.keyboard.up("ArrowUp");
    await waitFor(
      page,
      (t, id) => t.floor === id && t.walkingSpeed < 0.03,
      floor.id,
    );
    mark(
      `Entered ${floor.code} by card and walked in along the walkway with the arrow key.`,
    );
    await lookAt(shed.x, 1.8, shed.z - 20);
    await shot("doorway");
    // Deep into the hall along the walkway: one open floor, no inner wall.
    await ground(page, lookAt, shed.x, shed.z - 18);
    let t = await telemetry(page);
    assert.ok(t.position[2] < shed.z - 16, "the visitor is deep in the hall");
    assert.equal(t.position[1], 0);
    assert.equal(t.floor, floor.id);
    await lookAt(shed.x, 1.8, shed.z - shed.shell.hallNorth + 4);
    await shot("hall");
    const still = (await telemetry(page)).position;
    await page.waitForTimeout(650);
    assert.deepEqual((await telemetry(page)).position, still);
    await shot("hold");
    mark(
      `Walked the ${line.width} by ${(26 + line.depth).toFixed(1)} m open hall along its walkway and held still.`,
    );
    // Select the frame nearest the walkway, near its middle: the visitor
    // walks up to it and reads about it in the panel.
    const near = frames.items.reduce((a, b) =>
      Math.abs(b.x) < Math.abs(a.x) ? b : a,
    );
    const fx = shed.x + near.x,
      fz = shed.z + near.z + 4;
    // Along the walkway to the ring frames' band of the shed first.
    await ground(page, lookAt, shed.x, fz + 4);
    await lookAt(fx, 1.1, fz);
    await hit(page, ...(await screenPoint(page, fx, 1.1, fz)));
    await waitFor(page, (t) => t.panel?.view === "object", null, 30000);
    assert.match(
      await page.locator("#info-panel").innerText(),
      /ring frame/i,
      "the panel is about the machine selected",
    );
    t = await telemetry(page);
    assert.ok(
      Math.hypot(t.position[0] - fx, t.position[2] - fz) < 6,
      "the visitor walked up to the frame",
    );
    assert.equal(t.floor, floor.id);
    await shot("panel");
    await page.keyboard.press("Escape");
    await waitFor(page, (t) => !t.panel && t.fieldOfView > 65.8);
    mark(
      `Selected a ring frame by ${touch ? "touch" : "mouse"}: the visitor walked up and read about it in the panel.`,
    );
    // The register's crew work along the line: select the master in the
    // front aisle, who answers in the register's role.
    const posts = lineCrewPosts(floorDetail(floor.id)),
      master = posts.find((p) => !p.machine);
    assert.equal(
      posts.length,
      floorDetail(floor.id).crew.reduce((n, r) => n + r.count, 0),
    );
    const mx = shed.x + master.x,
      mz = shed.z + master.z;
    await ground(page, lookAt, shed.x, mz - 5);
    await lookAt(mx, 1.2, mz);
    await hit(page, ...(await screenPoint(page, mx, 1.2, mz)));
    const radio = page.locator("#crew-radio");
    await radio.waitFor({ state: "visible", timeout: 20000 });
    assert.equal(await radio.locator("strong").innerText(), master.role);
    await shot("crew");
    await radio.getByRole("button", { name: "End conversation" }).click();
    mark(
      `Selected the ${master.role.toLowerCase()} in the front aisle: the conversation opened in the register's role.`,
    );
    // The far wall: the emergency exit at the end of the walkway and the
    // material door, for the picture record.
    await lookAt(shed.x, 2.2, shed.z + hall.north);
    await shot("far-wall");
    // Back to the floor door along the walkway.
    await ground(page, lookAt, shed.x, shed.z + 8);
    t = await telemetry(page);
    assert.ok(t.position[2] > shed.z + 6, "the visitor is back by the door");
    assert.equal(t.floor, floor.id);
    mark("Walked back along the walkway to the floor door.");
  },
  { touch },
);
