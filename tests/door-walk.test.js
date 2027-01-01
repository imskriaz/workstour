import test from "node:test";
import assert from "node:assert/strict";
import { createDoorWalk, walkLegs } from "../src/door-walk.js";
import { pointerNavigation } from "../src/pointer-navigation.js";
import { passengerStep, requestPassenger } from "../src/passenger-lift.js";
import { move } from "../src/motion.js";
import { H } from "../shared/campus.js";
import { DOOR_READER } from "../core/door-reader.js";
import { park } from "./kit.js";

const grants = park.floors.map(({ id }) => id),
  standOf = (floor) => {
    const d = park.building(floor.division);
    return {
      x: d.x + DOOR_READER.standX,
      y: floor.level * H,
      z: d.z + DOOR_READER.standZ,
    };
  },
  legsTo = (from, floor) =>
    walkLegs(park.walk.routeTo(from, floor.id, grants), {
      stand: standOf(floor),
    });

// The lift of a building without the scene it is drawn in.
function bareLift(d, storeys) {
  const spot = () => ({ position: {} });
  return {
    d,
    y: 0,
    dest: 0,
    moving: false,
    aperture: 0,
    hold: 0,
    opening: false,
    queue: new Set(),
    dwell: 3.5,
    speed: 0,
    car: spot(),
    carLeft: spot(),
    carRight: spot(),
    panel: { userData: { redraw() {} } },
    stops: Array.from({ length: storeys }, () => ({
      left: spot(),
      right: spot(),
      indicator: { material: { color: { set() {} } } },
      open: 0,
      block: { y0: -99, y1: -98, x0: 0, x1: 0, z0: 0, z1: 0 },
    })),
  };
}

test("a walk to an upper floor calls the lift, rides it and stops at the reader", () => {
  const d = park.buildings[0],
    floor = park.floors.find((f) => f.division === d.id && f.level === 2),
    player = {
      x: d.x,
      y: 0,
      z: d.z + 30,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      stride: 0,
    },
    lifts = new Map(park.buildings.map((one) => [one.id, bareLift(one, 9)])),
    world = {
      site: park,
      boxes: [],
      doors: new Map(),
      lifts,
    },
    walking = pointerNavigation(player, world, () => null),
    pressed = [];
  let ended;
  const walk = createDoorWalk({
    player,
    walking,
    doors: world.doors,
    lifts,
    storeyHeight: H,
    callLift: (at, level) => {
      pressed.push(["call", level]);
      requestPassenger(lifts.get(at.id), level);
    },
    chooseFloor: (at, level) => {
      pressed.push(["ride", level]);
      requestPassenger(lifts.get(at.id), level);
    },
    openDoor() {},
    face() {},
  });
  walk.start(legsTo(player, floor), (why) => (ended = { why }));
  let furthest = 0;
  for (let i = 0; i < 60 * 120 && !ended; i++) {
    const before = { x: player.x, y: player.y, z: player.z };
    passengerStep(lifts.get(d.id), 1 / 60, player);
    move(
      player,
      new Set(),
      1 / 60,
      world,
      [],
      walking.axes({ x: 0, z: 0 }, 1 / 60),
    );
    walk.step(1 / 60);
    furthest = Math.max(
      furthest,
      Math.hypot(player.x - before.x, player.z - before.z),
    );
  }
  assert.deepEqual(ended, { why: undefined });
  assert.deepEqual(pressed, [
    ["call", 0],
    ["ride", 2],
  ]);
  assert.ok(furthest < 0.1, `a step of ${furthest} m is a jump`);
  const stand = standOf(floor);
  assert.ok(Math.hypot(player.x - stand.x, player.z - stand.z) < 0.25);
  assert.ok(Math.abs(player.y - stand.y) < 0.01);
});

test("the way along a road keeps to its edge, and the middle where the edge is taken", () => {
  const gate = { ...park.gate, y: 0 },
    far = park.floors.find((f) => f.division === park.buildings.at(-1).id),
    route = park.walk.routeTo(gate, far.id, grants),
    roads = route.filter(({ key }) => /^r\d/.test(key ?? "")),
    onMiddle = (legs) =>
      legs.filter(({ to }) =>
        roads.some((node) => to && node.x === to.x && node.z === to.z),
      ).length;
  assert.ok(roads.length > 2);
  assert.equal(onMiddle(walkLegs(route, { stand: standOf(far) })), 0);
  assert.ok(
    onMiddle(walkLegs(route, { stand: standOf(far), free: () => false })) > 2,
  );
});

test("leaving a floor opens its door first, and another click ends the walk", () => {
  const [first, second] = park.floors.filter(
      (f) => f.division === park.buildings[0].id,
    ),
    d = park.building(first.division),
    inside = { x: d.x, y: first.level * H, z: d.z + 9 },
    legs = legsTo(inside, second);
  assert.equal(legs[1].kind, "leave");
  const walking = { stop() {}, go: () => true, active: true, goal: null };
  let why;
  const walk = createDoorWalk({ player: { ...inside }, walking });
  walk.start(legs, (said) => (why = said));
  walk.step(1 / 60);
  assert.equal(walk.active, true);
  walking.goal = { x: 1, y: 0, z: 1 };
  walk.step(1 / 60);
  assert.equal(walk.active, false);
  assert.equal(why, "stopped");
});
