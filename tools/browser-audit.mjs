// Drives the released app using the same keyboard, mouse and server routes as a visitor.
// No test doorway, position setter or credential bypass is added to the application.
import {
  padFinger,
  chooseFloor,
  listedFloors,
  logOutFromLanding,
  mapHome,
  browserPath,
  screenPoint as kitScreenPoint,
  pressCarMap,
  waitFor,
  openMore,
} from "./kit.mjs";
import { chromium, devices } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";
import assert from "node:assert/strict";
import { STATION_ROWS } from "../shared/station-forms.js";
import { DIVISIONS, FLOORS, H } from "../shared/campus.js";
import { cartBay } from "../shared/cart-bay.js";
import { siteOf } from "../shared/site.js";
import { GATEHOUSE } from "../core/world.js";

const { pickupFor, stops: SHUTTLE_STOPS } = siteOf().carts;
const operatorWalk = process.argv.includes("--operators");
const roadWalk = process.argv.includes("--roads");
const pointWalk = process.argv.includes("--point");
const floorPass = process.argv.includes("--floors");
const busWalk = process.argv.includes("--shuttle");
const driverWalk = process.argv.includes("--drive");
const byTouch = process.argv.includes("--finger");
const compactMap = process.argv.includes("--map-layout");
const crewWalk = process.argv.includes("--crew");
const gateWalk = process.argv.includes("--gate");
const hoverWalk = process.argv.includes("--hover");
const origin = process.env.PARK_URL || "http://127.0.0.1:4183",
  parkUrl = origin + "/?campus=park",
  out = resolve(process.env.PARK_AUDIT_OUT || "test-results");
mkdirSync(out, { recursive: true });
const executablePath = browserPath();
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const page = await browser.newPage({
  ...(byTouch ? devices["Pixel 7"] : {}),
  viewport: byTouch
    ? { width: 844, height: 390 }
    : { width: 1152, height: 720 },
  deviceScaleFactor: 1,
});
const errors = [],
  report = {
    browser: browser.version(),
    viewport: byTouch
      ? "844 × 390 CSS pixels, DPR 1"
      : "1152 × 720 CSS pixels, DPR 1",
    steps: [],
    stats: [],
  };
const touchDriver = byTouch ? await page.context().newCDPSession(page) : null;
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const mark = (s) => {
  report.steps.push(s);
  console.log(s);
};
const data = () =>
  page
    .locator("#world canvas")
    .evaluate((el) => JSON.parse(el.dataset.telemetry));
const shot = (n) => page.screenshot({ path: resolve(out, n + ".png") });
const wait = (ms) => page.waitForTimeout(ms);
async function waitForLift(height) {
  await page.waitForFunction(
    (h) => {
      const t = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return Math.abs(t.nearestLift - h) < 0.01 && t.liftDoors > 0.96;
    },
    height,
    { timeout: 30000 },
  );
}
async function signIn(username, password) {
  await page.goto(parkUrl);
  await logOutFromLanding(page, { touch: byTouch });
  // The first page is a landing page; its Sign in button shows the form.
  if (byTouch) await page.locator("#open-signin").tap();
  else await page.locator("#open-signin").click();
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  if (byTouch) await page.locator("#enter").tap();
  else await page.locator("#enter").click();
  await page.waitForFunction(
    () => document.querySelector("#world canvas")?.dataset.telemetry,
    {},
    { timeout: 45000 },
  );
}
async function direction(yaw, pitch = 0) {
  const s = await data(),
    dyaw = Math.atan2(Math.sin(yaw - s.heading), Math.cos(yaw - s.heading));
  const gain = byTouch
    ? Math.min(
        0.009,
        Math.max(
          0.004,
          Math.PI /
            Math.min(page.viewportSize().width, page.viewportSize().height),
        ),
      )
    : 0.004;
  const dx = -dyaw / gain,
    dy = (s.pitch - pitch) / (byTouch ? gain * 0.82 : 0.0033);
  if (Math.abs(dx) + Math.abs(dy) < 1.5) return;
  // Use look-only drags, never a zero-length left click on a door or control.
  const chunks = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 240),
  );
  for (let i = 0; i < chunks; i++) {
    if (byTouch) {
      const send = (type, x, y) =>
        touchDriver.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            x === undefined
              ? []
              : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 0.8 }],
        });
      await send("touchStart", 410, 170);
      if (Math.abs(dx / chunks) + Math.abs(dy / chunks) < 7)
        await send("touchMove", 422, 170);
      await send("touchMove", 410 + dx / chunks, 170 + dy / chunks);
      await send("touchEnd");
      continue;
    }
    await page.mouse.move(560, 350);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(560 + dx / chunks, 350 + dy / chunks, { steps: 3 });
    await page.mouse.up({ button: "right" });
  }
  await page.waitForFunction(
    ({ yaw, pitch }) => {
      const t = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return (
        Math.abs(
          Math.atan2(Math.sin(t.heading - yaw), Math.cos(t.heading - yaw)),
        ) < 0.009 && Math.abs(t.pitch - pitch) < 0.009
      );
    },
    { yaw, pitch },
    { timeout: 6000 },
  );
}
async function facePoint(x, y, z) {
  const a = await data(),
    [px, py, pz] = a.position;
  await direction(
    Math.atan2(-(x - px), -(z - pz)),
    Math.atan2(y - py - (a.eyeHeight ?? 1.61), Math.hypot(x - px, z - pz)),
  );
}
// Pass a function to derive the point from the same reading as the camera.
// On a moving cart, two separate readings put the click where the console was.
// Where a point of the park falls on the screen.
const screenPoint = (x, y, z) => kitScreenPoint(page, x, y, z);
async function pointInWorld(x, y, z, double = false) {
  const [sx, sy] = await screenPoint(x, y, z);
  if (byTouch) {
    await page.touchscreen.tap(sx, sy);
    if (double) await page.touchscreen.tap(sx, sy);
  } else if (double) await page.mouse.dblclick(sx, sy);
  else await page.mouse.click(sx, sy);
}
// Sample game-speed telemetry so a slow renderer does not look like a slow walk.
async function groundTrip(x, y, z, { twice = false, run = false } = {}) {
  const tracker = await page.evaluateHandle(() => {
    const canvas = document.querySelector("#world canvas");
    const start = JSON.parse(canvas.dataset.telemetry).position[1];
    const stats = { peak: 0, heightChange: 0 };
    const observer = new MutationObserver(() => {
      const { walkingSpeed, position } = JSON.parse(canvas.dataset.telemetry);
      stats.peak = Math.max(stats.peak, walkingSpeed);
      stats.heightChange = Math.max(
        stats.heightChange,
        Math.abs(position[1] - start),
      );
    });
    observer.observe(canvas, {
      attributes: true,
      attributeFilter: ["data-telemetry"],
    });
    return { stats, stop: () => observer.disconnect() };
  });
  try {
    await pointInWorld(x, y, z, twice);
    await waitFor(
      page,
      (t, [x, y, z]) =>
        Math.hypot(t.position[0] - x, t.position[2] - z) < 0.65 &&
        Math.abs(t.position[1] - y) < 0.12 &&
        t.walkingSpeed < 0.03,
      [x, y, z],
      30000,
    );
    const { peak, heightChange } = await tracker.evaluate((t) => t.stats);
    assert.ok(
      run ? peak > 2.9 : peak > 1.1 && peak <= 1.56,
      `Unexpected peak speed ${peak} m/s`,
    );
    assert.ok(heightChange < 0.12, `Changed level by ${heightChange} m`);
    report.stats.push({
      destination: [x, y, z],
      peakMetresPerSecond: peak,
      heightChange,
    });
  } finally {
    await tracker.evaluate((t) => t.stop());
    await tracker.dispose();
  }
}
async function shuttleVisit() {
  const gate = SHUTTLE_STOPS[0];
  const division = DIVISIONS[byTouch ? 0 : 1];
  const floor = division.first + 1;
  const name = (driverWalk ? "drive" : "shuttle") + (byTouch ? "-touch" : "");
  const press = (selector) =>
    byTouch ? page.locator(selector).tap() : page.locator(selector).click();
  await signIn(
    byTouch ? "weaver" : "visitor",
    byTouch ? "shuttle-pass" : "loom-pass",
  );
  await direction(-1.15, -0.18);
  // Clear ground between the reception canopy and the gate cart stop, nearer
  // that stop than any roadside pickup.
  await pointInWorld(-84.2, 0.01, 96.2);
  await page.waitForFunction(
    () => {
      const [x, , z] = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      ).position;
      return Math.hypot(x + 84.2, z - 96.2) < 0.42;
    },
    null,
    { timeout: 18000 },
  );
  await press("#open-minimap");
  await openMore(page, { touch: byTouch });
  await press("#call-cart");
  assert.match(
    await page.locator("#cart-state").innerText(),
    /Ready to board.*South gate/i,
  );
  await press("#closemap");

  function cartPoint(cart, heading, x, y, z) {
    return [
      cart.x + x * Math.cos(heading) + z * Math.sin(heading),
      cart.y + y,
      cart.z - x * Math.sin(heading) + z * Math.cos(heading),
    ];
  }
  async function board(heading, evidence) {
    const { shuttle: cart } = await data();
    const sign = cartPoint(cart, heading, -0.596, 0.78, 0.1);
    await facePoint(sign[0], sign[1] + 0.07, sign[2]);
    if (evidence) await shot(evidence);
    await pointInWorld(...sign);
    await page.waitForFunction(
      () => {
        const t = JSON.parse(
          document.querySelector("#world canvas").dataset.telemetry,
        );
        return t.shuttle.riding && t.fieldOfView < 53;
      },
      null,
      { timeout: 12000 },
    );
    // The view is still closing in on the screen: aim once it has settled.
    for (let last = 0, now; ; last = now) {
      now = (await data()).fieldOfView;
      if (Math.abs(now - last) < 0.02) break;
      await wait(200);
    }
  }
  // What the car's own map holds, and the driving controls beside the park.
  const mapKey = (key) => pressCarMap(page, key, { touch: byTouch });
  const controlKey = async (key) => {
    await press(`[data-cart="${key}"]`);
    await wait(240);
  };
  await board(gate.heading, name + "-cart");
  await shot(name + "-dashboard");
  // One press on the building sets the car off; its floors open beside it.
  await mapKey("dept/" + division.id);
  await wait(200);
  await shot(name + "-floors");
  if (byTouch) {
    await mapKey("floor/3");
    await wait(430);
    const { shuttle: cart } = await data();
    assert.notEqual(cart.destination, 3);
    assert.equal(cart.target, division.id);
    assert.equal(cart.riding, true);
    await shot(name + "-locked");
    mark(
      "A direct tap on C0F3 was refused on the car's map, and the car kept to the floor on the pass.",
    );
  }
  await mapKey("floor/" + floor);
  await page.waitForFunction(
    (id) => {
      const { shuttle: cart } = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return cart.riding && cart.destination === id;
    },
    floor,
    { timeout: 5500 },
  );
  mark(
    `Selected F0${floor} at the framed physical console by ${byTouch ? "touch" : "mouse"}.`,
  );
  if (driverWalk) {
    await press("#drive-cart");
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .shuttle.control === "manual",
    );
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .shuttle.speed < 0.04,
    );
    const stopped = (await data()).shuttle;
    // By finger the pad drives; by mouse the buttons beside the park do.
    const finger = byTouch && (await padFinger(page));
    const drive = (key, dx, dy) =>
      byTouch ? finger.to(dx, dy) : controlKey(key);
    const brake = () => (byTouch ? finger.lift() : controlKey("pedal/brake"));
    await drive("pedal/forward", 0, -30);
    await wait(1050);
    await brake();
    await wait(950);
    const driven = (await data()).shuttle;
    assert.ok(
      Math.hypot(driven.x - stopped.x, driven.z - stopped.z) > 0.3,
      "Manual forward failed to move the cart",
    );
    assert.ok(driven.speed < 0.045, "Service brake failed to stop");
    await shot(name + "-manual");
    if (!byTouch) await controlKey("steer/right");
    await drive("pedal/reverse", 24, 24);
    await wait(520);
    await brake();
    await wait(900);
    const steered = (await data()).shuttle;
    assert.ok(
      Math.abs(steered.heading - driven.heading) > 0.012,
      "The steerable wheels did not turn the reversing cart",
    );
    if (!byTouch) await controlKey("steer/straight");
    // Speed range: by its own button, and by number key.
    assert.equal((await data()).shuttle.range, 2, "Driving starts in range 2");
    // By finger, how far the pad is pushed picks the range.
    const pick = async (range, far) => {
      if (!byTouch) return controlKey("range/" + range);
      await finger.to(0, far);
      await wait(120);
      await finger.lift();
    };
    await pick(3, 60);
    assert.equal(
      (await data()).shuttle.range,
      3,
      "The button did not select the road range",
    );
    await pick(1, 14);
    assert.equal(
      (await data()).shuttle.range,
      1,
      "The button did not select the yard range",
    );
    await shot(name + "-range");
    if (!byTouch) {
      await page.keyboard.press("Digit3");
      await wait(240);
      assert.equal(
        (await data()).shuttle.range,
        3,
        "Key 3 did not select the road range",
      );
      await page.keyboard.press("Digit2");
      await wait(240);
    } else await pick(2, 30);
    assert.equal((await data()).shuttle.range, 2);
    if (!byTouch) {
      // The manoeuvre above can leave the nose at the kerb, where the cart
      // rightly refuses to go forward. Reverse is always the way it came.
      await page.keyboard.down("ArrowDown");
      await wait(750);
      await page.keyboard.up("ArrowDown");
      await wait(450);
      const keyed = (await data()).shuttle;
      assert.ok(
        Math.hypot(keyed.x - steered.x, keyed.z - steered.z) > 0.22,
        "ArrowDown did not drive the manual cart",
      );
    }
    await press("#drive-cart");
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .shuttle.control === "auto",
      null,
      { timeout: 15000 },
    );
    assert.equal((await data()).shuttle.destination, floor);
    mark(
      "Took the wheel during a trip, drove, braked, steered in reverse and resumed automatic service to the original floor.",
    );
  }
  await page.waitForFunction(
    () => {
      const { shuttle: cart } = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return (
        cart.riding && cart.phase === "rideUp" && cart.y > 0.6 && cart.y < 4.8
      );
    },
    null,
    { timeout: 150000 },
  );
  await shot(name + "-lift-up");
  await page.waitForFunction(
    (id) => {
      const { shuttle: cart } = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return !cart.riding && cart.floor === id;
    },
    floor,
    { timeout: 35000 },
  );
  const landing = await data();
  assert.ok(Math.abs(landing.shuttle.y - H) < 0.001);
  assert.equal(landing.position[1], H);
  assert.match(landing.location, /landing 2/);
  assert.ok(
    Math.abs(landing.position[0] - division.x - cartBay.x + 1.36) < 0.65,
  );
  assert.ok(
    Math.abs(landing.position[2] - division.z - cartBay.landingZ) < 1.05,
  );
  await shot(name + "-arrival");
  mark(
    `The freight lift carried the cart up to F0${floor}. The visitor stepped out onto its second-storey landing.`,
  );

  if (!byTouch) {
    await page.keyboard.down("ArrowUp");
    await wait(570);
    await page.keyboard.up("ArrowUp");
    await wait(350);
    const after = await data();
    assert.equal(after.position[1], H);
    assert.ok(after.position[2] < landing.position[2] - 0.3);
    mark(
      "ArrowUp moved the visitor along the upper landing at the same height.",
    );
  }
  await board(0, name + "-upper-boarding");
  await mapKey("floor/0");
  await page.waitForFunction(
    () => {
      const { shuttle: cart } = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return (
        cart.riding && cart.phase === "rideDown" && cart.y > 0.6 && cart.y < 4.8
      );
    },
    null,
    { timeout: 35000 },
  );
  await shot(name + "-lift-down");
  await page.waitForFunction(
    () => {
      const { shuttle: cart } = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return !cart.riding && cart.stop === 0;
    },
    null,
    { timeout: 150000 },
  );
  const returned = await data();
  assert.equal(returned.position[1], 0);
  assert.ok(
    Math.hypot(
      returned.position[0] - gate.curbX,
      returned.position[2] - gate.curbZ,
    ) < 1.2,
  );
  await shot(name + "-return");
  mark(
    "Reboarded on the upper landing, descended through the same lift and stepped out at the South gate curb.",
  );
}
async function checkMapLayout() {
  const press = (locator) => (byTouch ? locator.tap() : locator.click());
  await signIn("visitor", "loom-pass");
  const [x, y, z] = (await data()).position;
  const pickup = pickupFor({ x, y, z }, []);
  await press(page.locator("#open-minimap"));
  for (const [width, height] of [
    [320, 700],
    [360, 640],
    [390, 844],
    [480, 320],
    [550, 390],
    [551, 390],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    for (const place of ["home", "floor", "key"]) {
      if (place === "home") await mapHome(page, { touch: byTouch });
      else if (place === "floor")
        await chooseFloor(page, FLOORS[9], { touch: byTouch });
      else await press(page.locator("#map-key-open"));
      const outside = await page.evaluate((place) => {
        const atlas = document.querySelector("#atlas");
        const shown = [
          "#closemap",
          "#map-key-open",
          "#atlas .map-index",
          "#atlas .map-mode",
          "#atlas .map-zoom-controls",
          ...(place === "key" ? ["#map-key"] : []),
        ].map((selector) => [
          selector,
          document.querySelector(selector).getBoundingClientRect(),
        ]);
        const search = atlas
            .querySelector(".map-search")
            .getBoundingClientRect(),
          panel = atlas.querySelector(".map-index").getBoundingClientRect(),
          content = atlas.querySelector("[data-map-content]");
        const apart = (a, b) =>
          a.right <= b.left ||
          b.right <= a.left ||
          a.bottom <= b.top ||
          b.bottom <= a.top;
        return [
          ...(Math.abs(panel.right - search.right) > 0.5 ||
          Math.abs(panel.top - search.top) > 0.5
            ? ["the search is not in the panel's own line"]
            : []),
          ...(content.scrollWidth > content.clientWidth + 1
            ? ["panel content overflows horizontally"]
            : []),
          ...shown
            .filter(
              ([, r]) =>
                r.width === 0 ||
                r.left < -0.5 ||
                r.right > innerWidth + 0.5 ||
                r.top < -0.5 ||
                r.bottom > innerHeight + 0.5,
            )
            .map(([selector]) => selector + " is off the screen"),
          // The key lies over the map and may cover the panel on a phone.
          ...shown.flatMap(([a, first], i) =>
            shown
              .slice(i + 1)
              .filter(
                ([b, second]) => b !== "#map-key" && !apart(first, second),
              )
              .map(([b]) => `${a} is over ${b}`),
          ),
          ...(atlas.scrollWidth > atlas.clientWidth + 1 ||
          atlas.scrollHeight > atlas.clientHeight + 1
            ? ["the map scrolls"]
            : []),
        ];
      }, place);
      assert.deepEqual(outside, [], `${width}x${height} / ${place}`);
      if (place === "key") await press(page.locator("#map-key-open"));
    }
    if (width === 360) {
      await mapHome(page, { touch: byTouch });
      await shot("compact-map-phone");
    }
  }
  await chooseFloor(page, FLOORS[9], { touch: byTouch });
  await mapHome(page, { touch: byTouch });
  await openMore(page, { touch: byTouch });
  await press(page.getByRole("button", { name: "Call the cart", exact: true }));
  await page.waitForFunction((id) => {
    const { shuttle: cart } = JSON.parse(
      document.querySelector("#world canvas").dataset.telemetry,
    );
    return cart.target === id && cart.destination === null;
  }, pickup.stop);
  assert.match(
    await page.locator("#cart-state").innerText(),
    /Coming to roadside pickup/i,
  );
  await shot("compact-map-dispatch");
  mark(
    "Call the cart dispatched to the roadside pickup nearest the visitor while C0F10 was selected. Search and panel edges matched at every tested width. The controls stayed clear and the map key fit the screen.",
  );
}
async function walk(x, z, timeout = 60000, openLift) {
  const deadline = Date.now() + timeout;
  const remaining = () => Math.max(1, deadline - Date.now());
  const initialY = (await data()).position[1];
  try {
    while (Date.now() < deadline) {
      const {
          position: [px, , pz],
          liftDoors,
        } = await data(),
        dx = x - px,
        dz = z - pz,
        distance = Math.hypot(dx, dz);
      if (distance < 0.4) return;
      if (openLift && liftDoors < 0.96) await openLift();
      await direction(Math.atan2(-dx, -dz), 0);
      const sprint = distance > 7;
      // The simulation clock can lag wall time. Walk until telemetry crosses
      // a line just before the waypoint, then measure again after braking.
      const progress = sprint ? 4.5 : distance - 0.26;
      // R switches running on, and again off.
      if (sprint) await page.keyboard.press("KeyR");
      await page.keyboard.down("ArrowUp");
      try {
        await waitFor(
          page,
          (t, { px, pz, ux, uz, progress }) =>
            (t.position[0] - px) * ux + (t.position[2] - pz) * uz >= progress,
          { px, pz, ux: dx / distance, uz: dz / distance, progress },
          Math.min(remaining(), 6500),
        );
      } catch (error) {
        if (error.name !== "TimeoutError") throw error;
        // A window focus change clears movement. Release and press the
        // keys again from the last measured position.
        await page.bringToFront();
      } finally {
        await page.keyboard.up("ArrowUp");
        if (sprint) await page.keyboard.press("KeyR");
      }
      await waitFor(page, (t) => t.walkingSpeed < 0.03, null, remaining());
    }
  } catch (error) {
    if (error.name !== "TimeoutError") throw error;
  }
  const { position, nearestLift, liftDoors } = await data();
  if (Math.hypot(x - position[0], z - position[2]) < 0.4) return;
  throw Error(
    `Walk to ${x},${z} stalled at ${position} from storey ${initialY} (lift: ${nearestLift}, aperture: ${liftDoors})`,
  );
}
async function boardLift(x, z, floorY, call) {
  await use(...call);
  await waitForLift(floorY);
  await walk(x, z, 60000, async () => {
    await use(...call);
    await waitForLift(floorY);
  });
}
async function use(x, y, z) {
  const {
    position: [px, py, pz],
    eyeHeight,
  } = await data();
  await direction(
    Math.atan2(px - x, pz - z) + 0.075,
    Math.atan2(y - py - eyeHeight, Math.hypot(x - px, z - pz)),
  );
  await pointInWorld(x, y, z);
  await wait(720);
  // A door or a lift floor is reached through its card reader: let the visitor
  // walk to it and the tap end, and close the dialog a refusal opens.
  for (let i = 0; i < 80 && (await data()).card?.busy; i++) await wait(150);
  const refusal = page.locator("#access-dialog[open] #access-close");
  if (await refusal.count()) await (byTouch ? refusal.tap() : refusal.click());
}
async function navigateMap(id) {
  await page.keyboard.press("m");
  await chooseFloor(page, FLOORS[id - 1], { touch: byTouch });
  const waypoint = page.getByRole("button", { name: "Show the way" });
  assert.equal(await waypoint.isEnabled(), true);
  await waypoint.click();
}
async function stat(where) {
  await wait(950);
  const sample = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let last;
        const frames = [];
        function sampleFrame(t) {
          if (last !== undefined) frames.push(t - last);
          last = t;
          if (frames.length < 150) requestAnimationFrame(sampleFrame);
          else {
            frames.sort((a, b) => a - b);
            resolve({
              p50ms: frames[75],
              p95ms: frames[142],
              frames: frames.length,
            });
          }
        }
        requestAnimationFrame(sampleFrame);
      }),
  );
  const s = await data();
  report.stats.push({ where, ...s, ...sample });
  console.log(
    where,
    JSON.stringify({ calls: s.calls, triangles: s.triangles, ...sample }),
  );
}
async function sweep() {
  const res = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      minify: true,
      lib: {
        entry: resolve("tools/sector-probe.js"),
        formats: ["iife"],
        name: "SectorProbe",
      },
    },
  });
  const js = (Array.isArray(res) ? res[0] : res).output.find(
    (a) => a.type === "chunk",
  ).code;
  await page.route("**/__audit__", (r) =>
    r.fulfill({
      contentType: "text/html; charset=utf-8",
      body: '<html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head><body><canvas width="640" height="400"></canvas><script src="/__probe.js"></script></body></html>',
    }),
  );
  await page.route("**/__probe.js", (r) =>
    r.fulfill({ contentType: "text/javascript; charset=utf-8", body: js }),
  );
  await page.goto(origin + "/__audit__");
  const { photos, controls, ...summary } = await page.evaluate(() =>
    SectorProbe.sweep(),
  );
  // Every floor in the park loads and unloads; the park's 64 template floors
  // are photographed and checked station by station.
  assert.equal(summary.count, FLOORS.length);
  assert.equal(summary.detailed, 64);
  assert.equal(summary.stationChecks, STATION_ROWS.flat().length);
  assert.equal(
    summary.floorGuards,
    64,
    "no floor places its security guard inside: he stands at its door",
  );
  assert.equal(photos.length, 64);
  assert.equal(controls.length, 2);
  report.sweep = summary;
  const esc = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  const directory = resolve(out, "floor-images");
  mkdirSync(directory, { recursive: true });
  const cards = photos.map(({ floor, title, station, image }) => {
    writeFileSync(
      resolve(directory, floor + ".jpg"),
      Buffer.from(image.split(",")[1], "base64"),
    );
    return (
      '<figure><a href="floor-images/' +
      floor +
      '.jpg"><img loading="lazy" src="floor-images/' +
      floor +
      '.jpg" alt="' +
      esc(station) +
      '"></a><figcaption><b>' +
      floor +
      " · " +
      esc(title) +
      "</b><br>" +
      esc(station) +
      "</figcaption></figure>"
    );
  });
  for (const { floor, image } of controls)
    writeFileSync(
      resolve(out, floor + "-control.jpg"),
      Buffer.from(image.split(",")[1], "base64"),
    );
  writeFileSync(
    resolve(out, "floor-atlas.html"),
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Works Tour · floor inspection</title><style>body{max-width:92rem;margin:2rem auto;background:#f5f3eb;color:#233938;font:1rem/1.5 system-ui;padding:0 2vw}h1{letter-spacing:-.03em}main{display:grid;gap:1.4rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr))}figure{margin:0}img{width:100%;height:auto;display:block}figcaption{padding:.45rem 0}</style><h1>Floor inspection photographs</h1><p>Rendered views of the first listed station on each of the 64 production floors. Individual controls can be inspected at <a href="C0F34-control.jpg">C0F34 lockstitch</a> and <a href="C0F43-control.jpg">C0F43 washer-extractor</a>.</p><main>' +
      cards.join("") +
      "</main></html>",
  );
  mark(
    `Rendered, unloaded and checked ${report.sweep.count} authorized interior sectors`,
  );
}
async function walkReferencePanels() {
  await signIn("visitor", "loom-pass");
  const along = async (points) => {
    for (const [x, z] of points) await walk(x, z, 60000);
  };
  const projectedKey = async (face, u, v, zOffset = 0) => {
    const [x, y, z, w, h] = face;
    await pointInWorld(x + (u - 0.5) * w, y + (0.5 - v) * h, z + zOffset);
    await wait(260);
  };
  await navigateMap(34);
  await along([
    [-90, 87], // keep to the building side: the south lane now carries trucks
    [-60, 87],
    [-60, 32.4],
    [-30, 32.4],
    [-30, 16],
  ]);
  await use(-30, 1.8, 13.13);
  await along([
    [-30, 10.5],
    [-37, 10.5],
    [-37, 8.12],
  ]);
  assert.equal((await data()).floor, 34);
  const sewing = [-36.982, 1.404, 5.985, 0.24, 0.093];
  await use(sewing[0] + 0.055, sewing[1], sewing[2]);
  assert.ok((await data()).fieldOfView < 30, "CP-18 fascia did not frame");
  await projectedKey(sewing, 0.105, 0.31);
  assert.match((await data()).firstStation, /reverse stitch/);
  await projectedKey(sewing, 0.435, 0.72);
  await projectedKey(sewing, 0.69, 0.72);
  assert.match((await data()).firstStation, /B 4/);
  await projectedKey(sewing, 0.29, 0.72);
  await shot("08-lockstitch-panel");
  mark(
    "Followed the route from the gate to C0F34, focused its physical CP-18, selected reverse feed and changed the B segment",
  );
  await page.keyboard.press("Escape");
  await wait(400);
  await along([
    [-37, 10.4],
    [-30, 10.4],
    [-30, 11.25],
  ]);
  await use(-30, 1.8, 12.89);
  await along([
    [-30, 16],
    [-30, 32.4],
    [-90, 32.4],
    [-90, 16.7],
    [-79, 16.7],
  ]);
  await boardLift(-79, 20.8, 0, [-76.97, 1.56, 18.98]);
  const u = 0.05 + 2 * 0.3 + 0.12,
    v = 0.27 + 0.085;
  await use(-79 - (u - 0.5) * 2.48, 1.62 + (0.5 - v) * 1.95, 22.63);
  await waitForLift(10.8);
  assert.ok(
    Math.abs((await data()).position[1] - 10.8) < 0.1,
    "Laundry lift failed",
  );
  await along([
    [-79, 16],
    [-90, 16],
  ]);
  await use(-90, 12.6, 13.13);
  await along([
    [-90, 9.7],
    [-90, 4.15],
    [-81.3, 4.15],
  ]);
  assert.equal((await data()).floor, 43);
  const washer = [-81.3, 10.8 + 2.37 * 0.87, 1.786, 0.71, 0.217];
  await use(washer[0] + 0.035, washer[1], washer[2]);
  assert.ok(
    (await data()).fieldOfView < 30,
    "Compass Pro fascia did not frame",
  );
  await projectedKey(washer, 0.41, 0.726);
  assert.equal((await data()).secondStation, "Wash program 6");
  await shot("09-washer-selection");
  const dial = async () => {
    await projectedKey(washer, 0.807, 0.616, 0.035);
    // Keep repeated releases outside pointer-navigation's double-select window.
    await wait(200);
  };
  await dial();
  assert.equal((await data()).secondStation, "Wash cycle running");
  await projectedKey(washer, 0.262, 0.486);
  assert.equal((await data()).secondStation, "Cycle in progress");
  await dial();
  assert.equal((await data()).secondStation, "Pause selected");
  await dial();
  assert.equal((await data()).secondStation, "Wash paused");
  await shot("10-washer-paused");
  await dial();
  assert.equal((await data()).secondStation, "Wash cycle running");
  await shot("11-washer-running");
  mark(
    "Walked to the laundry, rode the lift to C0F43 and operated the program keys and selector in close-up",
  );
}
try {
  if (crewWalk) {
    await signIn("visitor", "loom-pass");
    await direction(1.99, -0.085);
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .avatarReady,
    );
    await wait(650);
    await pointInWorld(-92.4, 1.31, 96.6, true);
    const terminal = page.locator("#crew-radio");
    await terminal.waitFor({ state: "visible", timeout: 10000 });
    assert.equal(
      await terminal.locator("strong").innerText(),
      "Visitor liaison",
    );
    await terminal.locator("input").fill("How do I get to a floor?");
    await terminal
      .getByRole("button", { name: "Send", exact: true })
      [byTouch ? "tap" : "click"]();
    await page.waitForFunction(() =>
      document
        .querySelector(".radio-history")
        .textContent.includes("campus cart"),
    );
    await shot(byTouch ? "crew-touch" : "crew-mouse");
    await terminal
      .getByRole("button", { name: "End conversation" })
      [byTouch ? "tap" : "click"]();
    await terminal.waitFor({ state: "hidden" });
    mark(
      "Selected the visible gate liaison, asked a typed question on the physical terminal, received the local floor-note reply and ended the conversation.",
    );
  } else if (hoverWalk) {
    // Resting the mouse on something shows what a click would do, and does
    // nothing: a hand cursor, a prompt naming the action, an outline.
    await signIn("visitor", "loom-pass");
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .avatarReady,
    );
    const start = (await data()).position,
      prompt = page.locator("#prompt"),
      cursor = () =>
        page
          .locator("#world canvas")
          .evaluate((node) => getComputedStyle(node).cursor);
    const rest = async (x, y, z, kind, text) => {
      await facePoint(x, y, z);
      await wait(500);
      const [sx, sy] = await screenPoint(x, y, z);
      await page.mouse.move(sx, sy, { steps: 5 });
      await page.waitForFunction(
        ({ kind, text }) => {
          const h = JSON.parse(
            document.querySelector("#world canvas").dataset.telemetry,
          ).hover;
          return h?.kind === kind && h.prompt === text;
        },
        { kind, text },
        { timeout: 6000 },
      );
      assert.equal(await prompt.innerText(), text);
      assert.equal(await cursor(), kind === "ground" ? "auto" : "pointer");
      mark(`Resting the mouse on a ${kind} showed "${text}".`);
    };
    await rest(-92.4, 1.31, 96.6, "person", "Talk to the visitor liaison");
    await rest(-94.2, 1.62, 94.9, "control", "Open the atlas");
    await shot("hover-control");
    await rest(-89, 0.01, 91.5, "ground", "Walk here");
    // Away from everything, nothing is offered.
    await page.mouse.move(page.viewportSize().width / 2, 3);
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .hover === null,
      null,
      { timeout: 6000 },
    );
    assert.equal(await prompt.isHidden(), true);
    // Pointing is not doing: nobody was spoken to and nobody walked.
    assert.equal(await page.locator("#crew-radio").isHidden(), true);
    const end = (await data()).position;
    assert.ok(
      Math.hypot(end[0] - start[0], end[2] - start[2]) < 0.05,
      "resting the mouse moved the visitor",
    );
    mark("Pointing at things did nothing but show what a click would do.");
  } else if (gateWalk) {
    // Every gate has a reception and a security gate. The visitor starts just
    // inside the gate with it behind them: turn, select each person, ask.
    // The visitor arrives as the figure they chose, wearing a visitor's card.
    const chosen = { body: 2, headwear: "none", colour: 3 };
    await page.addInitScript((figure) => {
      localStorage.setItem("tourfactory.avatar", JSON.stringify(figure));
    }, chosen);
    await signIn("visitor", "loom-pass");
    assert.deepEqual(
      (await data()).avatar,
      chosen,
      "the chosen figure is used",
    );
    assert.match(
      await page.locator("#id-card").innerText(),
      new RegExp(`visitor[\\s\\S]*Visitor · Pass for ${FLOORS.length} floors`),
      "the visitor's own ID card is shown",
    );
    const chip = (selector) =>
      page
        .locator(selector)
        .evaluate((node) => getComputedStyle(node).backgroundColor);
    assert.equal(await chip("#id-card .id-chip"), "rgb(47, 158, 110)");
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .avatarReady,
    );
    const terminal = page.locator("#crew-radio");
    for (const [role, x, z, answer, cardColour] of [
      [
        "Gate receptionist",
        -85.65,
        98.75,
        "sign in with me",
        "rgb(241, 234, 210)",
      ],
      [
        "Gate security guard",
        -89.6,
        100.6,
        "check passes, bags and vehicles",
        "rgb(31, 44, 68)",
      ],
    ]) {
      await facePoint(x, 1.3, z);
      await wait(650);
      await shot("gate-" + role.split(" ").pop());
      await pointInWorld(x, 1.31, z);
      await terminal.waitFor({ state: "visible", timeout: 20000 });
      assert.equal(await terminal.locator("strong").innerText(), role);
      assert.equal(
        await chip("#crew-radio .id-chip"),
        cardColour,
        role + " shows the colour of their ID card",
      );
      await terminal.locator("input").fill("What do you do here?");
      await terminal
        .getByRole("button", { name: "Send", exact: true })
        [byTouch ? "tap" : "click"]();
      await page.waitForFunction(
        (text) =>
          document.querySelector(".radio-history").textContent.includes(text),
        answer,
      );
      await terminal
        .getByRole("button", { name: "End conversation" })
        [byTouch ? "tap" : "click"]();
      await terminal.waitFor({ state: "hidden" });
      mark(
        `Selected the ${role.toLowerCase()} at the gate, asked what they do and was told: "${answer}".`,
      );
    }
  } else if (compactMap) {
    await checkMapLayout();
  } else if (busWalk || driverWalk) {
    await shuttleVisit();
  } else if (pointWalk) {
    await signIn("visitor", "loom-pass");
    assert.equal(await page.locator("#reticle").count(), 0);
    const mapButton = page.getByRole("button", { name: "Open campus atlas" });
    assert.equal(
      await mapButton.count(),
      1,
      "one map action in the visitor HUD",
    );
    assert.equal(await mapButton.isVisible(), true);
    // One slim row at each side: the place with the account behind it and what
    // is next, then People and Chat. A finger gets targets 44 px high.
    const middles = [];
    for (const id of ["#id-card", "#address", "#open-people", "#open-chat"]) {
      const box = await page.locator(id).boundingBox();
      if (byTouch && id !== "#address")
        assert.ok(box.height >= 44, id + " is a fingertip high");
      middles.push(box.y + box.height / 2);
    }
    assert.ok(Math.max(...middles) - Math.min(...middles) <= 1);
    // The view changes from the account menu with a mouse, and from the pad
    // with a finger.
    await page.locator("#id-card")[byTouch ? "tap" : "click"]();
    assert.equal(await page.locator("#menu-view").isVisible(), !byTouch);
    await page.keyboard.press("Escape");
    await page.locator("#radar").screenshot({
      path: resolve(out, byTouch ? "visitor-bar-touch.png" : "visitor-bar.png"),
    });
    mark("The bars at both sides share one centre line, within one CSS pixel.");
    const { features } = await (
      await page.request.get(origin + "/api/config")
    ).json();
    const enabled = features["ground-run"];
    for (const selector of ["#help-dialog", "#hud-hint"])
      assert.equal(
        await page
          .locator(selector + ' [data-feature="ground-run"]')
          .evaluate((el) => !el.hidden),
        enabled,
      );
    await groundTrip(-88.55, 0, 90.9);
    mark(
      `An off-center ground ${byTouch ? "tap" : "click"} walked to the selected place from the gate.`,
    );
    await groundTrip(-87.9, 0, 83.9, { twice: true, run: enabled });
    mark(
      `A ground ${byTouch ? "double-tap" : "double-click"} reached the selected spot at ${enabled ? "run" : "walk"} speed and stopped.`,
    );
    const keyboardStart = (await data()).position[2];
    await page.keyboard.down("ArrowUp");
    await waitFor(
      page,
      (t, start) => t.position[2] < start - 0.35,
      keyboardStart,
    );
    await page.keyboard.up("ArrowUp");
    assert.ok(
      (await data()).position[2] < keyboardStart - 0.3,
      "arrow-key walking stopped after pointer running",
    );
    mark("Arrow-key walking still worked after pointer running.");
    await waitFor(page, (t) => t.walkingSpeed < 0.03);
    // The reception tray, out of reach behind the visitor: selecting it walks
    // there and issues the ear defenders, which hang round the neck outside.
    const { gate } = siteOf("park"),
      tray = [gate.x + GATEHOUSE.kit.x, 1.2, gate.z + GATEHOUSE.kit.z];
    assert.equal((await data()).ears, "none");
    await facePoint(...tray);
    await shot(byTouch ? "touch-tray-aim" : "tray-aim");
    await pointInWorld(...tray);
    await waitFor(page, (t) => t.events["kit:issued"] === 1, undefined, 30000);
    assert.equal((await data()).ears, "neck");
    await waitFor(page, (t) => t.walkingSpeed < 0.03);
    await facePoint(-90, 1.82, 75.13);
    await shot(byTouch ? "touch-ears-neck" : "ears-neck");
    mark(
      `${byTouch ? "A tap" : "A click"} on the reception tray out of reach walked there and issued the ear defenders, worn round the neck.`,
    );
    const [doorX, doorY] = await screenPoint(-90, 1.82, 75.13);
    if (byTouch) {
      for (const [type, x] of [
        ["touchStart", doorX],
        ["touchMove", doorX + 32],
        ["touchMove", doorX],
        ["touchEnd"],
      ])
        await touchDriver.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x === undefined ? [] : [{ x, y: doorY }],
        });
    } else {
      await page.mouse.move(doorX, doorY);
      await page.mouse.down();
      await page.mouse.move(doorX + 32, doorY);
      await page.mouse.move(doorX, doorY);
      await page.mouse.up();
    }
    await wait(450);
    assert.ok(
      !(await data()).walkingSpeed && !(await data()).card.busy,
      "drag release started an approach",
    );
    const before = (await data()).events["card:read"] ?? 0;
    await pointInWorld(-90, 1.82, 75.13, true);
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .doorOpen > 0.93,
      null,
      { timeout: 28000 },
    );
    mark(
      "Selecting the distant C0F1 entrance walked to its reader and opened the authorized door.",
    );
    // The door starts to open as the card is read; the visitor looks up from
    // the reader a moment later, when the card is back in hand.
    await page.waitForFunction(
      () =>
        !JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .card.busy,
    );
    await pointInWorld(-90, 0.04, 72.3);
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .floor === 1,
      null,
      { timeout: 12000 },
    );
    assert.equal(
      (await data()).events["card:read"],
      before + 1,
      "one card read for the double gesture",
    );
    await waitFor(page, (t) => t.ears === "on");
    await shot(byTouch ? "touch-pointer-entry" : "pointer-entry");
    await page.keyboard.press("KeyV");
    await wait(900);
    await shot(byTouch ? "touch-ears-on" : "ears-on");
    await page.keyboard.press("KeyV");
    mark(
      `Walked through the doorway by ${byTouch ? "touch" : "mouse"}; the ear defenders went over the ears on the floor.`,
    );
  } else if (floorPass) {
    await signIn("visitor", "loom-pass");
    await sweep();
  } else if (roadWalk) {
    await signIn("visitor", "loom-pass");
    await walk(-90, 87);
    await walk(-60, 87, 60000);
    await facePoint(-60, 0.01, 73.5);
    await groundTrip(-60, 0.01, 73.5, { twice: true, run: true });
    const north = await data();
    assert.ok(north.position[2] < 74 && Math.abs(north.position[1]) < 0.06);
    await shot("under-bridge-north");
    await facePoint(-60, 0.01, 82.6);
    await groundTrip(-60, 0.01, 82.6, { twice: true, run: true });
    await walk(-60, 73.5);
    await page.keyboard.press("m");
    await page.keyboard.press("Escape");
    await page.keyboard.press("v");
    await walk(-60, 82.6);
    const south = await data();
    assert.ok(south.position[2] > 82 && Math.abs(south.position[1]) < 0.06);
    await shot("under-bridge-return");
    mark(
      "Walked through the reported obstruction at X −60, Z 79.58 at road level in both directions, including after closing the atlas and switching camera.",
    );
  } else if (operatorWalk) {
    await walkReferencePanels();
  } else {
    await page.goto(parkUrl);
    await page.locator("#open-signin").waitFor();
    await shot("01-visitor-desk");
    await signIn("visitor", "loom-pass");
    mark("Full-access sign-in and south gate");
    const gl = await page.locator("#world canvas").evaluate((el) => {
      const g = el.getContext("webgl2"),
        e = g.getExtension("WEBGL_debug_renderer_info");
      return e
        ? g.getParameter(e.UNMASKED_RENDERER_WEBGL)
        : g.getParameter(g.RENDERER);
    });
    report.graphics = gl;
    await stat("South gate");
    await shot("02-gate");
    await page.keyboard.press("m");
    assert.equal((await listedFloors(page, { touch: byTouch })).length, 64);
    const atlasSearch = page.locator("#atlas [data-map-search]");
    const placeholderFits = await atlasSearch.evaluate((input) => {
      const style = getComputedStyle(input);
      const context = document.createElement("canvas").getContext("2d");
      context.font = style.font;
      return (
        context.measureText(input.placeholder).width <=
        input.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight)
      );
    });
    assert.ok(placeholderFits, "Atlas search placeholder must fit");

    // By its code in the one search box, which also knows this campus.
    await page.locator("#atlas [data-map-search]").fill("C0F17");
    await page.keyboard.press("Enter");
    await page.locator("#links").waitFor({ state: "visible" });
    assert.match(
      await page.locator("#atlas [data-map-caption]").innerText(),
      /C0F17/,
    );
    await shot("03-atlas");
    await mapHome(page, { touch: byTouch });
    await openMore(page, { touch: byTouch });
    await page.locator("#itinerary").selectOption("recovery");
    assert.deepEqual(
      await page.locator("#trace-stops button").allTextContents(),
      ["C0F32", "C0F64", "C0F18", "C0F19"],
    );
    await page.locator("#trace-stops button").nth(1).click();
    assert.equal(await page.locator("#linktype").inputValue(), "recycling");
    await page.getByRole("button", { name: "Show the way" }).click();
    await page.keyboard.press("m");
    await page.locator("#itinerary").selectOption("");
    await page.keyboard.press("Escape");
    await navigateMap(1);
    mark("64-floor atlas, process neighbors and walking waypoint");
    await walk(-90, 77.3);
    await use(-90, 1.7, 75.14);
    await walk(-90, 71.45);
    assert.equal((await data()).floor, 1);
    await facePoint(-97, 1.4, 62);
    await stat("C0F1 entrance");
    await shot("04-bale-hall");
    mark("C0F1 entered by walking from gate and opening its door");
    await walk(-96.72, 71.45);
    const mastX = -98.08 + 1.9,
      mastZ = 69.1 + 0.96 + 0.085,
      mountY = 1.36;
    const tap = async (dx, dy, dz = 0) => {
      await use(mastX + dx, mountY + dy, mastZ + dz);
      return (await data()).firstStation;
    };
    assert.match(await tap(-0.56, -0.17, 0.006), /interlocked/);
    assert.match(await tap(0, 0), /Stopped/);
    assert.match(await tap(-0.182, -0.287, 0.006), /isolated/);
    assert.match(await tap(-0.062, -0.287, 0.006), /lock fitted/);
    assert.match(await tap(0.058, -0.287, 0.006), /relieved/);
    assert.match(await tap(0.178, -0.287, 0.006), /verified/);
    assert.match(await tap(-0.56, -0.17, 0.006), /released/);
    await shot("05-station");
    mark(
      "Physical C0F1 control surface: guard denial, stop, isolation, lock, relief, verification and opening",
    );
    await walk(-90, 71.45);
    await walk(-90, 73.1);
    await use(-90, 1.8, 74.89);
    await walk(-90, 78.0);
    await walk(-109.3, 78.0);
    await walk(-109.3, 83.4);
    await walk(-94.63, 83.4);
    assert.ok(Math.abs((await data()).position[1] - 5.4) < 0.1);
    await walk(-94.63, 78);
    await walk(-90, 78);
    await use(-90, 7.2, 75.13);
    await walk(-90, 71.6);
    assert.equal((await data()).floor, 2);
    await page.keyboard.press("v");
    await stat("C0F2 third-person");
    assert.ok(
      (await data()).avatarVisible && (await data()).cameraDistance > 1.1,
      "Shoulder camera must actually see its avatar",
    );
    await shot("06-carding");
    await page.keyboard.press("v");
    mark("Walked C0F1 stairs to C0F2, entered carding and switched view");
    await walk(-90, 73.1);
    await use(-90, 7.2, 74.89);
    await walk(-90, 78);
    await walk(-79, 79.25);
    await boardLift(-79, 82.8, 5.4, [-76.97, 6.96, 80.98]);
    const liftButton = async (l) => {
      const col = l % 3,
        row = Math.floor(l / 3),
        u = 0.05 + col * 0.3 + 0.12,
        v = 0.27 + row * 0.227 + 0.085;
      await use(-79 - (u - 0.5) * 2.48, 5.4 + 1.62 + (0.5 - v) * 1.95, 84.63);
    };
    await liftButton(3);
    await waitForLift(16.2);
    assert.ok(Math.abs((await data()).position[1] - 16.2) < 0.1);
    await direction(0);
    await walk(-79, 78);
    await walk(-90, 78);
    await use(-90, 16.2 + 1.8, 75.13);
    await walk(-90, 71.65);
    assert.equal((await data()).floor, 4);
    mark(
      "Called lift, boarded car, rode from storey two to four and entered C0F4",
    );
    await sweep();
    await signIn("weaver", "shuttle-pass");
    await page.keyboard.press("m");
    await chooseFloor(page, FLOORS[2], { touch: byTouch });
    assert.equal(
      await page.getByRole("button", { name: "Show the way" }).count(),
      0,
    );
    assert.match(await page.locator("#links").innerText(), /^Locked\. /);
    await page.keyboard.press("Escape");
    const http = await page.evaluate(async () => [
      (await fetch("/api/floors/3")).status,
      (await fetch("/api/floors/2")).status,
    ]);
    assert.deepEqual(http, [403, 200]);
    mark(
      "Restricted pass: C0F3 waypoint and server record denied, C0F2 allowed",
    );
    await walk(-90, 78);
    await walk(-79, 78);
    await boardLift(-79, 82.9, 0, [-76.97, 1.56, 80.98]);
    const choose = async (l, y) => {
      const u = 0.05 + (l % 3) * 0.3 + 0.12,
        v = 0.27 + Math.floor(l / 3) * 0.227 + 0.085;
      await use(-79 - (u - 0.5) * 2.48, y + 1.62 + (0.5 - v) * 1.95, 84.63);
    };
    await choose(2, 0);
    await wait(1700);
    assert.equal((await data()).position[1], 0);
    await choose(1, 0);
    await waitForLift(5.4);
    assert.ok(Math.abs((await data()).position[1] - 5.4) < 0.1);
    await walk(-79, 78);
    await facePoint(-53, 5.4, 78);
    await groundTrip(-53, 5.4, 78, { twice: true, run: true });
    await facePoint(-67, 5.4, 78);
    await groundTrip(-67, 5.4, 78, { twice: true, run: true });
    assert.ok(Math.abs((await data()).position[1] - 5.4) < 0.1);
    await shot("07-skybridge");
    await walk(-30, 78);
    await use(-30, 7.2, 75.13);
    await direction(0);
    await page.keyboard.down("w");
    await wait(2250);
    await page.keyboard.up("w");
    await wait(620);
    const denied = await data();
    assert.equal(denied.floor, null);
    assert.equal(denied.sector, null);
    assert.ok(
      denied.position[2] > 75.24,
      "Locked door must block physical entry",
    );
    mark(
      "Restricted lift refused C0F3, admitted C0F2; walked D01–D02 skybridge, C0F8 door held closed",
    );
    await stat("Locked C0F8 landing");
  }
  report.errors = errors;
  assert.deepEqual(
    errors.filter((e) => !e.includes("403")),
    [],
  );
  report.result = "passed";
} catch (e) {
  report.result = "failed";
  report.failure = e.message;
  report.errors = errors;
  console.error(e);
  try {
    report.at = await data();
    await shot(
      compactMap
        ? "map-layout-failure"
        : busWalk
          ? "shuttle-failure"
          : pointWalk
            ? "pointer-failure"
            : floorPass
              ? "sector-failure"
              : roadWalk
                ? "road-failure"
                : operatorWalk
                  ? "operator-failure"
                  : "failure",
    );
  } catch {}
  process.exitCode = 1;
} finally {
  writeFileSync(
    resolve(
      out,
      driverWalk
        ? byTouch
          ? "drive-touch.json"
          : "drive.json"
        : hoverWalk
          ? "hover.json"
          : gateWalk
            ? "gate.json"
            : crewWalk
              ? byTouch
                ? "crew-touch.json"
                : "crew.json"
              : compactMap
                ? "map-layout.json"
                : busWalk
                  ? byTouch
                    ? "shuttle-touch.json"
                    : "shuttle.json"
                  : pointWalk
                    ? byTouch
                      ? "touch-pointer-walk.json"
                      : "pointer-walk.json"
                    : floorPass
                      ? "sectors.json"
                      : roadWalk
                        ? "road-walk.json"
                        : operatorWalk
                          ? byTouch
                            ? "touch-operator-walk.json"
                            : "operator-walk.json"
                          : byTouch
                            ? "touch-walkthrough.json"
                            : "walkthrough.json",
    ),
    JSON.stringify(report, null, 2),
  );
  await browser.close();
}
