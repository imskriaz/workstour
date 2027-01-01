import assert from "node:assert/strict";
import { resolve } from "node:path";
import { adaptRender } from "../core/quality.js";
import { siteOf } from "../shared/site.js";
import { READER } from "../core/door-reader.js";
import { readerFace } from "../core/door-reader.js";
import { juteCamera as aimWithPointer } from "./jute-camera.mjs";
import {
  audit,
  logOutFromLanding,
  origin,
  results,
  screenPoint,
  telemetry,
  pressCarMap,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "office-cart-touch" : "office-cart";
const quality = touch ? "auto" : "high";
const press = (locator) => (touch ? locator.tap() : locator.click());
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

function cartPoint(cart, x, y, z) {
  const sin = Math.sin(cart.heading),
    cos = Math.cos(cart.heading);
  return [cart.x + x * cos + z * sin, cart.y + y, cart.z - x * sin + z * cos];
}

async function watchCart(page) {
  return page.evaluateHandle(() => {
    const canvas = document.querySelector("#world canvas");
    const phases = new Set();
    let maxHeight = 0;
    const sample = () => {
      const { shuttle } = JSON.parse(canvas.dataset.telemetry);
      phases.add(shuttle.phase);
      maxHeight = Math.max(maxHeight, Math.abs(shuttle.y));
    };
    const observer = new MutationObserver(sample);
    observer.observe(canvas, { attributeFilter: ["data-telemetry"] });
    sample();
    return {
      stop() {
        observer.disconnect();
        return { phases: [...phases], maxHeight };
      },
    };
  });
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const site = siteOf("visitor-centre"),
      [, floor] = site.floors;
    const building = site.building(floor.division);
    const gate = site.carts.pickupPoint(0),
      office = site.carts.pickupPoint(building.id);
    const aim = await aimWithPointer(page, touch);
    const consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    report.consoleErrors = consoleErrors;
    report.frames = [];
    report.trips = [];
    if (touch)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
      });
    let render;
    await page.route("**/api/config", async (route) => {
      const response = await route.fetch();
      const config = await response.json();
      render = { ...config.render, quality };
      await route.fulfill({ response, json: { ...config, render } });
    });

    const shot = async (label) => {
      const file = `${name}-${label}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const enterCampus = async (username, password) => {
      await page.goto(`${origin}/?campus=${site.slug}`);
      await logOutFromLanding(page, { touch });
      await press(page.locator("#open-signin"));
      await page.locator("#username").fill(username);
      await page.locator("#password").fill(password);
      await press(page.locator("#enter"));
      await enterPark(page, { touch });
      await waitFor(
        page,
        (t, slug) => t.campus === slug && t.calls > 0,
        site.slug,
      );
      assert.equal((await telemetry(page)).floor, null);
    };
    const clickPoint = async (point) =>
      hit(page, ...(await screenPoint(page, ...point)));
    const selectPoint = async (point) => {
      await aim(...point, 0.065);
      await clickPoint(point);
    };
    const walk = async (x, z, tolerance = 0.6) => {
      await selectPoint([x, 0, z]);
      await waitFor(
        page,
        (t, [x, z, tolerance]) =>
          t.position[1] === 0 &&
          t.walkingSpeed < 0.04 &&
          Math.hypot(t.position[0] - x, t.position[2] - z) < tolerance,
        [x, z, tolerance],
      ).catch((error) => {
        throw Error(
          `Did not walk to (${x.toFixed(2)}, ${z.toFixed(2)}) at ground level`,
          { cause: error },
        );
      });
    };
    const board = async (stop) => {
      await waitFor(
        page,
        (t, id) => t.shuttle.phase === "parked" && t.shuttle.stop === id,
        stop.id,
      );
      const { shuttle } = await telemetry(page);
      assert.equal(shuttle.y, 0);
      await selectPoint(cartPoint(shuttle, -0.596, 0.78, 0.1));
      await waitFor(page, (t) => t.shuttle.riding && t.fieldOfView < 53);
    };
    const consoleKey = (key) => pressCarMap(page, key, { touch });
    const moveWithKey = async (key, test, arg) => {
      await page.keyboard.down(key);
      try {
        await waitFor(page, test, arg, 8000);
      } finally {
        await page.keyboard.up(key);
      }
    };
    const checkTrip = async (key, stop, destination) => {
      const watch = await watchCart(page);
      try {
        await consoleKey(key);
        if (key === "floor/0") {
          await waitFor(page, (t) => t.shuttle.keys.includes("confirm/yes"));
          await consoleKey("confirm/yes");
        }
        await waitFor(
          page,
          (t, id) =>
            t.shuttle.riding &&
            t.shuttle.phase === "road" &&
            t.shuttle.destination === id,
          destination,
        );
        await waitFor(
          page,
          (t, [id, label]) =>
            t.shuttle.stop === id &&
            t.shuttle.phase === "parked" &&
            t.shuttle.status.includes(label),
          [stop.id, destination ? `${floor.code} curb` : stop.short],
          // The gate-to-office traffic loop takes about two simulated minutes.
          300000,
        );
        await waitFor(page, (t) => !t.shuttle.riding);
        const end = await telemetry(page);
        const evidence = await watch.evaluate((tracker) => tracker.stop());
        assert.deepEqual(evidence.phases, ["parked", "road"]);
        assert.equal(evidence.maxHeight, 0);
        assert.equal(end.position[1], 0);
        assert.equal(end.floor, null);
        assert.equal(end.sector, null);
        assert.equal(end.shuttle.floor, null);
        assert.ok(
          Math.hypot(end.shuttle.x - stop.bayX, end.shuttle.z - stop.bayZ) <
            0.1,
        );
        assert.ok(
          Math.hypot(
            end.position[0] - stop.curbX,
            end.position[2] - stop.curbZ,
          ) < 1.2,
        );
        report.trips.push({
          ...evidence,
          curb: stop.code,
          cart: [end.shuttle.x, end.shuttle.z],
          visitor: end.position,
        });
      } finally {
        await watch.dispose();
      }
    };

    // Every public campus normally offers a free sample floor. Remove this
    // grant from the real sign-in response to exercise a restricted pass here.
    const restrictedPass = async (route) => {
      const response = await route.fetch();
      const pass = await response.json();
      if (Array.isArray(pass.grants))
        pass.grants = pass.grants.filter((id) => id !== floor.id);
      await route.fulfill({ response, json: pass });
    };
    await page.route("**/api/login", restrictedPass);
    await page.route("**/api/session", restrictedPass);
    await enterCampus("weaver", "shuttle-pass");
    const device = await page.evaluate(() => ({
      threads: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
    }));
    report.render = {
      setting: quality,
      tier: adaptRender(render, device).tier,
      device,
    };
    assert.equal(report.render.tier, touch ? "low" : "high");
    const requestOffice = `dept/${building.id}`,
      requestFloor = `floor/${floor.id}`;
    await walk(gate.curbX, gate.curbZ);
    await board(gate);
    const before = await telemetry(page);
    // One press sets the car off to the building; the floor off the pass is
    // then refused.
    await consoleKey(requestOffice);
    await waitFor(page, (t, key) => t.shuttle.keys.includes(key), requestFloor);
    await consoleKey(requestFloor);
    await waitFor(
      page,
      (t, count) => t.events["control:used"] > count,
      before.events["control:used"] + 1,
    );
    const refused = await telemetry(page);
    assert.equal(refused.shuttle.riding, true);
    assert.equal(refused.shuttle.target, building.id);
    assert.notEqual(refused.shuttle.destination, floor.id);
    await shot("pass-refused");
    mark(
      `The car's map refused ${floor.code} on a restricted pass, and the car went on to the building's door.`,
    );

    await page.unroute("**/api/login", restrictedPass);
    await page.unroute("**/api/session", restrictedPass);
    await enterCampus("visitor", "loom-pass");
    await walk(gate.curbX, gate.curbZ);
    await board(gate);
    await checkTrip(requestOffice, office, floor.id);
    assert.equal((await telemetry(page)).card.taps, 0);
    await aim(building.x, 3, building.z + building.shell.hallHalfDepth);
    await shot("office-curb");
    mark(
      `The cart used the public road berth for ${floor.code}, and the visitor stepped out at the curb without a card scan or lift phase.`,
    );

    const front = building.z + building.shell.hallHalfDepth;
    await walk(building.x + 1.25, front + 0.8);
    await waitFor(
      page,
      (t, id) => t.floorGuard?.visible && t.floorGuard.floor === id,
      floor.id,
    );
    const [readerX, readerY, readerZ] = readerFace();
    await selectPoint([building.x + readerX, readerY, building.z + readerZ]);
    await waitFor(
      page,
      (t, code) =>
        t.card.last === "granted" &&
        !t.card.busy &&
        t.events["door:opened"] === 1 &&
        t.floorGuard?.log.some(
          (entry) => entry.floor === code && entry.granted,
        ),
      floor.code,
    );
    await aim(building.x, READER.mount, front - 4);
    await moveWithKey(
      "ArrowUp",
      (t, [id, front]) =>
        t.floor === id &&
        t.sector === id &&
        t.position[1] === 0 &&
        t.position[2] < front - 0.45,
      [floor.id, front],
    );
    await moveWithKey(
      "ArrowDown",
      (t, front) =>
        t.floor === null &&
        t.events["floor:left"] === 1 &&
        t.position[1] === 0 &&
        t.position[2] > front + 0.75,
      front,
    );
    mark(
      `The visitor used the guarded ${floor.code} reader and crossed the entrance in both directions with the arrow keys after the cart road trip.`,
    );

    await walk(office.curbX, office.curbZ);
    await board(office);
    await checkTrip("floor/0", gate, null);
    await shot("gate-curb");
    assert.deepEqual(consoleErrors, []);
    mark(
      "The visitor reboarded at the office curb and returned at road level to the gate curb.",
    );
  },
  { touch },
);
