// What every browser audit needs: a browser, a signed-in page and a way to
// read the state of the park. One copy, so a new audit is only its own checks.
import { DIVISIONS } from "../shared/campus.js";
import { passengerDisplay } from "../shared/cart-console.js";
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import manifest from "../package.json" with { type: "json" };
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PerspectiveCamera, Vector3 } from "three";

// With no address given, the audits' own port: never 4173, the park in service.
export const origin = process.env.PARK_URL || "http://127.0.0.1:4183";
export const parkUrl = origin + "/?campus=park";
export const results = resolve(process.env.PARK_AUDIT_OUT || "test-results");

// Check the rendered footer independently of the HTML substitution used by the builds.
export async function checkReleaseFooter(page) {
  const label = page.locator("footer [data-release-version]");
  assert.equal(await label.count(), 1);
  assert.equal(
    (await label.innerText()).trim(),
    "Works Tour v" + manifest.version,
  );
  const box = await label.boundingBox();
  assert.ok(box && box.height > 0 && box.width > 0, "visible release number");
  assert.ok(
    box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1,
    "release fits the page",
  );
}

// The browser Playwright installed, otherwise Chrome or Edge. Set
// PARK_BROWSER to choose one.
export const browserPath = () =>
  [
    process.env.PARK_BROWSER,
    chromium.executablePath(),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find((path) => path && existsSync(path));

export const openBrowser = (options = {}) =>
  chromium.launch({
    executablePath: browserPath(),
    headless: true,
    // Keep the clock of the park running while the window is not in front.
    args: [
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
    ],
    ...options,
  });

// A page sized like a desktop, or like a phone held sideways for touch audits.
export async function openPage(
  browser,
  { touch = false, viewport, asTyped = false } = {},
) {
  const page = await browser.newPage({
    ...(touch ? devices["Pixel 7"] : {}),
    viewport:
      viewport ??
      (touch ? { width: 844, height: 390 } : { width: 1152, height: 720 }),
    deviceScaleFactor: 1,
  });
  // A check of what is said, and not of how it looks, reads the words as they
  // are written and not in the capitals a heading may be shown in.
  if (asTyped)
    await page.addInitScript(() =>
      addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = "*{text-transform:none!important}";
        document.head.append(style);
      }),
    );
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  return { page, errors };
}

// The park reports on itself about eight times a second.
// A visitor still signed in sees their name in place of Log in: they log out
// from its menu first, as a person changing account would.
export async function logOutFromLanding(page, { touch = false } = {}) {
  const chip = page.locator("#account-open");
  await page
    .locator("#open-signin:visible, #account-open:visible")
    .first()
    .waitFor();
  if (!(await chip.isVisible())) return;
  const press = (locator) => (touch ? locator.tap() : locator.click());
  await press(chip);
  await press(page.locator("#account-signout"));
  await page.locator("#open-signin").waitFor();
}

export const telemetry = (page) =>
  page.evaluate(() =>
    JSON.parse(document.querySelector("#world canvas").dataset.telemetry),
  );

// Wait until the park reports something. `test` runs in the page and is
// given the telemetry and `arg`.
export const waitFor = (page, test, arg, timeout = 30000) =>
  page.waitForFunction(
    ({ source, arg }) => {
      const raw = document.querySelector("#world canvas")?.dataset.telemetry;
      return raw
        ? new Function("t", "arg", `return (${source})(t, arg)`)(
            JSON.parse(raw),
            arg,
          )
        : false;
    },
    { source: test.toString(), arg },
    { timeout },
  );

export async function signIn(
  page,
  username = "visitor",
  password = "loom-pass",
  { touch = false, url = parkUrl } = {},
) {
  await page.goto(url);
  await logOutFromLanding(page, { touch });
  // The first page is a landing page; its Sign in button shows the form.
  if (touch) await page.locator("#open-signin").tap();
  else await page.locator("#open-signin").click();
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  if (touch) await page.locator("#enter").tap();
  else await page.locator("#enter").click();
  await enterPark(page, { touch, url });
}

// From the first page, signed in, into the park.
export async function enterPark(
  page,
  { touch = false, url = page.url() } = {},
) {
  // Login intentionally leaves the visitor on the public website so they can
  // choose a campus, the Object Library or Status. Enter the park explicitly
  // through the signed-in account menu before waiting for the live canvas.
  await page.locator("#landing-account").waitFor({ state: "visible" });
  if (touch) await page.locator("#account-open").tap();
  else await page.locator("#account-open").click();
  const accountEnter = page.locator("#account-enter");
  if (touch) await accountEnter.tap();
  else await accountEnter.click();
  const pickerVisit = page.locator(
    "#cluster-picker-dialog[open] .wt-cp-btn.is-primary",
  );
  try {
    await pickerVisit.waitFor({ state: "visible", timeout: 3000 });
  } catch {
    if (touch) {
      await accountEnter.click();
      await pickerVisit.waitFor({ state: "visible", timeout: 5000 });
    }
  }
  if (await pickerVisit.isVisible()) {
    if (touch) await pickerVisit.first().tap();
    else await pickerVisit.first().click();
  }
  try {
    await page.waitForFunction(
      () => document.querySelector("#world canvas")?.dataset.telemetry,
      null,
      { timeout: 10000 },
    );
  } catch {
    const target = new URL(url);
    target.hash = "enter";
    await page.goto(target.toString());
    await page.waitForFunction(
      () => document.querySelector("#world canvas")?.dataset.telemetry,
      null,
      { timeout: 45000 },
    );
  }
}

// The map is open: its panel for the visitor's own campus.
export async function mapHome(page, { touch = false } = {}) {
  const here = page.locator("#atlas [data-map-here]");
  await (touch ? here.tap() : here.click());
  await page.locator("#map-home").waitFor({ state: "visible" });
}

// The map is open: its options, behind the button at its right.
export async function openMore(page, { touch = false } = {}) {
  if (await page.locator("#map-more").isVisible()) return;
  const options = page.locator("#map-key-open");
  await (touch ? options.tap() : options.click());
}

// On the map's panel for a campus: one floor, through its building. The
// building of a single floor opens that floor at once.
export async function pickFloor(map, floor, press) {
  await press(map.locator(`[data-pick-building="${floor.division}"]`));
  const row = map.locator(`[data-floor-id="${floor.id}"]`);
  if (await row.count()) await press(row);
}
// Back from a floor or a building to the list of its campus.
export async function backToCampus(map, press) {
  while (["floor", "building"].includes(await map.getAttribute("data-level")))
    await press(map.locator("[data-map-back]"));
}

// The map is open: one floor of this campus, through its building.
export async function chooseFloor(page, floor, { touch = false } = {}) {
  await mapHome(page, { touch });
  await pickFloor(page.locator("#atlas .campus-explorer"), floor, (row) =>
    touch ? row.tap() : row.click(),
  );
  await page.locator("#links").waitFor({ state: "visible" });
}

// The map is open: every floor its panel lists, building by building.
export async function listedFloors(page, { touch = false } = {}) {
  const press = (item) => (touch ? item.tap() : item.click()),
    buildings = page.locator("#atlas [data-pick-building]"),
    ids = [];
  await mapHome(page, { touch });
  const count = await buildings.count();
  for (let i = 0; i < count; i++) {
    const { first, last } =
      DIVISIONS[
        (await buildings.nth(i).getAttribute("data-pick-building")) - 1
      ];
    await press(buildings.nth(i));
    ids.push(
      ...(first === last
        ? [first]
        : await page
            .locator("#atlas [data-floor-id]")
            .evaluateAll((rows) =>
              rows.map((row) => Number(row.dataset.floorId)),
            )),
    );
    await backToCampus(page.locator("#atlas .campus-explorer"), press);
  }
  return ids;
}

// In through a floor's door: the atlas sends the visitor to its reader, a
// selection of the reader reads the card, and the arrow key walks in.
export async function enterFloor(page, floor, { touch = false } = {}) {
  const press = (locator) => (touch ? locator.tap() : locator.click());
  await press(page.locator("#open-minimap"));
  await chooseFloor(page, floor, { touch });
  await press(page.locator("#go-to-door"));
  await waitFor(page, (t) => t.events["door:arrived"] >= 1, null, 30000);
  const stand = (await telemetry(page)).position;
  const { width, height } = page.viewportSize();
  if (touch) await page.touchscreen.tap(width / 2 + 9, height / 2 + 5);
  else await page.mouse.click(width / 2 + 9, height / 2 + 5);
  await waitFor(page, (t) => t.events["door:opened"] >= 1);
  await page.waitForTimeout(850);
  await page.locator("#world canvas").focus();
  await page.keyboard.down("ArrowUp");
  try {
    await waitFor(page, (t, id) => t.floor === id, floor.id, 8000);
    await page.waitForTimeout(700);
  } finally {
    await page.keyboard.up("ArrowUp");
  }
  return stand;
}

// Run an audit: `checks(context)` does the work and calls mark() as it goes.
// The report is written whatever happens, and a failure sets the exit code.
export async function checkCloseIcon(button) {
  const text = (await button.textContent()).trim();
  const hasSvg = (await button.locator("svg").count()) > 0;
  assert.ok(text === "×" || hasSvg, "close control has an icon");
  assert.equal(await button.getAttribute("aria-label"), "Close");
  const box = await button.boundingBox();
  assert.ok(
    box && Math.round(box.width) === 44 && Math.round(box.height) === 44,
    JSON.stringify(box),
  );
}

export async function audit(
  name,
  checks,
  { touch = false, asTyped = false } = {},
) {
  mkdirSync(results, { recursive: true });
  const browser = await openBrowser();
  const { page, errors } = await openPage(browser, { touch, asTyped });
  const report = { browser: browser.version(), steps: [], errors };
  const mark = (step) => {
    report.steps.push(step);
    console.log(step);
  };
  try {
    await checks({ page, mark, report });
    if (errors.length) throw Error("Page errors: " + errors.join("; "));
    report.result = "passed";
  } catch (error) {
    report.result = "failed";
    report.failure = String(error.message || error);
    report.at = await telemetry(page).catch(() => null);
    console.error(error);
    await page
      .screenshot({ path: resolve(results, name + "-failure.png") })
      .catch(() => {});
    process.exitCode = 1;
  } finally {
    writeFileSync(
      resolve(results, name + ".json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    await browser.close();
  }
}

// Where a point of the park falls on the page, in pixels, for the visitor's
// own eye view. `x` may instead be a function of the telemetry returning
// [x, y, z]. Fails if the point is outside the view.
export async function screenPoint(page, x, y, z) {
  // While the view closes in on a screen or opens out again, a point is not
  // where the last reading says: aim once the lens has settled.
  for (let last = 0; ; ) {
    const lens = (await telemetry(page)).fieldOfView ?? 66;
    if (Math.abs(lens - last) < 0.02 || lens > 65.99) break;
    last = lens;
    await page.waitForTimeout(120);
  }
  const t = await telemetry(page),
    [px, py, pz] = t.position;
  if (typeof x === "function") [x, y, z] = x(t);
  const canvas = await page.locator("#world canvas").boundingBox();
  if (!canvas) throw Error("The world canvas is not laid out");
  const { width, height } = canvas,
    eye = py + (t.eyeHeight ?? 1.61),
    camera = new PerspectiveCamera(
      t.fieldOfView ?? 66,
      width / height,
      0.055,
      242,
    );
  camera.position.set(px, eye, pz);
  camera.lookAt(
    px - Math.sin(t.heading) * Math.cos(t.pitch),
    eye + Math.sin(t.pitch),
    pz - Math.cos(t.heading) * Math.cos(t.pitch),
  );
  camera.updateMatrixWorld();
  const q = new Vector3(x, y, z).project(camera);
  if (Math.abs(q.x) >= 1 || Math.abs(q.y) >= 1)
    throw Error(`Selected point outside the view at ${x},${z}`);
  return [
    canvas.x + ((1 + q.x) * width) / 2,
    canvas.y + ((1 - q.y) * height) / 2,
  ];
}

// A place in the park given in the car's own metres.
export function inCar({ x, y, z, heading }, across, up, along) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return [x + across * c + along * s, y + up, z - across * s + along * c];
}

// Seated, and looking elsewhere: turn to the car's map, as a visitor would.
export async function faceCarMap(page) {
  const { x, y, z } = passengerDisplay,
    [mapX, , mapZ] = inCar((await telemetry(page)).shuttle, x, y, z);
  await turnTo(page, mapX, mapZ);
  await levelView(page);
}

// Press what the car's own map holds under `key`: "dept/14", "floor/0",
// "campus/silk" or "zoom/park". The car may be moving, so its place and the
// view are read together.
export async function pressCarMap(page, key, { touch = false } = {}) {
  const { x, y, z, width, height } = passengerDisplay,
    [px, py] = await screenPoint(page, ({ shuttle: car }) => {
      const cell = car.cells[car.keys.indexOf(key)];
      if (!cell)
        throw Error(`The car's map has no ${key}: ${car.keys.join(" ")}`);
      return inCar(
        car,
        x + (cell.x + cell.width / 2 - 0.5) * width,
        y + (0.5 - cell.y - cell.height / 2) * height,
        z,
      );
    });
  if (touch) await page.touchscreen.tap(px, py);
  else await page.mouse.click(px, py);
}

// Choose a floor or another campus on the car's map and agree to its question,
// "Go to …?", which keeps a stray press from starting a trip.
export async function sendCar(page, key, options) {
  await pressCarMap(page, key, options);
  await waitFor(page, (t) => t.shuttle.keys.includes("confirm/yes"));
  await pressCarMap(page, "confirm/yes", options);
}

// One finger on the touch pad: `to` slides it from the middle by that many
// pixels, and `lift` lets go.
export async function padFinger(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y]) => ({ id: 1, x, y })),
    });
  let from = null;
  return {
    async to(dx, dy) {
      if (!from) {
        const b = await page.locator("#move-stick").boundingBox();
        from = [b.x + b.width / 2, b.y + b.height / 2];
        await send("touchStart", from);
      }
      await send("touchMove", [from[0] + dx, from[1] + dy]);
    },
    async lift() {
      from = null;
      await send("touchEnd");
    },
  };
}

// Turn the visitor with the look keys (J left, L right) until they face a
// point on the ground plan.
export async function turnTo(page, x, z, tolerance = 0.04) {
  for (let i = 0; i < 40; i++) {
    const t = await telemetry(page),
      want = Math.atan2(-(x - t.position[0]), -(z - t.position[2])),
      delta = Math.atan2(
        Math.sin(want - t.heading),
        Math.cos(want - t.heading),
      );
    if (Math.abs(delta) < tolerance) return;
    const key = delta > 0 ? "KeyJ" : "KeyL";
    await page.keyboard.down(key);
    // The view turns at about 1.55 radians a second; stop a little short.
    await page.waitForTimeout(Math.max(10, (Math.abs(delta) / 1.55) * 750));
    await page.keyboard.up(key);
    await page.waitForTimeout(160);
  }
  throw Error(`Could not face ${x},${z}`);
}

// Look up or down with the look keys (I up, K down) until the view is about
// level, as a visitor does to see a person after reading a screen below:
// the top row of buttons covers the top of the view.
export async function levelView(page, tolerance = 0.12) {
  for (let i = 0; i < 20; i++) {
    const { pitch } = await telemetry(page);
    if (Math.abs(pitch) < tolerance) return;
    const key = pitch < 0 ? "KeyI" : "KeyK";
    await page.keyboard.down(key);
    await page.waitForTimeout(Math.max(10, (Math.abs(pitch) / 1.05) * 750));
    await page.keyboard.up(key);
    await page.waitForTimeout(160);
  }
  throw Error("Could not level the view");
}

// What a visitor made up for an audit says of themselves, and typing it into
// one of the forms that make an account.
export const PERSON = Object.freeze({
  name: "Amina Khatun",
  email: "amina@example.com",
  phone: "01712 345678",
});
export async function fillPerson(page, form = "person") {
  for (const [field, text] of Object.entries(PERSON))
    await page.locator(`#${form}-${field}`).fill(text);
}
