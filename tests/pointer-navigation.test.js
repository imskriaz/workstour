import test from "node:test";
import assert from "node:assert/strict";
import {
  pointerGestures,
  pointerNavigation,
} from "../src/pointer-navigation.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { aabb, blocked } from "../shared/traversal.js";
import { park } from "./kit.js";
import { move } from "../src/motion.js";

const { bridges, surface } = park.walk;

const pointer = (timeStamp, clientX = 100, pointerType = "mouse") => ({
  timeStamp,
  clientX,
  clientY: 200,
  pointerType,
});
const ground = (x = 0, y = 0) => ({
  kind: "ground",
  anchor: { id: 1 },
  point: { x, y, z: 10 },
});

test("a run requires nearby completed picks in time, pixels and metres", () => {
  for (const [event, target, expected] of [
    [pointer(380, 112), ground(1), "run"],
    [pointer(381), ground(), "single"],
    [pointer(80, 113), ground(), "single"],
    [pointer(80), ground(6), "single"],
    [pointer(80), ground(0, 5.4), "single"],
    [pointer(80, 100, "touch"), ground(), "single"],
  ]) {
    const pair = pointerGestures();
    assert.equal(pair.select(pointer(0), ground()), "single");
    assert.equal(pair.select(event, target), expected);
  }
  const pair = pointerGestures();
  pair.select(pointer(0, 100, "touch"), ground());
  assert.equal(pair.select(pointer(210, 121, "touch"), ground()), "run");
  assert.equal(pair.select(pointer(230, 121, "touch"), ground()), "single");
  pair.reset();
  assert.equal(pair.select(pointer(260, 121, "touch"), ground()), "single");
});

test("a changed view cannot fire the second half of a double activation", () => {
  const pair = pointerGestures();
  const person = { kind: "person", anchor: { id: 2 } };
  const button = { kind: "control", anchor: { id: 3 } };
  pair.select(pointer(0), ground());
  assert.equal(
    pair.select(pointer(20), person),
    "single",
    "person intercepted ground",
  );
  assert.equal(pair.select(pointer(80), null), "repeat", "radio stays open");
  pair.select(pointer(120, 100, "touch"), button);
  pair.viewChanged();
  assert.equal(
    pair.select(pointer(220, 119, "touch"), ground()),
    "repeat",
    "button exposed ground",
  );
  pair.select(pointer(300), ground());
  pair.select(pointer(320), null);
  assert.equal(
    pair.select(pointer(350), ground()),
    "single",
    "miss broke the pair",
  );
  pair.select(pointer(480), button);
  assert.equal(
    pair.select(pointer(500, 108), person),
    "single",
    "a different visible target",
  );
});

test("two nearby buttons on the same panel each accept a touch", () => {
  const pair = pointerGestures();
  const anchor = { id: 7, userData: { keyAt: (hit) => hit.key } };
  const key = (name) => ({ kind: "control", anchor, hit: { key: name } });
  assert.equal(pair.select(pointer(0, 100, "touch"), key("A")), "single");
  assert.equal(pair.select(pointer(85, 105, "touch"), key("B")), "single");
  assert.equal(pair.select(pointer(165, 107, "touch"), key("B")), "repeat");
});

test("pointer navigation carries a paired run through the normal movement collision", () => {
  const player = { x: -4, y: 0, z: 90, yaw: 0, pitch: 0, vx: 0, vz: 0 };
  const world = {
    boxes: [aabb(0, 1, 90, 1.8, 2.2, 3.2)],
    doors: new Map(),
    lifts: new Map(),
    site: park,
  };
  const navigation = pointerNavigation(player, world, () => null);
  assert.equal(
    navigation.go({ x: 4, y: 0, z: 90 }, 0.12, undefined, true),
    true,
  );
  const keys = new Set();
  let topSpeed = 0;
  for (let frame = 0; frame < 900 && navigation.active; frame++) {
    move(
      player,
      keys,
      1 / 60,
      world,
      world.boxes,
      navigation.axes({ x: 0, z: 0, running: false }, 1 / 60),
    );
    topSpeed = Math.max(topSpeed, player.walkSpeed);
    assert.equal(blocked(player, world.boxes), false);
  }
  assert.ok(topSpeed > 3);
  assert.equal(navigation.abandoned, 0);
  assert.equal(navigation.active, false);
  assert.ok(Math.hypot(player.x - 4, player.z - 90) < 0.25);
});

test("click walking honours each road and deck elevation under a skybridge", () => {
  for (const b of bridges) {
    const x = (b.x0 + b.x1) / 2;
    for (const [from, to] of [
      [-3, 3],
      [3, -3],
    ]) {
      const road = pointerRoute(
        surface,
        { x, y: 0, z: b.z + from },
        { x, y: 0, z: b.z + to },
        [],
        new Map(),
      );
      assert.ok(road.length && road.every((p) => p.y === 0));
    }
    const deck = pointerRoute(
      surface,
      { x: b.x0, y: b.y, z: b.z },
      { x: b.x1, y: b.y, z: b.z },
      [],
      new Map(),
    );
    assert.ok(deck.length && deck.every((p) => p.y === b.y));
  }
});

test("a ground click routes the full body around a barrier without cutting its corners", () => {
  const from = { x: -4, y: 0, z: 90 },
    to = { x: 4, y: 0, z: 90 };
  const barrier = aabb(0, 1, 90, 1.8, 2.2, 3.2);
  const path = pointerRoute(surface, from, to, [barrier], new Map());
  assert.ok(path.length >= 2);
  let last = from;
  for (const target of path) {
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      assert.equal(
        blocked(
          {
            x: last.x + (target.x - last.x) * t,
            y: 0,
            z: last.z + (target.z - last.z) * t,
          },
          [barrier],
        ),
        false,
      );
    }
    last = target;
  }
  assert.ok(Math.hypot(to.x - last.x, to.z - last.z) < 0.19);
  const enclosed = [aabb(4, 1, 90, 2, 3, 2)];
  assert.deepEqual(pointerRoute(surface, from, to, enclosed, new Map()), []);
});

test("a long walk finds its way round a fence just before the goal", () => {
  // Red-team case from the larger campuses: 200 m of open ground with a
  // fence 10 m short of the goal used to exhaust a fixed search budget.
  const fence = { x0: 190, x1: 191, z0: -7, z1: 9.5, y0: 0, y1: 2 };
  const route = pointerRoute(
    () => 0,
    { x: 0, y: 0, z: 0 },
    { x: 200, y: 0, z: 0 },
    [fence],
    new Map(),
  );
  assert.ok(route.length > 1, "a route round the fence");
  const end = route.at(-1);
  assert.ok(Math.hypot(end.x - 200, end.z) < 0.5);
  for (const p of route) assert.ok(!blocked(p, [fence]));
});
