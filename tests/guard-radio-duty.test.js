import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { aabb, boxesMeet } from "../core/boxes.js";
import { doorPostBox } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { blocked } from "../shared/traversal.js";
import { DOOR_GUARD, floorDoorGuard } from "../src/floor-door-guard.js";

const site = siteOf("visitor-centre"),
  [floor, office] = site.floors,
  doors = new Map(
    [floor, office].map((f) => {
      const d = site.building(f.division);
      return [f.id, { f, d, y: 0 }];
    }),
  ),
  door = doors.get(floor.id),
  fixtures = floor.doorPost.fixtures,
  boxes = fixtures.map((fixture) => doorPostBox(fixture, door)),
  post = {
    x: door.d.x + DOOR_GUARD.post.x,
    y: door.y,
    z: door.d.z + DOOR_GUARD.post.z,
  },
  visitor = { x: door.d.x, y: 0, z: door.d.z + 11 },
  sequence = [
    "approach",
    "pickup",
    "lift",
    "talk",
    "listen",
    "lower",
    "replace",
    "return",
    null,
  ];

const position = ({ x, y, z }) => ({ x, y, z });
const closeTo = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

function setup(t, dt = 1 / 60) {
  const stages = [],
    moves = [],
    register = createFloorEntryRegister({ floors: [floor], visitor: "demo" }),
    controller = {
      request: null,
      show: (stage) => stages.push(stage),
      move(group, pose) {
        assert.equal(group.userData.radioPose, pose);
        const { weight, lift, pressed } = pose;
        moves.push({ stage: stages.at(-1), weight, lift, pressed });
      },
      reset: () => stages.push(null),
    },
    otherController = { request: null },
    radios = new Map([
      [floor.id, controller],
      [office.id, otherController],
    ]),
    guard = floorDoorGuard(new Group(), doors, {
      boxes,
      floorRegister: register,
      radios,
    }),
    data = guard.group.userData;
  t.after(() => guard.dispose());
  function step(p = visitor, paused = false, aerial = false) {
    guard.step(dt, p, aerial, paused);
    return guard.state();
  }
  function until(predicate, check = () => {}) {
    for (let i = 0; i < 16 / dt; i++) {
      const state = step();
      check(state);
      if (predicate(state)) return state;
    }
    assert.fail("Guard did not reach the expected state");
  }
  return {
    guard,
    controller,
    otherController,
    data,
    stages,
    moves,
    step,
    until,
    rows: () => register.rows(floor.id),
    cross: (direction) => register.crossed({ floor: floor.id, direction }),
  };
}

for (const rate of [30, 60, 120]) {
  test(`guard completes and repeats the E116 training call at ${rate} Hz`, (t) => {
    const { guard, controller, data, stages, moves, step, until, rows } = setup(
      t,
      1 / rate,
    );
    const fixture = fixtures.find(({ form }) => form === "radio"),
      desk = fixtures.find(({ form }) => form === "desk");
    const stance = {
      x: door.d.x + fixture.x + 0.21,
      y: 0,
      z:
        door.d.z +
        desk.z -
        desk.size[2] / 2 -
        DOOR_GUARD.review.clearance +
        0.04,
    };
    data.modelReady = true;
    step();

    for (let trial = 0; trial < 2; trial++) {
      stages.length = 0;
      moves.length = 0;
      assert.equal(controller.request(), true);
      assert.equal(controller.request(), false);
      until(
        ({ radio }) => !radio,
        (state) => {
          const body = guard.box(state);
          for (const box of boxes) assert.equal(boxesMeet(body, box), false);
          assert.equal(state.reviews, 0);
          assert.equal(state.checks, 0);
          assert.equal(data.workTargets, undefined);
          const pose = data.radioPose;
          if (!pose) return;
          assert.deepEqual(position(state), stance);
          assert.equal(guard.group.rotation.y, Math.PI);
          assert.equal(pose.pressed, state.radio === "talk");
          assert.ok(pose.weight >= 0 && pose.weight <= 1);
          assert.ok(pose.lift >= 0 && pose.lift <= 1);
          guard.group.updateMatrixWorld();
          const base = guard.group.localToWorld(pose.base.clone());
          closeTo(base.x, door.d.x + fixture.x);
          closeTo(base.y, fixture.y);
          closeTo(base.z, door.d.z + fixture.z);
        },
      );
      assert.deepEqual(position(guard.state()), post);
      assert.deepEqual(stages, sequence);
      assert.deepEqual(rows(), []);
      assert.equal(data.radioPose, undefined);
      for (const stage of ["talk", "listen"]) {
        const samples = moves.filter((move) => move.stage === stage);
        assert.equal(samples.length, rate * 1.8);
        assert.ok(
          samples.every(({ weight, lift }) => weight === 1 && lift === 1),
        );
      }
    }
  });
}

test("training accepts only at the active guard's free, ready post", (t) => {
  const { guard, controller, otherController, data, step, until, cross } =
    setup(t);
  const other = doors.get(office.id);
  assert.equal(controller.request(), false);
  step();
  assert.equal(controller.request(), false);
  data.modelReady = true;
  step({ x: other.d.x, y: other.y, z: other.d.z + 11 });
  assert.equal(controller.request(), false);
  assert.equal(otherController.request, null);
  step(visitor, true);
  assert.equal(controller.request(), false);
  step();
  data.waitUntil = performance.now() + 10000;
  assert.equal(controller.request(), false);
  data.waitUntil = 0;
  data.talking = true;
  assert.equal(controller.request(), false);
  data.talking = false;
  cross("in");
  assert.equal(controller.request(), false);
  until(({ duty }) => duty === "review");
  assert.equal(controller.request(), false);
  until(({ duty }) => duty === "post");
  guard.checked(door, false);
  assert.equal(controller.request(), false);
  until(({ duty }) => duty === "post");
  assert.equal(controller.request(), true);
});

test("a visitor blocking the route times out the approach and leaves the handset available", (t) => {
  const { guard, controller, data, stages, moves, step, until } = setup(t);
  const waiting = { ...post, x: post.x - 0.7 };
  data.modelReady = true;
  step(waiting);
  assert.equal(controller.request(), true);
  for (let i = 0; i < 200; i++) {
    step(waiting);
    assert.equal(blocked(waiting, [guard.box(waiting)]), false);
  }
  assert.deepEqual(stages, ["approach", "return", null]);
  assert.deepEqual(moves, []);
  assert.deepEqual(position(guard.state()), post);
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
});

test("pausing during transmit holds the guard and handset at the same frame", (t) => {
  const { controller, data, stages, moves, step, until } = setup(t);
  data.modelReady = true;
  step();
  assert.equal(controller.request(), true);
  const before = until(({ radio }) => radio === "talk"),
    poseBefore = { ...data.radioPose },
    moveCount = moves.length;
  for (let i = 0; i < 240; i++) assert.deepEqual(step(visitor, true), before);
  assert.deepEqual(data.radioPose, poseBefore);
  assert.equal(moves.length, moveCount);
  assert.equal(stages.at(-1), "talk");
  until(({ radio }) => radio === "listen");
  assert.equal(data.radioPose.pressed, false);
});

test("crossings and a refusal are handled after the guard safely stows the radio", (t) => {
  const { guard, controller, data, stages, step, until, rows, cross } =
    setup(t);
  data.modelReady = true;
  step();
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
  const count = stages.length;
  cross("in");
  guard.checked(door, false);
  assert.equal(step().turningAway, true);
  assert.equal(data.radioPose.pressed, false);
  until(
    ({ radio }) => !radio,
    ({ reviews }) => assert.equal(reviews, 0),
  );
  assert.deepEqual(stages.slice(count), ["lower", "replace", "return", null]);
  assert.deepEqual(position(guard.state()), post);
  assert.equal(guard.state().turningAway, true);
  assert.equal(guard.state().log.at(-1).granted, false);
  assert.equal(controller.request(), false);
  cross("out");
  until(({ duty }) => duty === "review");
  until(({ duty }) => duty === "post");
  until(({ duty }) => duty === "review");
  assert.equal(guard.state().reviews, 2);
  assert.deepEqual(
    rows().map(({ status }) => status),
    ["Left"],
  );
});

test("a crossing alone cancels training and starts the queued book review", (t) => {
  const { guard, controller, data, stages, step, until, rows, cross } =
    setup(t);
  data.modelReady = true;
  step();
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
  const count = stages.length;
  cross("in");
  until(({ duty }) => duty === "review");
  assert.deepEqual(stages.slice(count), ["lower", "replace", "return", null]);
  assert.equal(guard.state().checks, 0);
  assert.equal(guard.state().reviews, 1);
  assert.deepEqual(
    rows().map(({ status }) => status),
    ["Inside"],
  );
});

for (const phase of ["pickup", "lift"]) {
  test(`a conversation interrupted during ${phase} stows the radio without a pose jump`, (t) => {
    const { controller, data, stages, step, until } = setup(t);
    data.modelReady = true;
    step();
    assert.equal(controller.request(), true);
    until(({ radio }) => radio === phase);
    const key = phase === "pickup" ? "weight" : "lift";
    until(() => data.radioPose[key] > 0.3);
    let last = data.radioPose[key];
    const count = stages.length;
    data.talking = true;
    const state = until(
      ({ radio }) => radio === "return",
      () => {
        const value = data.radioPose?.[key] ?? 0;
        assert.ok(last - value >= 0 && last - value < 0.095);
        last = value;
      },
    );
    const recovery = phase === "pickup" ? [] : ["lower"];
    assert.deepEqual(stages.slice(count), [...recovery, "replace", "return"]);
    for (let i = 0; i < 180; i++)
      assert.deepEqual(position(step()), position(state));
    assert.equal(controller.request(), false);
    data.talking = false;
    const returned = until(({ radio }) => !radio);
    assert.deepEqual(position(returned), post);
  });
}

test("departure and disposal restore the radio and release the guard pose", (t) => {
  const { guard, controller, data, stages, step, until } = setup(t);
  const other = doors.get(office.id);
  data.modelReady = true;
  step();
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
  assert.equal(step(visitor, false, true), null);
  assert.equal(stages.at(-1), null);
  assert.equal(data.radioPose, undefined);
  assert.equal(controller.request(), false);
  step();
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
  const next = step({ x: other.d.x, y: other.y, z: other.d.z + 11 });
  assert.equal(next.code, office.code);
  assert.equal(next.radio, null);
  assert.equal(stages.at(-1), null);
  assert.equal(data.radioPose, undefined);
  assert.equal(controller.request(), false);
  step();
  assert.equal(controller.request(), true);
  until(({ radio }) => radio === "talk");
  guard.dispose();
  assert.equal(stages.at(-1), null);
  assert.equal(data.radioPose, undefined);
  assert.equal(controller.request, null);
  assert.equal(guard.state(), null);
});

test("an obstruction along the radio approach fails its own setup check", () => {
  const radio = fixtures.find(({ form }) => form === "radio"),
    stanceX = door.d.x + radio.x + 0.21,
    obstruction = aabb(
      (post.x + stanceX) / 2,
      0.5,
      post.z - 0.055,
      0.06,
      1,
      0.06,
    );
  assert.throws(
    () =>
      floorDoorGuard(new Group(), doors, {
        boxes: [...boxes, obstruction],
        floorRegister: createFloorEntryRegister({
          floors: [floor],
          visitor: "demo",
        }),
        radios: new Map([[floor.id, {}]]),
      }),
    /C23F1 has no clear route to its guard radio/,
  );
});
