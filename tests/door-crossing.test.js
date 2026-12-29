import test from "node:test";
import assert from "node:assert/strict";
import { aabb } from "../core/boxes.js";
import { createDoorCrossing, DOOR_WALK_OPEN } from "../core/door-crossing.js";
import { FLOOR_VISIT_PURPOSE } from "../core/floor-entry-register.js";
import { move } from "../src/motion.js";

const floor = 573;
const presentation = Object.freeze({
  floor,
  visitor: "demo",
  purpose: FLOOR_VISIT_PURPOSE,
});
const event = (name, detail) => [name, { floor, ...detail }];
const crossed = (direction) => event("door:crossed", { direction });

function checkpoint() {
  const stand = { x: 1.32, y: 0, z: 0.6 };
  const door = {
    d: { x: 0 },
    f: { id: floor },
    y: 0,
    block: aabb(0, 2, 0, 3.45, 4, 0.24),
    want: false,
    open: 0,
  };
  const events = [];
  const crossing = createDoorCrossing((name, detail) =>
    events.push([name, detail]),
  );
  const p = { ...stand, yaw: 0, pitch: 0, vx: 0, vz: 0 };
  const world = { site: { walk: { surface: (x, z, y) => y } } };

  function begin() {
    return crossing.begin(door, stand, 0.62);
  }
  function open(check) {
    door.want = true;
    door.open = DOOR_WALK_OPEN;
    crossing.opened(check);
  }
  function scan() {
    const check = begin();
    crossing.read(check, true);
    open(check);
  }
  function walk({ key, stick, frames = 60, activeFloor = floor } = {}) {
    const keys = new Set(key ? [key] : []);
    for (let i = 0; i < frames; ++i) {
      crossing.observe(p, !p.seated);
      const from = { ...p };
      move(
        p,
        keys,
        1 / 60,
        world,
        door.open >= DOOR_WALK_OPEN ? [] : [door.block],
        stick,
      );
      if (crossing.tracking) crossing.walk(from, p, activeFloor);
    }
  }
  return { stand, door, events, crossing, p, begin, open, scan, walk };
}

test("only walking through the admitted door opens a row and walking out closes it without a scan", () => {
  const { scan, walk, p, door, open, events } = checkpoint();
  walk({ key: "ArrowUp" });
  assert.ok(p.z > 0);
  assert.deepEqual(events, []);

  scan();
  walk({ key: "KeyJ", frames: 10 });
  assert.deepEqual(events, []);
  p.yaw = 0;
  walk({ key: "ArrowUp" });
  assert.ok(p.z < 0);
  assert.deepEqual(events, [crossed("in")]);

  door.want = false;
  door.open = 0;
  walk({ key: "ArrowDown" });
  assert.ok(p.z < 0);
  assert.deepEqual(events, [crossed("in")]);
  open();
  walk({ stick: { x: 0, z: 1 } });
  assert.ok(p.z > 0);
  assert.deepEqual(events, [crossed("in"), crossed("out")]);

  walk({ key: "ArrowUp" });
  assert.ok(p.z < 0);
  assert.deepEqual(events, [crossed("in"), crossed("out")]);
});

test("denial, interrupted reading, failed opening, abandonment and a closing door invalidate a scan", () => {
  for (const invalidate of [
    ({ crossing, check }) => {
      assert.equal(crossing.read(check, false, presentation), false);
    },
    ({ crossing, stand, p }) => {
      crossing.observe({ ...p, x: p.x + 0.8 }, true);
      crossing.observe(stand, true);
    },
    ({ crossing, check, door }) => {
      assert.equal(crossing.read(check, true, presentation), true);
      crossing.cancel(door);
    },
    ({ crossing, check }) => {
      assert.equal(crossing.read(check, true, presentation), true);
      crossing.interrupt();
    },
    ({ crossing, check, stand, p }) => {
      assert.equal(crossing.read(check, true, presentation), true);
      crossing.observe({ ...p, z: p.z + 4 }, true);
      crossing.observe(stand, true);
    },
    ({ crossing, check, door, p, open }) => {
      assert.equal(crossing.read(check, true, presentation), true);
      open(check);
      door.want = false;
      crossing.observe(p, true);
    },
  ]) {
    const kit = checkpoint();
    const check = kit.begin();
    invalidate({ ...kit, check });
    // An asynchronous result or an exit can leave the leaf open later.
    assert.equal(kit.crossing.reading(check), false);
    assert.equal(kit.crossing.read(check, true, presentation), false);
    kit.open(check);
    kit.walk({ key: "ArrowUp" });
    assert.ok(kit.p.z < 0);
    assert.deepEqual(kit.events, []);
  }
});

test("a presentation follows only its granted approach and is consumed on entry", () => {
  const { begin, crossing, open, events, p, stand, walk } = checkpoint();
  const old = begin();
  const check = begin();
  assert.equal(crossing.reading(old), false);
  assert.equal(crossing.read(old, true, presentation), false);
  assert.equal(crossing.reading(check), true);
  assert.equal(crossing.read(check, true, presentation), true);
  assert.equal(crossing.reading(check), false);
  assert.equal(
    crossing.read(check, true, { ...presentation, visitor: "another" }),
    false,
  );
  open(check);
  assert.deepEqual(events, []);

  walk({ key: "ArrowUp" });
  assert.equal(crossing.read(check, true, presentation), false);
  walk({ key: "ArrowDown", frames: 95 });
  const entered = event("door:crossed", { direction: "in", presentation });
  assert.deepEqual(events, [entered, crossed("out")]);

  Object.assign(p, stand, { vx: 0, vz: 0 });
  const next = begin();
  assert.equal(crossing.read(check, true, presentation), false);
  assert.equal(crossing.read(next, true), true);
  open(next);
  walk({ key: "ArrowUp" });
  walk({ key: "ArrowDown", frames: 95 });
  assert.deepEqual(events, [
    entered,
    crossed("out"),
    crossed("in"),
    crossed("out"),
  ]);
});

test("a presentation for another floor does not attach to a granted crossing", () => {
  const { begin, crossing, open, events, walk } = checkpoint();
  const check = begin();
  assert.equal(
    crossing.read(check, true, { ...presentation, floor: floor + 1 }),
    true,
  );
  open(check);
  walk({ key: "ArrowUp" });
  assert.deepEqual(events, [crossed("in")]);
});

test("walking at the wrong storey, outside the aperture or on an unrelated active floor cannot enter the register", () => {
  for (const [adjust, activeFloor] of [
    [(p) => (p.y = 5.4), floor],
    [(p) => (p.x = 2.1), floor],
    [() => {}, floor + 1],
  ]) {
    const { scan, p, walk, events } = checkpoint();
    scan();
    adjust(p);
    walk({ key: "ArrowUp", activeFloor });
    assert.ok(p.z < 0);
    assert.deepEqual(events, []);
  }
});

test("position jumps never write entries or exits and a later physical visit stays independent", () => {
  const { scan, walk, crossing, stand, p, events } = checkpoint();
  scan();
  p.z = -1;
  crossing.observe(p, true);
  walk({ key: "ArrowDown" });
  assert.deepEqual(events, []);

  Object.assign(p, stand, { vx: 0, vz: 0 });
  scan();
  walk({ key: "ArrowUp" });
  crossing.interrupt();
  Object.assign(p, stand, { vx: 0, vz: 0 });
  crossing.interrupt();
  assert.deepEqual(events, [crossed("in"), event("door:interrupted")]);

  scan();
  walk({ key: "ArrowUp" });
  walk({ key: "ArrowDown", frames: 95 });
  assert.deepEqual(events, [
    crossed("in"),
    event("door:interrupted"),
    crossed("in"),
    crossed("out"),
  ]);
});
