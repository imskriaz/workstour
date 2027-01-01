import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { WORLD } from "../core/world.js";
import { createRoads } from "../shared/shuttle.js";

// Full route samples from git show eb4bea8f:shared/shuttle.js, before lanes
// were measured on demand. Rounding only absorbs platform math differences.
const baselines = {
  park: "5816749e857aa62b836075279969d2df8669e14c0cd4aff6e8ad8d47b3c8a59a",
  "jute-mill":
    "19fd16b37b5339ad51b70d0ed260871500001a3a292f1eb045b1a5c187d9293c",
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
    const samples = route.samples.map(
      ({ x, z, heading, distance, speed, steering }) =>
        [x, z, heading, distance, speed, steering].map((value) =>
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
