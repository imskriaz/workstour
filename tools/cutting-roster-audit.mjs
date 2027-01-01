import assert from "node:assert/strict";
import { resolve } from "node:path";
import { stationCode } from "../core/codes.js";
import { adaptRender } from "../core/quality.js";
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { readerFace } from "../core/door-reader.js";
import register from "../docs/campus-register/08-knit-composite.json" with { type: "json" };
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
const name = touch ? "cutting-roster-touch" : "cutting-roster";
const site = siteOf("knit-composite");
const floor = WORLD.floorAtSection("knit-composite/cutting");
const building = site.building(floor.division);
const height = floor.level * STOREY_HEIGHT;
const world = (x, y, z) => [building.x + x, height + y, building.z + z];
const count = (state, event) => state.events[event] ?? 0;
const registeredRoles = register.sections.find(
  ({ id }) => id === "cutting",
).people;
const stripe = [floor.fitOut.aisle.half - 0.02, 7.42];

// From the entrance along the east wing, between the tables and fixed
// cutters, then around the west end of the automatic cutter.
const round = [
  {
    index: 0,
    via: [
      [0, 9.8],
      [2.35, 8.25],
    ],
  },
  {
    index: 2,
    via: [
      [2.35, 7.42],
      [5.55, 7.42],
    ],
  },
  {
    index: 7,
    via: [stripe, [1.9, 3.2]],
  },
  {
    index: 4,
    via: [
      [1.9, -0.9],
      [7.7, -0.9],
    ],
  },
  { index: 3, via: [[-7.7, -0.9]] },
  { index: 5, via: [[-15.7, -0.9]] },
  { index: 6, via: [[-17.7, 1.85]] },
  {
    index: 1,
    via: [
      [-14.6, 1.85],
      [-14.6, 7.9],
      [-12.9, 7.9],
    ],
  },
];

function controlAndAccess(state) {
  const { floor, sector, doorOpen, card, cutting, floorGuard } = state;
  return {
    floor,
    sector,
    doorOpen,
    card,
    guardLog: floorGuard?.log ?? null,
    events: Object.fromEntries(
      [
        "control:used",
        "card:read",
        "door:opened",
        "door:refused",
        "floor:entered",
        "floor:left",
        "ground:chosen",
      ].map((event) => [event, count(state, event)]),
    ),
    machines: Object.fromEntries(
      Object.entries(cutting).map(([key, machine]) => [
        key,
        Object.fromEntries(
          Object.entries(machine.state).filter(
            ([field]) =>
              !machine.state.continuous || !["phase", "count"].includes(field),
          ),
        ),
      ]),
    ),
  };
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const aim = await juteCamera(page, touch);
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const pressAt = ([x, y]) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const select = async (point) => {
      await aim(...point, 0.065);
      const pixel = await screenPoint(page, ...point);
      await pressAt(pixel);
      return pixel;
    };
    const grants = async () => {
      const response = await page.request.get(`${origin}/api/session`);
      assert.equal(response.status(), 200, "The visitor session is active");
      return (await response.json()).grants.sort((a, b) => a - b);
    };
    const localPosition = ({ position }) => [
      position[0] - building.x,
      position[2] - building.z,
    ];
    const actorAt = (state, index) =>
      state.cuttingCrew.find((actor) => actor.index === index);

    report.walks = [];
    report.workers = [];
    report.frames = [];
    const shot = async (suffix) => {
      const file = `${name}-${suffix}.png`;
      await page.screenshot({ path: resolve(results, file) });
      report.frames.push(file);
    };
    const walk = async (x, z) => {
      const point = world(x, 0.04, z);
      const before = await telemetry(page);
      const leg = { target: [x, z], from: localPosition(before) };
      report.walks.push(leg);
      leg.pixel = await select(point);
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
        const arrived = await telemetry(page);
        leg.arrived = localPosition(arrived);
        leg.selections =
          count(arrived, "ground:chosen") - count(before, "ground:chosen");
      }
    };
    const reviewStripe = async () => {
      const point = world(stripe[0], 0.04, stripe[1]);
      await aim(...point, -0.065);
      const still = await telemetry(page);
      await shot("stripe-still");
      await page.waitForTimeout(380);
      await shot("stripe-held");
      for (const offset of [-0.025, 0.015, 0.055, 0.095])
        await aim(...point, offset);
      await shot("stripe-pan");
      assert.deepEqual((await telemetry(page)).position, still.position);
    };

    assert.deepEqual(
      round.map(({ index }) => index).sort((a, b) => a - b),
      floor.fitOut.crew.map((_, index) => index),
      "The round visits each assigned worker once",
    );
    for (const { role, count } of registeredRoles)
      assert.equal(
        floor.fitOut.crew.filter((post) => post.role === role).length,
        count,
        role,
      );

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
    await select(world(...readerFace()));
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
    const assignedFloors = await grants();
    assert.ok(assignedFloors.includes(floor.id), "Cutting is on the pass");
    report.render = {
      setting: render.quality,
      ...(await page.evaluate(() => ({
        threads: navigator.hardwareConcurrency,
        memory: navigator.deviceMemory,
      }))),
    };
    report.render.tier = adaptRender(render, report.render).tier;
    assert.equal(report.render.tier, touch ? "low" : "high");
    mark("The visitor presented their pass and walked into C8F21 by keyboard.");

    const radio = page.getByRole("dialog", {
      name: "Conversation with the crew",
    });
    const question = "What do you do?";
    for (const { index, via } of round) {
      const post = floor.fitOut.crew[index];
      const station = floor.fitOut.stations.find(
        ({ key }) => key === post.station,
      );
      const code = stationCode(floor.code, station.id);
      const duty = registeredRoles.find(({ role }) => role === post.role).does;
      const record = { index, role: post.role, station: code };
      report.workers.push(record);
      for (const destination of via) {
        if (destination === stripe) await reviewStripe();
        await walk(...destination);
        if (destination === stripe) {
          await shot("stripe-approach");
          mark("The visitor selected and walked to the painted aisle stripe.");
        }
      }
      await waitFor(page, (t) => t.doorOpen === 0 && !t.card.busy);

      const before = await telemetry(page);
      const initial = actorAt(before, index);
      record.before = initial;
      assert.ok(initial.ready && !initial.talking && !initial.idle);
      assert.ok(Number.isFinite(initial.phase), `Working phase for ${code}`);
      assert.deepEqual(
        localPosition(initial).map((n) => +n.toFixed(2)),
        [post.x, post.z],
      );
      assert.ok(
        Math.hypot(
          before.position[0] - initial.position[0],
          before.position[2] - initial.position[2],
        ) < 2.85,
        `The walked approach reaches conversation distance for ${code}`,
      );
      const point = [
        initial.position[0],
        initial.position[1] + 1.25,
        initial.position[2],
      ];
      await aim(...point, 0.11);
      const pixel = await screenPoint(page, ...point);
      const { width, height: viewportHeight } = page.viewportSize();
      assert.ok(
        Math.hypot(pixel[0] - width / 2, pixel[1] - viewportHeight / 2) > 12,
      );
      record.pixel = pixel;
      const prior = controlAndAccess(before);
      if (!touch) {
        await page.mouse.move(...pixel);
        await waitFor(page, (t) => t.hover?.kind === "person", null, 5000);
      }
      await pressAt(pixel);
      await radio.waitFor({ state: "visible", timeout: 8000 });
      assert.equal(await radio.locator("strong").innerText(), post.role);
      assert.equal(await radio.locator("small").innerText(), station.title);
      const log = radio.getByRole("log");
      assert.match(await log.innerText(), /What would you like to know/);
      await waitFor(
        page,
        (t, index) =>
          t.cuttingCrew?.filter((actor) => actor.talking).length === 1 &&
          t.cuttingCrew.some(
            (actor) => actor.index === index && actor.talking && actor.idle,
          ),
        index,
      );
      const opened = await telemetry(page);
      const paused = actorAt(opened, index);
      record.paused = paused;
      assert.equal(
        count(opened, "crew:addressed"),
        count(before, "crew:addressed") + 1,
      );
      assert.deepEqual(paused.position, initial.position);
      assert.deepEqual(controlAndAccess(opened), prior);

      const response = page.waitForResponse(
        (reply) =>
          new URL(reply.url()).pathname === "/api/crew/talk" &&
          reply.request().method() === "POST",
      );
      await radio.getByRole("textbox").fill(question);
      await press(radio.getByRole("button", { name: "Send", exact: true }));
      const reply = await response;
      assert.equal(reply.status(), 200);
      assert.deepEqual(reply.request().postDataJSON(), {
        contact: { floor: floor.id, job: "crew", index },
        question,
      });
      const answer = `${post.role} at ${station.title} (${code}). ${duty.replace(/\.?$/, ".")}`;
      await log.getByText(answer, { exact: false }).waitFor();
      record.reply = answer;
      const during = await telemetry(page);
      assert.equal(actorAt(during, index).phase, paused.phase);
      assert.deepEqual(controlAndAccess(during), prior);
      assert.deepEqual(await grants(), assignedFloors);
      await shot(`${index + 1}-${code.toLowerCase()}`);

      await press(radio.getByRole("button", { name: "End conversation" }));
      await radio.waitFor({ state: "hidden" });
      await waitFor(
        page,
        (t, [index, phase]) => {
          const actor = t.cuttingCrew?.find((item) => item.index === index);
          return (
            actor &&
            !actor.talking &&
            !actor.idle &&
            (actor.phase - phase + 1) % 1 > 0.035
          );
        },
        [index, paused.phase],
      );
      const resumed = await telemetry(page);
      record.resumed = actorAt(resumed, index);
      assert.deepEqual(record.resumed.position, initial.position);
      assert.deepEqual(controlAndAccess(resumed), prior);
      assert.deepEqual(await grants(), assignedFloors);
      mark(
        `${post.role} at ${code} stated the registered duty and resumed work at the same post.`,
      );
    }
    mark(
      "All eight conversations preserved machine controls, card readings and pass grants.",
    );
  },
  { touch },
);
