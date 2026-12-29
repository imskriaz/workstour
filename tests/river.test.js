import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parkRiver, parkRoads } from "../core/park-region.js";
import { WORLD } from "../core/world.js";
import { regionalRoute } from "../shared/region-road.js";
import { inRiver, riverCrossings, riverDistance } from "../shared/river.js";

const campuses = WORLD.campuses.slice(1);
// The closest a campus's ground comes to the river's centre line.
function nearest(campus) {
  const { bounds: b, origin: o } = campus;
  let best = Infinity;
  for (let x = b.x0; x <= b.x1; x += 4)
    for (let z = b.z0; z <= b.z1; z += 4)
      best = Math.min(best, riverDistance(o.x + x, o.z + z));
  return best;
}

test("no campus stands in the river or on its banks", () => {
  for (const campus of campuses)
    assert.ok(
      nearest(campus) > parkRiver.width / 2 + parkRiver.bank + 10,
      campus.slug,
    );
  assert.equal(inRiver(...parkRiver.centre[3]), true);
});

test("the campuses that wash and dye in water stand on both banks", () => {
  // Request 181. Wet processing: dyeing, washing, scouring and degumming.
  const wet = [
    "woven-fabric-mill",
    "denim-mill",
    "home-textile-terry",
    "knit-composite",
    "woven-garments-washing",
    "wool",
    "silk",
    "commission-dye-house",
    "embroidery-printing",
  ];
  const banks = new Set();
  for (const slug of wet) {
    const campus = campuses.find((c) => c.slug === slug);
    assert.ok(nearest(campus) < 450, `${slug} is near the river`);
    const z = campus.origin.z,
      x = campus.origin.x;
    // North or south of the centre line where the campus stands.
    const centre = parkRiver.centre.findIndex(([cx]) => cx > x);
    const [ax, az] = parkRiver.centre[centre - 1],
      [bx, bz] = parkRiver.centre[centre];
    banks.add(z < az + ((bz - az) * (x - ax)) / (bx - ax) ? "north" : "south");
  }
  assert.deepEqual([...banks].sort(), ["north", "south"]);
});

test("a visit starts at the visitor centre on the river bank", () => {
  const arrivals = WORLD.campuses.filter((c) => c.arrival);
  assert.deepEqual(
    arrivals.map((c) => c.slug),
    ["visitor-centre"],
  );
  assert.ok(nearest(WORLD.arrival) < parkRiver.width / 2 + 120);
  // A visitor reception of its own and the transport pool, with the
  // merchandisers' buying office beside it.
  const register = (file) =>
    JSON.parse(
      readFileSync(`docs/campus-register/${file}`, "utf8"),
    ).sections.map((s) => s.id);
  for (const id of ["visitor-reception", "transport-pool"])
    assert.ok(register("23-visitor-centre.json").includes(id), id);
  assert.ok(register("13-buying-office.json").includes("merchandising"));
  const office = WORLD.floorAtSection("buying-office/merchandising");
  assert.equal(office.campus, WORLD.arrival.id);
  assert.equal(office.division, WORLD.arrival.buildings[1]);
});

test("roads cross the river only on bridges where a trunk road crosses it", () => {
  const bridges = parkRoads.flatMap((road) =>
    riverCrossings(road.map(([x, z]) => ({ x, z }))),
  );
  assert.ok(bridges.length >= 2);
  for (const a of campuses)
    for (const b of campuses) {
      if (a === b) continue;
      for (const crossing of riverCrossings(
        regionalRoute(a.slug, b.slug).points,
      ))
        assert.ok(
          bridges.some(
            (g) => Math.hypot(g.x - crossing.x, g.z - crossing.z) < 12,
          ),
          `${a.slug} to ${b.slug} crosses off a bridge`,
        );
    }
});
