import test from "node:test";
import { allShaftWalls, fakeLifts, park, shaftWalls } from "./kit.js";
import assert from "node:assert/strict";
import { CAMPUSES } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { aabb } from "../shared/traversal.js";
import { cartJourney, liftApproach } from "../shared/cart-journey.js";
import { cartBay } from "../shared/cart-bay.js";
import { shuttleEnvelope, shuttleOverlaps } from "../shared/shuttle.js";
import {
  TRUCK,
  trafficStep,
  truckDrive,
  truckEnvelope,
  truckFleet,
  truckObstacle,
} from "../shared/traffic.js";

const deliveryLoop = park.loop,
  shuttleRoute = park.carts.route;

const tick = 1 / 60;
const walls = allShaftWalls(park);

test("the cart's path onto every goods lift clears the shaft walls and ends centred and straight", () => {
  for (const { slug } of CAMPUSES) {
    const site = siteOf(slug);
    for (const d of site.buildings) {
      if (d.groundOnly) continue;
      const { samples } = liftApproach(site, d.id),
        last = samples.at(-1),
        address = `${slug}/${d.code}`,
        sides = shaftWalls(d);
      assert.ok(
        Math.hypot(last.x - d.x - cartBay.x, last.z - d.z - cartBay.cabinZ) <
          1e-9 && Math.abs(last.heading) < 1e-9,
        address + " ends centred on the carriage",
      );
      for (const p of samples) {
        assert.ok(
          !sides.some((wall) => shuttleOverlaps(p, wall, 0.3)),
          address + " passes within 0.3 m of a shaft wall",
        );
        assert.ok(
          Math.abs(p.steering) <= 0.611,
          address + " asks for more lock than the cart has",
        );
      }
    }
  }
});

test("trucks keep left on a continuous circuit with corners a truck can turn", () => {
  const { length, pose } = deliveryLoop;
  for (let d = 0; d < length; d += 0.25) {
    const a = pose(d),
      b = pose(d + 0.25);
    assert.ok(
      Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.25) < 0.01,
      "no jump in position at " + d,
    );
    const turn = Math.atan2(
      Math.sin(b.heading - a.heading),
      Math.cos(b.heading - a.heading),
    );
    assert.ok(
      Math.abs(turn) <= 0.25 / TRUCK.turn + 1e-6,
      "no turn tighter than the corner radius at " + d,
    );
    // Travel follows the heading, and the road centreline is always on the right.
    const fx = -Math.sin(a.heading),
      fz = -Math.cos(a.heading);
    assert.ok(
      Math.hypot(b.x - a.x - fx * 0.25, b.z - a.z - fz * 0.25) < 0.02,
      "moves the way it points at " + d,
    );
  }
  const east = pose(50),
    west = pose(length / 2 + 50);
  assert.ok(
    east.z < -34 &&
      Math.abs(Math.cos(east.heading)) < 1e-9 &&
      Math.sin(east.heading) < 0,
    "eastbound runs north of the centreline",
  );
  assert.ok(
    west.z > 90 && Math.sin(west.heading) > 0,
    "westbound runs south of the centreline",
  );
  // A cart driving east on that road is on the same side, heading the same way.
  const lane = shuttleRoute(9, 12).samples.find(
    (p) => Math.abs(p.heading + Math.PI / 2) < 0.01 && Math.abs(p.z + 34) < 3,
  );
  assert.ok(lane && lane.z < -34);
});

test("a truck brakes smoothly for a person, holds its gap, and moves off when the road clears", () => {
  const truck = truckDrive(deliveryLoop, 0);
  const ahead = deliveryLoop.pose(40),
    person = aabb(ahead.x, 0.9, ahead.z, 0.8, 1.8, 0.8);
  let peak = 0;
  for (let i = 0; i < 20 / tick; i++) {
    const before = truck.speed;
    trafficStep([truck], tick, person, null);
    peak = Math.max(peak, (before - truck.speed) / tick);
  }
  const nose = truck.pose.x + TRUCK.length / 2;
  assert.equal(truck.speed, 0);
  assert.equal(truck.hardStops, 0);
  assert.ok(
    peak <= TRUCK.brake + 0.01,
    "service braking only, no emergency stop",
  );
  assert.ok(
    person.x0 - nose >= TRUCK.gap - 0.3 && person.x0 - nose < TRUCK.gap + 0.5,
    "stopped about one gap short",
  );
  for (let i = 0; i < 10 / tick; i++) trafficStep([truck], tick, null, null);
  assert.equal(truck.speed, TRUCK.cruise);
});

test("the cart reaches every building's lift and returns, whatever the trucks are doing", () => {
  const length = deliveryLoop.length / TRUCK.count;
  let trips = 0;
  // A sample for the unit suite; tools/traffic-sweep.mjs runs every building.
  for (const d of [park.building(1), park.building(4), park.building(10)]) {
    for (let phase = 0; phase < length; phase += 41) {
      const lifts = fakeLifts(park);
      const cart = cartJourney(park, [d.first], lifts);
      const trucks = truckFleet(deliveryLoop, phase);
      const drive = (label) => {
        for (let n = 0; n < 300 / tick && cart.phase !== "parked"; n++) {
          const pose = cart.pose;
          trafficStep(trucks, tick, null, {
            ...shuttleEnvelope(pose).footprint,
            y: pose.y,
          });
          for (const l of lifts.values()) l.step(tick);
          const near = trucks
            .filter(
              (t) =>
                Math.abs(t.pose.x - pose.x) < 30 &&
                Math.abs(t.pose.z - pose.z) < 30,
            )
            .map(truckObstacle);
          cart.step(tick, near.concat(walls));
          assert.ok(
            !near.some((box) => shuttleOverlaps(cart.pose, box)),
            `${d.code} ${label} @${phase}: cart and truck overlapped`,
          );
        }
        assert.equal(
          cart.phase,
          "parked",
          `${d.code} ${label} @${phase}: stopped in ${cart.phase} at ${cart.pose.x.toFixed(1)},${cart.pose.z.toFixed(1)}`,
        );
        trips++;
      };
      assert.ok(cart.board() && cart.select(d.first));
      drive("out");
      assert.equal(cart.floor, d.first);
      assert.ok(cart.select(0));
      drive("back");
      assert.equal(cart.stop, 0);
    }
  }
  assert.ok(trips >= 36);
});

test("a person beside a passing truck does not stop it; a person in front does", () => {
  const truck = truckDrive(deliveryLoop, 100),
    pose = deliveryLoop.pose(100);
  // Eastbound on the north road: south of the truck is its right-hand flank.
  const beside = aabb(
    pose.x,
    0.9,
    pose.z + TRUCK.width / 2 - 0.1,
    0.8,
    1.8,
    0.8,
  );
  for (let i = 0; i < 2 / tick; i++) trafficStep([truck], tick, beside, null);
  assert.equal(
    truck.speed,
    TRUCK.cruise,
    "it drives on past someone at its side",
  );
  assert.ok(truck.travelled > 100 + 8);
  const ahead = deliveryLoop.pose(truck.travelled + 12);
  const inFront = aabb(ahead.x, 0.9, ahead.z, 0.8, 1.8, 0.8);
  for (let i = 0; i < 10 / tick; i++) trafficStep([truck], tick, inFront, null);
  assert.equal(truck.speed, 0, "it stops for someone in its path");
  assert.equal(truck.hardStops, 0);
});

test("trucks follow one another without touching", () => {
  const trucks = [truckDrive(deliveryLoop, 0), truckDrive(deliveryLoop, 14)];
  const ahead = deliveryLoop.pose(60),
    person = aabb(ahead.x, 0.9, ahead.z, 0.8, 1.8, 0.8);
  for (let i = 0; i < 30 / tick; i++) trafficStep(trucks, tick, person, null);
  assert.equal(trucks[0].speed, 0);
  assert.equal(trucks[1].speed, 0);
  assert.ok(
    trucks[1].travelled - trucks[0].travelled >= TRUCK.length + TRUCK.gap - 0.4,
    "the follower holds a gap",
  );
  assert.equal(trucks[0].hardStops + trucks[1].hardStops, 0);
});

test("a stopped truck claims no road beyond its own body", () => {
  const truck = truckDrive(deliveryLoop, 10);
  assert.ok(truck.claims().length > 2);
  const body = truckEnvelope(truck.pose),
    wall = { ...body, x0: body.x1 + 0.5, x1: body.x1 + 1.5 };
  for (let i = 0; i < 5 / tick; i++)
    truck.step(tick, (e) => e.x1 > wall.x0 && e.x0 < wall.x1);
  assert.equal(truck.speed, 0);
  assert.equal(truck.claims().length, 0);
});
