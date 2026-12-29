import test from "node:test";
import assert from "node:assert/strict";
import { H } from "../shared/campus.js";
import { aabb, blocked } from "../shared/traversal.js";
import { park } from "./kit.js";
const { buildings: DIVISIONS, floors: FLOORS } = park;

const GATE = park.gate,
  { routeTo, bridges, surface } = park.walk;
const grants = FLOORS.map((f) => f.id);
test("pedestrian routes do not cut through plant envelopes outdoors", () => {
  for (const f of FLOORS) {
    const r = routeTo(GATE, f.id, grants);
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1],
        b = r[i];
      if (!a.key?.startsWith("r") || !b.key?.startsWith("r")) continue;
      for (let s = 0; s <= 1; s += 0.08) {
        const x = a.x + (b.x - a.x) * s,
          z = a.z + (b.z - a.z) * s;
        assert.ok(
          !DIVISIONS.some(
            (d) => Math.abs(x - d.x) < 22 && Math.abs(z - d.z) < 13,
          ),
        );
      }
    }
  }
});
test("every bridge terminates in two existing second-storey galleries", () => {
  assert.equal(bridges.length, 9);
  for (const b of bridges) {
    const d = DIVISIONS[b.a - 1],
      e = DIVISIONS[b.b - 1];
    assert.ok(d.last > d.first && e.last > e.first);
    assert.ok(b.x1 > b.x0);
    const road = (b.x0 + b.x1) / 2;
    for (let z = b.z - 2; z <= b.z + 2; z += 0.08)
      assert.equal(surface(road, z, 0, new Map()), 0);
    for (let x = b.x0 - 1; x <= b.x1 + 1; x += 0.12)
      assert.equal(surface(x, b.z, H, new Map()), H);
  }
});
test("a closed threshold blocks motion while the same open threshold allows passage both ways", () => {
  const b = aabb(0, 2, 13, 3.45, 4, 0.24);
  assert.ok(blocked({ x: 0, y: 0, z: 13.25 }, [b]));
  assert.ok(blocked({ x: 0, y: 0, z: 12.75 }, [b]));
  assert.ok(!blocked({ x: 0, y: 0, z: 13 }, []));
});
import { ITINERARIES } from "../shared/itineraries.js";
import { LINKS } from "../shared/process.js";

test("every displayed itinerary step follows a real directed transfer", () => {
  for (const trip of ITINERARIES)
    trip.floors.slice(1).forEach((id, i) =>
      assert.ok(
        LINKS.some((e) => e.from === trip.floors[i] && e.to === id),
        trip.name + " / " + id,
      ),
    );
});
