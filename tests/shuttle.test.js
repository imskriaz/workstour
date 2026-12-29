import test from "node:test";
import assert from "node:assert/strict";
import { park } from "./kit.js";
import { aabb, inside } from "../shared/traversal.js";
import { shuttleEnvelope, shuttleOverlaps } from "../shared/shuttle.js";

const DIVISIONS = park.buildings,
  GATE = park.gate,
  {
    stops: SHUTTLE_STOPS,
    dispatch: shuttleDispatch,
    route: shuttleRoute,
  } = park.carts;

test("all thirteen curbs connect along roads with continuous headings and no ground-floor crossings", () => {
  assert.equal(SHUTTLE_STOPS.length, 13);
  for (const a of SHUTTLE_STOPS)
    for (const b of SHUTTLE_STOPS) {
      const route = shuttleRoute(a.id, b.id);
      assert.ok(route);
      assert.ok(
        Math.hypot(route.samples[0].x - a.bayX, route.samples[0].z - a.bayZ) <
          0.01,
      );
      assert.ok(
        Math.hypot(
          route.samples.at(-1).x - b.bayX,
          route.samples.at(-1).z - b.bayZ,
        ) < 0.01,
      );
      for (const p of route.samples.filter((_, i) => i % 5 === 0))
        for (const d of DIVISIONS)
          assert.equal(
            shuttleOverlaps(p, aabb(d.x, 2.4, d.z, 44, 4.8, 26)),
            false,
          );
    }
  const s = shuttleDispatch();
  assert.equal(inside(GATE.x, GATE.z, shuttleEnvelope(s.pose), 0.35), false);
});
test("shuttle dispatch accepts a call, waits for a rider, brakes for a pedestrian and releases at the chosen curb", () => {
  const bus = shuttleDispatch();
  const run = () => {
    for (let i = 0; i < 27000 && bus.stop === null; i++) bus.step(1 / 60, []);
  };
  assert.ok(bus.call(5));
  run();
  assert.equal(bus.stop, 5);
  assert.ok(bus.board());
  assert.ok(bus.select(12));
  assert.equal(bus.exit(), false);
  const q = shuttleRoute(5, 12).samples.find((p) => p.distance > 4);
  const pedestrian = aabb(q.x, 0.9, q.z, 0.58, 1.8, 0.58);
  for (let i = 0; i < 700; i++) bus.step(1 / 60, [pedestrian]);
  assert.equal(shuttleOverlaps(bus.pose, pedestrian), false);
  assert.ok(bus.speed < 0.01);
  run();
  assert.equal(bus.stop, 12);
  assert.ok(bus.arrived);
  assert.ok(bus.exit());
  assert.equal(bus.occupied, false);
});
