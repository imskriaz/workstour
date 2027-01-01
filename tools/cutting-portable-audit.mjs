import assert from "node:assert/strict";
import { resolve } from "node:path";
import { stationCode } from "../core/codes.js";
import { adaptRender } from "../core/quality.js";
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { readerFace } from "../core/door-reader.js";
import register from "../docs/campus-register/08-knit-composite.json" with { type: "json" };
import { siteOf } from "../shared/site.js";
import { checkSharpener } from "./cutting-sharpener-check.mjs";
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
const sharpener = process.argv.includes("--sharpener");
const name = `cutting-${sharpener ? "sharpener" : "portable"}${touch ? "-touch" : ""}`;
const site = siteOf("knit-composite");
const floor = WORLD.floorAtSection("knit-composite/cutting");
const building = site.building(floor.division);
const height = floor.level * STOREY_HEIGHT;
const world = (x, y, z) => [building.x + x, height + y, building.z + z];
const count = (state, event) => state.events[event] ?? 0;
const code = (station) => stationCode(floor.code, station.id);
const stations = floor.fitOut.stations;
const tools = stations.filter(({ support }) => support);
const tables = stations.filter(({ variant }) => variant === "cutting-table");
const captions = {
  start: "Start",
  demo: "Request supervised demo",
  lay: "Align lay / clear panels",
  stop: "Stop",
  isolate: "Disconnect / restore",
  lock: "Fit / remove lock",
  release: "Release energy",
  verify: "Verify isolation",
  guard: "Open / close guard",
  inspect: "Read the exposed assemblies",
  "record-0": "Read Knife change log",
  reset: "Reset",
};
const feedback = {
  clear: "Panels cleared for handoff",
  ready: "Lay aligned",
  noLay: "Align a lay on the cutting table first",
  running: "Supervised demonstration running",
  tableHeld: "Stop the cutting tools before moving the lay",
  peerHeld: /\bfinish\b.*\bother\b.*\bdemo\b/i,
  stoppedLay: /\bfinish\b.*\bdemo\b.*\blay\b/i,
  openPeer: /\bclose\b.*\bother\b.*\bguard\b/i,
  openLay: /\bclose\b.*\bguards?\b.*\blay\b/i,
  complete: "Demonstration complete",
};

await audit(
  name,
  async ({ page, mark, report }) => {
    const aim = await juteCamera(page, touch);
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const pressAt = ([x, y]) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const targetPixel = async (point, offset) => {
      await aim(...point, offset);
      return screenPoint(page, ...point);
    };
    const toolCounts = ({ cutting }) =>
      Object.fromEntries(
        tools.map(({ key }) => [key, cutting[key].state.count]),
      );
    const tableLays = ({ cutting }) =>
      Object.fromEntries(
        tables.map(({ key }) => [key, cutting[key].state.layReady]),
      );
    report.walks = [];
    report.tools = [];
    report.frames = [];
    const shot = async (suffix) => {
      const file = `${name}-${suffix}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const walk = async (x, z) => {
      const point = world(x, 0.04, z);
      const before = await telemetry(page);
      const leg = { target: [x, z] };
      report.walks.push(leg);
      leg.pixel = await targetPixel(point, 0.065);
      await pressAt(leg.pixel);
      try {
        await waitFor(
          page,
          (t, [x, y, z, chosen]) =>
            (t.events["ground:chosen"] ?? 0) > chosen &&
            Math.abs(t.position[1] - y) < 0.1 &&
            Math.hypot(t.position[0] - x, t.position[2] - z) < 0.3 &&
            t.walkingSpeed < 0.07,
          [...point, count(before, "ground:chosen")],
          15000,
        );
      } catch (error) {
        throw Error(`Did not walk to ${floor.code} local (${x}, ${z})`, {
          cause: error,
        });
      } finally {
        const { position } = await telemetry(page);
        leg.arrived = [position[0] - building.x, position[2] - building.z];
      }
    };
    const activate = async (record, station, action, expected, projected) => {
      const before = await telemetry(page);
      const label = `${code(station)} · ${captions[action]}`;
      const current = before.cutting[station.key];
      const point = current.controls[action];
      assert.ok(point, `${label} has a visible control`);
      const pixel = projected ?? (await targetPixel(point, 0.11));
      const { width, height } = page.viewportSize();
      assert.ok(Math.hypot(pixel[0] - width / 2, pixel[1] - height / 2) > 12);
      const selection = { label, pixel, expected: String(expected) };
      record.actions.push(selection);
      try {
        if (!touch) {
          await page.mouse.move(...pixel);
          await waitFor(
            page,
            (t, label) =>
              t.hover?.kind === "control" && t.hover.prompt === label,
            label,
            4000,
          );
        }
        await pressAt(pixel);
        await waitFor(
          page,
          (t, [key, expected, match, used]) => {
            const actual = t.cutting?.[key].state.feedback;
            return (
              (t.events["control:used"] ?? 0) === used + 1 &&
              (match ? new RegExp(...match).test(actual) : actual === expected)
            );
          },
          [
            station.key,
            selection.expected,
            expected instanceof RegExp
              ? [expected.source, expected.flags]
              : null,
            count(before, "control:used"),
          ],
          8000,
        );
      } catch (error) {
        throw Error(`${label} did not show ${selection.expected}`, {
          cause: error,
        });
      }
      const after = await telemetry(page);
      selection.feedback = after.cutting[station.key].state.feedback;
      return after;
    };
    const exerciseRecovery = async (
      record,
      tool,
      peer,
      table,
      expectedCounts,
      readyLays,
    ) => {
      const selectTool = (action, message) =>
        activate(record, tool, action, message);
      await selectTool("demo", feedback.running);
      await waitFor(
        page,
        (t, key) => t.cutting[key].state.phase >= 0.4,
        tool.key,
      );
      record.phaseBeforeStop = (await telemetry(page)).cutting[
        tool.key
      ].state.phase;
      const stopped = await selectTool("stop", /\bstopped\b/i);
      assert.equal(stopped.cutting[tool.key].state.running, false);
      assert.deepEqual(toolCounts(stopped), expectedCounts);
      record.phaseAfterStop = stopped.cutting[tool.key].state.phase;

      const interruptedPeer = await activate(
        record,
        peer,
        "demo",
        feedback.peerHeld,
      );
      assert.equal(interruptedPeer.cutting[peer.key].state.running, false);
      assert.deepEqual(toolCounts(interruptedPeer), expectedCounts);
      const interruptedLay = await activate(
        record,
        table,
        "lay",
        feedback.stoppedLay,
      );
      assert.deepEqual(tableLays(interruptedLay), readyLays);
      mark(
        `${code(tool)} stopped partway through its demo and held the lay for recovery.`,
      );

      for (const [action, message, field, value] of [
        ["isolate", "Sources isolated", "isolated", true],
        ["lock", "Personal lock fitted", "locked", true],
        ["release", "Stored energy relieved", "stored", false],
        ["verify", "Zero energy verified", "verified", true],
        ["guard", "Guard released", "open", true],
      ]) {
        const snapshot = await selectTool(action, message);
        assert.equal(snapshot.cutting[tool.key].state[field], value, action);
      }
      const inspected = await selectTool("inspect", "Guard released");
      assert.equal(inspected.cutting[tool.key].state.open, true);
      await waitFor(page, (t) => t.fieldOfView < 65.8);
      await shot("isolated-assemblies");

      const guardPeer = await activate(record, peer, "demo", feedback.openPeer);
      assert.equal(guardPeer.cutting[tool.key].state.open, true);
      assert.equal(guardPeer.cutting[peer.key].state.running, false);
      assert.deepEqual(toolCounts(guardPeer), expectedCounts);
      const guardLay = await activate(record, table, "lay", feedback.openLay);
      assert.equal(guardLay.cutting[tool.key].state.open, true);
      assert.deepEqual(tableLays(guardLay), readyLays);
      await shot("open-guard-lay-held");
      mark(
        `${code(tool)} opened after verified isolation. Its sibling and the table refused operation with the guard open.`,
      );

      for (const [action, message, field] of [
        ["guard", "Guard secured", "open"],
        ["lock", "Personal lock removed", "locked"],
        ["isolate", "Supplies restored", "isolated"],
      ]) {
        const snapshot = await selectTool(action, message);
        assert.equal(snapshot.cutting[tool.key].state[field], false, action);
      }
      const needsReset = await selectTool("demo", /\breset\b/i);
      assert.equal(needsReset.cutting[tool.key].state.running, false);
      assert.deepEqual(toolCounts(needsReset), expectedCounts);
      const reset = await selectTool("reset", /\bmanual start required\b/i);
      assert.equal(reset.cutting[tool.key].state.resetRequired, false);
      assert.equal(reset.cutting[tool.key].state.running, false);
      assert.deepEqual(toolCounts(reset), expectedCounts);
    };

    const cuttingRegister = register.sections.find(
      ({ id }) => id === "cutting",
    );
    assert.equal(tools.length, 6);
    assert.equal(tables.length, 4);
    assert.deepEqual(
      new Set(tools.map(({ support }) => support)),
      new Set(tables.map(({ key }) => key)),
    );
    for (const title of new Set(tools.map(({ title }) => title))) {
      assert.equal(
        tools.filter((tool) => tool.title === title).length,
        cuttingRegister.machines.find(({ name }) => name === title).count,
        title,
      );
    }

    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    let render;
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      render = { ...config.render, quality: touch ? "auto" : "high" };
      await route.fulfill({ response, json: { ...config, render } });
    });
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
    await pressAt(await targetPixel(world(...readerFace()), 0.065));
    await waitFor(
      page,
      (t, id) =>
        t.card.last === "granted" &&
        t.card.taps > 0 &&
        !t.card.busy &&
        t.sector === id &&
        t.doorOpen > 0.95,
      floor.id,
    );
    const entry = await telemetry(page);
    await aim(entry.position[0], height + entry.eyeHeight, building.z + 10);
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
    await waitFor(
      page,
      (t, expected) =>
        t.cuttingCrew?.length === expected &&
        t.cuttingCrew.every((actor) => actor.ready && actor.activity) &&
        t.walkingSpeed < 0.07,
      floor.fitOut.crew.length,
    );
    report.render = {
      setting: render.quality,
      ...(await page.evaluate(() => ({
        threads: navigator.hardwareConcurrency,
        memory: navigator.deviceMemory,
      }))),
    };
    report.render.tier = adaptRender(render, report.render).tier;
    assert.equal(report.render.tier, touch ? "low" : "high");
    mark(
      `The visitor presented a pass at ${floor.code} and walked in by keyboard.`,
    );

    if (sharpener) {
      await checkSharpener({
        page,
        mark,
        report,
        floor,
        cuttingRegister,
        walk,
        activate,
        pressAt,
        shot,
      });
      return;
    }

    const initial = await telemetry(page);
    const expectedCounts = toolCounts(initial);
    const readyLays = tableLays(initial);
    assert.ok(Object.values(expectedCounts).every((value) => value === 0));
    assert.ok(Object.values(readyLays).every(Boolean));

    // Follow the cutting shift's centre aisle and the corridor behind the
    // fixed cutters. Reach each group of controls from the marked stance.
    const cross = -0.9;
    await walk(0, 9.8);
    await walk(0, cross);
    let previousX = 0;
    for (const table of tables) {
      const { x, z } = table.stand;
      if (previousX < 0 && x > 0) await walk(0, cross);
      await walk(x, cross);
      await walk(x, z);
      const supported = tools.filter(({ support }) => support === table.key);
      for (const [index, tool] of supported.entries()) {
        const record = { tool: code(tool), host: code(table), actions: [] };
        report.tools.push(record);
        const cleared = await activate(record, table, "lay", feedback.clear);
        const emptyLays = { ...readyLays, [table.key]: false };
        assert.deepEqual(tableLays(cleared), emptyLays);

        const refused = await activate(record, tool, "demo", feedback.noLay);
        assert.equal(refused.cutting[tool.key].state.running, false);
        assert.deepEqual(toolCounts(refused), expectedCounts);
        assert.deepEqual(tableLays(refused), emptyLays);

        const ready = await activate(record, table, "lay", feedback.ready);
        assert.deepEqual(tableLays(ready), readyLays);
        if (tool.key === "straight-knife-west")
          await exerciseRecovery(
            record,
            tool,
            supported[1],
            table,
            expectedCounts,
            readyLays,
          );
        // Keep the three controls in one view so aiming does not use up the
        // four-second cycle before the two interlocks can be exercised.
        const peer = index === 0 ? supported[1] : undefined;
        const controls = (await telemetry(page)).cutting;
        const startPoint = controls[tool.key].controls.demo;
        const layPoint = controls[table.key].controls.lay;
        const focus = startPoint.map(
          (value, axis) => (value + layPoint[axis]) / 2,
        );
        await aim(...focus, 0.19);
        const [startPixel, layPixel, peerPixel] = await Promise.all([
          screenPoint(page, ...startPoint),
          screenPoint(page, ...layPoint),
          peer && screenPoint(page, ...controls[peer.key].controls.demo),
        ]);
        const started = await activate(
          record,
          tool,
          "demo",
          feedback.running,
          startPixel,
        );
        assert.equal(started.cutting[tool.key].state.running, true);
        assert.deepEqual(toolCounts(started), expectedCounts);
        assert.ok(
          tools.every(
            ({ key }) =>
              started.cutting[key].state.running === (key === tool.key),
          ),
        );

        if (peer) {
          const denied = await activate(
            record,
            peer,
            "demo",
            feedback.peerHeld,
            peerPixel,
          );
          assert.equal(denied.cutting[tool.key].state.running, true);
          assert.equal(denied.cutting[peer.key].state.running, false);
          assert.deepEqual(toolCounts(denied), expectedCounts);
          assert.deepEqual(tableLays(denied), readyLays);
          mark(
            `${code(peer)} was refused while ${code(tool)} was using the same table.`,
          );
        }

        const held = await activate(
          record,
          table,
          "lay",
          feedback.tableHeld,
          layPixel,
        );
        assert.equal(held.cutting[tool.key].state.running, true);
        assert.deepEqual(tableLays(held), readyLays);
        assert.deepEqual(toolCounts(held), expectedCounts);
        record.phaseAtTableRefusal = held.cutting[tool.key].state.phase;
        if (tool === tools[0]) await shot("table-held");

        expectedCounts[tool.key] += 1;
        await waitFor(
          page,
          (t, [key, expected, completed]) => {
            const state = t.cutting?.[key].state;
            return (
              state?.count === expected &&
              !state.running &&
              state.feedback === completed
            );
          },
          [tool.key, expectedCounts[tool.key], feedback.complete],
          12000,
        );
        const complete = await telemetry(page);
        record.countsAfter = toolCounts(complete);
        assert.deepEqual(record.countsAfter, expectedCounts);
        assert.deepEqual(tableLays(complete), readyLays);
        mark(
          `${code(tool)} completed one demo after ${code(table)} held its lay during the run.`,
        );
      }
      await walk(x, cross);
      previousX = x;
    }
    assert.ok(
      Object.values(toolCounts(await telemetry(page))).every(
        (value) => value === 1,
      ),
    );
    mark(
      "All six cutters refused a demo without a lay and advanced only their own counters.",
    );
  },
  { touch },
);
