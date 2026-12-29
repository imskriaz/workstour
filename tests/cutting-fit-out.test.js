import { strict as assert } from "node:assert";
import { test } from "node:test";
import { WORLD } from "../core/world.js";
import { stationCode } from "../core/codes.js";
import { siteOf } from "../shared/site.js";
import { aabb, blocked, R } from "../shared/traversal.js";
import { stationSpec } from "../shared/station-forms.js";
import { jobName } from "../shared/workspaces.js";
import { neighbors } from "../shared/process.js";
import { floorDetail } from "../server/floors.js";
import { registerSection } from "../server/register-sections.js";
import { stationLayout } from "../src/process-board.js";
import { createMapSearch } from "../src/map-search-index.js";

const section = (id) => WORLD.floorAtSection("knit-composite/" + id);
const floor = floorDetail(section("cutting").id);
const { fitOut } = floor;
const site = siteOf("knit-composite");
const building = site.building(floor.division);

test("the cutting fit-out preserves every register item, floor and crew identity", () => {
  const spreading = floorDetail(section("spreading").id);
  const fusing = floorDetail(section("fusing").id);
  assert.deepEqual(
    [spreading, floor, fusing].map(({ id, code, address }) => [
      id,
      code,
      address,
    ]),
    [
      [272, "C8F20", "knit-composite/D16/2"],
      [273, "C8F21", "knit-composite/D16/3"],
      [274, "C8F22", "knit-composite/D16/4"],
    ],
  );
  assert.equal(spreading.fitOut, undefined);
  assert.equal(fusing.fitOut, undefined);
  assert.equal(stationSpec(spreading, 1).key, "spreader");
  assert.equal(stationSpec(fusing, 0).key, "press");
  assert.equal(stationSpec(floor, 0).key, "cnc");
  const registered = registerSection(floor);
  assert.equal(floor.equipment.length, 14);
  for (const { name, count } of [
    ...registered.machines,
    ...registered.equipment,
  ])
    assert.equal(
      floor.equipment.filter((title) => title === name).length,
      count,
      name,
    );
  assert.equal(fitOut.crew.length, 8);
  for (const [i, post] of fitOut.crew.entries())
    assert.equal(jobName(floor, "crew", i), post.role);
  assert.deepEqual(floor.records, registered.records);
  const layout = stationLayout(floor);
  assert.equal(new Set(layout.map(({ key }) => key)).size, layout.length);
  assert.deepEqual(
    layout.map(({ id }) => stationCode(floor.code, id)),
    Array.from({ length: 14 }, (_, i) => "C8F21E" + (i + 1)),
  );
  for (const [i, item] of layout.entries())
    assert.equal(stationSpec(floor, i).fitKey, item.key);
});

test("nominal cutting bodies, fixtures and crew fit on the upper slab with reachable posts", () => {
  const { slab, aisle, fixtures, stations, crew, board } = fitOut;
  const reservation = [
    { x0: -aisle.half, x1: aisle.half, z0: slab.z0, z1: slab.z1 },
    { ...slab, z0: aisle.front },
    { ...slab, z1: aisle.rear },
  ];
  const items = [
    ...stations,
    ...fixtures,
    { ...board, id: "board", height: 2.88 },
    ...crew.map((post, i) => ({
      ...post,
      id: "crew-" + i,
      width: 0.51,
      depth: 0.46,
      height: 1.65,
    })),
  ];
  const bodies = new Map(
    items.map((item) => {
      const { x, y = 0, z, width, height, depth } = item;
      return [item, aabb(x, y + height / 2, z, width, height, depth)];
    }),
  );
  const overlap = (a, b) =>
    a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
  for (const [item, body] of bodies) {
    assert.ok(
      body.x0 >= slab.x0 &&
        body.x1 <= slab.x1 &&
        body.z0 >= slab.z0 &&
        body.z1 <= slab.z1,
      item.id,
    );
    assert.ok(!reservation.some((part) => overlap(body, part)), item.id);
    for (const [other, next] of bodies) {
      if (
        item === other ||
        (item.support && item.support === other.key) ||
        (other.support && other.support === item.key)
      )
        continue;
      assert.ok(
        !overlap(body, next) || body.y0 >= next.y1 || body.y1 <= next.y0,
        item.id + " overlaps " + other.id,
      );
    }
    if (item.support) {
      const support = stations.find(({ key }) => key === item.support);
      const surface = bodies.get(support);
      assert.equal(body.y0, surface.y1);
      assert.ok(
        body.x0 >= surface.x0 &&
          body.x1 <= surface.x1 &&
          body.z0 >= surface.z0 &&
          body.z1 <= surface.z1,
        item.id + " tool support",
      );
    }
  }
  const grid = 0.2;
  const available = (x, z) =>
    x >= slab.x0 + R &&
    x <= slab.x1 - R &&
    z >= slab.z0 + R &&
    z <= slab.z1 - R &&
    !blocked({ x, y: 0, z }, [...bodies.values()]);
  const queue = [[0, 50]];
  const reached = new Set(["0,50"]);
  for (const [x, z] of queue) {
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = [x + dx, z + dz];
      const key = next.join(",");
      if (reached.has(key) || !available(next[0] * grid, next[1] * grid))
        continue;
      reached.add(key);
      queue.push(next);
    }
  }
  for (const item of [...stations, board]) {
    for (const post of [item.stand, item.service].filter(Boolean)) {
      assert.ok(available(post.x, post.z), item.id + " standoff");
      assert.ok(
        reached.has(
          [Math.round(post.x / grid), Math.round(post.z / grid)].join(","),
        ),
        item.id + " approach",
      );
    }
  }
});

test("the cutting trace branches by installed section, and adjacent levels keep their access checks", () => {
  const below = section("spreading").id;
  const above = section("fusing").id;
  const numbering = section("numbering-stickering").id;
  assert.deepEqual(
    neighbors(floor.id, "in").map(({ from }) => from),
    [below],
  );
  assert.deepEqual(
    neighbors(floor.id).map(({ to }) => to),
    [above, numbering],
  );
  assert.deepEqual(
    neighbors(floor.id).map(({ type }) => type),
    ["material", "material"],
  );
  for (const [a, b] of [
    [below, floor.id],
    [floor.id, below],
    [floor.id, above],
    [above, floor.id],
  ]) {
    const level = site.floor(a).level;
    const start = site.walk.nodes.find(
      ({ key }) => key === `${building.id}/${level}/in`,
    );
    assert.equal(site.walk.routeTo(start, b, [a]).length, 0);
    assert.equal(
      site.walk.routeTo(start, b, [a, b]).at(-1).key,
      `${building.id}/${site.floor(b).level}/in`,
    );
    const y = site.walk.surface(
      building.x - 9,
      building.z + 4,
      start.y,
      new Map(),
    );
    assert.equal(y, start.y);
    assert.equal(
      site.walk.surface(building.x + 11, building.z + 20.8, start.y, new Map()),
      null,
    );
  }
});

test("search distinguishes repeated cutting objects by public code", () => {
  const search = createMapSearch(WORLD.campuses, {
    programmes: {
      [floor.id]: {
        name: "fit-out",
        equipment: floor.equipment,
        stations: fitOut.stations,
      },
    },
  });
  const [result] = search("C8F21E7");
  assert.equal(result.floor.code, floor.code);
  assert.equal(result.stationTitle, "07");
  assert.equal(result.label, "Hand-held end cutter");
});
