import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { WORLD } from "../core/world.js";
import { createRoads } from "../shared/shuttle.js";

// Full route samples from git show eb4bea8f:shared/shuttle.js, before lanes
// were measured on demand. Speeds are left out: they follow the pace of a
// visit in core/movement.js. Rounding only absorbs platform math differences.
const baselines = {
  park: "0c341d6b646ae693116a7b49c8f829e5d27c13f07407383b4e3716d293eb0b8a",
  "jute-mill":
    "2e0472c9c868e2a7963abd4ba68573fe9553093a4f11ba7ada524372447bce9e",
};

function* trips(makeRoads, slug) {
  const campus = WORLD.campuses.find((c) => c.slug === slug);
  const buildings = campus.buildings.map((id) => WORLD.buildings[id - 1]);
  const roads = makeRoads(campus, buildings, campus.gate);
  const ids = roads.stops.map(({ id }) => id);
  for (const from of ids) {
    for (const to of ids) yield [`${from} to ${to}`, roads.route(from, to)];
  }

  const lastBuilding = ids.at(-1);
  const roadside = Math.max(...ids) + 1;
  assert.ok(roads.pickupPoint(roadside), "first roadside pickup exists");
  yield ["gate to roadside", roads.route(0, roadside)];
  yield ["roadside to gate", roads.route(roadside, 0)];
  const outbound = roads.route(0, lastBuilding);
  const moving = outbound.samples[Math.floor(outbound.samples.length / 2)];
  yield ["rejoin road to last building", roads.route(moving, lastBuilding)];
}

function fingerprint(routes) {
  const hash = createHash("sha256");
  for (const [label, route] of routes) {
    assert.ok(route, label);
    const samples = route.samples.map(({ x, z, heading, distance, steering }) =>
      [x, z, heading, distance, steering].map((value) =>
        Math.round(value * 1e7),
      ),
    );
    hash.update(
      JSON.stringify([label, Math.round(route.length * 1e7), samples]),
    );
  }
  return hash.digest("hex");
}

for (const [slug, baseline] of Object.entries(baselines)) {
  test(`on-demand lanes preserve the previous shuttle routes at ${slug}`, () => {
    assert.equal(fingerprint(trips(createRoads, slug)), baseline);
  });
}
