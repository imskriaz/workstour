import assert from "node:assert/strict";
import { resolve } from "node:path";
import { objectCode } from "../core/codes.js";
import { lineHallOf } from "../core/line-layout.js";
import { tierFor } from "../core/quality.js";
import { siteOf } from "../shared/site.js";
import { R } from "../shared/traversal.js";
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
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "teaching-doors-touch" : "teaching-doors";
const site = siteOf("visitor-centre");
const floor = site.floors.find(({ code }) => code === "C23F3");
const building = site.building(floor.division);

await audit(
  name,
  async ({ page, report, mark }) => {
    const { roomDoors, groups } = lineHallOf(building, floor);
    const doors = roomDoors.map((door) => ({
      ...door,
      x: building.x + door.x,
      z: building.z + door.z,
    }));
    const store = doors.filter((d) => d.section === "block-store");
    const labs = doors.filter((d) => d.section === "chemistry-lab");
    assert.equal(doors.length, 4);
    for (const section of ["block-store", "chemistry-lab"])
      assert.deepEqual(
        doors
          .filter((d) => d.section === section)
          .map((d) => d.side)
          .sort(),
        [-1, 1],
      );

    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    const quality = touch ? "auto" : "high";
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      config.render.quality = quality;
      await route.fulfill({ response, json: config });
    });
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const { width, height } = page.viewportSize();
    const hit = (x, y) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const aim = await juteCamera(page, touch);
    const walk = async (key, reached, target, timeout = 10000) => {
      await page.keyboard.down(key);
      try {
        await waitFor(page, reached, target, timeout);
      } finally {
        await page.keyboard.up(key);
      }
      await waitFor(page, (t) => t.walkingSpeed < 0.04);
      return telemetry(page);
    };

    report.frames = [];
    report.crossings = [];
    report.simulatedStaffCards = [];
    const shot = async (view) => {
      const file = `${name}-${view}.png`;
      assert.ok(!report.frames.includes(file), `Duplicate frame ${file}`);
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    // Load a fresh floor for each single-room grant. The server still decides
    // admission to the floor and supplies both room requirements.
    const enter = async (grant) => {
      const simulateCard = async (route) => {
        const response = await route.fetch();
        const detail = await response.json();
        if (detail.id === floor.id) {
          for (const { section } of [labs[0], store[0]]) {
            const room = detail.bands.find((b) => b.id === section);
            assert.equal(room.access, "staff-card");
            assert.equal(room.readerEnabled, true);
            assert.equal(room.staffCard, false);
            room.staffCard = section === grant;
          }
          const granted = detail.bands
            .filter((b) => b.staffCard)
            .map((b) => b.id);
          assert.deepEqual(granted, [grant]);
          if (!report.simulatedStaffCards.includes(grant))
            report.simulatedStaffCards.push(grant);
        }
        await route.fulfill({ response, json: detail });
      };
      await page.route("**/api/floors/**", simulateCard);
      await page.goto(`${origin}/?campus=${site.slug}`);
      await logOutFromLanding(page, { touch });
      await press(page.locator("#open-signin"));
      await page.locator("#username").fill("demo");
      await page.locator("#password").fill("demo");
      await press(page.locator("#enter"));
      await waitFor(
        page,
        (t, slug) => t.campus === slug && t.calls > 0,
        site.slug,
      );
      const device = await page.evaluate(() => ({
        threads: navigator.hardwareConcurrency,
        memory: navigator.deviceMemory,
      }));
      report.render = { setting: quality, tier: tierFor(quality, device) };
      assert.equal(report.render.tier, touch ? "low" : "high");
      await press(page.locator("#open-minimap"));
      await chooseFloor(page, floor, { touch });
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
      await hit(width / 2 + 9, height / 2 + 5);
      await waitFor(
        page,
        (t) => t.card.last === "granted" && !t.card.busy && t.doorOpen > 0.95,
      );
      // The reader is on the right jamb. Step into the opening first.
      const gallery = await telemetry(page);
      await aim(gallery.position[0], gallery.eyeHeight, building.z);
      await walk("ArrowLeft", (t, x) => t.position[0] < x + 0.2, building.x);
      const initial = await walk(
        "ArrowUp",
        (t, id) => t.floor === id,
        floor.id,
      );
      assert.equal(initial.floor, floor.id);
      await page.unroute("**/api/floors/**", simulateCard);
      assert.equal(report.simulatedStaffCards.at(-1), grant);
      assert.equal(initial.roomDoors.length, doors.length);
      for (const door of doors) {
        const state = initial.roomDoors.find((d) => same(d, door));
        assert.equal(state.state, "locked");
        assert.equal(state.open, 0);
      }
      mark(
        `The C23F3 floor pass admitted the visitor with a simulated ${grant} card. All four room doors stayed locked.`,
      );
      return initial;
    };
    const same = (a, b) => a.section === b.section && a.side === b.side;
    const alongAisle = async ({ z }, eye) => {
      await aim(building.x, eye, z);
      await page.keyboard.press("KeyR");
      await walk("ArrowUp", (t, z) => t.position[2] < z + 3, z, 90000);
      await page.keyboard.press("KeyR");
      await aim(building.x, eye, z);
      const at = await walk("ArrowUp", (t, z) => t.position[2] < z + 0.2, z);
      assert.ok(Math.abs(at.position[2] - z) < 0.5);
    };
    const select = async (door, inside = false) => {
      const { x, z, side, width } = door;
      // Check the leaf prompt from the normal approach, without recentering.
      const cue = !inside && side > 0;
      const point = cue
        ? [x - side * 0.037, 1.65, z + width / 4]
        : inside
          ? [x + side * 0.037, 1.32, z + width / 4]
          : [x - side * 0.145, 1.32, z + width / 2 + 0.18];
      if (!cue) await aim(...point, 0.09);
      const pixel = await screenPoint(page, ...point);
      assert.ok(Math.abs(pixel[0] - page.viewportSize().width / 2) > 12);
      assert.ok(
        await page.evaluate(
          ([px, py]) => document.elementFromPoint(px, py)?.tagName === "CANVAS",
          pixel,
        ),
        "control is clear of touch overlays",
      );
      if (!touch) {
        await page.mouse.move(...pixel);
        await waitFor(
          page,
          (t, prompt) => t.hover?.prompt.startsWith(prompt),
          inside ? "Exit " : "Present staff card for ",
          5000,
        );
      }
      await hit(...pixel);
    };
    const checkDoors = (initial) => {
      const expected = structuredClone(initial.roomDoors);
      return async (door, state) => {
        await waitFor(
          page,
          (t, { section, side, state }) =>
            t.roomDoors.some(
              (d) =>
                d.section === section && d.side === side && d.state === state,
            ),
          { ...door, state },
          20000,
        );
        const t = await telemetry(page);
        assert.equal(t.floor, floor.id);
        assert.equal(t.events["card:read"], initial.events["card:read"]);
        Object.assign(
          expected.find((d) => same(d, door)),
          {
            state,
            open: state === "open" ? 1 : 0,
          },
        );
        assert.deepEqual(t.roomDoors, expected);
      };
    };

    const refuse = async (door, label, expectDoor) => {
      const { x, z, side } = door;
      await aim(x, 2.1, z);
      await shot(label + "-before-refusal");
      await select(door);
      await expectDoor(door, "denied");
      await aim(x, 2.1, z);
      await shot(label + "-refused");
      // Walk perpendicular to the panel so we hit its centre, not a jamb.
      await aim(x, 1.3, (await telemetry(page)).position[2]);
      const blocked = await walk(
        "ArrowUp",
        (t, { x }) =>
          Math.abs(t.position[0] - x) < 0.5 && t.walkingSpeed < 0.04,
        door,
      );
      assert.ok((x - blocked.position[0]) * side >= R - 0.01);
      assert.ok(Math.abs(blocked.position[2] - z) < door.width / 2 - R);
      assert.equal(blocked.roomDoors.find((d) => same(d, door)).open, 0);
      await shot(label + "-stopped");
      await walk(
        "ArrowDown",
        (t, [x, side]) => (t.position[0] - x) * side < 0.2,
        [building.x, side],
      );
      await shot(label + "-refused-retreat");
      mark(
        `${label} refused the ${touch ? "tap" : "click"} and stopped the visitor outside the closed panel.`,
      );
    };

    const cross = async (door, location, room, expectDoor) => {
      const { x, z, side } = door;
      const capture = (view) => shot(location + "-" + view);
      await aim(x, 2.1, z);
      await capture(room);
      const still = await telemetry(page);
      await page.waitForTimeout(500);
      assert.deepEqual((await telemetry(page)).position, still.position);
      await capture(room + "-held");
      for (const offset of [-0.16, 0.16]) {
        await aim(x, 2.1, z, offset);
        await capture(room + (offset < 0 ? "-left" : "-right"));
      }
      await aim(x, 2.1, z);
      await expectDoor(door, "locked");
      await select(door);
      await capture(room + "-opening");
      await expectDoor(door, "open");
      await aim(x, 2.1, z);
      await capture(room + "-open");
      const inside = await walk(
        "ArrowUp",
        (t, { x, side }) => (t.position[0] - x) * side > 0.75,
        door,
      );
      assert.ok((inside.position[0] - x) * side > 0.75);
      assert.ok(Math.abs(inside.position[2] - z) < door.width / 2 - R);
      await aim(x, 1.3, z);
      await capture(room + "-inside");
      await expectDoor(door, "locked");
      await capture(room + "-locked");
      if (room === "lab" && side < 0) {
        const g = groups.find(
          (g) =>
            g.section === door.section &&
            g.name === "Ultra-pure water purification unit",
        );
        const [unit] = g.items;
        const point = [
          building.x + unit.x,
          g.height * 0.7,
          building.z + unit.z,
        ];
        await aim(...point, 0.12);
        const pixel = await screenPoint(page, ...point);
        await hit(...pixel);
        await waitFor(
          page,
          (t, code) => t.readingObject === code,
          objectCode(floor.code, unit.n),
        );
        await page.waitForTimeout(550);
        await capture("selected-purifier");
        await page.keyboard.press("Escape");
        await waitFor(page, (t) => !t.readingObject && t.fieldOfView > 65.8);
        mark(
          "The water purifier displayed its own equipment code on selection and dismissed on Escape.",
        );
      }
      mark(
        `A simulated ${door.section} staff card opened only the ${location} ${room}. The visitor walked inside and the door relocked.`,
      );
      await select(door, true);
      await expectDoor(door, "open");
      await capture(room + "-release");
      await aim(x, 1.3, z);
      const aisle = await walk(
        "ArrowUp",
        (t, { x, side }) => (t.position[0] - x) * side < -0.85,
        door,
      );
      assert.ok((aisle.position[0] - x) * side < -0.85);
      assert.ok(Math.abs(aisle.position[2] - z) < door.width / 2 - R);
      await aim(x, 1.3, z);
      await expectDoor(door, "locked");
      await capture(room + "-retreat");
      report.crossings.push({
        section: door.section,
        location,
        threshold: [x, z],
        inside: inside.position,
        aisle: aisle.position,
      });
      mark(
        `Selecting Exit inside the ${location} ${room} released the door. The visitor returned to the aisle and the door relocked.`,
      );
    };

    for (const grant of [labs[0].section, store[0].section]) {
      const initial = await enter(grant);
      const expectDoor = checkDoors(initial);
      for (const pair of [store, labs]) {
        await alongAisle(pair[0], initial.eyeHeight);
        const room = pair === store ? "store" : "lab";
        for (const door of pair) {
          const location = door.side < 0 ? "west" : "east";
          if (door.section === grant)
            await cross(door, location, room, expectDoor);
          else await refuse(door, location + "-" + room, expectDoor);
        }
      }
    }
  },
  { touch },
);
