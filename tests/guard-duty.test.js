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
      return [
        f.id,
        { f, d, y: 0, block: aabb(d.x, 2, d.z + 13, 3.45, 4, 0.24) },
      ];
    }),
  ),
  door = doors.get(floor.id),
  fixtures = floor.doorPost.fixtures,
  desk = fixtures.find(({ form }) => form === "desk"),
  chair = fixtures.find(({ form }) => form === "chair"),
  book = fixtures.find(({ form }) => form === "register"),
  stance = {
    x: door.d.x + book.x,
    y: door.y,
    z: door.d.z + desk.z - desk.size[2] / 2 - DOOR_GUARD.review.seat.clearance,
  },
  post = {
    x: door.d.x + DOOR_GUARD.post.x,
    y: door.y,
    z: door.d.z + DOOR_GUARD.post.z,
  },
  visitor = { x: door.d.x, y: 0, z: door.d.z + 11 },
  boxes = fixtures.map((fixture) => doorPostBox(fixture, door));

function simulate({ dt = 1 / 60, before = () => {} } = {}) {
  const floorRegister = createFloorEntryRegister({
    floors: [floor],
    visitor: "demo",
  });
  before(floorRegister);
  const root = new Group(),
    guard = floorDoorGuard(root, doors, { boxes, floorRegister }),
    data = guard.group.userData;
  let time = 0;
  function step(p = visitor, paused = false) {
    guard.step(dt, p, false, paused);
    time += dt;
    return guard.state();
  }
  function until(predicate, each = () => {}) {
    const limit = time + 20;
    while (time < limit) {
      const state = step();
      each(state);
      if (predicate(state)) return time;
    }
    assert.fail("Guard did not reach expected duty");
  }
  step();
  return {
    data,
    guard,
    root,
    step,
    until,
    register: floorRegister,
    cross: (direction) => floorRegister.crossed({ floor: floor.id, direction }),
  };
}

const position = ({ x, y, z }) => ({ x, y, z });

const closeTo = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

for (const rate of [30, 60, 120]) {
  test(`guard reviews entry and exit with clear footing at ${rate} Hz`, () => {
    const dt = 1 / rate,
      { guard, data, cross, until, register } = simulate({ dt }),
      detector = fixtures.find(({ form }) => form === "detector");
    const clear = (state) => {
      const body = guard.box(state);
      assert.ok(body);
      for (const box of boxes) assert.equal(boxesMeet(body, box), false);
      assert.ok(body.x1 < door.block.x0);
      if (state.duty !== "review") assert.equal(data.workTargets, undefined);
    };

    for (const [index, direction] of ["in", "out"].entries()) {
      cross(direction);
      const approach = until((state) => state.duty === "approach", clear);
      const start = until((state) => state.duty === "review", clear);
      const state = guard.state();
      assert.equal(state.reviews, index + 1);
      closeTo(state.x, stance.x);
      closeTo(state.z, stance.z);
      const { left, right, reviewWeight, seatWeight, seatOffset, seatHeight } =
        data.workTargets;
      assert.equal(reviewWeight, 0);
      assert.equal(seatWeight, 0);
      closeTo(seatOffset, stance.z - door.d.z - chair.z);
      closeTo(seatHeight, chair.y + chair.seatHeight);
      closeTo(stance.x, door.d.x + chair.x);
      assert.equal(guard.group.rotation.y, Math.PI);
      const page = doorPostBox(book, door),
        detectorBox = doorPostBox(detector, door);
      guard.group.updateMatrixWorld();
      const leftWorld = guard.group.localToWorld(left.clone()),
        rightWorld = guard.group.localToWorld(right.clone());
      assert.ok(rightWorld.x < leftWorld.x);
      for (const hand of [leftWorld, rightWorld]) {
        assert.ok(hand.x > page.x0 && hand.x < page.x1);
        assert.ok(hand.z > page.z0 && hand.z < page.z1);
        assert.equal(
          boxesMeet(
            aabb(hand.x, hand.y, hand.z, 0.06, 0.06, 0.06),
            detectorBox,
          ),
          false,
        );
        closeTo(hand.y, page.y1);
        closeTo(hand.z - stance.z, 0.41);
      }
      let peak = 0,
        lowestSeatAfterReach = 1;
      const end = until(
        (next) => next.duty === "return",
        (next) => {
          clear(next);
          assert.equal(next.reviews, index + 1);
          if (next.duty !== "review") return;
          assert.deepEqual(position(next), position(state));
          assert.equal(guard.group.rotation.y, Math.PI);
          const { reviewWeight: hands, seatWeight: seat } = data.workTargets;
          if (hands > 0) assert.equal(seat, 1);
          peak = Math.max(peak, hands);
          if (peak === 1)
            lowestSeatAfterReach = Math.min(lowestSeatAfterReach, seat);
        },
      );
      const { duration, seat } = DOOR_GUARD.review;
      const elapsed = end - start;
      assert.ok(elapsed >= duration + 2 * seat.blend - dt);
      assert.ok(elapsed <= duration + 2 * seat.blend + 3 * dt);
      assert.equal(peak, 1);
      assert.ok(lowestSeatAfterReach < 0.1);
      const returned = until((next) => next.duty === "post", clear);
      assert.ok(returned - approach < 12);
      assert.deepEqual(position(guard.state()), post);
    }
    assert.deepEqual(
      register.rows(floor.id).map(({ status }) => status),
      ["Left"],
    );
    assert.equal(guard.state().checks, 0);
    assert.deepEqual(guard.state().log, []);
    guard.dispose();
  });
}

test("guard waits for a visitor on his path, a conversation and the atlas", () => {
  const { cross, data, guard, step, until } = simulate();
  const waiting = { x: post.x - 0.7, y: post.y, z: post.z };
  cross("in");
  for (let i = 0; i < 120; i++) {
    step(waiting);
    assert.equal(blocked(waiting, [guard.box(waiting)]), false);
    assert.equal(guard.state().duty, "approach");
  }
  const waitingPosition = position(guard.state());
  data.waitUntil = performance.now() + 10000;
  for (let i = 0; i < 20; i++) step();
  assert.deepEqual(position(guard.state()), waitingPosition);
  data.waitUntil = 0;
  until(() => (data.workTargets?.reviewWeight ?? 0) > 0.4);
  const reviewPosition = position(guard.state()),
    weight = data.workTargets.reviewWeight,
    rotation = guard.group.rotation.y;
  for (let i = 0; i < 240; i++) step(visitor, true);
  assert.equal(data.workTargets.reviewWeight, weight);
  assert.equal(data.workTargets.seatWeight, 1);
  assert.equal(guard.group.rotation.y, rotation);
  assert.deepEqual(position(guard.state()), reviewPosition);
  assert.equal(guard.state().duty, "review");
  data.talking = true;
  until(
    () => !data.workTargets,
    (state) => {
      assert.deepEqual(position(state), reviewPosition);
      assert.equal(state.reviews, 1);
      if (data.workTargets) {
        assert.ok(data.workTargets.reviewWeight <= weight);
        assert.equal(guard.group.rotation.y, rotation);
        if (data.workTargets.reviewWeight > 0)
          assert.equal(data.workTargets.seatWeight, 1);
      }
    },
  );
  for (let i = 0; i < 120; i++) step();
  assert.equal(data.workTargets, undefined);
  assert.deepEqual(position(guard.state()), reviewPosition);
  assert.notEqual(guard.group.rotation.y, rotation);
  data.talking = false;
  until(() => (data.workTargets?.reviewWeight ?? 0) > weight);
  assert.ok(data.workTargets.reviewWeight > weight);
  assert.equal(data.workTargets.seatWeight, 1);
  until((state) => state.duty === "post");
  assert.equal(guard.state().reviews, 1);
  guard.dispose();
});

for (const rate of [30, 60, 120])
  test(`a reader refusal interrupts seated review and preserves queued duty at ${rate} Hz`, () => {
    const { cross, data, guard, register, step, until } = simulate({
      dt: 1 / rate,
    });
    guard.checked(door, true);
    assert.equal(step().duty, "post");
    cross("in");
    until(() => data.workTargets?.reviewWeight === 1);
    const reading = position(guard.state());
    guard.checked(door, false);
    assert.equal(data.workTargets.reviewWeight, 1);
    assert.equal(guard.state().duty, "refusal");
    assert.equal(guard.state().turningAway, true);
    cross("out");
    let rose = false,
      reachedDoor = false;
    until(
      (state) => state.duty === "post",
      (state) => {
        assert.equal(state.reviews, 1);
        if (data.workTargets) {
          assert.equal(rose, false);
          assert.deepEqual(position(state), reading);
          assert.equal(state.duty, "refusal");
          if (data.workTargets.reviewWeight > 0)
            assert.equal(data.workTargets.seatWeight, 1);
        } else {
          rose = true;
          if (
            state.turningAway &&
            Math.abs(state.x - door.d.x - DOOR_GUARD.block.x) < 1e-4
          )
            reachedDoor = true;
        }
      },
    );
    assert.ok(rose && reachedDoor);
    until((state) => state.duty === "review");
    assert.equal(guard.state().reviews, 2);
    assert.deepEqual(
      guard.state().log.map(({ granted }) => granted),
      [true, false],
    );
    assert.equal(register.rows(floor.id).at(-1).status, "Left");
    guard.dispose();
  });

for (const rate of [30, 60, 120])
  test(`an interrupted visit withdraws before walking and preserves a new crossing at ${rate} Hz`, () => {
    const { cross, data, guard, register, until } = simulate({ dt: 1 / rate });
    cross("in");
    until(() => data.workTargets?.reviewWeight === 1);
    const seat = position(guard.state());
    register.interrupted({ floor: floor.id });
    assert.equal(guard.state().duty, "return");
    assert.equal(data.workTargets.reviewWeight, 1);
    cross("in");
    until(
      (state) => state.duty === "post",
      (state) => {
        assert.equal(state.reviews, 1);
        if (data.workTargets) assert.deepEqual(position(state), seat);
        if (position(state).x !== seat.x)
          assert.equal(data.workTargets, undefined);
      },
    );
    until(() => data.workTargets?.reviewWeight === 1);
    assert.equal(guard.state().reviews, 2);
    assert.deepEqual(
      register.rows(floor.id).map(({ status }) => status),
      ["Interrupted", "Inside"],
    );
    guard.dispose();
  });

test("other floor guards keep their existing post and refused-pass response", () => {
  const { data, guard, step } = simulate(),
    other = doors.get(office.id),
    atReaders = { x: other.d.x, y: 0, z: other.d.z + 15 };
  step(atReaders);
  guard.checked(other, false);
  for (let i = 0; i < 120; i++) step(atReaders);
  assert.equal(guard.state().duty, "refusal");
  closeTo(guard.state().x, other.d.x + DOOR_GUARD.block.x);
  assert.equal(guard.state().reviews, 0);
  assert.equal(data.workTargets, undefined);
  for (let i = 0; i < 240; i++) step(atReaders);
  assert.equal(guard.state().duty, "post");
  closeTo(guard.state().x, other.d.x + DOOR_GUARD.post.x);
  guard.dispose();
});

test("an obstruction between the post and E115 fails the clearance check", () => {
  const obstruction = aabb(stance.x + 0.25, 0.5, stance.z, 0.1, 1, 0.1),
    floorRegister = createFloorEntryRegister({
      floors: [floor],
      visitor: "demo",
    });
  assert.throws(
    () =>
      floorDoorGuard(new Group(), doors, {
        boxes: [...boxes, obstruction],
        floorRegister,
      }),
    /C23F1 has no clear route to its floor register/,
  );
});

test("starting, interrupted visits, changes of door and disposal clear pose and leave records intact", () => {
  const { cross, data, guard, root, register, step, until } = simulate({
    before: (book) => book.crossed({ floor: floor.id, direction: "in" }),
  });
  assert.equal(step().reviews, 0);
  assert.equal(step().duty, "post");
  register.interrupted({ floor: floor.id });
  assert.equal(step().duty, "post");
  cross("in");
  step();
  register.interrupted({ floor: floor.id });
  until((state) => state.duty === "post");
  assert.equal(guard.state().reviews, 0);
  cross("in");
  cross("out");
  until((state) => state.duty === "review");
  until((state) => state.duty === "post");
  until((state) => state.duty === "review");
  assert.equal(guard.state().reviews, 2);
  const other = doors.get(office.id);
  step({ x: other.d.x, y: 0, z: other.d.z + 11 });
  assert.equal(guard.state().duty, "post");
  assert.equal(guard.state().code, office.code);
  assert.equal(data.workTargets, undefined);
  assert.equal(step().duty, "post");
  cross("in");
  until((state) => state.duty === "review");
  guard.dispose();
  assert.equal(data.workTargets, undefined);
  assert.equal(guard.state(), null);
  assert.equal(root.children.length, 0);
  cross("out");
  assert.equal(register.rows(floor.id).at(-1).status, "Left");
});
