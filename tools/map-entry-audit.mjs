import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { build } from "vite";
import { GATEHOUSE, WORLD } from "../core/world.js";
import { mapName } from "../src/map-names.js";
import { siteOf } from "../shared/site.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";

const files = "test-results/entry-build";
const port = process.env.PARK_ENTRY_AUDIT_PORT ?? "4206";
await build({
  mode: "production",
  logLevel: "error",
  build: { outDir: files },
});
const server = spawn(process.execPath, ["server/start.js"], {
  stdio: "ignore",
  env: {
    ...process.env,
    PORT: port,
    PARK_FILES: files,
    PARK_DATABASE_URL: "memory",
    PARK_ENV_FILE: "",
    PARK_BKASH: "01700000000",
  },
});
process.env.PARK_URL = "http://127.0.0.1:" + port;
const {
  enterPark,
  audit,
  logOutFromLanding,
  openPage,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
} = await import("./kit.mjs");
const { juteCamera: aimWithPointer } = await import("./jute-camera.mjs");
// Every public visit starts at the visitor centre on the river.
const entrance = siteOf(WORLD.arrival.slug),
  jute = siteOf("jute-mill");

async function checkPanelEdges(map, selector = ".map-index") {
  const search = await map.locator(".map-search").boundingBox(),
    panel = await map.locator(selector).boundingBox();
  assert.ok(panel && search && search.width > 0, selector);
  const near = (a, b, what) =>
    assert.ok(Math.abs(a - b) < 1, `${selector} ${what}: ${a} and ${b}`);
  near(panel.x + panel.width, search.x + search.width, "right edge");
  // Beside a place's name the search is one button in the same line; open,
  // its results hang from it as one card.
  if (selector === ".map-index") {
    near(panel.y, search.y, "top");
    assert.ok(search.width < 50, "the search is one button");
  } else {
    near(panel.x, search.x, "left edge");
    near(panel.y, search.y + search.height, "top");
  }
}

// The place panel has no button of its own. A broad search offers its
// results by kind, each row tagged with its kind and kept to one line.
async function checkResults(map, press) {
  assert.equal(await map.locator(".map-panel-toggle").count(), 0);
  const search = map.getByRole("combobox", { name: "Search the park" }),
    directory = map.locator("[data-map-directory]"),
    kinds = map.locator(".map-result-kinds"),
    committed = await search.inputValue();
  await press(search);
  await search.fill("dye");
  await kinds.waitFor();
  await checkPanelEdges(map, ".map-directory-pop");
  const offered = await kinds
    .locator("button")
    .evaluateAll((buttons) => buttons.map((b) => b.dataset.resultKind));
  assert.equal(offered[0], "");
  assert.ok(offered.includes("building") && offered.includes("floor"));
  const rows = await directory.getByRole("option").evaluateAll((options) =>
    options.map((option) => ({
      tag: option.querySelector(".map-result-tag")?.textContent,
      height: option.getBoundingClientRect().height,
    })),
  );
  assert.ok(rows.length > 1);
  assert.ok(rows.every(({ tag }) => tag));
  assert.ok(rows.every(({ height }) => height <= 56));
  const floors = kinds.locator('[data-result-kind="floor"]');
  await press(floors);
  assert.equal(await floors.getAttribute("aria-pressed"), "true");
  // The kind buttons are reached with Tab from Find and work with the keys.
  const all = kinds.locator('[data-result-kind=""]');
  await map.getByRole("button", { name: "Find places" }).focus();
  await map.page().keyboard.press("Tab");
  assert.equal(await all.evaluate((b) => b === document.activeElement), true);
  await map.page().keyboard.press("Enter");
  assert.equal(await all.getAttribute("aria-pressed"), "true");
  await floors.focus();
  await map.page().keyboard.press("Enter");
  assert.equal(await floors.getAttribute("aria-pressed"), "true");
  assert.equal(await directory.isVisible(), true);
  assert.deepEqual(
    await directory
      .getByRole("option")
      .evaluateAll((options) => [
        ...new Set(options.map((option) => option.dataset.resultType)),
      ]),
    ["floor"],
  );
  assert.equal(await search.inputValue(), "dye");
  await search.press("Escape");
  assert.equal(await directory.isVisible(), false);
  assert.equal(await search.inputValue(), committed);
  assert.equal(await map.locator(".map-index").isVisible(), true);
  await checkPanelEdges(map);
}

function trackFlight(map) {
  return map.locator("[data-map-drawing]").evaluate((drawing) => {
    const frames = new Set();
    drawing.flight = new Promise((done) => {
      const monitor = new MutationObserver(() => {
        frames.add(drawing.getAttribute("viewBox"));
        if (drawing.dataset.moving === "false" && frames.size > 1) finish();
      });
      const timer = setTimeout(() => finish(), 2500);
      function finish() {
        clearTimeout(timer);
        monitor.disconnect();
        done(frames.size);
      }
      monitor.observe(drawing, { attributeFilter: ["viewBox", "data-moving"] });
    });
  });
}

async function checkEntrance(page, device, touch) {
  const { x, y, z } = entrance.entryApproach,
    laneZ = entrance.gate.z + GATEHOUSE.lane.z,
    target = [x + 0.3, 0, entrance.gate.z + GATEHOUSE.reception.z + 0.45],
    frame = (step) =>
      page.screenshot({
        path: resolve(results, `entrance-${device}-${step}.jpg`),
        quality: 85,
      });
  const start = await telemetry(page);
  const guide = page.locator("#hud-hint"),
    guideDone = (step) =>
      guide.locator(`[data-guide="${step}"][data-done]`).count();
  await guide.waitFor({ state: "visible" });
  assert.equal(await guide.locator("[data-done]").count(), 0);
  assert.deepEqual(start.position, [x, y, z]);
  assert.equal(start.floor, null);
  assert.equal(start.shuttle.riding, false);
  await frame("outside");
  await page.waitForTimeout(230);
  await frame("outside-still");
  if (!touch) {
    for (const [key, boundary, direction] of [
      ["ArrowUp", laneZ - 0.8, -1],
      ["ArrowDown", z - 0.3, 1],
    ]) {
      await page.keyboard.down(key);
      try {
        await waitFor(
          page,
          (t, { boundary, direction }) =>
            (t.position[2] - boundary) * direction > 0,
          { boundary, direction },
        );
      } finally {
        await page.keyboard.up(key);
      }
      await waitFor(page, (t) => t.walkingSpeed === 0);
      assert.equal((await telemetry(page)).position[0], x);
      await frame(direction < 0 ? "keyboard-in" : "keyboard-out");
    }
    // Walking with the keys counts as the guide's first step.
    assert.equal(await guideDone("walk"), 1);
  }

  const point = async (...world) => {
    const [sx, sy] = await screenPoint(page, ...world);
    if (touch) await page.touchscreen.tap(sx, sy);
    else await page.mouse.click(sx, sy);
  };
  if (!touch) {
    await page.mouse.move(...(await screenPoint(page, ...target)));
    await waitFor(page, (t) => t.hover?.kind === "ground");
  }
  await point(...target);
  await waitFor(
    page,
    (t, { x, laneZ }) =>
      Math.abs(t.position[0] - x) < 0.34 &&
      t.position[2] < laneZ &&
      t.position[2] > laneZ - 1,
    { x, laneZ },
  );
  await frame("crossing");
  assert.equal(await guideDone("walk"), 1);
  assert.ok((await telemetry(page)).events["ground:chosen"] >= 1);
  assert.equal(await guideDone("talk"), 0);
  await waitFor(
    page,
    (t, [x, , z]) =>
      t.walkingSpeed === 0 &&
      Math.hypot(t.position[0] - x, t.position[2] - z) < 0.35,
    target,
  );
  const inside = await telemetry(page);
  // The lane's reader read the card at each crossing, and the gate guard
  // logged it: in, out again by keyboard, and in by the selected ground.
  const crossings = touch ? ["in"] : ["in", "out", "in"];
  assert.equal(inside.events["gate:lane"], crossings.length);
  assert.deepEqual(
    inside.gateLog.map((entry) => entry.direction),
    crossings,
  );
  const terminal = page.locator("#crew-radio");
  assert.equal(inside.floor, null);
  assert.equal(inside.shuttle.riding, false);
  assert.equal(inside.events["crew:addressed"], undefined);
  assert.equal(await terminal.isVisible(), false);
  await frame("inside");

  const aim = await aimWithPointer(page, touch),
    receptionist = [
      entrance.gate.x + GATEHOUSE.reception.x,
      1.31,
      entrance.gate.z + GATEHOUSE.reception.z + 0.75,
    ];
  await aim((x + receptionist[0]) / 2, 1.31, target[2] - 1);
  await frame("pan");
  await aim(...receptionist);
  assert.deepEqual((await telemetry(page)).position, inside.position);
  assert.equal(await terminal.isVisible(), false);
  await point(...receptionist);
  await terminal.waitFor({ state: "visible" });
  assert.equal(
    await terminal.locator("strong").innerText(),
    "Gate receptionist",
  );
  await waitFor(page, (t) => t.events["crew:addressed"] === 1);
  // The receptionist's briefing appears in the guide once they are asked.
  assert.equal(await guideDone("talk"), 1);
  // On an upright phone the conversation takes the guide's place.
  assert.equal(await guide.isVisible(), !touch);
  if (!touch)
    assert.equal(await guide.locator(".guide-brief").isVisible(), true);
  await frame("reception");
  const end = terminal.getByRole("button", { name: "End conversation" });
  if (touch) await end.tap();
  else await end.click();
  await terminal.waitFor({ state: "hidden" });
  await guide.locator(".guide-brief").waitFor({ state: "visible" });
  await frame("briefing");

  // The receptionist's tray: one selection issues the card and ear defenders.
  const tray = [
    entrance.gate.x + GATEHOUSE.kit.x,
    1.2,
    entrance.gate.z + GATEHOUSE.kit.z,
  ];
  await aim(...tray);
  assert.equal(await guideDone("kit"), 0);
  if (!touch) {
    await page.mouse.move(...(await screenPoint(page, ...tray)));
    await waitFor(page, (t) => /pass and ear defenders/.test(t.hover?.prompt));
  }
  // The notice goes after a few seconds, so it is watched for from the press.
  const noticed = page
    .locator("#access-note")
    .getByText(/ear defenders/)
    .waitFor();
  noticed.catch(() => {});
  await point(...tray);
  await waitFor(page, (t) => t.events["kit:issued"] === 1);
  await noticed;
  assert.equal(await guideDone("kit"), 1);
  // Outside, the issued ear defenders hang round the neck.
  assert.equal((await telemetry(page)).ears, "neck");
  // Seen from behind the figure: the visitor's own ear defenders.
  await page.keyboard.press("v");
  await page.waitForTimeout(900);
  await frame("ears-neck");
  await page.keyboard.press("v");
  await page.waitForTimeout(900);
  assert.deepEqual((await telemetry(page)).position, inside.position);
  await frame("kit");
  await point(...tray);
  await page.waitForTimeout(400);
  assert.equal((await telemetry(page)).events["kit:issued"], 1);
}

try {
  for (let checks = 0; ; checks++) {
    if (
      await fetch(origin + "/api/health").then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (checks >= 80)
      throw Error("The public entry audit server did not start");
    await new Promise((done) => setTimeout(done, 250));
  }
  await audit("map-entry", async ({ page, mark, report }) => {
    const { page: phone, errors } = await openPage(page.context().browser(), {
      touch: true,
      viewport: { width: 390, height: 844 },
    });
    try {
      for (const [screen, device] of [
        [page, "desktop"],
        [phone, "phone"],
      ]) {
        const touch = device === "phone";
        const press = (locator) => (touch ? locator.tap() : locator.click());
        await screen.emulateMedia({ reducedMotion: "no-preference" });
        if (!touch) await screen.setViewportSize({ width: 1440, height: 900 });
        if (touch)
          await screen.addInitScript(() => {
            Object.defineProperty(navigator, "deviceMemory", { value: 2 });
          });
        await screen.route("**/api/config", async (request) => {
          const response = await request.fetch(),
            json = await response.json();
          json.render.quality = touch ? "auto" : "high";
          await request.fulfill({ response, json });
        });
        const session = await screen.request.post(origin + "/api/login", {
          data: { username: "visitor", password: "loom-pass" },
        });
        assert.ok(session.ok());
        await screen.goto(
          origin + "/?campus=jute-mill&floor=F02&visit=continue",
        );
        const map = screen.locator("#home-map .campus-explorer"),
          search = map.getByRole("combobox", { name: "Search the park" }),
          directory = map.locator("[data-map-directory]");
        await search.waitFor();
        // Home opens the map in live 3D.
        await map.and(screen.locator('[data-renderer="webgl"]')).waitFor();
        assert.equal(
          await map.locator("[data-map-mode]").getAttribute("aria-pressed"),
          "true",
        );
        assert.equal(await screen.locator("#world canvas").count(), 0);
        await press(search);
        assert.equal(
          await directory.locator("button").count(),
          PUBLIC_CAMPUSES.length,
        );
        await search.press("Enter");
        assert.equal(await map.getAttribute("data-level"), "overview");
        await search.fill("no matching campus");
        assert.equal(await directory.locator("button").count(), 0);
        await map.getByText("No matching places or equipment.").waitFor();
        await press(map.getByRole("button", { name: "Find places" }));
        assert.equal(await map.getAttribute("data-level"), "overview");
        if (touch) {
          await press(map.getByRole("button", { name: "Clear search" }));
          assert.equal(await search.inputValue(), "");
          assert.equal(
            await directory.getByRole("option").count(),
            PUBLIC_CAMPUSES.length,
          );
          await search.fill("JU");
          await trackFlight(map);
          await press(directory.locator("[data-pick-campus='jute-mill']"));
        } else {
          await search.fill("mill");
          const options = await directory
            .getByRole("option")
            .evaluateAll((nodes) => nodes.map((node) => node.id));
          assert.ok(options.length > 1);
          const index = options.indexOf("map-place-jute-mill");
          assert.ok(index >= 0);
          for (let step = options.length; step > index; step--)
            await search.press("ArrowUp");
          assert.equal(
            await search.getAttribute("aria-activedescendant"),
            options[index],
          );
          assert.equal(
            await directory.getByRole("option", { selected: true }).count(),
            1,
          );
          await trackFlight(map);
          await search.press("Enter");
        }
        const panel = map.locator(".map-index");
        await panel.getByRole("heading", { name: /jute/i }).waitFor();
        assert.equal(await search.inputValue(), "Jute mill");
        assert.equal(await search.getAttribute("aria-expanded"), "false");
        assert.ok(
          (await map
            .locator("[data-map-drawing]")
            .evaluate((drawing) => drawing.flight)) >= 2,
        );
        await checkResults(map, press);
        const size = await panel.boundingBox(),
          bounds = await map.boundingBox();
        assert.ok(size.height <= 280);
        assert.ok(
          size.width * size.height < bounds.width * bounds.height * 0.31,
        );
        await map.screenshot({
          path: resolve(results, `compact-map-${device}.png`),
        });
        await press(panel.locator("[data-pick-building]").first());
        await checkPanelEdges(map);
        const listed = panel.locator("[data-floor-id]").first();
        if (await listed.count()) await press(listed);
        await checkPanelEdges(map);
        assert.equal(await map.locator("[data-map-visit]").count(), 0);
        assert.equal(await map.locator("[data-floor-cutaway]").count(), 0);
        await press(search);
        await search.fill("wool");
        await search.press("Escape");
        assert.equal(await directory.isVisible(), false);
        assert.equal(await panel.isVisible(), true);
        assert.equal(await search.inputValue(), "Jute mill");
        await press(search);
        await search.fill("silk");
        await press(screen.locator("#desk .hero h1"));
        assert.equal(await search.getAttribute("aria-expanded"), "false");
        assert.equal(await search.inputValue(), "Jute mill");
        for (const [query, type] of [
          ["JU D01", "building"],
          ["jute-mill/D01/1", "floor"],
          ["Jute bale moisture meter", "equipment"],
        ]) {
          await press(search);
          await search.fill(query);
          const result = directory
            .locator(`[data-result-type="${type}"]`)
            .first();
          await press(result);
          assert.match(await panel.innerText(), /jute/i);
          assert.equal(
            await map.locator("[data-floor-cutaway], [data-map-visit]").count(),
            0,
          );
        }
        await panel
          .getByText("Jute bale moisture meter", { exact: false })
          .waitFor();
        await press(map.getByRole("button", { name: "Show all campuses" }));
        assert.equal(await panel.isVisible(), false);
        assert.equal(await search.inputValue(), "");
        assert.match(screen.url(), /campus=jute-mill/);
        await press(
          screen.locator('#landing-passes li[data-plan="floor"] button'),
        );
        const campus = screen.locator("#buy-campus"),
          floors = screen.locator("#buy-floor");
        assert.equal(
          await campus.locator("option").count(),
          PUBLIC_CAMPUSES.length,
        );
        await campus.selectOption(jute.slug);
        assert.equal(
          await floors.locator("option").count(),
          jute.floors.length,
        );
        await floors.selectOption(String(jute.floors[1].id));
        assert.match(
          await screen.locator("#buy-price").innerText(),
          new RegExp(jute.floors[1].code),
        );
        await press(screen.locator("#buy-close"));
        await logOutFromLanding(screen);
        await press(screen.locator("#open-signin"));
        await screen.locator("#username").fill("visitor");
        await screen.locator("#password").fill("loom-pass");
        await press(screen.locator("#enter"));
        await enterPark(screen, { touch });
        await screen.waitForFunction(
          () => document.querySelector("#world canvas")?.dataset.telemetry,
        );
        assert.equal(await screen.locator("#atlas").isVisible(), false);
        await checkEntrance(screen, device, touch);
        mark(
          `${device} started outside the pedestrian lane, crossed it with ${touch ? "one direct tap" : "an off-center click and the arrow keys"}, used the physical receptionist and collected the pass and kit from the counter tray.`,
        );
        if (touch) await screen.setViewportSize({ width: 320, height: 700 });
        await press(screen.locator("#open-minimap"));
        // Opening the atlas finishes the guide; it steps aside while the atlas
        // covers the view and is remembered as done in this browser.
        const guide = screen.locator("#hud-hint");
        assert.equal(
          await guide.locator('[data-guide="atlas"][data-done]').count(),
          1,
        );
        assert.equal(await guide.getAttribute("data-complete"), "");
        assert.equal(await guide.isVisible(), false);
        assert.equal(
          await screen.evaluate(() =>
            localStorage.getItem("tourfactory.guided"),
          ),
          "1",
        );
        mark(
          `${device} finished the first-minute guide by walking, asking the receptionist for the briefing, collecting the kit and opening the atlas.`,
        );
        const atlas = screen.locator("#atlas-map .campus-explorer"),
          atlasSearch = atlas.getByRole("combobox", {
            name: "Search the park",
          }),
          back = await screen.locator("#closemap").boundingBox(),
          searchBox = await atlasSearch.boundingBox();
        assert.ok(searchBox.x + searchBox.width <= back.x);
        // The map opens on the campus the visitor is on.
        await screen.locator("#map-home").waitFor({ state: "visible" });
        await atlas.and(screen.locator('[data-renderer="webgl"]')).waitFor();
        const zoom = await atlas.locator(".map-zoom-controls").boundingBox(),
          controls = await atlas.locator("[data-map-mode]").boundingBox();
        // One column of buttons at the right: leave, the view, the zoom.
        assert.ok(back.y < controls.y && controls.y < zoom.y);
        for (const box of [controls, zoom])
          assert.ok(
            Math.abs(box.x + box.width - back.x - back.width) < 1,
            "the map's buttons stand in one column",
          );
        await press(atlasSearch);
        await atlasSearch.fill("jute");
        await press(atlas.getByRole("button", { name: "Find places" }));
        await atlas
          .getByRole("button", { name: "Call car to this campus" })
          .waitFor();
        await screen.waitForFunction(
          () =>
            document.querySelector("#atlas [data-map-drawing]")?.dataset
              .moving === "false",
        );
        await checkResults(atlas, press);
        assert.equal(await atlas.locator("a[data-map-visit]").count(), 0);
        await atlas.screenshot({
          path: resolve(results, `compact-atlas-${device}.png`),
        });
        await press(screen.locator("#atlas [data-map-here]"));
        await screen.locator("#map-home").waitFor({ state: "visible" });
        assert.equal(await atlasSearch.inputValue(), mapName(entrance));
        await atlas.getByRole("heading", { name: entrance.name }).waitFor();
        await press(screen.locator("#closemap"));
        // Back in the park, "you are ready" shows for a moment and goes.
        await guide.locator(".guide-done").waitFor({ state: "visible" });
        await guide.waitFor({ state: "hidden", timeout: 8000 });
        mark(
          `${device} selected a preview and a remote pass, then entered at the park's pedestrian approach despite a stale campus and floor URL.`,
        );
      }
      // A visitor who does not want the guide can skip it at once.
      const fresh = await openPage(page.context().browser());
      try {
        await fresh.page.goto(origin + "/");
        await logOutFromLanding(fresh.page);
        await fresh.page.locator("#open-signin").click();
        await fresh.page.locator("#username").fill("visitor");
        await fresh.page.locator("#password").fill("loom-pass");
        await fresh.page.locator("#enter").click();
        await enterPark(fresh.page);
        const skip = fresh.page.locator("#guide-skip");
        await skip.waitFor({ state: "visible" });
        await skip.click({ position: { x: 7, y: 6 } });
        await fresh.page.locator("#hud-hint").waitFor({ state: "hidden" });
        assert.equal(
          await fresh.page.evaluate(() =>
            localStorage.getItem("tourfactory.guided"),
          ),
          "1",
        );
        assert.deepEqual(fresh.errors, []);
        mark("An off-center click on Skip dismissed the guide for good.");
      } finally {
        await fresh.page.context().close();
      }
      assert.deepEqual(errors, []);
      report.devices = ["desktop", "Pixel 7"];
      report.entranceTiers = { desktop: "high", phone: "adaptive low" };
    } finally {
      await phone.context().close();
    }
  });
} finally {
  server.kill();
}
