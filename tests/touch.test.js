import test from "node:test";
import assert from "node:assert/strict";
import { PAIR, isPointerPair } from "../core/pointer-pair.js";
import {
  PAD,
  padPress,
  padReading,
  stickVector,
  TOUCH_TAP_TRAVEL,
} from "../src/pad-gesture.js";
import { move } from "../src/motion.js";
import { park } from "./kit.js";

const zero = { x: 0, z: 0, px: 0, py: 0 };
test("touch stick has a neutral zone, progressive travel and a circular limit", () => {
  assert.deepEqual(stickVector(0, 0, 30), zero);
  assert.deepEqual(stickVector(10, 20, 0), zero);
  const n = stickVector(1, 1, 30);
  assert.equal(Math.hypot(n.x, n.z), 0);
  const partial = stickVector(0, -17, 30);
  assert.ok(partial.z < -0.4 && partial.z > -0.6);
  const edge = stickVector(300, -400, 30);
  assert.ok(Math.abs(Math.hypot(edge.x, edge.z) - 1) < 1e-9);
  assert.equal(Math.hypot(edge.px, edge.py), 30);
});
test("touch movement preserves stick magnitude, and uses the same keyboard collision path", () => {
  function walk(axes, keys = [], boxes = []) {
    const p = { x: -90, y: 0, z: 96, vx: 0, vz: 0, pitch: 0, yaw: 0 };
    for (let i = 0; i < 60; i++)
      move(
        p,
        new Set(keys),
        1 / 60,
        { site: park, lifts: new Map() },
        boxes,
        axes,
      );
    return 96 - p.z;
  }
  const full = walk({ x: 0, z: -1 }),
    half = walk({ x: 0, z: -0.5 });
  assert.ok(Math.abs(half / full - 0.5) < 1e-8);
  assert.ok(Math.abs(full - walk(null, ["ArrowUp"])) < 1e-8);
  assert.ok(Math.abs(full - walk({ x: 0, z: -1 }, ["KeyW"])) < 1e-8);
  assert.ok(walk({ x: 0, z: -1, running: true }) > 2 * full);
  const wall = [{ x0: -100, x1: -80, y0: 0, y1: 3, z0: 94.7, z1: 95.2 }];
  assert.ok(walk({ x: 0, z: -1, running: true }, [], wall) < 0.52);
});

const finger = (timeStamp, clientX = 20, pointerType = "touch") => ({
  timeStamp,
  clientX,
  clientY: 50,
  pointerType,
});

test("a second press must match the device, time window and location of the tap", () => {
  const first = finger(100);
  for (const [time, distance, pair] of [
    [-1, 0, false],
    [0, 0, true],
    [PAIR.ms, PAIR.touchPx, true],
    [PAIR.ms + 1, 0, false],
    [10, PAIR.touchPx + 1, false],
  ]) {
    assert.equal(isPointerPair(first, finger(100 + time, 20 + distance)), pair);
  }
  assert.equal(isPointerPair(first, finger(110, 20, "mouse")), false);
  assert.equal(
    isPointerPair(
      finger(100, 20, "mouse"),
      finger(110, 20 + PAIR.mousePx + 1, "mouse"),
    ),
    false,
  );
});

const push = (x, z, out = 1, options = {}) =>
  padReading(stickVector(x * 30, z * 30, 30), out, options);

test("a push walks and turns with one thumb, and steps aside while a finger looks", () => {
  assert.equal(push(0, -1).z, -1);
  assert.equal(push(0, -1).turn, 0);
  // A thumb that leans a little still goes straight.
  assert.equal(push(0.17, -0.98).turn, 0);
  const side = push(1, 0);
  assert.deepEqual([side.x, side.z, side.turn], [0, 0, 1]);
  const curve = push(-0.7, -0.7);
  assert.ok(curve.z < -0.4 && curve.turn < -0.4);
  const aside = push(1, 0, 1, { looking: true });
  assert.deepEqual([aside.x, aside.turn], [1, 0]);
});

test("past the edge runs, and the edge does not flicker", () => {
  const near = (PAD.run + PAD.walk) / 2;
  assert.equal(push(0, -1, near).running, false);
  assert.equal(push(0, -1, PAD.run + 0.1).running, true);
  assert.equal(push(0, -1, near, { fast: true }).running, true);
  assert.equal(push(0, -1, PAD.walk - 0.1, { fast: true }).running, false);
});

test("in the car the pad drives, steers, reverses and picks the range", () => {
  const drive = (x, z, out) => push(x, z, out, { mode: "drive" });
  assert.deepEqual(
    [0.2, 0.5, PAD.run + 0.1].map((out) => drive(0, -1, out).range),
    [1, 2, 3],
  );
  assert.equal(drive(0, -1, 1).pedal, 1);
  assert.equal(drive(0, 1, 1).pedal, -1);
  assert.equal(drive(1, 0, 1).pedal, 0);
  // Right on the pad is a turn to the right, which the car counts as less.
  assert.equal(drive(1, 0, 1).steer, -1);
  assert.ok(drive(-0.7, -0.7, 1).steer > 0.4);
  for (const v of [drive(0, -1, 1), push(0, -1, 1, { mode: "ride" })])
    assert.deepEqual([v.x, v.z], [0, 0]);
  const seat = push(0.7, -0.7, 1, { mode: "ride" });
  assert.ok(seat.turn > 0.4 && seat.tilt > 0.4);
});

test("a larger drag gives more pace without making a small drag abrupt", () => {
  const reading = (distance, out) =>
    padReading(stickVector(0, -distance, 30), out, {});
  const small = reading(8, 0.27),
    medium = reading(18, 0.6),
    large = reading(30, 1);
  assert.ok(small.power > 0 && small.power < medium.power);
  assert.ok(medium.power < large.power);
  assert.equal(small.running, false);
  assert.equal(large.running, true);
  const walk = (axes) => {
    const p = { x: -90, y: 0, z: 96, vx: 0, vz: 0, pitch: 0, yaw: 0 };
    for (let i = 0; i < 60; i++)
      move(p, new Set(), 1 / 60, { site: park, lifts: new Map() }, [], axes);
    return 96 - p.z;
  };
  assert.ok(walk(small) < walk(medium));
  assert.ok(walk(medium) < walk(large));
});

test("an out-in-out pad gesture activates run or the top drive range", () => {
  const vector = stickVector(0, -30, 30);
  assert.equal(padReading(vector, 0.5, { boost: true }).running, true);
  assert.equal(
    padReading(vector, 0.5, { mode: "drive", boost: true }).range,
    3,
  );
});

test("a sideways push turns the visitor to that side", () => {
  const p = { x: -90, y: 0, z: 96, vx: 0, vz: 0, pitch: 0, yaw: 0 };
  const world = { site: park, lifts: new Map() };
  move(p, new Set(), 0.1, world, [], push(1, 0));
  const right = { ...p, yaw: 0 };
  move(right, new Set(["KeyL"]), 0.1, world, []);
  assert.ok(p.yaw < 0);
  assert.equal(p.yaw, right.yaw);
  // From a seat the same pad also looks up and down, and moves nobody.
  const seat = { ...p, seated: true, pitch: 0 };
  move(seat, new Set(), 0.1, world, [], push(0, -1, 1, { mode: "ride" }));
  assert.ok(seat.pitch > 0);
  assert.deepEqual([seat.x, seat.z], [p.x, p.z]);
});

test("only a short, still press is a tap", () => {
  const end = (e, between = () => {}) => {
    const press = padPress();
    press.start(finger(0));
    between(press);
    return press.finish(e);
  };
  assert.equal(end(finger(80)), true);
  assert.equal(end(finger(80, 20 + TOUCH_TAP_TRAVEL - 1)), true);
  assert.equal(end(finger(PAD.hold)), false);
  assert.equal(end(finger(80, 20 + TOUCH_TAP_TRAVEL)), false);
  assert.equal(end(null), false);
  assert.equal(
    end(finger(80), (press) => press.hold()),
    false,
  );
  // Out and back again is still a drag.
  assert.equal(
    end(finger(80), (press) => press.moved(finger(20, 60))),
    false,
  );
  assert.equal(padPress().finish(finger(10)), false);
});
