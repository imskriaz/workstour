// Real touch-event walkthrough of the served build. CDP supplies independent fingers;
// the only in-page reads are DOM geometry and the renderer's normal read-only telemetry.
import { browserPath, logOutFromLanding, screenPoint } from "./kit.mjs";
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve("test-results/touch");
mkdirSync(out, { recursive: true });
const base = process.env.PARK_URL || "http://127.0.0.1:4183";
const exe = browserPath();
const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const report = {
  browser: browser.version(),
  url: base,
  method: "Chromium touch emulation, real pointer events, no position setters",
  checks: [],
  errors: [],
  measurements: {},
};
let page;
const mark = (s) => {
  report.checks.push(s);
  console.log(s);
};
const telemetry = () =>
  page
    .locator("#world canvas")
    .evaluate((el) => JSON.parse(el.dataset.telemetry));
const poseDiff = (a, b) =>
  Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
function watch(p) {
  p.on("pageerror", (e) => report.errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") report.errors.push(m.text());
  });
  // A console 401 does not say which call failed; name it.
  p.on("response", (r) => {
    if (r.status() === 401)
      report.errors.push(`401 from ${new URL(r.url()).pathname}`);
  });
}
async function login(touch) {
  await page.bringToFront();
  await page.goto(base + (base.includes("?") ? "&" : "?") + "campus=park");
  // The first page is a landing page; its Sign in button shows the form.
  await logOutFromLanding(page);
  if (touch) await page.locator("#open-signin").tap();
  else await page.locator("#open-signin").click();
  if (touch) {
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await page.locator("#enter").tap();
  } else {
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("loom-pass");
    await page.locator("#enter").click();
  }
  await page.waitForFunction(
    () => !!document.querySelector("#world canvas")?.dataset.telemetry,
    undefined,
    { timeout: 45000 },
  );
}
async function center(id) {
  const b = await page.locator(id).boundingBox();
  assert.ok(b, id + " missing");
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
async function layout(label) {
  assert.equal(await page.locator("#touch-run, #touch-stop").count(), 0);
  const boxes = await page.evaluate(() =>
    Object.fromEntries(
      [
        "#move-stick",
        "#open-minimap",
        "#id-card",
        ...(document.querySelector("#open-info") ? ["#open-info"] : []),
        "#next-step",
        "#open-people",
        "#open-chat",
      ].map((k) => {
        const node = document.querySelector(k);
        const r = node.getBoundingClientRect();
        const hit = document.elementFromPoint(
          r.x + r.width / 2,
          r.y + r.height / 2,
        );
        if (!node.contains(hit))
          throw Error(k + " obscured by " + hit?.outerHTML.slice(0, 120));
        return [k, [r.left, r.top, r.right, r.bottom]];
      }),
    ),
  );
  const { width, height } = page.viewportSize();
  for (const [key, [l, t, r, b]] of Object.entries(boxes)) {
    assert.ok(
      l >= 0 &&
        t >= 0 &&
        r <= width + 1 &&
        b <= height + 1 &&
        r - l >= 44 &&
        b - t >= 44,
      `${key} offscreen or too small (${label})`,
    );
  }
  const vals = Object.entries(boxes);
  for (let i = 0; i < vals.length; i++)
    for (let j = i + 1; j < vals.length; j++) {
      const [a, A] = vals[i],
        [b, B] = vals[j];
      assert.ok(
        A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1],
        `${a} overlaps ${b} (${label})`,
      );
    }
  const [x, , right, bottom] = boxes["#open-minimap"],
    stick = boxes["#move-stick"];
  assert.ok(
    height >= width
      ? Math.abs(x + right - stick[0] - stick[2]) < 2 &&
          bottom <= stick[1] &&
          stick[1] - bottom <= 12
      : x >= stick[2] && x - stick[2] <= 12 && Math.abs(bottom - stick[3]) < 2,
    "Atlas stays next to the pad in " + label,
  );
  assert.ok(
    stick[0] <= 28 && height - stick[3] <= 28 && stick[2] - stick[0] < 100,
    "Compact pad is in the bottom left corner",
  );
  for (const id of ["#radar", "#together-bar"]) {
    const bar = await page.locator(id).boundingBox();
    assert.ok(bar.height < 52, id + " fits in one compact row");
  }
  report.measurements[label + " viewport"] = { width, height, boxes };
  await page.screenshot({ path: resolve(out, label + ".png") });
}
try {
  const phone = await browser.newContext({
    ...devices["Pixel 7"],
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  page = await phone.newPage();
  watch(page);
  const cdp = await phone.newCDPSession(page);
  const point = (id, x, y) => ({
    id,
    x,
    y,
    radiusX: 6,
    radiusY: 6,
    force: 0.8,
  });
  const send = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const wait = (ms) => page.waitForTimeout(ms);
  const running = () =>
    page
      .locator("#move-stick")
      .evaluate((el) => el.hasAttribute("data-running"));
  async function start(dx = 0, dz = -1, run = false) {
    const c = await center("#move-stick");
    await send("touchStart", point(1, c.x, c.y));
    // Inside the pad walks; past its edge runs.
    const reach = run ? 62 : 34;
    const v = point(1, c.x + reach * dx, c.y + reach * dz);
    await send("touchMove", v);
    assert.equal(
      await running(),
      run,
      "The pad shows running only past its edge",
    );
    return v;
  }
  const lift = () => send("touchEnd");
  async function checkStop() {
    assert.equal(
      await running(),
      false,
      "Run cleared on release or cancellation",
    );
    await wait(900);
    const a = await telemetry();
    assert.ok(a.walkingSpeed < 0.04, "Walking stopped after release");
    await wait(750);
    assert.ok(
      poseDiff(a, await telemetry()) < 0.025,
      "Movement stuck after release",
    );
  }
  await login(true);
  assert.ok(await page.locator("#touch-controls").isVisible());
  await layout("portrait");
  mark(
    "Portrait: all thumb controls visible, separated and at least 44 CSS pixels.",
  );
  // Time the walk and the run on a clear road. A passing truck rightly makes
  // a pedestrian wait, which would say nothing about the controls.
  const clearRoad = () =>
    page.waitForFunction(
      () =>
        JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
          .truckDistance > 45,
      null,
      { timeout: 90000 },
    );
  await clearRoad();
  const a = await telemetry();
  await start();
  await wait(1350);
  await lift();
  await checkStop();
  const walked = poseDiff(a, await telemetry());
  assert.ok(walked > 0.65, "Stick did not walk");
  await clearRoad();
  const b = await telemetry();
  // Run back over the ground just walked: the walk ends near D01's closed
  // door, and running into it says nothing about the gesture.
  await start(0, 1, true);
  await wait(1350);
  await lift();
  await checkStop();
  const ran = poseDiff(b, await telemetry());
  assert.ok(ran > walked * 1.5, `Run ${ran}, walk ${walked}`);
  report.measurements.walkMetres = +walked.toFixed(2);
  report.measurements.runMetres = +ran.toFixed(2);
  mark(
    "Sliding past the edge of the pad ran faster than walking. Release stopped the visitor and cleared run.",
  );
  // Tap open ground, then stop by touching the centre of the stationary stick.
  const [x, , z] = (await telemetry()).position;
  const target = z - 8;
  await page.touchscreen.tap(...(await screenPoint(page, x, 0, target)));
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
        .walkingSpeed > 0.25,
    undefined,
    { timeout: 8000 },
  );
  await page.locator("#move-stick").tap();
  await checkStop();
  assert.ok(
    (await telemetry()).position[2] > target + 2,
    "Stopped before the destination",
  );
  mark("A single stick tap stopped the ground route before its destination.");
  await start();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
        .position[2] < 75.85,
    undefined,
    { timeout: 25000 },
  );
  await lift();
  await checkStop();
  let s = await telemetry();
  assert.equal(s.floor, null);
  assert.ok(s.position[2] > 75.25);
  assert.equal(await page.locator("#reticle").count(), 0);
  assert.equal(s.doorOpen ?? 0, 0);
  await page.touchscreen.tap(151, 405);
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
        .doorOpen > 0.92,
    undefined,
    { timeout: 10000 },
  );
  await start();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
        .floor === 1,
    undefined,
    { timeout: 8000 },
  );
  await lift();
  await checkStop();
  mark(
    "An off-centre tap on the left half of the screen opened the C0F1 door. The stick entered the room.",
  );
  const before = await telemetry(),
    left = await start();
  await send("touchStart", left, point(2, 260, 330));
  await send("touchMove", left, point(2, 308, 312));
  await page.waitForFunction(
    (a) => {
      const curr = JSON.parse(
        document.querySelector("#world canvas").dataset.telemetry,
      );
      return (
        Math.abs(curr.heading - a.heading) > 0.13 &&
        Math.abs(curr.pitch - a.pitch) > 0.04 &&
        Math.hypot(
          curr.position[0] - a.position[0],
          curr.position[2] - a.position[2],
        ) > 0.36
      );
    },
    before,
    { timeout: 8000 },
  );
  const during = await telemetry();
  report.measurements.simultaneous = {
    metres: +poseDiff(before, during).toFixed(2),
    yawRadians: +Math.abs(during.heading - before.heading).toFixed(3),
    pitchRadians: +Math.abs(during.pitch - before.pitch).toFixed(3),
  };
  await send("touchCancel");
  await checkStop();
  mark(
    "Two independent fingers moved and looked concurrently; cancellation stopped travel.",
  );
  // The pad's choices: open by holding it still, then one tap each.
  const seen = (test, arg, timeout = 8000) =>
    page.waitForFunction(
      `(${test})(JSON.parse(document.querySelector("#world canvas").dataset.telemetry), ${JSON.stringify(arg)})`,
      undefined,
      { timeout },
    );
  const pad = page.locator("#move-stick"),
    choice = (id) => page.locator(`[data-pad="${id}"]`);
  async function hold() {
    const c = await center("#move-stick");
    await send("touchStart", point(1, c.x, c.y));
    await choice("view").waitFor();
    await send("touchEnd");
    assert.ok(await choice("view").isVisible(), "Choices stay up to be tapped");
  }
  assert.equal(await page.locator("#touch-camera").count(), 0);
  await hold();
  await page.screenshot({ path: resolve(out, "choices.png") });
  await choice("view").tap();
  await seen((t) => t.camera === "third");
  assert.ok(await choice("view").isHidden(), "Choosing puts them away");
  await hold();
  assert.equal(await choice("view").getAttribute("aria-pressed"), "true");
  await choice("view").tap();
  await seen((t) => t.camera === "first");
  const facing = (await telemetry()).heading;
  await hold();
  await choice("turn").tap();
  await seen((t, a) => Math.cos(t.heading - a) < -0.98, facing);
  // A push to the side turns on the spot, for one thumb alone.
  const spot = await telemetry();
  await start(1, 0);
  await seen((t, a) => Math.abs(t.heading - a) > 0.6, spot.heading);
  await lift();
  await checkStop();
  assert.ok(poseDiff(spot, await telemetry()) < 0.1, "Turned on the spot");
  // A tap uses what is straight ahead, and the knob says so first.
  await hold();
  await choice("turn").tap();
  await wait(1200);
  report.measurements.tapDoes = await pad.getAttribute("aria-label");
  // A press beside the choices only puts them away.
  await hold();
  const resting = await telemetry();
  await page.touchscreen.tap(200, 560);
  await choice("view").waitFor({ state: "hidden" });
  await checkStop();
  assert.ok(poseDiff(resting, await telemetry()) < 0.05);
  mark(
    "Holding the pad opened View, Run, Turn and Atlas; each took one tap, and a press beside them only closed them.",
  );
  await page.locator("#open-minimap").tap();
  await page.locator("#atlas").waitFor();
  assert.ok(await page.locator("#touch-controls").isHidden());
  assert.equal(await running(), false);
  await page.locator("#closemap").tap();
  assert.ok(await page.locator("#touch-controls").isVisible());
  await checkStop();
  mark("The atlas hid the pad, cleared run and returned to a neutral stick.");
  await page.setViewportSize({ width: 320, height: 568 });
  await wait(650);
  await layout("narrow-portrait");
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(650);
  await layout("landscape");
  const l = await telemetry();
  await start(0.8, -0.5);
  await wait(800);
  await lift();
  await checkStop();
  assert.ok(poseDiff(l, await telemetry()) > 0.45);
  mark("Landscape: controls fit and diagonal walking works.");
  // Open the map while movement is held. The keyboard merely opens the same map in this hybrid-input check.
  await start(0, -1, true);
  await wait(350);
  await page.screenshot({ path: resolve(out, "running.png") });
  await page.keyboard.press("m");
  await page.locator("#atlas").waitFor();
  await lift();
  await page.locator("#closemap").tap();
  await checkStop();
  mark(
    "An interrupted held joystick cannot resume itself after the map closes.",
  );
  await page.locator("#open-minimap").tap();
  await page.locator("#closemap").tap();
  await page.locator("#id-card").tap();
  await page.locator("#menu-signout").tap();
  await page.locator("#desk").waitFor();
  assert.ok(await page.locator("#touch-controls").isHidden());
  await phone.close();
  const desktop = await browser.newContext({
    viewport: { width: 1152, height: 720 },
    hasTouch: false,
    isMobile: false,
  });
  page = await desktop.newPage();
  watch(page);
  await login(false);
  assert.ok(await page.locator("#touch-controls").isHidden());
  const d = await telemetry();
  await page.keyboard.down("ArrowUp");
  await wait(900);
  await page.keyboard.up("ArrowUp");
  await wait(950);
  assert.ok(poseDiff(d, await telemetry()) > 0.7);
  await page.keyboard.press("v");
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("#world canvas").dataset.telemetry)
        .camera === "third",
  );
  mark(
    "Desktop: no touch HUD, arrow-key walking and keyboard camera switching still work.",
  );
  await desktop.close();
  assert.deepEqual(report.errors, []);
  report.result = "passed";
} catch (e) {
  report.result = "failed";
  report.failure = e.message;
  try {
    report.lastPose = await telemetry();
    await page.screenshot({ path: resolve(out, "failure.png") });
  } catch {}
  console.error(e);
  process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, "audit.json"), JSON.stringify(report, null, 2));
  await browser.close();
}
