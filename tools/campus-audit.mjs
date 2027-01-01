import assert from "node:assert/strict";
import { resolve } from "node:path";
import { DIVISIONS, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { mapName } from "../src/map-names.js";
import {
  audit,
  listedFloors,
  origin,
  pickFloor,
  results,
  telemetry,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const mapOnly = process.argv.includes("--map-only");
const name = "campuses" + (touch ? "-touch" : "") + (mapOnly ? "-map" : "");
const activate = (locator) => (touch ? locator.tap() : locator.click());
const press = (page, selector) => activate(page.locator(selector));

// The public catalogue is the register-derived teaching and production sites.
// The compact park stays a direct-link regression fixture and is deliberately
// absent from the visitor's normal catalogue.
const EXPECTED_CAMPUSES = Object.freeze([
  "spinning",
  "jute-mill",
  "man-made-fibre",
  "accessories-estate",
  "woven-fabric-mill",
  "denim-mill",
  "home-textile-terry",
  "knit-composite",
  "woven-garments-washing",
  "sweater-factory",
  "intimates-socks",
  "testing-laboratory",
  "container-depot",
  "nonwovens-technical",
  "wool",
  "silk",
  "fibre-recycling",
  "commission-dye-house",
  "embroidery-printing",
  "loom-cluster",
  "visitor-centre",
]);

async function catalogue(page) {
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/campuses");
    return { ok: result.ok, value: await result.json() };
  });
  assert.equal(response.ok, true, "Campus catalogue was unavailable");
  assert.deepEqual(
    response.value.map((campus) => campus.slug),
    EXPECTED_CAMPUSES,
    "public campus order must match the current plan",
  );
  return response.value;
}

async function floorDetail(page, slug, expectedCount) {
  const detail = await page.evaluate(async (campus) => {
    const result = await fetch("/api/campuses/" + encodeURIComponent(campus));
    return { status: result.status, value: await result.json() };
  }, slug);
  assert.equal(detail.status, 200, `${slug}: detail link failed`);
  const floors = detail.value.buildings.flatMap((building) => building.floors);
  assert.equal(floors.length, expectedCount, `${slug}: floor count drifted`);
  assert.equal(
    new Set(floors.map((floor) => floor.id)).size,
    floors.length,
    `${slug}: floor ids are duplicated`,
  );
  return detail.value;
}

function viewReady(page) {
  return page.waitForFunction(
    () => document.querySelector("#world canvas")?.dataset.telemetry,
    null,
    { timeout: 45000 },
  );
}

// The park allows a set number of sign-ins a minute from one address, and
// this audit signs in once per campus; when refused, it waits out the minute
// as a visitor would, so the real limit stays in force.
const LOGIN_WAIT_MS = 61000;
async function enter(page, username = "demo", password = "demo") {
  await logOutFromLanding(page);
  await press(page, "#open-signin");
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  for (let tries = 0; ; tries++) {
    const answer = page.waitForResponse(
      (r) => r.url().endsWith("/api/login") && r.request().method() === "POST",
    );
    await press(page, "#enter");
    if ((await answer).status() !== 429) break;
    assert.ok(tries < 2, "sign-in stayed refused by the rate limit");
    await page.waitForTimeout(LOGIN_WAIT_MS);
  }
  await enterPark(page, { touch });
  await viewReady(page);
}

const mapFor = (page, host) => page.locator(`#${host}-map .campus-explorer`);

async function camera(map) {
  const viewBox = await map
    .locator("[data-map-drawing]")
    .getAttribute("viewBox");
  return {
    zoom: await map.getAttribute("data-zoom"),
    viewBox: viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number),
  };
}

function viewCentre({ viewBox: [x, z, width, height] }) {
  return [x + width / 2, z + height / 2];
}

async function checkGestures(page, map) {
  const drawing = map.locator("[data-map-drawing]");
  await drawing.scrollIntoViewIfNeeded();
  const frame = await drawing.boundingBox();
  const x = Math.round(frame.x + frame.width * 0.62),
    y = Math.round(frame.y + frame.height * 0.46),
    zoomIn = map.locator("[data-map-in]"),
    zoomOut = map.locator("[data-map-out]"),
    at = () =>
      drawing.evaluate(
        (svg, [x, y]) => {
          const point = new DOMPoint(x, y).matrixTransform(
            svg.getScreenCTM().inverse(),
          );
          return [point.x, point.y];
        },
        [x, y],
      );
  const initial = await camera(map);
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, offset) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          offset === undefined
            ? []
            : [
                { x: x - offset, y, id: 1 },
                { x: x + offset, y, id: 2 },
              ],
      });
    try {
      await send("touchStart", 28);
      await send("touchMove", 55);
      await send("touchMove", 83);
      await send("touchEnd");
    } finally {
      await cdp.detach();
    }
    assert.ok((await camera(map)).viewBox[2] < initial.viewBox[2]);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 48, y + 30, { steps: 5 });
    await page.mouse.up();
    // The map runs on a little after it is let go.
    await settled(map);
    const moved = await camera(map);
    assert.equal(moved.viewBox[2], initial.viewBox[2], "drag preserves scale");
    assert.notDeepEqual(
      viewCentre(moved),
      viewCentre(initial),
      "drag pans at initial fit",
    );
    assert.equal(await map.getAttribute("data-level"), "overview");

    await page.mouse.move(x, y);
    const before = await at();
    await page.mouse.wheel(0, -130);
    await page.waitForFunction((width) => {
      const svg = document.querySelector("#atlas-map [data-map-drawing]");
      return svg.viewBox.baseVal.width < width;
    }, moved.viewBox[2]);
    await settled(map);
    const after = await at();
    assert.ok(
      Math.hypot(after[0] - before[0], after[1] - before[1]) <
        moved.viewBox[2] * 0.01,
      "wheel zoom holds the world point under the cursor",
    );
  }
  await drawing.focus();
  if (await zoomIn.isEnabled()) {
    const before = await camera(map);
    await page.keyboard.press("+");
    await settled(map);
    assert.ok((await camera(map)).viewBox[2] < before.viewBox[2]);
  }
  const beforeOut = await camera(map);
  await activate(zoomOut);
  await settled(map);
  assert.ok((await camera(map)).viewBox[2] > beforeOut.viewBox[2]);
  assert.equal(await map.getAttribute("data-level"), "overview");
}

// Every campus again: the button on the front page's map; in the park, the
// arrow beside the place's name.
async function showAll(map) {
  const all = map.locator("[data-map-overview]");
  if (await all.isVisible()) return activate(all);
  while ((await map.getAttribute("data-level")) !== "overview")
    await activate(map.locator("[data-map-back]"));
}
async function overview(map) {
  await showAll(map);
  await settled(map);
  const placements = await map
    .locator("[data-map-drawing] g[data-campus]")
    .evaluateAll((targets) =>
      targets.map((target) => {
        const placement = target.transform.baseVal.getItem(0).matrix;
        return [target.dataset.campus, placement.e, placement.f];
      }),
    );
  assert.deepEqual(
    placements,
    PUBLIC_CAMPUSES.map(({ slug, origin }) => [slug, origin.x, origin.z]),
    "the overview uses the registered world coordinates for all public campuses",
  );
  assert.equal(await map.locator("[data-map-visit]:visible").count(), 0);
}

async function settled(map) {
  await map.locator('[data-map-drawing]:not([data-moving="true"])').waitFor();
}
function renderer(map, mode) {
  return map.and(map.page().locator(`[data-renderer="${mode}"]`)).waitFor();
}
async function enableAerial(map) {
  const toggle = map.locator("[data-map-mode]");
  if ((await toggle.getAttribute("aria-pressed")) === "false")
    await activate(toggle);
  await renderer(map, "webgl");
}
async function chooseFromDirectory(map, slug) {
  await activate(map.locator("[data-map-directory-toggle]"));
  await map.locator("[data-map-search]").fill(slug);
  await activate(map.locator('[data-pick-campus="' + slug + '"]'));
  await settled(map);
}
// A device short of memory can take the drawing away. The flat map stands in
// and the 3D comes back by itself.
async function loseDrawing(map) {
  await map
    .locator("canvas[data-map-aerial]")
    .evaluate((canvas) =>
      canvas
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context")
        .loseContext(),
    );
  await renderer(map, "layout");
  await renderer(map, "webgl");
  assert.equal(await map.locator("[data-map-mode]").isEnabled(), true);
}
async function exploreCampus(page, map, campus, detail, currentCampus) {
  const url = page.url(),
    all = await camera(map);
  await chooseFromDirectory(map, campus.slug);
  assert.equal(
    await map.locator("[data-map-title]").innerText(),
    mapName(campus),
  );
  // A result is brought to the middle of the map at the zoom it was at. Where
  // the panel lies over the middle, it comes clear of the panel instead.
  const hit = await map
      .locator(`[data-campus="${campus.slug}"] .map-campus-hit`)
      .boundingBox(),
    over = await map.locator(".map-index").boundingBox(),
    bounds = await map.boundingBox(),
    pin = [hit.x + hit.width / 2, hit.y + hit.height / 2],
    centre = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2],
    under = ([x, y], room) =>
      x > over.x - room &&
      x < over.x + over.width + room &&
      y > over.y - room &&
      y < over.y + over.height + room,
    covered = under(centre, 110);
  assert.ok(!under(pin, 24), campus.slug + " is clear of its panel");
  assert.ok(
    pin[0] > bounds.x + 24 &&
      pin[1] > bounds.y + 24 &&
      pin[0] < bounds.x + bounds.width - 24 &&
      pin[1] < bounds.y + bounds.height - 24,
    campus.slug + " is on the map",
  );
  const site = await camera(map),
    [vx, vz, vw, vh] = site.viewBox,
    middle = [vx + vw / 2, vz + vh / 2];
  assert.ok(Math.abs(site.viewBox[2] - all.viewBox[2]) < all.viewBox[2] * 0.01);
  const halls = detail.buildings.map((b) => DIVISIONS[b.id - 1]),
    xs = halls.map((d) => detail.origin.x + d.x),
    zs = halls.map((d) => detail.origin.z + d.z),
    reach = 120;
  assert.ok(
    covered ||
      (middle[0] >= Math.min(...xs) - reach &&
        middle[0] <= Math.max(...xs) + reach &&
        middle[1] >= Math.min(...zs) - reach &&
        middle[1] <= Math.max(...zs) + reach),
    campus.slug + " is in the middle of the map",
  );
  const ids = await map
    .locator("[data-pick-building]")
    .evaluateAll((items) => items.map((n) => Number(n.dataset.pickBuilding)));
  assert.deepEqual(
    ids,
    detail.buildings.map((b) => b.id),
    campus.slug + " building directory",
  );
  const first = detail.buildings[0],
    floor = first.floors[0],
    d = DIVISIONS[first.id - 1];
  const planBuilding = map.locator('[data-building="' + first.id + '"]');
  // The result left the zoom alone; zoom in on the centred campus with the
  // map's own button until its halls are drawn.
  for (let i = 0; i < 10 && !(await planBuilding.isVisible()); i++) {
    await activate(map.locator("[data-map-in]"));
    await settled(map);
  }
  assert.equal(await planBuilding.isVisible(), true);
  if (campus.slug === "jute-mill") {
    await renderer(map, "webgl");
    const box = await planBuilding.boundingBox(),
      position = { x: box.width * 0.43, y: box.height * 0.53 };
    if (touch) await planBuilding.tap({ position });
    else await planBuilding.click({ position });
  } else await activate(map.locator('[data-pick-building="' + first.id + '"]'));
  await settled(map);
  const building = await camera(map);
  assert.ok(building.viewBox[2] < site.viewBox[2]);
  const [x, z, w, h] = building.viewBox;
  assert.ok(
    d.x + detail.origin.x >= x &&
      d.x + detail.origin.x <= x + w &&
      d.z + detail.origin.z >= z &&
      d.z + detail.origin.z <= z + h,
    "Physical building is in the world-coordinate viewport",
  );
  // A building of one floor opens that floor; any other lists its floors.
  if (first.floors.length > 1) {
    assert.deepEqual(
      await map
        .locator("[data-floor-id]")
        .evaluateAll((items) => items.map((n) => Number(n.dataset.floorId))),
      first.floors.map((f) => f.id),
    );
    await activate(map.locator('[data-floor-id="' + floor.id + '"]'));
  }
  await settled(map);
  assert.equal(await map.locator("[data-map-title]").innerText(), floor.name);
  if (campus.slug === currentCampus) {
    await map.locator("[data-floor-cutaway]").waitFor({ state: "attached" });
    await map.locator(".section-register").first().waitFor();
  } else {
    assert.equal(
      await map
        .locator(
          `[data-floor-cutaway], .section-register, canvas[data-cutaway="${floor.id}"]`,
        )
        .count(),
      0,
    );
  }
  const action = map.locator("[data-map-visit]");
  if (!currentCampus) {
    assert.equal(
      await action.count(),
      0,
      "The public map has no direct campus or floor link",
    );
  } else if (campus.slug === currentCampus) {
    // A floor on the visitor's own campus is walked to, not driven to.
    assert.equal(await action.count(), 0);
    assert.equal(
      await map.getByRole("button", { name: "Go there" }).isVisible(),
      true,
    );
  } else {
    assert.equal(await action.evaluate((n) => n.tagName), "BUTTON");
    assert.equal(await action.getAttribute("href"), null);
  }
  assert.equal(page.url(), url);
  return { ids, floor: floor.id };
}

async function checkGrantedFloor(page, map, report, floorId) {
  const canvas = map.locator("canvas[data-map-aerial]"),
    rendered = map.locator(`canvas[data-cutaway="${floorId}"]`),
    cutaway = map.locator("[data-floor-cutaway]"),
    current = await camera(map);
  await renderer(map, "webgl");
  await rendered.waitFor();
  report.floorQuality = await canvas.getAttribute("data-quality");
  report.floorFrames = [];
  async function capture(stage) {
    const image = `${name}-${stage}.png`;
    const pixels = await map.screenshot({ path: resolve(results, image) });
    report.floorFrames.push(image);
    return pixels;
  }
  const firstFrame = await capture("floor-3d");
  const frame = Number(await canvas.getAttribute("data-frame"));
  await page.waitForFunction(
    (previous) =>
      Number(
        document.querySelector("#atlas-map canvas[data-map-aerial]")?.dataset
          .frame,
      ) >=
      previous + 6,
    frame,
  );
  assert.deepEqual(await camera(map), current);
  assert.ok(
    !(await capture("floor-3d-steady")).equals(firstFrame),
    "the still camera sees movement on the floor",
  );
  await activate(map.locator("[data-map-mode]"));
  await renderer(map, "layout");
  await cutaway.waitFor();
  assert.equal(await canvas.isVisible(), false);
  assert.equal(await cutaway.locator("[data-floor-door]").count(), 1);
  assert.deepEqual(
    await cutaway
      .locator("[data-map-station]")
      .evaluateAll((rows) =>
        rows.map((n) => [Number(n.dataset.x), Number(n.dataset.z)]),
      ),
    [
      [-4.3, 5],
      [4.3, 5],
    ],
  );
  await capture("floor-layout");
  await activate(map.locator("[data-map-search]"));
  await map.locator("[data-map-search]").fill("Jute bale moisture meter");
  await activate(map.locator('[data-result-type="equipment"]').first());
  await settled(map);
  assert.equal(await cutaway.locator("[data-search-match]").count(), 2);
  // An equipment result frames its floor; changing the view must keep that.
  const found = await camera(map);
  await activate(map.locator("[data-map-mode]"));
  await renderer(map, "webgl");
  await rendered.waitFor();
  // On a phone the result stands below the middle, under the panel. The slant
  // of 3D takes another middle to keep it there, and Layout the first again.
  const slanted = await camera(map);
  assert.equal(slanted.zoom, found.zoom);
  if (!touch) assert.deepEqual(slanted, found);
  await activate(map.locator("[data-map-mode]"));
  await renderer(map, "layout");
  assert.deepEqual(await camera(map), found);
  await activate(map.locator("[data-map-mode]"));
  await renderer(map, "webgl");
  await rendered.waitFor();
  await cutaway.waitFor({ state: "attached" });
}
async function publicVisit(page, map, campus) {
  assert.equal(
    await map.locator("[data-map-visit]:visible").count(),
    0,
    "The public map has no direct campus or floor link",
  );
  await page.goto(origin + "/?campus=" + campus.slug);
}
async function checkRegisterRecovery(page, map, detail) {
  const first = detail.buildings[0],
    floor = first.floors[0],
    path = "**/api/campuses/" + detail.slug;
  const openFloor = async () => {
    await chooseFromDirectory(map, detail.slug);
    await pickFloor(map, { ...floor, division: first.id }, activate);
  };

  await page.route(path, (route) => route.abort(), { times: 1 });
  await openFloor();
  const retry = map.getByRole("button", { name: "Retry register" });
  await retry.waitFor();

  const blocked = page.waitForRequest(
      (request) =>
        new URL(request.url()).pathname === "/api/campuses/" + detail.slug,
    ),
    release = Promise.withResolvers(),
    handled = Promise.withResolvers();
  await page.route(
    path,
    async (route) => {
      try {
        const response = await route.fetch();
        await release.promise;
        await route.fulfill({ response });
      } catch {
        // The map may abort the old request when the visitor switches campus.
      } finally {
        handled.resolve();
      }
    },
    { times: 1 },
  );
  await activate(retry);
  await blocked;
  try {
    await showAll(map);
    await chooseFromDirectory(map, "spinning");
  } finally {
    release.resolve();
    await handled.promise;
  }
  assert.equal(
    await map.locator("[data-map-title]").innerText(),
    mapName(PUBLIC_CAMPUSES[0]),
    "a delayed register response cannot replace a different campus",
  );
  assert.equal(await map.locator("[data-section]").count(), 0);
  await overview(map);
  await openFloor();
  await map.getByText("In · " + floor.register.in, { exact: true }).waitFor();
}

async function checkUnassignedFloor(page, map, detail, mark) {
  await press(page, "#id-card");
  await press(page, "#menu-signout");
  await page.locator("#desk").waitFor();
  await page.goto(`${origin}/?campus=${detail.slug}`);
  await enter(page, "weaver", "shuttle-pass");
  const session = await page.evaluate(async () => {
    const response = await fetch("/api/session");
    return response.json();
  });
  assert.equal(session.username, "weaver");
  const building = detail.buildings.find((b) =>
    b.floors.some((f) => !session.grants.includes(f.id)),
  );
  if (!building) {
    mark("This configuration grants Weaver every Jute floor.");
    return;
  }
  const floor = building.floors.find((f) => !session.grants.includes(f.id));
  await press(page, "#open-minimap");
  await enableAerial(map);
  await chooseFromDirectory(map, detail.slug);
  await pickFloor(map, { ...floor, division: building.id }, activate);
  await settled(map);
  assert.equal(await map.locator("[data-map-title]").innerText(), floor.name);
  // What the floor receives and sends may be read by anyone; its plan and its
  // interior may not.
  const interior = map.locator(
    `[data-floor-cutaway], canvas[data-cutaway="${floor.id}"]`,
  );
  assert.match(
    await map.locator("[data-map-content]").innerText(),
    /Locked\. The card reader at its door offers a pass/,
  );
  assert.equal(await interior.count(), 0);
  await activate(map.locator("[data-map-mode]"));
  await renderer(map, "layout");
  assert.equal(await interior.count(), 0);
  mark(
    `The Weaver account could reference Jute floor ${floor.code} without opening its interior in either map mode.`,
  );
}

await audit(
  name,
  async ({ page, mark, report }) => {
    if (touch) await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(origin + "/");
    const campuses = await catalogue(page),
      home = mapFor(page, "home"),
      atlas = mapFor(page, "atlas"),
      jute = campuses.find((c) => c.slug === "jute-mill"),
      browsed = mapOnly ? [campuses[0], jute] : campuses;
    const records = new Map(),
      actions = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (/^\/api\/(session$|login$|floors\/|access\/)/.test(path))
        actions.push(path);
    });
    await home.waitFor();
    // Home opens the map in live 3D.
    await renderer(home, "webgl");
    assert.equal(
      await home.locator("[data-map-mode]").getAttribute("aria-pressed"),
      "true",
    );
    await loseDrawing(home);
    mark("The 3D map came back by itself after the device took it away.");
    for (const campus of browsed) {
      const detail = await floorDetail(page, campus.slug, campus.floors);
      await overview(home);
      const browse = await exploreCampus(page, home, campus, detail);
      records.set(campus.slug, { detail, browse });
    }
    assert.deepEqual(
      actions,
      [],
      "Browsing the public map has no session, login, floor load or access side effects",
    );
    assert.equal(await page.locator("#world canvas").count(), 0);
    mark(
      `The overview showed all ${PUBLIC_CAMPUSES.length} public campuses. Browsed building and floor references for ${browsed.length} campuses without revealing their interiors.`,
    );
    await overview(home);
    await chooseFromDirectory(home, jute.slug);
    if (!touch)
      await page.route(
        "**/api/config",
        async (route) => {
          const response = await route.fetch(),
            config = await response.json();
          await route.fulfill({
            json: { ...config, render: { ...config.render, quality: "high" } },
          });
        },
        { times: 1 },
      );
    await publicVisit(page, home, jute);
    await home.waitFor();
    await enter(page);
    await press(page, "#open-minimap");
    await overview(atlas);
    assert.equal(await page.locator(".campus-explorer").count(), 1);
    await enableAerial(atlas);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await checkGestures(page, atlas);
    const beforeMode = await camera(atlas);
    await activate(atlas.locator("[data-map-mode]"));
    await renderer(atlas, "layout");
    assert.equal(
      await atlas.locator(".park-drawing").getAttribute("data-mode"),
      "layout",
    );
    assert.deepEqual(await camera(atlas), beforeMode);
    await activate(atlas.locator("[data-map-mode]"));
    await renderer(atlas, "webgl");
    assert.deepEqual(await camera(atlas), beforeMode);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await showAll(atlas);
    await settled(atlas);
    if (!touch)
      await checkRegisterRecovery(page, atlas, records.get(jute.slug).detail);
    const before = await telemetry(page),
      url = page.url();
    for (const campus of browsed) {
      await overview(atlas);
      const record = records.get(campus.slug);
      assert.deepEqual(
        await exploreCampus(page, atlas, campus, record.detail, jute.slug),
        record.browse,
      );
      assert.equal((await telemetry(page)).floor, before.floor);
      assert.equal(page.url(), url);
    }
    mark(
      `The shared full-screen atlas preserved the camera switching modes, responded to ${touch ? "pinch" : "drag and wheel"}, and browsed the same ${browsed.length} campuses. Remote actions call the car in place.`,
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await overview(atlas);
    const juteBrowse = await exploreCampus(
      page,
      atlas,
      jute,
      records.get(jute.slug).detail,
      jute.slug,
    );
    await checkGrantedFloor(page, atlas, report, juteBrowse.floor);
    if (!touch) assert.equal(report.floorQuality, "high");
    mark(
      "A current campus floor pass opened the moving 3D floor and its registered layout in the atlas.",
    );
    await page.locator("#links").waitFor();
    assert.equal(
      await page.locator("#go-to-door").isVisible(),
      true,
      "the way in is in the same panel as the floor",
    );
    assert.equal((await listedFloors(page, { touch })).length, jute.floors);
    await press(page, "#closemap");
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (mapOnly) {
      await checkUnassignedFloor(
        page,
        atlas,
        records.get(jute.slug).detail,
        mark,
      );
      return;
    }
    // Independent first visits exercise the local gate, grants, ordered catalogue
    // and meshes at every campus. Driven transfers have a dedicated journey audit.
    for (const campus of [jute, ...campuses.filter((c) => c !== jute)]) {
      if (campus.slug !== jute.slug) {
        await page.goto(origin + "/?campus=" + campus.slug);
        await home.waitFor();
        await enter(page);
      }
      const t = await telemetry(page),
        rec = records.get(campus.slug),
        gate = rec.detail.gate;
      assert.deepEqual(t.position, [gate.x, gate.y, gate.z]);
      await press(page, "#open-minimap");
      const ids = await listedFloors(page, { touch });
      assert.deepEqual(
        ids,
        rec.detail.buildings.flatMap((b) => b.floors.map((f) => f.id)),
      );
      await press(page, "#closemap");
      mark(campus.slug + " · gate visit, " + ids.length + " floor entries");
    }
    await page.goto(origin + "/?campus=park");
    await enter(page);
    await press(page, "#open-minimap");
    await atlas.locator("[data-map-drawing]").waitFor();
    assert.equal((await listedFloors(page, { touch })).length, 64);
    await press(page, "#closemap");
    mark("The compact regression campus retained its 64 floors.");
    await checkUnassignedFloor(
      page,
      atlas,
      records.get(jute.slug).detail,
      mark,
    );
  },
  { touch },
);
