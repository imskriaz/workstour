// The passenger car as its screen, the bar over the park and the atlas work
// it: every press goes through one command.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { fakeLifts, park } from "./kit.js";
import { DIVISIONS } from "../shared/campus.js";

// A canvas that takes every drawing call and measures text by its length.
const context = new Proxy(
  {
    measureText: (words) => ({ width: String(words).length * 8 }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (own, key) => own[key] ?? (() => context), set: () => true },
);
globalThis.document ??= {
  createElement: () => ({
    width: 0,
    height: 0,
    style: {},
    getContext: () => context,
  }),
};
const { createShuttle } = await import("../src/campus-shuttle.js");

const tick = 1 / 60,
  building = park.buildings
    .map(({ id }) => DIVISIONS[id - 1])
    .find((d) => d.last > d.first + 1),
  [low, high, shut] = [building.first, building.first + 1, building.first + 2],
  none = park.buildings
    .map(({ id }) => DIVISIONS[id - 1])
    .find((d) => d.id !== building.id);

function aboard({ grants = [low, high], travelCampus } = {}) {
  const lifts = fakeLifts(park),
    player = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    shuttle = createShuttle(
      new T.Scene(),
      player,
      { ping() {} },
      {
        site: park,
        freight: { lifts },
        boxes: [],
        dynamicBoxes: () => [],
      },
      grants,
      { travelCampus },
    );
  assert.ok(shuttle.boardArrival()?.framing);
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      for (const lift of lifts.values()) lift.step(tick);
      shuttle.step(tick);
    }
  };
  return { shuttle, run, now: () => shuttle.state(), grants };
}
// A trip that has not left the campus yet, as the regional ride reports it.
const trip = (shuttle) => {
  const control = {
    status: () => "",
    journey: () => null,
    pace: () => 1,
    paces: [1],
    exit() {},
    given: 0,
    abandon() {
      control.given++;
      shuttle.regionalControl(null);
    },
  };
  shuttle.regionalControl(control);
  return control;
};

test("a building sends the car to its lowest open floor, or to its door", () => {
  const { shuttle, now } = aboard();
  shuttle.command("dept/" + building.id);
  assert.equal(now().target, building.id);
  assert.equal(now().destination, low);
  shuttle.command("floor/" + high);
  assert.equal(now().destination, high);
  shuttle.command("dept/" + none.id);
  assert.equal(now().goal, none.id);
  assert.equal(now().destination, null);
});

test("a floor off the pass changes nothing, until it is bought", () => {
  const { shuttle, now, grants } = aboard();
  shuttle.command("floor/" + high);
  const going = trip(shuttle);
  assert.match(shuttle.command("floor/" + shut).refused, /not on your pass/);
  assert.equal(now().destination, high);
  assert.equal(going.given, 0, "a refused floor does not give up the trip");
  grants.push(shut);
  shuttle.command("floor/" + shut);
  assert.equal(now().destination, shut);
  assert.equal(going.given, 1);
});

test("a later choice calls off the question about another campus", async () => {
  const asked = [];
  const { shuttle, now } = aboard({
    travelCampus: (slug, signal) =>
      new Promise((done) => asked.push({ slug, signal, done })),
  });
  shuttle.command("campus/denim");
  assert.equal(now().asking, "denim");
  shuttle.command("campus/wool");
  assert.ok(asked[0].signal.aborted);
  assert.equal(now().asking, "wool");
  asked[0].done();
  await Promise.resolve();
  assert.equal(now().asking, "wool", "the first answer comes too late");
  shuttle.command("dept/" + building.id);
  assert.ok(asked[1].signal.aborted);
  assert.equal(now().asking, null);
  assert.equal(now().target, building.id);
});

test("this campus on the park map gives up the trip and keeps the visitor", () => {
  const { shuttle, run, now } = aboard({ travelCampus: async () => {} });
  shuttle.command("dept/" + none.id);
  run(3);
  const going = trip(shuttle);
  assert.ok(shuttle.goToGate());
  shuttle.command("campus/" + park.slug);
  assert.equal(going.given, 1);
  for (let i = 0; i < 400 && now().stop !== 0; i++) run(1);
  assert.equal(now().stop, 0, "the car is at the gate");
  run(5);
  assert.ok(now().riding, "nobody chose to step out");
  // The gate chosen by name is a place to get out at.
  shuttle.command("floor/0");
  run(1);
  assert.ok(now().riding, "the visitor has a moment before stepping out");
  run(1);
  assert.equal(now().riding, false);
});

test("the wheel can be taken back while the car returns to its lane", () => {
  const { shuttle, run, now } = aboard();
  shuttle.command("dept/" + none.id);
  run(6);
  shuttle.command("drive");
  assert.ok(now().byHand);
  run(3);
  shuttle.command("dept/" + building.id);
  assert.equal(now().byHand, false);
  assert.equal(now().goal, building.id);
  if (now().control === "returning") {
    shuttle.command("drive");
    assert.equal(now().control, "manual");
  }
});

test("a car from another campus lets the visitor out at the gate by itself", () => {
  const { run, now } = aboard();
  assert.equal(now().riding, true);
  run(3);
  assert.equal(now().riding, false);
  assert.equal(now().stop, 0);
});

test("a visitor who chooses a place at the gate stays aboard until the car is there", () => {
  const { shuttle, run, now } = aboard();
  shuttle.command("floor/" + low);
  run(3);
  assert.equal(now().riding, true);
  run(240);
  assert.equal(now().riding, false);
  assert.equal(now().floor, low);
});
