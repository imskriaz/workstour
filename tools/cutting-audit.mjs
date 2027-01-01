import assert from "node:assert/strict";
import { resolve } from "node:path";
import { STOREY_HEIGHT } from "../core/world.js";
import { readerFace } from "../core/door-reader.js";
import { adaptRender } from "../core/quality.js";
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
const boardOnly = process.argv.includes("--board-only");
const interiorOnly = boardOnly || process.argv.includes("--interior");
const name = `cutting${touch ? "-touch" : ""}${boardOnly ? "-board-only" : interiorOnly ? "-interior" : ""}`;
const site = siteOf("knit-composite");
const [spreading, cutting, fusing] = ["C8F20", "C8F21", "C8F22"].map((code) =>
  site.floors.find((floor) => floor.code === code),
);
const building = site.building(cutting.division);
const level = (floor) => floor.level * STOREY_HEIGHT;
const local = (floor, x, y, z) => [
  building.x + x,
  level(floor) + y,
  building.z + z,
];
const count = (state, event) => state.events[event] ?? 0;

await audit(
  name,
  async ({ page, mark, report }) => {
    report.consoleErrors = [];
    report.floorResponses = [];
    page.on("console", (message) => {
      if (message.type() === "error") report.consoleErrors.push(message.text());
    });
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (path.startsWith("/api/floors/"))
        report.floorResponses.push({ path, status: response.status() });
    });
    const aim = await juteCamera(page, touch);
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const hit = ([x, y]) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const select = async (point) => {
      await aim(...point, 0.065);
      await hit(await screenPoint(page, ...point));
    };
    const dragAcross = async ([x, y]) => {
      if (touch) {
        const client = await page.context().newCDPSession(page);
        const finger = (type, touchPoints) =>
          client.send("Input.dispatchTouchEvent", { type, touchPoints });
        try {
          await finger("touchStart", [{ x, y, id: 1 }]);
          await finger("touchMove", [{ x: x + 40, y, id: 1 }]);
          await finger("touchMove", [{ x, y, id: 1 }]);
          await finger("touchEnd", []);
        } finally {
          await client.detach();
        }
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 40, y, { steps: 4 });
        await page.mouse.move(x, y, { steps: 4 });
        await page.mouse.up();
      }
    };
    report.frames = [];
    const shot = async (suffix) => {
      const file = `${name}-${suffix}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const stopped = () => waitFor(page, (t) => t.walkingSpeed < 0.07);
    const walk = async (floor, x, z, tolerance = 0.45) => {
      const point = local(floor, x, 0.04, z);
      await select(point);
      await waitFor(
        page,
        (t, [x, y, z, tolerance]) =>
          Math.abs(t.position[1] - y) < 0.1 &&
          Math.hypot(t.position[0] - x, t.position[2] - z) < tolerance &&
          t.walkingSpeed < 0.07,
        [...point, tolerance],
      ).catch((error) => {
        throw Error(`Did not reach ${floor.code} local (${x}, ${z})`, {
          cause: error,
        });
      });
    };
    const hold = async (key, test, data) => {
      await page.keyboard.down(key);
      try {
        await waitFor(page, test, data, 20000);
      } finally {
        await page.keyboard.up(key);
      }
      await stopped();
    };
    const reader = async (floor) => {
      const before = await telemetry(page);
      await select(local(floor, ...readerFace()));
      await waitFor(
        page,
        (t, [id, code, taps]) =>
          t.card.taps === taps + 1 &&
          t.card.last === "granted" &&
          !t.card.busy &&
          t.doorOpen > 0.95 &&
          t.sector === id &&
          t.floorGuard?.log.some((item) => item.floor === code && item.granted),
        [floor.id, floor.code, before.card.taps],
      ).catch(async (error) => {
        const { card, doorOpen, sector } = await telemetry(page);
        throw Error(
          `Reader at ${floor.code} did not open the door (card: ${card.last}, taps: ${card.taps}, aperture: ${doorOpen}, active floor: ${sector})`,
          { cause: error },
        );
      });
      const state = await telemetry(page);
      await aim(
        state.position[0],
        level(floor) + state.eyeHeight,
        building.z + 10,
      );
      await hold(
        "ArrowUp",
        (t, [id, z]) => t.floor === id && t.position[2] < z,
        [floor.id, building.z + 10.8],
      );
      await walk(floor, 0, 9.8);
      const arrived = await telemetry(page);
      assert.equal(arrived.sector, floor.id);
      assert.ok(Math.abs(arrived.position[1] - level(floor)) < 0.02);
    };
    const exit = async (floor) => {
      await walk(floor, 0, 10.8);
      if ((await telemetry(page)).doorOpen < 0.95) {
        await waitFor(page, (t) => t.doorOpen < 0.01);
        await select(local(floor, 0, 1.8, 12.895));
        await waitFor(page, (t) => t.doorOpen > 0.95);
      }
      await walk(floor, 0, 16);
      assert.equal((await telemetry(page)).floor, null);
    };
    const stairs = async (from, to) => {
      assert.equal(Math.abs(to.level - from.level), 1);
      const rising = to.level > from.level;
      const [start, end] = rising ? [-19.3, -4.6] : [-4.6, -19.3];
      await walk(from, start, 16);
      await walk(from, start, 21.4, 0.22);
      const foot = await telemetry(page);
      await aim(
        building.x + end,
        foot.position[1] + foot.eyeHeight,
        foot.position[2],
      );
      await hold(
        "ArrowUp",
        (t, [x, y, rising]) =>
          (rising ? t.position[0] > x - 0.17 : t.position[0] < x + 0.17) &&
          Math.abs(t.position[1] - y) < 0.05,
        [building.x + end, level(to), rising],
      );
      await walk(to, end, 16);
      await walk(to, 0, 16);
      assert.equal((await telemetry(page)).floor, null);
      report.stairs.push(`${from.code} → ${to.code}`);
    };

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
    const arrive = async () => {
      const start = interiorOnly ? cutting : spreading;
      await page.goto(`${origin}/?campus=${site.slug}&floor=${start.code}`);
      await logOutFromLanding(page, { touch });
      await press(page.locator("#open-signin"));
      await page.locator("#username").fill("visitor");
      await page.locator("#password").fill("loom-pass");
      await press(page.locator("#enter"));
      await enterPark(page, { touch });
      await waitFor(page, (t) => t.campus === "knit-composite" && t.calls > 0);
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
    };
    await arrive();
    report.render = {
      setting: render.quality,
      ...(await page.evaluate(() => ({
        threads: navigator.hardwareConcurrency,
        memory: navigator.deviceMemory,
      }))),
    };
    report.render.tier = adaptRender(render, report.render).tier;
    assert.equal(report.render.tier, touch ? "low" : "high");
    report.stairs = [];

    if (!interiorOnly) {
      await reader(spreading);
      assert.equal((await telemetry(page)).cutting, null);
      await shot("spreading");
      await exit(spreading);
      await stairs(spreading, cutting);
    }
    await reader(cutting);
    await waitFor(page, (t) => Object.keys(t.cutting ?? {}).length === 14);
    const detail = await page.request.get(`${origin}/api/floors/${cutting.id}`);
    assert.equal(detail.status(), 200);
    const { fitOut } = await detail.json();
    assert.equal(fitOut.stations.length, 14);
    assert.equal(fitOut.crew.length, 8);
    assert.deepEqual(
      fitOut.handoffs.map((link) => link.from ?? link.to),
      ["spreading", "fusing", "numbering-stickering"],
    );
    const stations = new Map(
      fitOut.stations.map((station) => [station.key, station]),
    );
    const { cutting: active } = await telemetry(page);
    for (const [key, station] of stations) {
      assert.equal(active[key].id, station.id);
      assert.ok(
        Object.keys(active[key].controls).length,
        `${key} has physical controls`,
      );
      for (const point of Object.values(active[key].controls))
        assert.ok(point[1] > level(cutting) && point[1] < level(fusing), key);
    }
    mark(
      interiorOnly
        ? "The upper cutting floor loaded 14 physical stations."
        : "The upper cutting floor loaded 14 physical stations; the spreading floor retained its own teaching scene.",
    );

    const state = async (key) => (await telemetry(page)).cutting[key].state;
    const activate = async (key, action) => {
      const before = await telemetry(page);
      const point = before.cutting[key].controls[action];
      assert.ok(point, `${key} is missing ${action}`);
      await select(point);
      await waitFor(
        page,
        (t, n) => (t.events["control:used"] ?? 0) === n + 1,
        count(before, "control:used"),
        10000,
      ).catch((error) => {
        throw Error(`Could not select ${key}/${action}`, { cause: error });
      });
      return state(key);
    };
    const cross = fitOut.aisle.front + 0.42;
    const leaveFront = async (key) => {
      const { stand } = stations.get(key);
      await walk(cutting, stand.x, cross);
      await walk(cutting, 0, cross);
    };
    const front = async (key) => {
      const { stand } = stations.get(key);
      await walk(cutting, 0, cross);
      await walk(cutting, stand.x, cross);
      await walk(cutting, stand.x, stand.z, 0.27);
    };
    const rear = async (key) => {
      const { service } = stations.get(key);
      await walk(cutting, 0, 1.43);
      await walk(cutting, service.x, service.z, 0.27);
    };

    if (!boardOnly) {
      const cnc = "vector-ix";
      const band = "band-knife";
      await front(cnc);
      const head = local(
        cutting,
        stations.get(cnc).x,
        1.12,
        stations.get(cnc).z,
      );
      const beforePan = await telemetry(page);
      for (const [frame, offset] of [
        ["running", 0],
        ["running-held", 0],
        ["running-pan", 0.18],
      ]) {
        await aim(...head, offset);
        await shot(`cnc-${frame}`);
        await page.waitForTimeout(380);
      }
      const afterPan = await telemetry(page);
      assert.deepEqual(afterPan.position, beforePan.position);
      assert.equal(
        count(afterPan, "control:used"),
        count(beforePan, "control:used"),
      );
      assert.notEqual(
        afterPan.cutting[cnc].state.phase,
        beforePan.cutting[cnc].state.phase,
      );
      const stopControl = afterPan.cutting[cnc].controls.stop;
      await aim(...stopControl, 0.065);
      await dragAcross(await screenPoint(page, ...stopControl));
      await page.waitForTimeout(240);
      const afterDrag = await telemetry(page);
      assert.equal(
        count(afterDrag, "control:used"),
        count(afterPan, "control:used"),
      );
      assert.equal(
        count(afterDrag, "ground:chosen"),
        count(afterPan, "ground:chosen"),
      );
      assert.deepEqual(afterDrag.position, afterPan.position);
      assert.equal(afterDrag.cutting[cnc].state.running, true);
      assert.equal((await activate(cnc, "stop")).running, false);
      await activate(cnc, "record-0");
      await shot("cutting-report");
      await leaveFront(cnc);
      await rear(cnc);
      assert.match((await activate(cnc, "guard")).feedback, /interlock/i);
      assert.equal((await state(cnc)).open, false);
      for (const [action, field, value] of [
        ["isolate", "isolated", true],
        ["lock", "locked", true],
        ["release", "stored", false],
        ["verify", "verified", true],
        ["guard", "open", true],
      ])
        assert.equal((await activate(cnc, action))[field], value, action);
      await shot("cnc-open-guard");
      await activate(cnc, "inspect");
      await shot("cnc-isolated-inspection");
      assert.equal((await state(band)).running, true);
      mark(
        "The CNC demonstrated motion, refused an unsafe opening and opened after isolation and verification. The band knife continued to run.",
      );

      if (!interiorOnly) {
        await walk(cutting, 0, 1.43);
        await exit(cutting);
        await stairs(cutting, fusing);
        await reader(fusing);
        assert.equal((await telemetry(page)).cutting, null);
        await shot("fusing");
        await exit(fusing);
        await stairs(fusing, cutting);
        await reader(cutting);
        await rear(cnc);
      }
      const restored = await state(cnc);
      assert.equal(restored.open, true);
      assert.equal(restored.isolated, true);
      assert.equal(restored.locked, true);
      assert.equal(restored.verified, true);
      assert.equal(restored.running, false);
      assert.equal((await state(band)).open, false);
      for (const [action, field] of [
        ["guard", "open"],
        ["lock", "locked"],
        ["isolate", "isolated"],
      ])
        assert.equal((await activate(cnc, action))[field], false, action);
      await walk(cutting, 0, 1.43);
      await front(cnc);
      assert.equal((await activate(cnc, "start")).running, false);
      assert.match((await state(cnc)).feedback, /reset/i);
      await activate(cnc, "reset");
      assert.equal((await activate(cnc, "start")).running, true);
      await leaveFront(cnc);

      await front("die-press");
      const die = await activate("die-press", "demo");
      assert.match(die.feedback, /supervised/i);
      await shot("supervised-die-press");
      await waitFor(
        page,
        (t, before) => {
          const state = t.cutting?.["die-press"].state;
          return state?.count === before + 1 && !state.running;
        },
        die.count,
      );
      mark(
        interiorOnly
          ? "The CNC required a reset and restarted. One supervised die-press demonstration completed."
          : "The CNC state persisted across the fusing visit, required a reset and restarted. One supervised die-press demonstration completed.",
      );
      await leaveFront("die-press");
    }

    const { board } = fitOut;
    const boardLane = 7.5;
    await walk(cutting, 0, boardLane);
    await walk(cutting, board.stand.x, boardLane);
    await walk(cutting, board.stand.x, board.stand.z, 0.27);
    const boardFace = local(cutting, board.x, 1.62, board.z - 0.14);
    const beforeBoard = await telemetry(page);
    await select(boardFace);
    await waitFor(
      page,
      (t, n) => t.events["control:used"] === n + 1,
      count(beforeBoard, "control:used"),
    );
    // This reading frame can open wider than the normal walking view.
    await page.waitForTimeout(700);
    const viewport = page.viewportSize();
    const corners = [];
    for (const dx of [-board.width / 2, board.width / 2])
      for (const dy of [-1.05, 1.05]) {
        corners.push(
          await screenPoint(
            page,
            boardFace[0] + dx,
            boardFace[1] + dy,
            boardFace[2],
          ),
        );
      }
    const bounds = {
      left: Math.min(...corners.map(([x]) => x)),
      right: Math.max(...corners.map(([x]) => x)),
      top: Math.min(...corners.map(([, y]) => y)),
      bottom: Math.max(...corners.map(([, y]) => y)),
    };
    assert.ok(
      bounds.left >= 12 &&
        bounds.right <= viewport.width - 12 &&
        bounds.top >= 12 &&
        bounds.bottom <= viewport.height - 12,
      "The process board should stay inside the framed viewport",
    );
    const hud = await page
      .locator(
        "#radar:visible, #together-bar:visible, #open-minimap:visible, #move-stick:visible",
      )
      .evaluateAll((elements) =>
        elements.map((e) => {
          const { left, right, top, bottom } = e.getBoundingClientRect();
          return { id: e.id, left, right, top, bottom };
        }),
      );
    report.boardFraming = { viewport, bounds, hud };
    const gap = 4;
    for (const rect of hud)
      assert.ok(
        bounds.right + gap <= rect.left ||
          bounds.left >= rect.right + gap ||
          bounds.bottom + gap <= rect.top ||
          bounds.top >= rect.bottom + gap,
        `The process board overlaps #${rect.id}`,
      );
    await shot("board-overview");
    for (const sheet of [
      "floor-plan",
      "automatic",
      "manual",
      "trimming",
      "records",
      "handoffs",
    ]) {
      // The park suppresses a second press during the double-click window.
      await page.waitForTimeout(460);
      const before = await telemetry(page);
      await hit(await screenPoint(page, ...boardFace));
      await waitFor(
        page,
        (t, n) => t.events["control:used"] === n + 1,
        count(before, "control:used"),
      );
      await shot(`board-${sheet}`);
    }
    if (interiorOnly) {
      mark(
        "The process board traced automatic cutting, manual alternatives, records and both handoffs.",
      );
      return;
    }
    await page.keyboard.press("Escape");
    await waitFor(page, (t) => Math.abs(t.fieldOfView - 66) < 0.05);
    await walk(cutting, board.stand.x, boardLane);
    await walk(cutting, 0, boardLane);
    await exit(cutting);
    await stairs(cutting, spreading);
    await reader(spreading);
    assert.equal((await telemetry(page)).cutting, null);
    assert.equal(report.stairs.length, 4);
    mark(
      "The process board traced automatic cutting, manual alternatives, records and both handoffs. The visitor walked both directions between the three levels and ended on spreading.",
    );
  },
  { touch },
);
