import assert from "node:assert/strict";
import { resolve } from "node:path";
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { readerFace } from "../core/door-reader.js";
import { siteOf } from "../shared/site.js";
import { juteCamera } from "./jute-camera.mjs";
import {
  audit,
  logOutFromLanding,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "cutting-crew-touch" : "cutting-crew";
const site = siteOf("knit-composite");
const floor = WORLD.floorAtSection("knit-composite/cutting");
const building = site.building(floor.division);
const height = floor.level * STOREY_HEIGHT;
const world = (x, y, z) => [building.x + x, height + y, building.z + z];
const bandKey = "band-knife";

function floorAccess({ floor, sector, doorOpen, card, events }) {
  return {
    floor,
    sector,
    doorOpen,
    taps: card.taps,
    last: card.last,
    active: card.active,
    busy: card.busy,
    cardReads: events["card:read"] ?? 0,
    doorsOpened: events["door:opened"] ?? 0,
    doorsRefused: events["door:refused"] ?? 0,
    floorsEntered: events["floor:entered"] ?? 0,
    floorsLeft: events["floor:left"] ?? 0,
  };
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const aim = await juteCamera(page, touch);
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const pressAt = ([x, y]) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const grants = async () => {
      const response = await page.request.get(`${origin}/api/session`);
      assert.equal(response.status(), 200, "The visitor session is active");
      const { grants } = await response.json();
      return grants.sort((a, b) => a - b);
    };
    const select = async (point, offset = 0.065) => {
      await aim(...point, offset);
      const pixel = await screenPoint(page, ...point);
      await pressAt(pixel);
      return pixel;
    };
    const walk = async (x, z) => {
      const point = world(x, 0.04, z);
      const before = await telemetry(page);
      const leg = {
        target: [x, z],
        from: [
          before.position[0] - building.x,
          before.position[2] - building.z,
        ],
      };
      report.walks.push(leg);
      try {
        leg.pixel = await select(point);
        await waitFor(
          page,
          (t, [x, y, z, chosen]) =>
            (t.events["ground:chosen"] ?? 0) > chosen &&
            Math.abs(t.position[1] - y) < 0.1 &&
            Math.hypot(t.position[0] - x, t.position[2] - z) < 0.28 &&
            t.walkingSpeed < 0.07,
          [...point, before.events["ground:chosen"] ?? 0],
          12000,
        );
      } catch (error) {
        throw Error(
          `Did not reach ${floor.code} local (${x.toFixed(2)}, ${z.toFixed(2)})`,
          {
            cause: error,
          },
        );
      } finally {
        const at = await telemetry(page);
        leg.arrived = [
          at.position[0] - building.x,
          at.position[2] - building.z,
        ];
        leg.pitch = at.pitch;
        leg.speed = at.walkingSpeed;
        leg.hover = at.hover;
        leg.groundSelected =
          (at.events["ground:chosen"] ?? 0) -
          (before.events["ground:chosen"] ?? 0);
        leg.offset = Math.hypot(leg.arrived[0] - x, leg.arrived[1] - z);
      }
    };
    async function shot(suffix) {
      const file = `${name}-${suffix}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    }
    report.frames = [];
    report.walks = [];

    await page.goto(`${origin}/?campus=${site.slug}&floor=${floor.code}`);
    await logOutFromLanding(page, { touch });
    await press(page.locator("#open-signin"));
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await press(page.locator("#enter"));
    await enterPark(page, { touch });
    await waitFor(
      page,
      (t, slug) => t.campus === slug && t.calls > 0,
      site.slug,
    );
    await press(page.locator("#go-to-door"));
    await waitFor(page, (t) => t.events["door:arrived"] === 1);

    await select(world(...readerFace()));
    await waitFor(
      page,
      (t, id) =>
        t.card.last === "granted" &&
        !t.card.busy &&
        t.sector === id &&
        t.doorOpen > 0.95,
      floor.id,
    );
    const approach = await telemetry(page);
    await aim(
      approach.position[0],
      height + approach.eyeHeight,
      building.z + 10,
    );
    await page.locator("#world canvas").focus();
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(page, (t, [id, z]) => t.floor === id && t.position[2] < z, [
        floor.id,
        building.z + 10.8,
      ]);
    } finally {
      await page.keyboard.up("ArrowUp");
    }

    const workerIndex = floor.fitOut.crew.findIndex(
      ({ station }) => station === bandKey,
    );
    assert.ok(workerIndex >= 0, "Band knife assignment");
    const post = floor.fitOut.crew[workerIndex];
    const band = floor.fitOut.stations.find(({ key }) => key === bandKey);
    const worker = (t) =>
      t.cuttingCrew.find(({ index }) => index === workerIndex);
    await waitFor(
      page,
      (t, index) =>
        t.cuttingCrew?.some(
          (actor) => actor.index === index && actor.ready && actor.activity,
        ),
      workerIndex,
    );
    const at = await telemetry(page);
    const target = at.cutting[bandKey].controls.stop;
    const dx = post.x - (target[0] - building.x),
      dz = post.z - (target[2] - building.z),
      spacing = 0.96 / Math.hypot(dx, dz);
    const stance = [post.x + dx * spacing, post.z + dz * spacing];
    await walk(0, 9.8);
    await walk(0, 5.45);
    await walk(stance[0], 5.45);
    // Stop within the ray corridor even when click-to-walk ends about
    // 0.22 m before the selected spot. The worker remains clear of the walk.
    await walk(stance[0], stance[1] + 0.18);

    await waitFor(page, (t) => t.doorOpen === 0 && !t.card.busy);
    const assignedFloors = await grants();
    assert.ok(assignedFloors.includes(floor.id), "Cutting is on the pass");
    const before = await telemetry(page);
    const accessBefore = floorAccess(before);
    assert.equal(accessBefore.floor, floor.id);
    assert.equal(accessBefore.sector, floor.id);
    assert.equal(accessBefore.last, "granted");
    assert.ok(accessBefore.taps > 0, "Entry used the physical card reader");
    const initial = worker(before);
    assert.ok(initial.ready && !initial.talking && !initial.idle);
    assert.ok(Number.isFinite(initial.phase), "Working phase at the post");
    assert.ok(before.cutting[bandKey].state.running);
    const rayX = target[0] - before.position[0],
      rayZ = target[2] - before.position[2],
      actorX = initial.position[0] - before.position[0],
      actorZ = initial.position[2] - before.position[2];
    report.selection = {
      player: before.position,
      worker: initial.position,
      target,
      horizontalMiss:
        Math.abs(rayX * actorZ - rayZ * actorX) / Math.hypot(rayX, rayZ),
    };
    await aim(...target, 0.085);
    const pixel = await screenPoint(page, ...target);
    report.selection.pixel = pixel;
    const { width, height: screenHeight } = page.viewportSize();
    assert.ok(
      Math.hypot(pixel[0] - width / 2, pixel[1] - screenHeight / 2) > 12,
      "The equipment selection is off centre",
    );
    if (!touch) {
      await page.mouse.move(...pixel);
      await waitFor(page, (t) => t.hover?.kind === "person", null, 5000);
    }
    await pressAt(pixel);
    const radio = page.getByRole("dialog", {
      name: "Conversation with the crew",
    });
    await radio.waitFor({ state: "visible", timeout: 8000 });
    assert.equal(await radio.locator("strong").innerText(), post.role);
    assert.equal(await radio.locator("small").innerText(), band.title);
    assert.match(
      await radio.getByRole("log").innerText(),
      /What would you like to know/,
    );
    await waitFor(
      page,
      (t, index) =>
        t.cuttingCrew?.some((a) => a.index === index && a.talking && a.idle),
      workerIndex,
    );
    const opened = await telemetry(page);
    const paused = worker(opened);
    assert.equal(
      (opened.events["crew:addressed"] ?? 0) -
        (before.events["crew:addressed"] ?? 0),
      1,
    );
    assert.equal(opened.events["control:used"], before.events["control:used"]);
    assert.deepEqual(floorAccess(opened), accessBefore);
    assert.deepEqual(paused.position, initial.position);
    mark(
      "The cutter intercepted the off-centre selection of the band knife Stop control.",
    );

    const question = "Where do the panels go next?";
    const response = page.waitForResponse(
      (reply) =>
        new URL(reply.url()).pathname === "/api/crew/talk" &&
        reply.request().method() === "POST",
    );
    await radio.getByRole("textbox").fill(question);
    await press(radio.getByRole("button", { name: "Send", exact: true }));
    const reply = await response;
    assert.equal(reply.status(), 200);
    assert.deepEqual(reply.request().postDataJSON(), {
      contact: { floor: floor.id, job: "crew", index: workerIndex },
      question,
    });
    await radio.getByText(/fusing.*numbering/i).waitFor();
    await waitFor(
      page,
      (t, [key, phase]) => {
        const machine = t.cutting?.[key]?.state;
        return machine?.running && (machine.phase - phase + 1) % 1 > 0.045;
      },
      [bandKey, opened.cutting[bandKey].state.phase],
    );
    const during = await telemetry(page);
    assert.equal(worker(during).phase, paused.phase);
    assert.deepEqual(floorAccess(during), accessBefore);
    assert.deepEqual(await grants(), assignedFloors);
    await shot("conversation");
    mark(
      "The cutter explained both panel routes while the assigned work cycle paused.",
    );

    await press(radio.getByRole("button", { name: "End conversation" }));
    await radio.waitFor({ state: "hidden" });
    await waitFor(
      page,
      (t, [index, phase]) => {
        const actor = t.cuttingCrew?.find((item) => item.index === index);
        return (
          actor &&
          !actor.talking &&
          !actor.idle &&
          (actor.phase - phase + 1) % 1 > 0.035
        );
      },
      [workerIndex, paused.phase],
    );
    const resumed = await telemetry(page);
    assert.deepEqual(worker(resumed).position, initial.position);
    assert.equal(resumed.events["control:used"], before.events["control:used"]);
    assert.deepEqual(floorAccess(resumed), accessBefore);
    assert.deepEqual(await grants(), assignedFloors);
    report.access = {
      before: accessBefore,
      during: floorAccess(during),
      after: floorAccess(resumed),
      grantedFloors: assignedFloors.length,
    };
    assert.ok(resumed.cutting[bandKey].state.running);
    report.worker = {
      role: post.role,
      station: band.title,
      before: initial,
      paused,
      resumed: worker(resumed),
    };
    mark(
      "The same worker returned to the same assignment and advanced its work cycle.",
    );
    mark(
      "The conversation preserved the card taps, floor access and pass grants.",
    );

    await walk(5.7, 7.05);
    await walk(band.stand.x, band.stand.z);
    await select(target);
    await waitFor(
      page,
      (t, key) => t.cutting?.[key]?.state.running === false,
      bandKey,
    );
    mark(
      "From a clear approach, the same physical Stop control stopped the band knife.",
    );
  },
  { touch },
);
