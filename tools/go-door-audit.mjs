import assert from "node:assert/strict";
import { resolve } from "node:path";
import { H } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import {
  chooseFloor,
  audit,
  backToCampus,
  mapHome,
  origin,
  pickFloor,
  results,
  signIn,
  telemetry,
  waitFor,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const name = touch ? "go-door-touch" : "go-door";
const press = (page, selector) =>
  touch ? page.locator(selector).tap() : page.locator(selector).click();
const title = "#atlas [data-map-title]";
const session = "**/api/session";
const localGo = "#atlas .map-detail-actions #go-to-door";

const selectFloor = (page, floor) => chooseFloor(page, floor, { touch });

async function dragBackToButton(page, button) {
  const bounds = await button.boundingBox();
  const x = Math.round(bounds.x + bounds.width * 0.35),
    y = Math.round(bounds.y + bounds.height * 0.55);
  if (!touch) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 65, y, { steps: 5 });
    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.up();
    return;
  }
  const driver = await page.context().newCDPSession(page);
  try {
    const send = (type, touchPoints) =>
      driver.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [{ x, y }]);
    await send("touchMove", [{ x: x + 65, y }]);
    await send("touchMove", [{ x, y }]);
    await send("touchEnd", []);
  } finally {
    await driver.detach();
  }
}

async function outside(page, site, floor, visits) {
  const building = site.building(floor.division);
  await waitFor(page, (t, n) => t.events["door:arrived"] === n, visits);
  const state = await telemetry(page);
  assert.equal(state.floor, null, "Arrival entered the floor");
  assert.equal(state.position[1], +(floor.level * H).toFixed(2));
  assert.ok(
    Math.abs(state.position[0] - building.x) < 2 &&
      state.position[2] > building.z + 13 &&
      state.position[2] < building.z + 15,
    "Arrival missed the exterior door landing",
  );
  return state;
}

await audit(
  name,
  async ({ page, mark, report }) => {
    report.consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") report.consoleErrors.push(message.text());
    });
    const jute = siteOf("jute-mill"),
      park = siteOf("park"),
      [sample, locked] = jute.floors,
      [ground, upper] = park.floors;
    const requested = [];
    page.on("request", (request) => {
      const { pathname } = new URL(request.url());
      if (pathname.startsWith("/api/floors/")) requested.push(pathname);
    });
    // The map draws a chosen floor's layout; going to its door loads nothing.
    const travel = () => {
      requested.length = 0;
      return press(page, localGo);
    };
    const capture = (frame) =>
      page.screenshot({ path: resolve(results, `${name}-${frame}.png`) });
    const usePlan = async () => {
      const mode = page.locator("#atlas [data-map-mode]");
      if ((await mode.getAttribute("aria-pressed")) === "true")
        await press(page, "#atlas [data-map-mode]");
      assert.equal(await mode.getAttribute("aria-pressed"), "false");
    };
    await signIn(page, "weaver", "shuttle-pass", {
      touch,
      url: origin + "/?campus=jute-mill&floor=f01",
    });
    await page.locator("#atlas").waitFor({ state: "visible" });
    // The live cutaway fetches the selected floor independently of door travel.
    await usePlan();
    await page.locator("#links").waitFor({ state: "visible" });
    assert.equal(await page.locator(title).innerText(), sample.name);
    assert.equal(await page.locator(localGo).innerText(), "Go there");
    await waitFor(page, (t) => t.floor === null);
    const gate = (await telemetry(page)).position;
    assert.deepEqual(gate, [jute.gate.x, jute.gate.y, jute.gate.z]);
    await capture("linked-floor");
    mark(
      "The shared C0F1 address opened the normal atlas at sign-in. The visitor remained at the jute gate.",
    );

    await selectFloor(page, locked);
    assert.equal(await page.locator(localGo).isDisabled(), true);
    assert.deepEqual((await telemetry(page)).position, gate);
    await selectFloor(page, sample);

    await dragBackToButton(page, page.locator(localGo));
    assert.equal(await page.locator("#atlas").isVisible(), true);
    assert.equal(await page.locator(localGo).innerText(), "Go there");
    assert.deepEqual((await telemetry(page)).position, gate);
    mark(
      "A drag that returned to Go there left the Atlas open and did not move the visitor.",
    );

    await page.route(session, (route) => route.abort());
    await press(page, "#go-to-door");
    await page
      .locator("#door-travel-status")
      .filter({
        hasText: "The visitor desk could not check your pass. Try again.",
      })
      .waitFor();
    assert.deepEqual((await telemetry(page)).position, gate);
    await page.unroute(session);
    mark(
      "A locked floor stayed disabled. A failed pass check left the visitor at the gate and allowed a retry.",
    );

    const livePass = await page.request.get(origin + "/api/session");
    assert.equal(livePass.status(), 200);
    const currentPass = await livePass.json();
    const remote = siteOf("visitor-centre");
    const remoteLocked = remote.floors.find(
      (f) => !currentPass.grants.includes(f.id),
    );
    const remoteGranted = remote.floors.find((f) =>
      currentPass.grants.includes(f.id),
    );
    assert.ok(remoteLocked && remoteGranted);
    const search = page.locator("#atlas [data-map-search]");
    await press(page, "#atlas [data-map-directory-toggle]");
    await search.fill(remote.slug);
    await press(
      page,
      `#atlas [data-map-directory] [data-pick-campus="${remote.slug}"]`,
    );
    const remoteGo = page.locator(
      "#atlas .map-detail-actions [data-map-visit]",
    );
    assert.equal(await remoteGo.innerText(), "Call car");
    const remoteMap = page.locator("#atlas .campus-explorer"),
      pressRow = (row) => (touch ? row.tap() : row.click()),
      showRemoteFloor = (floor) => pickFloor(remoteMap, floor, pressRow);
    await showRemoteFloor(remoteLocked);
    assert.equal(await remoteGo.innerText(), "Go there");
    assert.equal(await remoteGo.isDisabled(), true);
    await backToCampus(remoteMap, pressRow);
    await showRemoteFloor(remoteGranted);
    assert.equal(await remoteGo.isEnabled(), true);
    await page.route(session, async (route) => {
      const response = await route.fetch();
      const fresh = await response.json();
      fresh.grants = fresh.grants.filter((id) => id !== remoteGranted.id);
      await route.fulfill({ response, json: fresh });
    });
    await press(page, "#atlas .map-detail-actions [data-map-visit]");
    await page
      .locator("#atlas .map-detail-actions [role=status]")
      .filter({ hasText: "This floor is not on your pass." })
      .waitFor();
    assert.equal(await remoteGo.isDisabled(), true);
    assert.equal((await telemetry(page)).regional, null);
    await page.unroute(session);
    await selectFloor(page, sample);
    mark(
      "A remote campus offered the car, while a locked floor or freshly removed floor grant could not call it.",
    );
    const delayed = Promise.withResolvers();
    await page.route(session, async (route) => {
      await delayed.promise;
      await route.fulfill({ json: currentPass }).catch(() => {});
    });
    const pending = page.waitForRequest(session);
    try {
      await press(page, "#go-to-door");
      await pending;
      await press(page, "#closemap");
    } finally {
      delayed.resolve();
      await page.unrouteAll({ behavior: "wait" });
    }
    assert.deepEqual((await telemetry(page)).position, gate);
    await press(page, "#open-minimap");
    await selectFloor(page, sample);
    mark(
      "Closing the atlas during a pass check cancelled the requested travel.",
    );

    const checked = page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/session",
    );
    await travel();
    assert.equal((await checked).status(), 200);
    const at = await outside(page, jute, sample, 1);
    assert.equal(await page.locator("#atlas").isHidden(), true);
    assert.equal(at.card.taps, 0);
    assert.equal(at.sector, null);
    assert.equal(at.events["door:opened"], undefined);
    await capture("outside-first");
    await page.waitForTimeout(1250);
    assert.deepEqual(requested, []);
    assert.deepEqual((await telemetry(page)).position, at.position);
    await capture("outside-still");
    mark(
      "Explicit travel arrived at the exterior reader. The visitor stood still, with no scan, door opening or floor content request.",
    );

    const size = page.viewportSize();
    const x = size.width / 2 + 9,
      y = size.height / 2 + 5;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await waitFor(page, (t) => t.card.last === "granted");
    await waitFor(page, (t) => t.events["door:opened"] === 1);
    await page.waitForTimeout(850);
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, id) => t.floor === id && t.sector === id,
        sample.id,
        5000,
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    assert.deepEqual(requested, [`/api/floors/${sample.id}`]);
    await capture("through-reader");
    mark(
      "An off-centre physical reader selection and keyboard movement opened and entered the sample floor.",
    );

    await page.goto(origin + "/?campus=park&floor=F02&visit=continue");
    await page.locator("#atlas").waitFor({ state: "visible" });
    await usePlan();
    await page.locator("#links").waitFor({ state: "visible" });
    assert.equal(await page.locator(title).innerText(), upper.name);
    requested.length = 0;
    await page.locator(localGo).press("Enter");
    await outside(page, park, upper, 1);
    assert.deepEqual(requested, []);
    await capture("upper-landing");
    await press(page, "#open-minimap");
    await selectFloor(page, ground);
    await travel();
    const lower = await outside(page, park, ground, 2);
    assert.equal(lower.card.taps, 0);
    assert.equal(lower.sector, null);
    assert.deepEqual(requested, []);
    mark(
      "Enter took the visitor to the upper landing. The primary pointer returned to the ground landing without loading or entering either floor.",
    );

    await press(page, "#open-minimap");
    await mapHome(page, { touch });
    await press(
      page,
      `#atlas [data-map-content] [data-pick-building="${ground.division}"]`,
    );
    assert.equal(
      await page.locator("#atlas .campus-explorer").getAttribute("data-level"),
      "building",
    );
    assert.equal(await page.locator(localGo).innerText(), "Go there");
    // The floors come first in the card, then the one thing to do.
    const atGo = () =>
      page
        .locator(localGo)
        .evaluate((button) => document.activeElement === button);
    const storeys = park.floors.filter(
      ({ division }) => division === ground.division,
    ).length;
    for (let tabs = 0; tabs <= storeys && !(await atGo()); tabs++)
      await page.keyboard.press("Tab");
    assert.equal(await atGo(), true);
    await page.keyboard.press("Space");
    const fromBuilding = await outside(page, park, ground, 3);
    assert.deepEqual(fromBuilding.position, lower.position);
    assert.equal(fromBuilding.card.taps, 0);
    assert.deepEqual(requested, []);
    mark(
      "The building details exposed Go there as the next Tab stop. Space took the visitor to that building's ground-floor reader without scanning it.",
    );

    await press(page, "#open-minimap");
    await selectFloor(page, upper);
    await page.route(session, async (route) => {
      const response = await route.fetch();
      const fresh = await response.json();
      fresh.grants = fresh.grants.filter((id) => id !== upper.id);
      await route.fulfill({ response, json: fresh });
    });
    await press(page, "#go-to-door");
    await page
      .locator("#door-travel-status")
      .filter({ hasText: "This floor is not on your pass." })
      .waitFor();
    assert.equal(await page.locator("#go-to-door").isDisabled(), true);
    assert.deepEqual((await telemetry(page)).position, lower.position);
    assert.equal((await telemetry(page)).events["door:arrived"], 3);
    mark(
      "Removing the upper floor from the freshly checked pass prevented travel and updated the atlas.",
    );
    await page.unroute(session);

    await page.goto(origin + "/?campus=jute-mill&floor=C0F64&visit=continue");
    await page.locator("#world canvas").waitFor({ state: "visible" });
    await waitFor(page, (t) => t.floor === null);
    assert.equal(await page.locator("#atlas").isHidden(), true);
    assert.deepEqual((await telemetry(page)).position, gate);
    mark(
      "A floor code belonging to the compact fixture did not select a destination in jute.",
    );

    await press(page, "#open-minimap");
    await selectFloor(page, sample);
    await page.route(session, (route) =>
      route.fulfill({ status: 401, json: {} }),
    );
    await press(page, "#go-to-door");
    await page
      .locator("#error")
      .filter({ hasText: "Your session has ended. Sign in to continue." })
      .waitFor();
    assert.equal(await page.locator("#world canvas").count(), 0);
    assert.equal(await page.locator("#atlas").isHidden(), true);
    mark("An expired session returned to sign-in without arriving at a door.");

    report.viewport = size;
    report.renderQuality = await page.evaluate(async () => {
      const config = await (await fetch("/api/config")).json();
      return config.render.quality;
    });
  },
  { touch },
);
