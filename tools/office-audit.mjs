import assert from "node:assert/strict";
import { checkGuardShirt } from "./guard-shirt-check.mjs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FACADE_ENTRY_HALF_WIDTH } from "../core/building-forms.js";
import { objectCode } from "../core/codes.js";
import { bandFrontOf, lineHallOf } from "../core/line-layout.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { entranceTrack } from "../core/entrance-track.js";
import { checkPenStroke, penPoint } from "./guard-pen-check.mjs";
import { STOREY_HEIGHT } from "../core/world.js";
import { adaptRender } from "../core/quality.js";
import { siteOf } from "../shared/site.js";
import { DOOR_GUARD } from "../src/guard-station.js";
import {
  DOOR_POST_NOTICES,
  doorPostNoticeFaceZ,
} from "../src/door-post-notices.js";
import { checkGuardRadio, dragAcross } from "./guard-radio-check.mjs";
import { juteCamera as aimWithPointer } from "./jute-camera.mjs";
import {
  audit,
  chooseFloor,
  logOutFromLanding,
  origin,
  results,
  screenPoint,
  telemetry,
  waitFor,
  enterPark,
} from "./kit.mjs";

const touch = process.argv.includes("--finger");
const sampleOnly = process.argv.includes("--sample");
const visitorPost = process.argv.includes("--visitor-post");
// Keep local reproductions away from the full audit reports.
const interior = !visitorPost && process.argv.includes("--interior");
const postOnly =
  visitorPost || (!interior && process.argv.includes("--post-only"));
const name = sampleOnly
  ? touch
    ? "office-sample-touch"
    : "office-sample"
  : visitorPost
    ? touch
      ? "visitor-post-touch"
      : "visitor-post"
    : `office${touch ? "-touch" : ""}${interior ? "-interior" : postOnly ? "-post-only" : ""}`;
const quality = touch ? "auto" : "high";
const visitorPurpose = "Visitor centre visit";
const guardCheckResult = "Account and purpose checked";
const press = (locator) => (touch ? locator.tap() : locator.click());
const hit = (page, x, y) =>
  touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
const visitorFixtures = [
  ["C23F1E113", "desk", "Guard desk"],
  ["C23F1E114", "chair", "Guard chair"],
  ["C23F1E115", "register", "Floor entry register"],
  ["C23F1E116", "radio", "Two-way radio handset"],
  ["C23F1E117", "detector", "Hand-held metal detector"],
  ["C23F1E118", "torch", "Torch"],
  ["C23F1E119", "whistle", "Whistle"],
  ["C23F1E120", "key-box", "Staff emergency key box"],
];
const campuses = [
  [12, "testing-laboratory", 33],
  [14, "container-depot", 19],
  [23, "visitor-centre", 6],
];

async function publicCatalogues(page) {
  const checked = [];
  for (const [id, slug, count] of campuses) {
    const response = await page.request.get(`${origin}/api/campuses/${slug}`);
    assert.equal(response.status(), 200, slug);
    const catalogue = await response.json();
    const floors = catalogue.buildings.flatMap((b) => b.floors);
    assert.equal(floors.length, count, slug);
    assert.ok(
      floors.every(
        (floor, i) =>
          floor.code === `C${id}F${id === 23 ? [1, 2, 6, 3, 4, 5][i] : i + 1}`,
      ),
      `${slug} keeps the published floor codes in building order`,
    );
    const sources =
      id === 23
        ? [
            [23, "visitor-centre"],
            [13, "buying-office"],
            [22, "teaching-block"],
          ]
        : [[id, slug]];
    if (id === 23) {
      assert.equal(catalogue.name, "Offices");
      assert.deepEqual(
        catalogue.buildings.map((b) => [b.name, b.floors.length]),
        [
          ["Visitor centre", 1],
          ["Buying office", 2],
          ["Teaching block", 3],
        ],
      );
    }
    for (const [number, source] of sources) {
      const register = JSON.parse(
        readFileSync(
          new URL(
            "../docs/campus-register/" + number + "-" + source + ".json",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      const assigned = floors.filter((f) => f.registerSlug === source);
      const installed = assigned.flatMap((f) => f.registers.map((s) => s.id));
      assert.deepEqual(
        installed.sort(),
        register.sections
          .filter((s) => !s.perFloor)
          .map((s) => s.id)
          .sort(),
        source + " working sections",
      );
      const post = register.sections.find((s) => s.perFloor);
      assert.ok(post);
      for (const floor of assigned)
        assert.deepEqual(floor.doorPost, post, floor.code);
    }
    checked.push({ slug, floors: count });
  }
  return checked;
}

async function accountSession(page) {
  const response = await page.request.get(`${origin}/api/session`);
  assert.equal(response.status(), 200);
  return response.json();
}

async function floorRegisterRows(dialog) {
  await dialog.waitFor();
  const table = dialog.getByRole("table", { name: "Floor register visits" });
  const rows = table.locator("tbody tr");
  if (
    await dialog
      .getByText("No crossings recorded.", { exact: true })
      .isVisible()
  ) {
    assert.equal(await rows.count(), 0);
    return [];
  }
  await table.waitFor();
  assert.deepEqual(await table.getByRole("columnheader").allTextContents(), [
    "Pass",
    "Visitor",
    "Floor",
    "Entry",
    "Exit",
    "Purpose",
    "Status",
    "Guard check",
  ]);
  return rows.evaluateAll((rows) =>
    rows.map(({ cells }) => {
      const [pass, visitor, floor, entry, exit, purpose, status, guardCheck] =
        cells;
      const value = (cell) => cell.textContent.trim();
      const time = (cell) => ({
        text: value(cell),
        dateTime: cell.querySelector("time")?.dateTime ?? null,
      });
      return {
        pass: value(pass),
        visitor: value(visitor),
        floor: value(floor),
        entry: time(entry),
        exit: time(exit),
        purpose: value(purpose),
        status: value(status),
        guardCheck: value(guardCheck),
      };
    }),
  );
}

function checkCrossingTime({ text, dateTime }, start, end, direction) {
  const time = Date.parse(dateTime);
  assert.ok(
    text && time >= start && time <= end,
    `${direction} timestamp matches the keyboard crossing`,
  );
}

async function observeGuardDuty(page, confirmation) {
  await page.evaluate((confirmation) => {
    const canvas = document.querySelector("#world canvas");
    const note = document.querySelector("#access-note");
    const samples = (window.guardDutySamples = []);
    const sample = () => {
      const { events, floorGuard, guardReview } = JSON.parse(
        canvas.dataset.telemetry,
      );
      if (!floorGuard?.visible) return;
      samples.push({
        crossings: events["door:crossed"] ?? 0,
        floor: floorGuard.floor,
        duty: floorGuard.duty,
        reviews: floorGuard.reviews,
        passCheck: floorGuard.passCheck,
        confirmed: !note.hidden && note.textContent.trim() === confirmation,
        pose: guardReview,
        x: floorGuard.x,
        z: floorGuard.z,
      });
    };
    sample();
    new MutationObserver(sample).observe(canvas, {
      attributes: true,
      attributeFilter: ["data-telemetry"],
    });
  }, confirmation);
}

async function observeAtlasTap(page) {
  await page.evaluate(() => {
    const button = document.querySelector("#open-minimap"),
      atlas = document.querySelector("#atlas"),
      events = [];
    const name = (node) => node?.id || node?.nodeName || null;
    const record = (event) => {
      const touch = event.changedTouches?.[0],
        x = touch?.clientX ?? event.clientX,
        y = touch?.clientY ?? event.clientY;
      const entry = {
        type: event.type,
        at: Math.round(event.timeStamp),
        target: name(event.target),
        hit: name(document.elementFromPoint(x, y)),
        onButton: button.contains(event.target),
        inAtlas: atlas.contains(event.target),
        pointer: event.pointerType,
        pointerId: event.pointerId,
        touchId: touch?.identifier,
        touches: event.touches?.length,
        point: [x, y],
      };
      events.push(entry);
      if (events.length > 32) events.shift();
      setTimeout(() => {
        entry.prevented = event.defaultPrevented;
        entry.atlasOpen = !atlas.hidden;
      }, 0);
    };
    for (const type of [
      "touchstart",
      "touchend",
      "touchcancel",
      "pointerdown",
      "pointerup",
      "pointercancel",
      "gotpointercapture",
      "lostpointercapture",
      "click",
    ])
      document.addEventListener(type, record, { capture: true, passive: true });
    window.atlasTapTrace = () => {
      const { x, y, width, height } = button.getBoundingClientRect();
      const center = document.elementFromPoint(x + width / 2, y + height / 2);
      return {
        box: [x, y, width, height],
        center: name(center),
        centerHitsButton: button.contains(center),
        atlasOpen: !atlas.hidden,
        touchWalking: document.body.hasAttribute("data-touch-walking"),
        events,
      };
    };
  });
}

async function atlasCounts(page) {
  const { events } = await telemetry(page);
  return [events["map:opened"] ?? 0, events["map:closed"] ?? 0];
}

async function expectAtlasOpen(page, [opened, closed]) {
  await page.locator("#atlas").waitFor();
  await waitFor(page, (t, n) => t.events["map:opened"] >= n, opened + 1);
  assert.deepEqual(await atlasCounts(page), [opened + 1, closed]);
}

async function rejectMinimapGestures(page, minimap) {
  const bounds = await minimap.boundingBox();
  assert.ok(bounds);
  const x = bounds.x + bounds.width - 18,
    y = bounds.y + bounds.height / 2;
  const counts = await atlasCounts(page);
  await dragAcross(page, [x, y], true);
  const driver = await page.context().newCDPSession(page);
  try {
    const send = (type, touchPoints) =>
      driver.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [{ x, y, id: 1 }]);
    await send("touchCancel", []);
    await send("touchStart", [{ x, y, id: 1 }]);
    await send("touchStart", [
      { x, y, id: 1 },
      { x: x + 40, y, id: 2 },
    ]);
    await send("touchEnd", []);
  } finally {
    await driver.detach();
  }
  await page.waitForTimeout(350);
  assert.equal(await page.locator("#atlas").isVisible(), false);
  assert.deepEqual(await atlasCounts(page), counts);
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    report.consoleErrors = consoleErrors;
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

    const site = siteOf("visitor-centre");
    const floor = site.floors[visitorPost ? 0 : 1];
    const building = site.building(floor.division);
    const doorZ = building.z + building.shell.hallHalfDepth;
    const fixtures = floor.doorPost.fixtures;
    if (visitorPost) {
      assert.deepEqual(
        fixtures?.map(({ code, form, name }) => [code, form, name]),
        visitorFixtures,
      );
      const chair = fixtures[1];
      assert.equal(chair.seatHeight, 0.47, "E114 seat surface height");
      assert.ok(
        chair.size[1] > chair.seatHeight && chair.size[0] !== chair.size[2],
        "E114 keeps a distinct overall height and rectangular footprint",
      );
      assert.ok(
        chair.backInset > 0 && chair.upperSlatTopGap > 0,
        "E114 includes a rear slat assembly",
      );
      // Observe the fixture plaques and each real redraw of the desk's book.
      await page.addInitScript(
        ({ titles, header, radioHeading }) => {
          const fill = CanvasRenderingContext2D.prototype.fillText;
          window.guardPlaques = [];
          window.guardRadioInk = [];
          window.floorRegisterInk = [];
          let book, plate;
          CanvasRenderingContext2D.prototype.fillText = function (
            words,
            ...args
          ) {
            const result = fill.call(this, words, ...args);
            if (titles.includes(words)) window.guardPlaques.push(words);
            if (words === header) {
              book = this;
              window.floorRegisterInk = [];
            }
            if (this === book) window.floorRegisterInk.push(words);
            if (words === radioHeading) {
              plate = this;
              window.guardRadioInk.push([]);
            }
            if (this === plate) window.guardRadioInk.at(-1).push(words);
            return result;
          };
        },
        {
          titles: fixtures.map(({ name, code }) => `${name}  ·  ${code}`),
          header: `FLOOR ENTRY · ${floor.code}`,
          radioHeading: `Training radio · ${fixtures.find(({ form }) => form === "radio").code}`,
        },
      );
      report.fixturePlaques = [];
      report.floorRegister = {};
      report.guardDuty = {};
    }
    const bookInk = async (stage) => {
      const pageText = await page.evaluate(() => window.floorRegisterInk);
      assert.equal(pageText?.[0], `FLOOR ENTRY · ${floor.code}`, stage);
      report.floorRegister[stage] = pageText;
      return pageText;
    };
    let readRegisterAtDesk, guardPost;
    const aim = await aimWithPointer(page, touch);
    const shot = async (frame) => {
      const file = `${name}-${frame}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const checkFloorMap = async () => {
      const atlas = page.locator("#atlas");
      const toggle = atlas.locator("[data-map-mode]");
      if ((await toggle.getAttribute("aria-pressed")) === "true")
        await press(toggle);
      if (visitorPost) {
        const cutaway = atlas.locator(
          `[data-floor-cutaway="${floor.address}"]`,
        );
        await cutaway.waitFor();
        assert.equal(
          await cutaway.getAttribute("data-layout-basis"),
          "Visitor centre, design layout",
        );
        const post = atlas.locator(".section-register").filter({
          has: page.getByRole("heading", { name: "Floor door security" }),
        });
        await post.waitFor();
        await press(post.locator("summary").first());
        await press(post.locator("summary").filter({ hasText: /^Records$/ }));
        await post
          .getByText("Floor entry and exit log", { exact: true })
          .waitFor();
        return;
      }
      await atlas.locator("[data-office-room]").first().waitFor();
      const layout = lineHallOf(building, floor);
      assert.equal(
        await atlas.locator("[data-office-room]").count(),
        layout.rooms.length,
      );
      assert.equal(
        await atlas.locator("[data-office-entry]").count(),
        layout.rooms.length,
      );
      assert.equal(
        await atlas.locator("[data-office-partition]").count(),
        layout.partitions.length,
      );
      const merchandising = atlas.locator(".section-register").filter({
        has: page.getByRole("heading", {
          name: "Merchandising desks and time-and-action boards",
        }),
      });
      await merchandising.waitFor();
      await press(merchandising.locator("summary").first());
      await press(
        merchandising.locator("summary").filter({ hasText: /^Records$/ }),
      );
      await merchandising
        .getByText("Time-and-action calendar", { exact: true })
        .waitFor();
      await press(
        merchandising
          .locator("summary")
          .filter({ hasText: /^Crew per shift$/ }),
      );
      await merchandising.getByText(/Merchandiser × 10/).waitFor();
      await press(
        merchandising.locator("summary").filter({ hasText: /^Machines$/ }),
      );
      await merchandising
        .getByText(/Merchandising desk computer × 18/)
        .waitFor();
      await atlas
        .getByRole("heading", { name: "Floor door security" })
        .waitFor();
    };
    const goToDoor = async (number) => {
      const trace = visitorPost && touch;
      const before = trace && (await atlasCounts(page));
      try {
        await press(page.locator("#open-minimap"));
        if (trace) {
          await page.waitForTimeout(350);
          await expectAtlasOpen(page, before);
        } else await page.locator("#atlas").waitFor();
      } finally {
        if (trace)
          report.reopenAtlasInput = await page.evaluate(() =>
            window.atlasTapTrace(),
          );
      }
      if (trace) {
        const { events } = report.reopenAtlasInput;
        const start = events.findLastIndex(
          (event) => event.onButton && event.type === "pointerdown",
        );
        assert.ok(start >= 0, "The reopen tap hit the minimap");
        const tap = events.slice(start);
        assert.equal(
          tap.filter((event) => event.onButton && event.type === "pointerup")
            .length,
          1,
        );
        assert.ok(
          !tap.some((event) => event.type === "click" && !event.onButton),
          "The minimap tap did not click through to the map or the world",
        );
      }
      const door = page.locator("#go-to-door");
      if (!(await door.isVisible())) await chooseFloor(page, floor, { touch });
      await press(door);
      await waitFor(page, (t, n) => t.events["door:arrived"] === n, number);
    };
    const walk = async (x, z, tolerance = 1.2) => {
      // Aim slightly to the side so this is a click on the ground, not the
      // centre of the view. The screen projection still selects that spot.
      await aim(x, 0, z, 0.065);
      await hit(page, ...(await screenPoint(page, x, 0, z)));
      await waitFor(
        page,
        (t, [x, z, tolerance]) =>
          Math.hypot(t.position[0] - x, t.position[2] - z) < tolerance &&
          t.walkingSpeed < 0.04,
        [x, z, tolerance],
      ).catch((error) => {
        throw Error(`Did not reach (${x.toFixed(2)}, ${z.toFixed(2)})`, {
          cause: error,
        });
      });
    };

    report.frames = [];
    const entry = new URLSearchParams({ campus: site.slug });
    if (sampleOnly) entry.set("floor", "C23F6");
    else if (interior) entry.set("floor", floor.code);
    await page.goto(`${origin}/?${entry}`);
    await logOutFromLanding(page, { touch });
    await press(page.locator("#open-signin"));
    await page.locator("#username").fill("demo");
    await page.locator("#password").fill("demo");
    await press(page.locator("#enter"));
    await enterPark(page, { touch });
    await waitFor(
      page,
      (t, slug) => t.campus === slug && t.calls > 0,
      site.slug,
    );
    const initial = await telemetry(page);
    assert.equal(initial.floor, null);
    const account = visitorPost ? await accountSession(page) : null;
    const practice = initial.visitorJourney;
    if (visitorPost) {
      assert.equal(account.username, "demo");
      assert.ok(account.grants.includes(floor.id));
      assert.equal(practice?.current, "arrival");
      assert.deepEqual(practice.records, []);
    }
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

    async function checkSample(sample) {
      const hall = lineHallOf(building, sample);
      const tag = floorObjectsOf(sample, building).work.find(
        ({ stock }) => stock,
      );
      const groups = hall.groups.filter((g) =>
        ["pressing-iron", "sample-tag", "sample-extinguisher"].includes(g.kind),
      );
      assert.deepEqual(
        groups.map((g) => [g.count, g.items.length]),
        [
          [4, 4],
          [300, 1],
          [2, 2],
        ],
      );
      const atHeight = (x, y, z) => [
        building.x + x,
        STOREY_HEIGHT + y,
        building.z + z,
      ];
      const go = async (x, z) => {
        const point = atHeight(x, 0, z);
        await aim(...point, 0.065);
        await hit(page, ...(await screenPoint(page, ...point)));
        await waitFor(
          page,
          (t, [x, y, z]) =>
            Math.hypot(t.position[0] - x, t.position[2] - z) < 0.5 &&
            t.position[1] === y &&
            t.walkingSpeed < 0.04,
          point,
          15000,
        ).catch(async (e) => {
          throw Error(
            "Walk " + point + " from " + (await telemetry(page)).position,
            { cause: e },
          );
        });
      };
      for (const z of [7, 1, -6.18]) await go(0, z);
      report.sampleCodes = [];
      for (const side of [-1, 1]) {
        const stations = groups
          .flatMap((g) =>
            g.items.filter((i) => i.x * side > 0).map((i) => ({ g, i })),
          )
          .sort((a, b) => side * (a.i.x - b.i.x));
        for (const { g, i } of stations) {
          await go(i.x, -6.18);
          const code = objectCode(sample.code, i.n);
          const point = g.surfaceOnly
            ? atHeight(
                tag.x,
                tag.y + tag.size[1] * 0.45,
                tag.z + tag.size[2] / 2,
              )
            : atHeight(i.x, g.height * 0.82, i.z);
          await aim(...point, 0.12);
          const pixel = await screenPoint(page, ...point);
          assert.ok(Math.abs(pixel[0] - page.viewportSize().width / 2) > 8);
          await shot(code);
          if (!touch) await page.mouse.move(...pixel);
          await hit(page, ...pixel);
          await waitFor(
            page,
            (t, id) => t.readingObject === id && t.fieldOfView < 60,
            code,
            8000,
          ).catch(async (e) => {
            const t = await telemetry(page);
            throw Error(
              code + " got " + t.readingObject + " " + JSON.stringify(t.hover),
              { cause: e },
            );
          });
          report.sampleCodes.push(code);
          await page.keyboard.press("Escape");
          await waitFor(page, (t) => !t.readingObject && t.fieldOfView > 65.8);
        }
        for (let x = side * 4; x !== 0; x -= side * 4) await go(x, -6.18);
        await go(0, -6.18);
      }
      await aim(...atHeight(4, 1, -8));
      await shot("sample-overview");
      await page.waitForTimeout(500);
      await shot("sample-hold");
      await aim(...atHeight(6, 1, -8));
      await shot("sample-turn");
      await go(0, -1);
      await aim(...atHeight(4, 1, -8));
      await shot("sample-retreat");
      mark(
        "Read seven individual plaques upstairs, including the tray of 300 tags, four pressing stations and two CO₂ stands.",
      );
    }
    if (sampleOnly) {
      const sample = site.floors.find((f) => f.code === "C23F6");
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
      const { width, height } = page.viewportSize();
      await shot("landing");
      await hit(page, width / 2 + 9, height / 2 + 5);
      await waitFor(page, (t) => t.doorOpen > 0.95);
      await aim(building.x, STOREY_HEIGHT + initial.eyeHeight, doorZ - 9);
      await page.keyboard.down("ArrowUp");
      try {
        await waitFor(
          page,
          (t, id) => t.floor === id && t.sector === id,
          sample.id,
        );
      } finally {
        await page.keyboard.up("ArrowUp");
      }
      await checkSample(sample);
      assert.deepEqual(consoleErrors, []);
      return;
    }
    if (interior) {
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
    } else {
      report.catalogues = await publicCatalogues(page);
      mark(
        "The live catalogues list the converted campuses and each working section without a guard floor.",
      );

      const minimap = page.locator("#open-minimap");
      if (visitorPost && touch) {
        await observeAtlasTap(page);
        await rejectMinimapGestures(page, minimap);
        const before = await atlasCounts(page);
        // Recreate the missing compatibility click with a real browser tap.
        await minimap.evaluate((button) => {
          button.addEventListener(
            "touchend",
            (event) => {
              if (event.cancelable) event.preventDefault();
            },
            {
              once: true,
              passive: false,
            },
          );
        });
        try {
          await minimap.tap();
          await page.waitForTimeout(350);
          await expectAtlasOpen(page, before);
        } finally {
          report.initialAtlasInput = await page.evaluate(() =>
            window.atlasTapTrace(),
          );
        }
        const { events } = report.initialAtlasInput;
        const start = events.findLastIndex(
          (event) => event.onButton && event.type === "pointerdown",
        );
        assert.ok(start >= 0, "The direct touch hit the minimap");
        const tap = events.slice(start);
        assert.ok(tap.some((event) => event.type === "touchend"));
        assert.ok(!tap.some((event) => event.type === "click"));
        mark(
          "The atlas rejected a returned drag, a cancelled touch and a two-finger gesture, then opened once without a compatibility click.",
        );
      } else if (visitorPost) {
        const before = await atlasCounts(page);
        await minimap.press("Enter");
        await expectAtlasOpen(page, before);
        await page.locator("#closemap").press("Space");
        await page.locator("#atlas").waitFor({ state: "hidden" });
        await waitFor(
          page,
          (t, n) => t.events["map:closed"] === n,
          before[1] + 1,
        );
        await minimap.click({ position: { x: 18, y: 18 } });
        await expectAtlasOpen(page, [before[0] + 1, before[1] + 1]);
        mark("Enter and an off-centre mouse click each opened the atlas once.");
      } else await press(minimap);
      if (!visitorPost) {
        const toggle = page.locator("#atlas [data-map-mode]");
        await toggle.waitFor();
        if ((await toggle.getAttribute("aria-pressed")) === "true")
          await press(toggle);
        for (const level of site.floors.filter(
          (f) => f.registerSlug === "teaching-block",
        )) {
          await chooseFloor(page, level, { touch });
          const plan = page.locator(
            `#atlas [data-floor-cutaway="${level.address}"]`,
          );
          await plan.waitFor();
          assert.equal(
            await plan.getAttribute("data-layout-basis"),
            "Teaching rooms, design layout",
          );
          await shot(`teaching-${level.code}`);
        }
        mark(
          "All three Teaching block levels opened their own design plans before the buying office visit.",
        );
      }
      await chooseFloor(page, floor, { touch });
      await checkFloorMap();
      await press(page.locator("#go-to-door"));
      await waitFor(page, (t) => t.events["door:arrived"] === 1);
      await waitFor(
        page,
        (t, id) => t.floorGuard?.visible && t.floorGuard.floor === id,
        floor.id,
      );
      const outside = await telemetry(page);
      assert.equal(outside.floor, null);
      assert.equal(outside.card.taps, 0);
      assert.equal(outside.floorGuard.checks, 0);
      await shot("guard-post");
      if (visitorPost) {
        await aim(building.x, outside.eyeHeight, doorZ - 4);
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(page, (t, z) => t.position[2] < z + 0.6, doorZ);
          await page.waitForTimeout(400);
          const closed = await telemetry(page);
          assert.ok(
            closed.position[2] >= doorZ,
            "The closed door blocks entry",
          );
          assert.equal(closed.floor, null);
          assert.equal(closed.position[1], 0);
          assert.equal(closed.card.taps, 0);
          assert.equal(closed.floorGuard.checks, 0);
          await shot("closed-threshold");
        } finally {
          await page.keyboard.up("ArrowUp");
        }
      }
      const [desk, seat, register, handset, ...gear] = fixtures;
      const fixturePoint = (item) => {
        const [width, height, depth] = item.size;
        return [
          building.x + item.x - (item.form === "desk" ? width * 0.1 : 0),
          item.y + height * (item.form === "radio" ? 0.21 : 1),
          building.z + item.z + depth * (item.form === "radio" ? 0.49 : 0.22),
        ];
      };

      // The view through the guard towards the radio selects the guard.
      const guard = outside.floorGuard;
      if (visitorPost) {
        guardPost = guard;
        assert.equal(guard.duty, "post");
        assert.equal(guard.reviews, 0);
      }
      const radioPoint = fixturePoint(handset);
      if (visitorPost) {
        await walk(
          guard.x + (guard.x - radioPoint[0]) * 0.51,
          guard.z + (guard.z - radioPoint[2]) * 0.51,
          0.27,
        );
      } else await walk(guard.x + 0.72, guard.z - 0.16, 0.35);
      await aim(...radioPoint, 0.065);
      const throughGuard = await screenPoint(page, ...radioPoint);
      if (!touch) {
        await page.mouse.move(...throughGuard);
        await waitFor(
          page,
          (t) => t.hover?.prompt === "Talk to the floor security guard",
        );
      }
      await shot("guard-occludes-radio");
      if (visitorPost) report.shirt = await checkGuardShirt(page, guard);
      await hit(page, ...throughGuard);
      const radio = page.locator("#crew-radio");
      await radio.waitFor({ state: "visible" });
      assert.equal(
        await radio.locator("strong").innerText(),
        "Floor security guard",
      );
      const conversation = await telemetry(page);
      assert.equal(conversation.card.taps, 0);
      assert.equal(
        conversation.events["control:used"],
        outside.events["control:used"],
      );
      assert.deepEqual(conversation.floorGuard.log, outside.floorGuard.log);
      assert.equal(
        conversation.events["door:opened"],
        outside.events["door:opened"],
      );
      await shot("guard-conversation");
      await press(radio.getByRole("button", { name: "End conversation" }));
      await radio.waitFor({ state: "hidden" });
      if (visitorPost)
        await waitFor(
          page,
          (t, [x, z]) =>
            t.floorGuard?.visible &&
            t.floorGuard.x === x &&
            t.floorGuard.z === z &&
            t.floorGuard.checks === 0,
          [guard.x, guard.z],
        );
      const deskFront = building.z + desk.z + desk.size[2] / 2;
      const deskX = building.x + desk.x;
      const viewZ = deskFront + 1.35;
      await walk(deskX, viewZ, 0.25);
      await aim(deskX, 0.85, building.z + desk.z);
      await shot("guard-fixtures-near");
      const near = await telemetry(page);
      await page.waitForTimeout(600);
      const heldNear = await telemetry(page);
      assert.deepEqual(near.position, heldNear.position);
      assert.equal(near.heading, heldNear.heading);
      await shot("guard-fixtures-held");
      for (const offset of [-0.24, 0.18]) {
        await aim(deskX, 0.85, building.z + desk.z, offset);
        await shot(
          offset < 0 ? "guard-fixtures-pan-left" : "guard-fixtures-pan-right",
        );
      }
      // Walk into the desk with the keyboard, then back to the approach.
      await aim(near.position[0], near.eyeHeight, building.z + desk.z);
      await page.keyboard.down("ArrowUp");
      try {
        await waitFor(
          page,
          (t, edge) => t.position[2] < edge + 0.45,
          deskFront,
        );
        await page.waitForTimeout(450);
        const stopped = await telemetry(page);
        assert.ok(
          stopped.position[2] >= deskFront + 0.26,
          "The physical desk stops walking",
        );
        if (visitorPost) await shot("guard-desk-clearance");
      } finally {
        await page.keyboard.up("ArrowUp");
      }
      await page.keyboard.down("ArrowDown");
      try {
        await waitFor(page, (t, z) => t.position[2] > z, viewZ);
      } finally {
        await page.keyboard.up("ArrowDown");
      }
      await waitFor(page, (t) => t.walkingSpeed < 0.04);
      if (visitorPost) await shot("guard-fixtures-retreated");

      // Drag away and back to the desk's visible face, then release over it.
      // The same pointer position is used for the next deliberate selection.
      const deskPoint = fixturePoint(desk);
      await aim(...deskPoint, 0.065);
      const deskPixel = await screenPoint(page, ...deskPoint);
      const beforeDrag = await telemetry(page);
      await dragAcross(page, deskPixel, touch);
      await page.waitForTimeout(250);
      const afterDrag = await telemetry(page);
      assert.equal(
        afterDrag.events["control:used"],
        beforeDrag.events["control:used"],
      );
      assert.equal(
        afterDrag.events["ground:chosen"],
        beforeDrag.events["ground:chosen"],
      );
      assert.deepEqual(afterDrag.position, beforeDrag.position);
      if (visitorPost)
        assert.deepEqual(await page.evaluate(() => window.guardPlaques), []);

      const chooseFixture = async (
        item,
        point,
        frame = `guard-${item.form}-information`,
      ) => {
        await aim(...point, 0.065);
        const pixel = await screenPoint(page, ...point);
        assert.ok(
          Math.abs(pixel[0] - page.viewportSize().width / 2) > 12,
          `Off-centre selection of ${item.code}`,
        );
        if (!touch) {
          await page.mouse.move(...pixel);
          const prompt = `${item.code} · Read about the ${item.name.toLowerCase()}`;
          await waitFor(
            page,
            (t, prompt) => t.hover?.prompt === prompt,
            prompt,
          );
        }
        const before = await telemetry(page);
        await hit(page, ...pixel);
        await waitFor(
          page,
          (t, { uses, book }) =>
            t.events["control:used"] === uses + 1 &&
            (book || t.fieldOfView < 55),
          {
            uses: before.events["control:used"] ?? 0,
            book: visitorPost && item.form === "register",
          },
        );
        if (visitorPost) {
          const expected = [
            ...report.fixturePlaques,
            ...(item.form === "register"
              ? []
              : [`${item.name}  ·  ${item.code}`]),
          ];
          report.fixturePlaques = await page.evaluate(
            () => window.guardPlaques,
          );
          assert.deepEqual(report.fixturePlaques, expected);
        }
        const after = await telemetry(page);
        assert.equal(after.floor, null);
        assert.equal(after.card.taps, before.card.taps);
        assert.deepEqual(after.visitorJourney, before.visitorJourney);
        assert.deepEqual(after.floorGuard?.log, before.floorGuard?.log);
        assert.equal(after.events["door:opened"], before.events["door:opened"]);
        assert.equal(
          after.events["crew:addressed"],
          before.events["crew:addressed"],
        );
        if (visitorPost) {
          assert.deepEqual(after.card, before.card, item.code);
          assert.deepEqual(after.floorGuard, before.floorGuard, item.code);
          assert.equal(after.doorOpen, before.doorOpen, item.code);
          for (const event of [
            "card:read",
            "door:refused",
            "door:crossed",
            "floor:entered",
          ])
            assert.equal(after.events[event], before.events[event], item.code);
        }
        const book =
          visitorPost && item.form === "register"
            ? page.getByRole("region", { name: item.name, exact: true })
            : null;
        const rows = book ? await floorRegisterRows(book) : null;
        await shot(frame);
        if (book) {
          assert.equal(await page.locator("dialog[open]").count(), 0);
          assert.equal(
            await page.locator("#info-panel .floor-register").count(),
            1,
          );
          const marks = book.locator(".register-marks");
          assert.equal(await marks.isVisible(), rows.length > 0);
          if (rows.length) {
            await marks.scrollIntoViewIfNeeded();
            assert.equal(
              await marks.locator("strong").textContent(),
              "Practice marks · FP-001",
            );
            const drawn = await marks
              .locator("canvas")
              .evaluateAll((canvases) =>
                canvases.map((c) => {
                  const { data } = c
                    .getContext("2d")
                    .getImageData(0, 0, c.width, c.height);
                  return [
                    c.getAttribute("aria-label"),
                    data.some((v, i) => i % 4 === 3 && v > 0),
                  ];
                }),
              );
            assert.deepEqual(drawn, [
              ["Entry · Marked", true],
              ["Exit · Marked", true],
            ]);
            await shot("guard-register-marks");
            const code = book.locator("tbody tr:first-child td:nth-child(3)");
            assert.equal(
              await code.evaluate((cell) => {
                const range = document.createRange();
                range.selectNodeContents(cell);
                return range.getClientRects().length;
              }),
              1,
              "The floor code stays on a single line",
            );
            await book
              .getByRole("columnheader", { name: "Guard check" })
              .scrollIntoViewIfNeeded();
            await shot("guard-register-pass-check");
          }
          if (frame === "guard-pen-information" && !touch)
            await page.keyboard.press("Escape");
          else
            await press(page.getByRole("button", { name: "Close the panel" }));
          await book.waitFor({ state: "hidden" });
          await page.waitForFunction(
            () => !document.querySelector(".register-marks"),
          );
        }
        return rows;
      };
      await chooseFixture(desk, fixturePoint(desk));
      if (visitorPost) {
        // The front edge of the west panel stands in front of the chair.
        await chooseFixture(
          desk,
          [
            deskX - desk.size[0] / 2 + 0.042,
            desk.y + desk.size[1] * 0.45,
            deskFront,
          ],
          "guard-desk-occludes-chair",
        );
        // Aim below the top and between the supports. Only the front
        // apron can intercept this ray before it passes under the desk.
        await chooseFixture(
          desk,
          [deskX - desk.size[0] * 0.2, desk.y + desk.size[1] * 0.65, deskFront],
          "guard-desk-apron",
        );
      }
      const initialRows = await chooseFixture(register, fixturePoint(register));
      if (visitorPost) {
        assert.deepEqual(initialRows, [], "The register starts empty");
        report.floorRegister.initialRows = initialRows;
        const ink = await bookInk("beforeScan");
        assert.ok(!ink.some((word) => word.startsWith("FP-")));
        const dock = (await telemetry(page)).guardReview.pen;
        assert.deepEqual(dock.marks, []);
        assert.equal(dock.stage, "docked");
        report.guardDuty.dock = dock.tip;
        assert.deepEqual(
          await chooseFixture(
            register,
            penPoint(dock, register.pen.length * 0.65),
            "guard-pen-information",
          ),
          [],
          "Selecting the parked pen opens E115 without recording a visit",
        );
        readRegisterAtDesk = async () => {
          const outside = await telemetry(page);
          // A ground route stops within reach of its endpoint. Require a
          // stationary approach, then verify the exact book by ray and code.
          await walk(outside.position[0], viewZ, 0.32);
          await walk(deskX, viewZ, 0.32);
          await waitFor(page, (t) => t.doorOpen === 0 || t.doorOpen === null);
          return chooseFixture(
            register,
            fixturePoint(register),
            "guard-register-closed",
          );
        };
        await walk(deskX, viewZ + 0.48, 0.25);
        report.guardRadio = await checkGuardRadio({
          page,
          aim,
          choose: (x, y) => hit(page, x, y),
          shot,
          touch,
          building,
          desk,
          handset,
          radioPoint,
        });
        mark(
          `An off-centre ${touch ? "tap" : "click"} on E116 requested one training call. The guard lifted the radio, pressed to talk, released to listen and replaced it. A drag and a second request during the call left the training sequence unchanged. The camera stayed wide, and the reader, register, door and conversation state stayed as recorded before the call.`,
        );
      } else await chooseFixture(handset, radioPoint);
      const deskSideX = deskX - 1.15;
      if (visitorPost) {
        const [width, height, depth] = seat.size;
        const chairX = building.x + seat.x;
        const chairZ = building.z + seat.z;
        const seatPoint = [
          chairX - width * 0.37,
          seat.y + seat.seatHeight,
          chairZ + depth * 0.36,
        ];
        const backrest = [
          chairX,
          seat.y + height - seat.upperSlatTopGap,
          chairZ - depth / 2 + seat.backInset,
        ];
        const chairView = [
          chairX,
          seat.y + (seat.seatHeight + height) / 2,
          chairZ,
        ];
        await walk(deskSideX, viewZ, 0.25);
        await aim(...chairView);
        await shot("guard-chair-approach");
        await walk(deskSideX, building.z + desk.z - 0.05, 0.25);
        await aim(...chairView);
        await shot("guard-chair-near");
        const nearChair = await telemetry(page);
        await page.waitForTimeout(600);
        const heldChair = await telemetry(page);
        assert.deepEqual(heldChair.position, nearChair.position);
        assert.equal(heldChair.heading, nearChair.heading);
        assert.equal(heldChair.pitch, nearChair.pitch);
        await shot("guard-chair-held");
        if (!touch) {
          // The soft edge outside the near leg must still point to paving.
          const paving = await screenPoint(
            page,
            chairX - width * 0.48,
            seat.y,
            chairZ + depth * 0.36,
          );
          await page.mouse.move(...paving);
          await waitFor(page, (t) => t.hover?.kind === "ground");
          assert.equal((await telemetry(page)).hover.prompt, "Walk here");
          await shot("guard-chair-paving");
        }
        for (const [direction, offset] of [
          ["left", -0.24],
          ["right", 0.18],
        ]) {
          await aim(...chairView, offset);
          await shot(`guard-chair-pan-${direction}`);
        }
        await chooseFixture(seat, seatPoint, "guard-chair-seat-information");
        await chooseFixture(seat, backrest, "guard-chair-backrest-information");
        await walk(deskSideX - 0.45, building.z + desk.z + 0.55, 0.25);
        await aim(...chairView);
        await shot("guard-chair-retreated");
        mark(
          `An off-centre ${touch ? "tap" : "click"} read E114 from the exposed seat corner and upper backrest slat. The desk intercepted the ray toward the lower chair from the front.`,
        );
        const [detector, torch, whistle, cabinet] = gear;
        const gearPoint = ({ x, y, z, size }) => [
          building.x + x,
          y + size[1] / 2,
          building.z + z,
        ];
        await walk(deskSideX, viewZ, 0.25);
        await walk(deskX, viewZ, 0.25);
        for (const item of [detector, torch, whistle])
          await chooseFixture(item, gearPoint(item));

        // Use the clear approach on the west side of the desk and chair.
        const cabinetX = building.x + cabinet.x;
        const cabinetZ = building.z + cabinet.z;
        const cabinetPoint = gearPoint(cabinet);
        await walk(cabinetX, viewZ, 0.25);
        await aim(...cabinetPoint);
        await shot("guard-key-box-approach");
        await walk(cabinetX, cabinetZ + 2.05, 0.25);
        await aim(...cabinetPoint);
        await shot("guard-key-box-near");
        const near = await telemetry(page);
        await page.waitForTimeout(600);
        const held = await telemetry(page);
        assert.deepEqual(held.position, near.position);
        assert.equal(held.heading, near.heading);
        assert.equal(held.pitch, near.pitch);
        await shot("guard-key-box-held");
        for (const [direction, offset] of [
          ["left", -0.24],
          ["right", 0.18],
        ]) {
          await aim(...cabinetPoint, offset);
          await shot(`guard-key-box-pan-${direction}`);
        }
        await chooseFixture(cabinet, cabinetPoint);
        if (visitorPost) {
          for (const { subject: kind, x } of DOOR_POST_NOTICES.panels) {
            const point = [
              building.x + x,
              DOOR_POST_NOTICES.y,
              building.z + doorPostNoticeFaceZ(building),
            ];
            const code = floor.code + "-" + kind + "-notice";
            await aim(...point, 0.085);
            const pixel = await screenPoint(page, ...point);
            assert.ok(
              Math.abs(pixel[0] - page.viewportSize().width / 2) > 12,
              code,
            );
            if (!touch) {
              await page.mouse.move(...pixel);
              await waitFor(
                page,
                (t, prompt) => t.hover?.prompt === prompt,
                "Read the " + kind + " notice",
              );
            }
            const before = await telemetry(page);
            await hit(page, ...pixel);
            await waitFor(
              page,
              (t, [id, uses]) =>
                t.readingObject === id &&
                t.fieldOfView < 50 &&
                t.events["control:used"] === uses + 1,
              [code, before.events["control:used"] ?? 0],
            );
            await page.waitForTimeout(500);
            const after = await telemetry(page);
            assert.equal(after.readingObject, code);
            assert.deepEqual(after.visitorJourney, before.visitorJourney);
            assert.deepEqual(after.card, before.card);
            assert.deepEqual(after.floorGuard?.log, before.floorGuard?.log);
            assert.equal(after.doorOpen, before.doorOpen);
            await shot("guard-" + kind + "-notice");
          }
          mark(
            "Both entrance notices opened independently without changing the visit, card, door or guard log.",
          );
        }
        await walk(cabinetX, viewZ + 0.65, 0.25);
        await aim(...cabinetPoint);
        await shot("guard-key-box-retreated");
      } else {
        assert.equal(seat.form, "stool");
        assert.equal(seat.name, "Guard stool");
        await walk(building.x + seat.x - 0.32, viewZ, 0.27);
        await chooseFixture(seat, fixturePoint(seat));
      }
      mark(
        `An off-centre ${touch ? "tap" : "click"} read the ${visitorPost ? "static " : ""}guard-post fixtures. The guard intercepted the radio selection from the doorway and a drag released over the desk without acting. Reading kept the reader, security log and door state unchanged. Keyboard movement stopped at the desk and backed into clear space.`,
      );
      mark(
        visitorPost
          ? `The atlas showed the separate floor entry and exit log beside the ${floor.code} cutaway, then led to the guarded door.`
          : `The atlas showed the merchandising record, crew and equipment on ${floor.code}, then led to the guarded door.`,
      );

      if (!postOnly) {
        // Look back at the facade after retreating, hold still, pan and return.
        await walk(building.x + 1.3, building.z + 34);
        await aim(building.x, 3, building.z);
        await shot("facade-near");
        const still = await telemetry(page);
        await page.waitForTimeout(600);
        const held = await telemetry(page);
        assert.deepEqual(held.position, still.position);
        assert.equal(held.heading, still.heading);
        await shot("facade-held");
        await aim(building.x + 7, 3, building.z);
        await shot("facade-pan");
        await walk(building.x + 1.3, building.z + 47);
        await aim(building.x, 3, building.z);
        await shot("facade-far");
      }
      await goToDoor(2);
      await shot("facade-return");
    }

    const { width, height } = page.viewportSize();
    const confirmation = visitorPost
      ? `${floor.code} · Access granted. Guard checked ${account.username} · ${visitorPurpose}.`
      : null;
    if (visitorPost) await observeGuardDuty(page, confirmation);
    const checkGuardPost = (guard, reviews) => {
      assert.equal(guard.visible, true);
      assert.equal(guard.floor, floor.id);
      assert.equal(guard.duty, "post");
      assert.equal(guard.reviews, reviews);
      assert.equal(guard.y, guardPost.y);
      assert.ok(
        Math.hypot(guard.x - guardPost.x, guard.z - guardPost.z) < 0.001,
        "The guard returned to the original post",
      );
    };
    const checkGuardReview = async (crossings, direction) => {
      const [desk, chair, book] = fixtures;
      const seatX = building.x + chair.x;
      const seatZ = building.z + chair.z;
      if (direction === "exit") {
        // Aim during the approach so the live frame catches the seated reach.
        const torso = [seatX, guardPost.y + 0.94, seatZ + 0.21];
        await aim(...torso, 0.065);
        await page.mouse.move(...(await screenPoint(page, ...torso)));
        await waitFor(
          page,
          (t, crossings) =>
            t.floorGuard?.duty === "review" &&
            t.floorGuard.reviews === crossings &&
            t.guardReview?.seatWeight === 1 &&
            t.guardReview.weight === 1 &&
            t.hover?.kind === "person" &&
            t.hover?.prompt === "Talk to the floor security guard",
          crossings,
          15000,
        );
        await shot("guard-at-register");
        await waitFor(page, (t) => t.guardReview?.pen?.contact === true);
        await shot("guard-writing");
        await waitFor(
          page,
          (t) =>
            t.guardReview?.pen?.stage === "withdraw" ||
            (t.floorGuard?.reviews === 2 && t.floorGuard.duty === "return"),
        );
        await shot("guard-pen-returned");
      }
      await waitFor(
        page,
        (t, reviews) =>
          t.floorGuard?.duty === "post" && t.floorGuard.reviews === reviews,
        crossings,
      );
      const { floorGuard: post, guardReview: rested } = await telemetry(page);
      checkGuardPost(post, crossings);
      // The wall hides the entry review. Use the pose samples from both
      // crossings, even if a screenshot takes longer than the held reach.
      const { standing, moving } = await page.evaluate((crossings) => {
        const samples = window.guardDutySamples;
        return {
          standing: samples.findLast(
            (s) =>
              s.crossings === crossings - 1 &&
              s.duty === "post" &&
              s.pose?.hips,
          )?.pose.hips,
          moving: samples.filter(
            (s) => s.crossings === crossings && s.duty !== "post",
          ),
        };
      }, crossings);
      assert.ok(standing, "The guard rig was visible at the standing post");
      assert.deepEqual(
        [...new Set(moving.map(({ duty }) => duty))],
        ["approach", "review", "return"],
        `${direction} crossing started a full visit to the book`,
      );
      for (const point of moving) {
        assert.ok(
          point.z > doorZ && point.x < building.x - FACADE_ENTRY_HALF_WIDTH,
          "The guard stayed outside and clear of the doorway",
        );
        for (const item of [desk, chair])
          assert.ok(
            Math.abs(point.x - building.x - item.x) >=
              (item.size[0] + DOOR_GUARD.body.width) / 2 ||
              Math.abs(point.z - building.z - item.z) >=
                (item.size[2] + DOOR_GUARD.body.depth) / 2,
            `The guard's standing path cleared ${item.code}'s rectangular footprint`,
          );
      }
      const review = moving.filter(
        (s) => s.duty === "review" && s.reviews === crossings && s.pose?.hips,
      );
      const atBook = ({ pose }) => pose.weight === 1;
      const firstReach = review.findIndex(atBook);
      assert.ok(firstReach >= 0, `${direction} review reached the open pages`);
      const held = review[firstReach];
      assert.equal(held.floor, floor.id);
      assert.ok(
        Math.hypot(held.x - building.x - book.x, held.z - building.z - book.z) <
          0.8,
        "The guard reached the book",
      );
      assert.ok(
        held.z < building.z + desk.z - desk.size[2] / 2,
        "The guard reviewed the book from the staff side",
      );
      const handGaps = [];
      const seatTop = post.y + chair.y + chair.seatHeight;
      for (const { pose } of review.filter(atBook)) {
        assert.equal(
          pose.seatWeight,
          1,
          "The guard made the reach while seated",
        );
        const [x, y, z] = pose.hips;
        assert.ok(
          Math.abs(x - seatX) < chair.size[0] / 2 &&
            Math.abs(z - seatZ) < chair.size[2] / 2,
          "The rig's hips were over the rectangular chair seat",
        );
        assert.ok(y > seatTop && y < seatTop + 0.15, "Hips above the seat");
        assert.ok(standing[1] - y > 0.25, "Hips lowered from standing");
        const bookX = building.x + book.x;
        const bookZ = building.z + book.z;
        const gaps = pose.fingers.map(([x, y, z], index) => {
          if (index === 1 && !pose.pen.contact) return null;
          assert.ok(Math.abs(x - bookX) < book.size[0] / 2);
          assert.ok(Math.abs(z - bookZ) < book.size[2] / 2);
          const gap = y - post.y - book.y - book.size[1];
          assert.ok(gap > 0 && gap < 0.09, "Finger above the open page");
          return gap;
        });
        assert.ok(pose.fingers[0][0] > bookX && pose.fingers[1][0] < bookX);
        handGaps.push(gaps);
      }
      const lastReach = review.findLastIndex(atBook);
      const before = review.slice(0, firstReach);
      const after = review.slice(lastReach + 1);
      const halfSeated = ({ pose }) =>
        pose.weight === 0 &&
        pose.seatWeight > 0 &&
        pose.seatWeight < 1 &&
        pose.hips[1] > held.pose.hips[1] + 0.02 &&
        pose.hips[1] < standing[1] - 0.02;
      const halfReach = ({ pose }) =>
        pose.seatWeight === 1 && pose.weight > 0 && pose.weight < 1;
      const lowering = before.find(halfSeated);
      const rising = after.findLast(halfSeated);
      assert.ok(
        lowering && rising,
        "The rig passed through intermediate heights when sitting and rising",
      );
      assert.ok(
        before.slice(before.indexOf(lowering) + 1).some(halfReach) &&
          after.slice(0, after.indexOf(rising)).some(halfReach),
        "The guard sat before reaching and withdrew both hands before rising",
      );
      report.guardDuty[direction] = {
        writing: checkPenStroke(
          review,
          rested.pen,
          report.guardDuty.dock,
          book,
          building,
          post.y,
          direction,
        ),
        handGaps,
        standingHips: standing,
        seatedHips: held.pose.hips,
        lowering: lowering.pose,
        rising: rising.pose,
        approach: moving.find(({ duty }) => duty === "approach"),
        review: held,
        return: moving.find(({ duty }) => duty === "return"),
        post: { x: post.x, z: post.z, reviews: post.reviews },
        samples: moving.length,
      };
    };
    const reader = [width / 2 + (visitorPost ? 7 : 9), height / 2 + 5];
    const accessNote = page.locator("#access-note");
    const passTraffic = [];
    if (visitorPost) {
      await dragAcross(page, reader, touch);
      await page.waitForTimeout(250);
      const released = await telemetry(page);
      assert.equal(released.card.taps, 0);
      assert.equal(released.card.busy, false);
      assert.equal(released.floorGuard.passCheck, null);
      assert.equal(released.floorGuard.checks, 0);
      assert.equal(released.events["door:opened"] ?? 0, 0);
      assert.ok(await accessNote.isHidden());
      // The atlas aims at the actual reader. Confirm the offset ray still
      // hits its body, even on the phone route that uses a direct tap.
      await page.mouse.move(...reader);
      await waitFor(
        page,
        (t, code) =>
          t.hover?.prompt === `Scan card · Enter ${code}` &&
          t.hover.title === `Card reader · ${code}`,
        floor.code,
      );
      page.on("request", (request) => {
        const url = new URL(request.url());
        const payload = [...url.searchParams.values(), request.postData()].join(
          " ",
        );
        if (
          url.pathname === "/api/presence/say" ||
          url.pathname === "/api/crew/talk" ||
          payload.includes(visitorPurpose) ||
          /passChecked|FP-\d+/.test(payload)
        )
          passTraffic.push(url.pathname);
      });
    }
    await hit(page, ...reader);
    if (visitorPost) {
      await accessNote.waitFor();
      assert.equal((await accessNote.textContent()).trim(), confirmation);
      await shot("guard-pass-presentation");
    }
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
    if (visitorPost) {
      await waitFor(page, (t) => t.doorOpen > 0.95);
      const scanned = await telemetry(page);
      assert.equal(scanned.floor, null);
      assert.equal(scanned.events["door:crossed"] ?? 0, 0);
      assert.equal(scanned.card.taps, 1);
      assert.equal(scanned.events["card:read"], 1);
      assert.equal(scanned.floorGuard.checks, 1);
      assert.equal(scanned.floorGuard.log.length, 1);
      assert.equal(scanned.floorGuard.log.at(-1).passChecked, true);
      const { at, ...logEntry } = scanned.floorGuard.log.at(-1);
      assert.ok(Number.isFinite(at));
      assert.deepEqual(logEntry, {
        floor: floor.code,
        granted: true,
        passChecked: true,
      });
      checkGuardPost(scanned.floorGuard, 0);
      assert.deepEqual(scanned.guardReview.pen.marks, []);
      assert.deepEqual(scanned.guardReview.pen.tip, report.guardDuty.dock);
      assert.ok(
        await page.evaluate(() =>
          window.guardDutySamples.every(
            ({ duty, reviews }) => duty === "post" && reviews === 0,
          ),
        ),
        "Scanning alone did not send the guard to the book",
      );
      assert.deepEqual(
        await bookInk("afterScan"),
        report.floorRegister.beforeScan,
      );
      await shot("scan-granted-outside");
    }
    const threshold = visitorPost ? doorZ - 1.4 : building.z + 6;
    await aim(building.x, 1.61, visitorPost ? doorZ - 9 : building.z - 12);
    const entryStart = visitorPost
      ? await page.evaluate(() => Date.now())
      : null;
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, [id, z]) => t.floor === id && t.sector === id && t.position[2] < z,
        [floor.id, threshold],
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    if (postOnly) {
      if (visitorPost) {
        const entryEnd = await page.evaluate(() => Date.now());
        await waitFor(page, (t) => t.walkingSpeed < 0.04);
        const inside = await telemetry(page);
        assert.equal(inside.position[1], 0);
        assert.equal(inside.floorGuard.checks, 1);
        assert.equal(inside.events["door:crossed"], 1);
        const insideInk = await bookInk("inside");
        assert.deepEqual(
          insideInk.filter((word) => word.startsWith("FP-")),
          ["FP-001"],
        );
        assert.ok(insideInk.includes(account.username));
        assert.ok(insideInk.includes("Inside"));
        await shot("entered");
        await checkGuardReview(1, "entry");
        // The sliding panel holds while anyone stays near the opening. Once
        // clear, wait for it to close before selecting its inside exit sign.
        await aim(inside.position[0], inside.eyeHeight, doorZ - 7);
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(page, (t, z) => t.position[2] < z - 3.9, doorZ);
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        await waitFor(page, (t) => t.doorOpen === 0 && t.walkingSpeed < 0.04);
        const exitPoint = [
          building.x,
          1.82,
          building.z + entranceTrack(building).z - 0.12,
        ];
        await aim(...exitPoint);
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(page, (t, z) => t.position[2] > z - 2.7, doorZ);
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        await waitFor(page, (t) => t.walkingSpeed < 0.04);
        await aim(...exitPoint, 0.065);
        const closed = await telemetry(page);
        assert.equal(closed.doorOpen, 0);
        assert.equal(closed.floor, floor.id);
        await shot("closed-from-inside");
        const exitPixel = await screenPoint(page, ...exitPoint);
        assert.ok(Math.abs(exitPixel[0] - width / 2) > 12);
        if (!touch) {
          await page.mouse.move(...exitPixel);
          await waitFor(
            page,
            (t, code) => t.hover?.prompt === `Leave ${code}`,
            floor.code,
          );
        }
        await hit(page, ...exitPixel);
        await waitFor(
          page,
          (t, uses) =>
            t.doorOpen > 0.95 &&
            t.events["door:opened"] === 2 &&
            t.events["control:used"] === uses + 1,
          closed.events["control:used"],
        );
        const reopened = await telemetry(page);
        assert.equal(reopened.card.taps, 1);
        assert.equal(reopened.floorGuard.checks, 1);
        assert.equal(reopened.events["door:crossed"], 1);
        assert.deepEqual(reopened.floorGuard.log, inside.floorGuard.log);
        assert.deepEqual(reopened.visitorJourney, practice);
        assert.deepEqual(await bookInk("exitOpened"), insideInk);
        checkGuardPost(reopened.floorGuard, 1);
        await shot("exit-opened-from-inside");
        await aim(reopened.position[0], reopened.eyeHeight, doorZ + 5);
        const exitStart = await page.evaluate(() => Date.now());
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(
            page,
            (t, z) =>
              t.floor === null &&
              t.events["floor:left"] === 1 &&
              t.position[1] === 0 &&
              t.position[2] > z + 0.75,
            doorZ,
          );
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        const exitEnd = await page.evaluate(() => Date.now());
        await waitFor(page, (t) => t.walkingSpeed < 0.04);
        const outside = await telemetry(page);
        assert.equal(outside.card.taps, inside.card.taps);
        assert.equal(outside.events["door:crossed"], 2);
        assert.equal(outside.events["door:interrupted"] ?? 0, 0);
        assert.deepEqual(outside.floorGuard.log, inside.floorGuard.log);
        await checkGuardReview(2, "exit");
        const samples = await page.evaluate(() => window.guardDutySamples);
        const passSamples = samples.filter(({ passCheck }) => passCheck);
        const stages = samples
          .filter(
            ({ passCheck }, i) =>
              passCheck && passCheck !== samples[i - 1]?.passCheck,
          )
          .map(({ passCheck }) => passCheck);
        assert.deepEqual(stages, ["reader", "acknowledge"]);
        assert.ok(
          passSamples.every(
            ({ crossings, duty, reviews, x, z }) =>
              crossings === 0 &&
              duty === "post" &&
              reviews === 0 &&
              x === guardPost.x &&
              z === guardPost.z,
          ),
          "The pass was checked at the standing post before crossing",
        );
        assert.ok(
          passSamples.some(
            ({ passCheck, confirmed }) =>
              confirmed && passCheck === "acknowledge",
          ),
          "The access note showed the account and purpose during acknowledgement",
        );
        report.guardPassCheck = { stages, samples: passSamples.length };
        await shot("exited");
        const exitInk = await bookInk("afterExit");
        assert.deepEqual(
          exitInk.filter((word) => word.startsWith("FP-")),
          ["FP-001"],
        );
        assert.ok(exitInk.includes("Left"));
        const rows = await readRegisterAtDesk();
        report.floorRegister.closedRows = rows;
        assert.equal(
          rows.length,
          1,
          "The register closed the same row on exit",
        );
        const [
          {
            pass,
            visitor,
            floor: code,
            entry,
            exit,
            purpose,
            status,
            guardCheck,
          },
        ] = rows;
        assert.deepEqual(
          { pass, visitor, code, purpose, status, guardCheck },
          {
            pass: "FP-001",
            visitor: account.username,
            code: floor.code,
            purpose: visitorPurpose,
            status: "Left",
            guardCheck: guardCheckResult,
          },
        );
        checkCrossingTime(entry, entryStart, entryEnd, "Entry");
        checkCrossingTime(exit, exitStart, exitEnd, "Exit");
        assert.deepEqual((await telemetry(page)).visitorJourney, practice);
        assert.deepEqual(await accountSession(page), account);
        assert.deepEqual(
          passTraffic,
          [],
          "The presentation stayed off public and crew traffic",
        );
        mark(
          `The closed door blocked keyboard entry. One authorized scan opened D01 for entry. After it closed, selecting its inside exit sign by ${touch ? "direct tap" : "off-centre click"} reopened it without a key or another scan. Keyboard walking crossed both ways at ground level. The signed-in account and practice visit stayed unchanged.`,
        );
        mark(
          "The physical floor register stayed empty through the scan, added one Inside row on entry, and closed that row on exit. Back at E115, the readable book showed the pass, visitor, floor, purpose and both crossing times.",
        );
        mark(
          "The guard glanced at the reader and acknowledged the account and purpose once at the post before entry. E115 showed the check on the same closed row, and no presentation went to messaging or crew traffic.",
        );
        mark(
          "After each crossing, the floor guard cleared the chair and desk on approach and return, lowered onto the chair, reached both pages, withdrew his hands and rose before returning to the same post. The exit view found the seated guard in the foreground.",
        );
        // A successful tap followed by a retreat must not use up a row or
        // supply the guard check for a later walk through the same door.
        const rescan = async (number) => {
          await goToDoor(number + 1);
          await waitFor(page, (t) => t.floorGuard?.duty === "post");
          if (number === 2) {
            const handle = [
              building.x + 0.95,
              1.05,
              building.z + entranceTrack(building).z + 0.18,
            ];
            await aim(...handle, 0.08);
            const pixel = await screenPoint(page, ...handle);
            await page.mouse.move(...pixel);
            await waitFor(
              page,
              (t, code) => t.hover?.title === "Door handle · " + code,
              floor.code,
            );
            await shot("guard-door-handle");
            await hit(page, ...pixel);
          } else await hit(page, ...reader);
          await waitFor(
            page,
            (t, n) =>
              t.card.taps === n &&
              !t.card.busy &&
              t.floorGuard?.checks === n &&
              t.floorGuard.log.at(-1).passChecked &&
              t.doorOpen > 0.95,
            number,
          );
        };
        await rescan(2);
        await aim(building.x, outside.eyeHeight, doorZ - 9);
        await page.keyboard.down("ArrowDown");
        try {
          await waitFor(page, (t, z) => t.position[2] > z + 4, doorZ);
        } finally {
          await page.keyboard.up("ArrowDown");
        }
        await waitFor(page, (t) => t.doorOpen === 0 && t.walkingSpeed < 0.04);
        const abandoned = await telemetry(page);
        assert.equal(abandoned.floor, null);
        assert.equal(abandoned.events["door:crossed"], 2);
        checkGuardPost(abandoned.floorGuard, 2);
        assert.deepEqual(await bookInk("abandoned"), exitInk);
        await aim(building.x, 2.18, doorZ, 0.065);
        await shot("guard-pass-retreat");
        await rescan(3);
        await aim(building.x, outside.eyeHeight, doorZ - 9);
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(
            page,
            (t, id) => t.floor === id && t.events["door:crossed"] === 3,
            floor.id,
          );
        } finally {
          await page.keyboard.up("ArrowUp");
        }
        await waitFor(page, (t) => t.walkingSpeed < 0.04);
        const repeatInk = await bookInk("secondVisit");
        assert.deepEqual(
          repeatInk.filter((word) => word.startsWith("FP-")),
          ["FP-001", "FP-002"],
        );
        assert.ok(repeatInk.includes("Inside") && repeatInk.includes("Left"));
        assert.deepEqual(await accountSession(page), account);
        assert.deepEqual((await telemetry(page)).visitorJourney, practice);
        assert.deepEqual(passTraffic, []);
        mark(
          "Walking away after the second scan left the closed row intact. A fresh scan and crossing started FP-002, with the indoor exercise and account unchanged.",
        );
      } else {
        mark(
          "The reader admitted the visitor, the guard recorded it, and keyboard walking crossed the open threshold.",
        );
      }
      assert.deepEqual(consoleErrors, []);
      return;
    }
    const response = await page.request.get(`${origin}/api/floors/${floor.id}`);
    assert.equal(response.status(), 200);
    const loaded = await response.json();
    assert.equal(loaded.code, "C23F2");
    assert.ok(loaded.bands.some((band) => band.id === "merchandising"));
    assert.ok(loaded.records.includes("Time-and-action calendar"));
    assert.ok(!loaded.bands.some((band) => band.id === "floor-security"));
    await shot("inside");
    const hall = lineHallOf(building, floor);
    const room = (id) => {
      const found = hall.rooms.find((room) => room.id === id);
      assert.ok(found, `Missing room: ${id}`);
      return found;
    };
    const furniture = (name, section, index = 0) => {
      const group = hall.groups.find(
        (g) => g.name === name && (!section || g.section === section),
      );
      assert.ok(group?.items[index], `Missing furniture: ${name}`);
      return { group, item: group.items[index] };
    };
    const at = (x, y, z) => [building.x + x, y, building.z + z];
    const walkTo = (x, z, tolerance = 0.46) =>
      walk(building.x + x, building.z + z, tolerance);
    const insideRoom = async (room) => {
      const state = await telemetry(page);
      const x = state.position[0] - building.x;
      const z = state.position[2] - building.z;
      assert.equal(state.floor, floor.id);
      assert.ok(
        Math.abs(x - room.x) < room.width / 2 &&
          z > room.z - room.depth / 2 &&
          z < room.entry.z - 0.12,
        `Expected to be inside ${room.name}, standing at (${x.toFixed(2)}, ${z.toFixed(2)})`,
      );
      return { x, z };
    };
    const walkAroundTable = async (room, { group, item }, readBoard) => {
      const westEdge = item.x - group.length / 2;
      const rearEdge = item.z - group.width / 2;
      const aisleX = (room.x - room.width / 2 + westEdge) / 2;
      const approachZ = item.z + 1;
      await walkTo(aisleX, approachZ);
      const start = await telemetry(page);
      // Face straight down the clear aisle. The far ground point may be
      // hidden by the neighboring table from an oblique camera angle.
      await aim(start.position[0], start.eyeHeight, building.z + rearEdge - 1);
      const center = building.x + aisleX;
      const offset = center - start.position[0];
      if (Math.abs(offset) > 0.1) {
        const east = offset > 0;
        const strafe = east ? "ArrowRight" : "ArrowLeft";
        await page.keyboard.down(strafe);
        try {
          await waitFor(
            page,
            (t, [center, east]) =>
              east ? t.position[0] >= center : t.position[0] <= center,
            [center, east],
          );
        } finally {
          await page.keyboard.up(strafe);
        }
      }
      await page.keyboard.down("ArrowUp");
      try {
        await waitFor(
          page,
          (t, z) => t.position[2] < z,
          building.z + rearEdge - 0.55,
        );
      } finally {
        await page.keyboard.up("ArrowUp");
      }
      const { x, z } = await insideRoom(room);
      assert.ok(
        x < westEdge && z < rearEdge,
        `Reached behind the table in ${room.name}`,
      );
      await aim(...at(item.x, group.height, item.z));
      await shot(`${room.id}-behind-table`);
      await readBoard?.();
      await walkTo(aisleX, approachZ);
      await walkTo(room.entry.x, room.entry.z - 0.55, 0.35);
      await walkTo(room.entry.x, hall.visitorAisle.z);
      const exit = await telemetry(page);
      assert.ok(
        exit.position[2] > building.z + room.entry.z,
        `Returned to the corridor from ${room.name}`,
      );
    };
    const uses = async () =>
      (await telemetry(page)).events["control:used"] ?? 0;
    const select = async ({ group, item }, point, frame) => {
      await aim(...point, 0.065);
      if (frame) await shot(frame);
      const pixel = await screenPoint(page, ...point);
      if (!touch) {
        await page.mouse.move(...pixel);
        const prompt = `${objectCode(floor.code, item.n)} · Read about the ${group.name.toLowerCase()}`;
        await waitFor(page, (t, prompt) => t.hover?.prompt === prompt, prompt);
      }
      const before = await uses();
      await hit(page, ...pixel);
      await waitFor(
        page,
        (t, before) =>
          t.events["control:used"] === before + 1 && t.fieldOfView < 60,
        before,
      );
    };
    const corridor = hall.visitorAisle.z;
    const reception = furniture("Reception desk");
    const desk = reception.item;
    // Pass between the reception desk and the safety rack, which face each
    // other at the west end of the lobby.
    const deskApproach = desk.z + 1.1;
    await walkTo(0, deskApproach);
    await walkTo(desk.x, deskApproach);
    await select(
      reception,
      at(desk.x, reception.group.height * 0.75, desk.z),
      "reception-desk",
    );

    const showroom = room("sample-review");
    await walkTo(0, deskApproach);
    await walkTo(showroom.entry.x, corridor);
    await walkTo(showroom.entry.x, showroom.entry.z - 0.55, 0.35);
    await insideRoom(showroom);
    const rail = furniture("Sample wall, hanging rail");
    await select(
      rail,
      at(
        rail.item.x - rail.group.length * 0.1,
        rail.group.height - 0.38,
        rail.item.z,
      ),
      "sample-review",
    );
    await walkTo(showroom.entry.x, corridor);

    const buyerRoom = room("buyer-meeting");
    const buyer = buyerRoom.entry;
    const table = furniture("Meeting table", "meeting-rooms");
    const tablePoint = at(
      table.item.x,
      table.group.height - 0.025,
      table.item.z,
    );
    await walkTo(table.item.x, buyer.z + 1.2);
    await aim(...tablePoint, 0.065);
    const throughGlass = await screenPoint(page, ...tablePoint);
    const beforeGlass = await uses();
    await hit(page, ...throughGlass);
    await page.waitForTimeout(350);
    assert.equal(
      await uses(),
      beforeGlass,
      "The glass intercepted the table click",
    );
    await shot("buyer-meeting-glass");

    const front = building.z + buyer.z;
    await aim(...tablePoint);
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(page, (t, front) => t.position[2] < front + 0.6, front);
      await page.waitForTimeout(550);
      assert.ok(
        (await telemetry(page)).position[2] > front,
        "The glass stopped the visitor",
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }

    await walkTo(table.item.x, corridor);
    await walkTo(buyer.x, corridor);
    await aim(...at(buyer.x, 0, buyer.z - 1));
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, [id, front]) => t.floor === id && t.position[2] < front - 0.38,
        [floor.id, front],
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    await insideRoom(buyerRoom);
    await select(table, tablePoint, "buyer-meeting-room");
    const board = furniture("Whiteboard", "meeting-rooms");
    await walkAroundTable(buyerRoom, table, () =>
      select(
        board,
        at(
          board.item.x - board.group.length / 4,
          board.item.y,
          board.item.z + board.group.width / 2,
        ),
        "buyer-meeting-whiteboard",
      ),
    );

    const meeting = room("meeting");
    await walkTo(meeting.entry.x, corridor);
    await walkTo(meeting.entry.x, meeting.entry.z - 0.55, 0.35);
    await insideRoom(meeting);
    await walkAroundTable(
      meeting,
      furniture("Meeting table", "meeting-rooms", 1),
    );
    mark(
      `The visitor entered the sample review room from reception, used the rail, and entered the buyer meeting room with the arrow key. The glass blocked movement and ${touch ? "a tap" : "a click"}. Inside, the visitor selected the table and whiteboard, then walked behind both meeting tables and back to the corridor.`,
    );

    const signZ = building.z + bandFrontOf(hall, "merchandising") + 0.6;
    // Join the broad central aisle before turning toward the staff area.
    await walkTo(0, corridor, 0.8);
    await walk(building.x, signZ + 3.2);
    const sign = [building.x, 3.3, signZ];
    await aim(...sign, 0.065);
    const used = (await telemetry(page)).events["control:used"] ?? 0;
    await hit(page, ...(await screenPoint(page, ...sign)));
    await waitFor(
      page,
      (t, used) => (t.events["control:used"] ?? 0) > used && t.fieldOfView < 60,
      used,
    );
    await shot("merchandising-sign");
    assert.deepEqual(consoleErrors, []);
    mark(
      `An off-centre ${touch ? "touch" : "mouse click"} scanned the card, the guard logged it and the arrow key entered the office, where the merchandising sign could be selected.`,
    );

    await page.keyboard.press("Escape");
    await waitFor(page, (t) => t.fieldOfView > 65.8);
    const sample = site.floors.find((f) => f.code === "C23F6");
    assert.equal(sample.division, floor.division);
    assert.equal(sample.level, 1);
    assert.ok(!loaded.bands.some(({ id }) => id === "sample-room"));
    const before = await telemetry(page);
    await press(page.locator("#open-minimap"));
    await chooseFloor(page, sample, { touch });
    assert.equal(await page.locator("#linktype").inputValue(), "sample");
    const routes = await page.locator("#links .neighbor").allTextContents();
    assert.ok(routes.some((text) => text.includes("Approved swatches")));
    assert.ok(routes.some((text) => text.includes("Tagged samples")));
    await shot("sample-atlas");
    await press(page.locator("#go-to-door"));
    await waitFor(
      page,
      (t, id) => t.floorGuard?.floor === id && t.floor === null,
      sample.id,
    );
    const upper = await telemetry(page);
    assert.equal(upper.position[1], STOREY_HEIGHT);
    assert.equal(upper.card.taps, before.card.taps);
    await shot("sample-landing");
    await hit(page, ...reader);
    await waitFor(
      page,
      (t, code) =>
        t.doorOpen > 0.95 &&
        t.floorGuard?.log.some((row) => row.floor === code && row.granted),
      sample.code,
    );
    await aim(building.x, STOREY_HEIGHT + upper.eyeHeight, doorZ - 9);
    await page.keyboard.down("ArrowUp");
    try {
      await waitFor(
        page,
        (t, id) => t.floor === id && t.sector === id,
        sample.id,
      );
    } finally {
      await page.keyboard.up("ArrowUp");
    }
    const sampleResponse = await page.request.get(
      `${origin}/api/floors/${sample.id}`,
    );
    assert.equal(sampleResponse.status(), 200);
    const upperData = await sampleResponse.json();
    assert.equal(upperData.code, sample.code);
    assert.ok(upperData.bands.some(({ id }) => id === "sample-room"));
    assert.ok(!upperData.bands.some(({ id }) => id === "merchandising"));
    await shot("sample-inside");
    await aim(building.x + 3, STOREY_HEIGHT + upper.eyeHeight, doorZ - 11);
    await shot("sample-pan");
    await page.waitForTimeout(450);
    await shot("sample-held");
    await checkSample(sample);
    mark(
      "The Atlas took the visitor to the upper sample room landing. A separate scan and keyboard crossing opened the sample floor. Merchandising remained downstairs.",
    );
    assert.deepEqual(consoleErrors, []);
  },
  { touch },
);
