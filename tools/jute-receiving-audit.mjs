import assert from "node:assert/strict";
import { resolve } from "node:path";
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
import { PUBLIC_CAMPUSES, FLOORS, divisionOf } from "../shared/campus.js";
import {
  gradeSheet,
  gradingBenches,
  gradingControls,
  meterButtons,
  meterStand,
  probeMarks,
} from "../shared/jute-grading.js";
import { juteCamera } from "./jute-camera.mjs";
import { kindOf } from "../core/machine-kinds.js";
import { readerFace } from "../core/door-reader.js";

const touch = process.argv.includes("--finger");
const name = "jute-receiving" + (touch ? "-touch" : "");
const campus = PUBLIC_CAMPUSES.find((site) => site.slug === "jute-mill");
const floor = FLOORS[campus.floors[0] - 1];
const building = divisionOf(floor.id);

await audit(
  name,
  async ({ page, mark, report }) => {
    const viewport = page.viewportSize();
    const lookAt = await juteCamera(page, touch);
    const press = (x, y) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const button = (id) =>
      touch ? page.locator(id).tap() : page.locator(id).click();
    const closeUp = (t) => t.fieldOfView < 24;
    const frame = (suffix) =>
      page.screenshot({
        path: resolve(results, name + "-" + suffix + ".jpg"),
        quality: 85,
      });
    const aim = (x, y, z) => lookAt(x, y, z, 0.14);
    async function select(x, y, z, framed = false) {
      if (!framed) await aim(x, y, z);
      const [sx, sy] = await screenPoint(page, x, y, z);
      await press(sx, sy);
    }
    const expectEntry = async (expected) => {
      try {
        await waitFor(page, (t, s) => t.firstStation === s, expected, 7000);
      } catch (error) {
        const t = await telemetry(page);
        throw Error(
          "Expected “" +
            expected +
            "”, saw “" +
            t.firstStation +
            "” at " +
            JSON.stringify(t.position) +
            " pointing at " +
            JSON.stringify(t.hover),
          { cause: error },
        );
      }
    };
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
    await page.goto(origin + "/?campus=jute-mill&floor=" + floor.code);
    await logOutFromLanding(page);
    await button("#open-signin");
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await button("#enter");
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.position.length === 3, null, 45000);
    mark("Signed in with the visitor pass on the Jute mill campus.");
    await page.locator("#go-to-door").waitFor();
    await button("#go-to-door");
    await waitFor(
      page,
      (t) => t.events["door:arrived"] === 1 && t.floor === null,
    );
    mark(
      "Used the visitor atlas and arrived outside the assigned receiving door.",
    );
    await press(viewport.width / 2 + 8, viewport.height / 2 + 4);
    await waitFor(
      page,
      (t) => t.card.taps === 1 && t.card.last === "granted",
      null,
      20000,
    );
    await waitFor(page, (t) => t.doorOpen > 0.95 && !t.card.busy);
    await select(building.x, 0.038, building.z + 10);
    await waitFor(page, (t, id) => t.sector === id && t.floor === id, floor.id);
    const bench = gradingBenches[0];
    const x = building.x + bench.x,
      z = building.z + bench.z;
    async function walkTo(gx, gy, gz) {
      await select(gx, gy, gz);
      await waitFor(
        page,
        (t, point) =>
          Math.hypot(t.position[0] - point[0], t.position[2] - point[1]) <
            0.52 && t.walkingSpeed < 0.07,
        [gx, gz],
        18000,
      );
    }
    // Walk through the unobstructed aisle before turning into the work bay.
    async function approachTable() {
      await walkTo(building.x, 0.037, z + 2.25);
      await walkTo(x + 0.55, 0.037, z + 2.25);
    }
    await approachTable();
    mark(
      "Tapped the reader, entered the room and walked to the working face of the grading table.",
    );
    const beforePan = (await telemetry(page)).events["control:used"];
    await aim(x, 1.17, z);
    assert.equal((await telemetry(page)).events["control:used"], beforePan);
    await frame("room");
    const envelope = kindOf("jute-moisture").envelope;
    const { rail, probe } = gradingControls;
    const mx = x + meterStand.x,
      my = meterStand.base + envelope.length * 0.5,
      mz = z + meterStand.z + envelope.height / 2 + 0.0006;
    const meter = (button) =>
      select(
        mx + (meterButtons[button].u - 0.5) * envelope.width,
        my - 0.25 * envelope.length,
        mz + 0.0034,
        true,
      );
    const railControl = (control) =>
      select(x + rail[control], rail.y, z + rail.z);
    await railControl("view");
    await waitFor(page, closeUp);
    await page.waitForTimeout(450);
    await meter("test");
    await expectEntry("Battery check · needle in test range");
    await meter("read");
    await expectEntry("Select a probe point first");
    await railControl("compare");
    await expectEntry("Purchase sample compared with this lot");
    for (const [i, px] of probeMarks.entries()) {
      await select(x + px, probe.y, z + probe.z);
      await expectEntry("Probe " + "ABC"[i] + " in bale · press white");
      await waitFor(page, closeUp);
      // Wait for the lens to settle before projecting the small physical control.
      await page.waitForTimeout(500);
      await meter("read");
      await expectEntry(
        "Point " + "ABC"[i] + " · " + bench.readings[i] + "% regain",
      );
      if (i === 0) {
        await frame("dial");
        await page.waitForTimeout(250);
        await frame("dial-still");
      }
    }
    mark(
      "Compared the purchase sample, checked the battery and read three independent probe placements.",
    );
    await select(
      x + gradeSheet.x,
      gradeSheet.y - gradeSheet.h * 0.38,
      z + gradeSheet.z,
    );
    await expectEntry("Recorded for stack grading");
    await page.waitForTimeout(600);
    await frame("record");
    await railControl("inspect");
    await expectEntry("Electrode unplugged · rear cover accessible");
    await waitFor(page, closeUp);
    await page.waitForTimeout(500);
    await select(mx, my - 0.3 * envelope.length, mz, true);
    await expectEntry("Battery compartment open · 9 V cell");
    await frame("cell");
    // Close the cover as a new press after inspecting the cell.
    await page.waitForTimeout(450);
    await select(mx, my - 0.3 * envelope.length, mz, true);
    await expectEntry("Battery cover closed");
    await railControl("inspect");
    await expectEntry("Meter connected · select a probe point");
    mark(
      "Filed the moisture entry, isolated the probe, inspected the 9 V cell, closed the cover and reconnected.",
    );
    const before = (await telemetry(page)).position;
    await page.keyboard.down("ArrowDown");
    try {
      await waitFor(
        page,
        (t, [x, , z]) =>
          Math.hypot(t.position[0] - x, t.position[2] - z) > 0.25,
        before,
      );
    } finally {
      await page.keyboard.up("ArrowDown");
    }
    await frame("retreat");
    await walkTo(building.x, 0.038, building.z + 10.8);
    await waitFor(page, (t) => t.doorOpen < 0.02);
    await select(building.x, 1.8, building.z + 12.9);
    await waitFor(page, (t) => t.doorOpen > 0.95);
    await select(building.x, 0.024, building.z + 16.5);
    await waitFor(page, (t) => t.floor === null, null, 12000);
    await select(building.x + 13.2, 0.024, building.z + 16.5);
    await waitFor(page, (t) => t.sector === null, null, 22000);
    await walkTo(building.x, 0.024, building.z + 16.5);
    const [readerX, readerY, readerZ] = readerFace({ jute: true });
    await select(building.x + readerX, readerY, building.z + readerZ);
    await waitFor(
      page,
      (t, id) =>
        t.card.taps === 2 &&
        !t.card.busy &&
        t.doorOpen > 0.95 &&
        t.sector === id,
      floor.id,
      22000,
    );
    await select(building.x, 0.038, building.z + 10.8);
    await waitFor(page, (t, id) => t.floor === id, floor.id);
    // Clear the doorway before aiming another floor selection. The first
    // arrival event fires while the avatar can still be crossing the threshold.
    await aim(building.x, 1.61, z + 2.25);
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(page, (t, at) => t.position[2] < at + 0.18, z + 2.25);
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    await waitFor(page, (t) => t.walkingSpeed < 0.07);
    await walkTo(x + 0.55, 0.037, z + 2.25);
    await select(x + gradeSheet.x, gradeSheet.y, z + gradeSheet.z);
    await waitFor(page, closeUp);
    await page.waitForTimeout(500);
    await frame("record-reloaded");
    await select(
      x + gradeSheet.x,
      gradeSheet.y - gradeSheet.h * 0.38,
      z + gradeSheet.z,
      true,
    );
    await expectEntry("Recorded for stack grading");
    mark(
      "Walked out by the physical exit and re-entered after unloading. The filed moisture readings were retained.",
    );
    const final = await telemetry(page);
    report.floor = floor.address;
    report.device = touch ? "Pixel 7 emulation, auto → low" : "desktop, high";
    report.position = final.position;
    report.station = final.firstStation;
    report.secondStation = final.secondStation;
    assert.equal(final.secondStation, "Select a probe point");
  },
  { touch },
);
