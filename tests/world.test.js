import test from "node:test";
import assert from "node:assert/strict";
import {
  CAMPUSES,
  DIVISIONS,
  FLOORS,
  H,
  divisionOf,
  floorCode,
} from "../shared/campus.js";
import {
  PARK,
  TEMPLATE_GROUP,
  TEMPLATE_NAMES,
  WORLD,
  buildWorld,
} from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { stationSpec } from "../shared/station-forms.js";
import {
  FLOOR_GUARD,
  floorRoom,
  handlingBay,
  jobName,
  yardRoles,
} from "../shared/workspaces.js";

test("the compact park preserves its addresses, positions and storeys", () => {
  assert.equal(DIVISIONS.filter((d) => d.campus === 0).length, 12);
  assert.equal(FLOORS.filter((f) => f.campus === 0).length, 64);
  assert.deepEqual(CAMPUSES[0].gate, { x: -90, y: 0, z: 96 });
  assert.deepEqual(CAMPUSES[0].bounds, { x0: -121, x1: 121, z0: -81, z1: 103 });
  assert.equal(H, 5.4);
  // Serpentine 4 x 3 grid: first row runs east, second row west, third east.
  assert.deepEqual(
    DIVISIONS.filter((d) => d.campus === 0).map((d) => [
      d.code,
      d.x,
      d.z,
      d.first,
      d.last,
    ]),
    [
      ["D01", -90, 62, 1, 6],
      ["D02", -30, 62, 7, 9],
      ["D03", 30, 62, 10, 11],
      ["D04", 90, 62, 12, 19],
      ["D05", 90, 0, 20, 27],
      ["D06", 30, 0, 28, 33],
      ["D07", -30, 0, 34, 40],
      ["D08", -90, 0, 41, 46],
      ["D09", -90, -62, 47, 55],
      ["D10", -30, -62, 56, 58],
      ["D11", 30, -62, 59, 60],
      ["D12", 90, -62, 61, 64],
    ],
  );
  for (const f of FLOORS.filter((floor) => floor.campus === 0)) {
    assert.equal(f.template, f.id, "in the park a floor is its own template");
    assert.equal(f.code, floorCode(f.id));
    assert.equal(f.name, TEMPLATE_NAMES[f.id - 1]);
    assert.equal(f.level, f.id - divisionOf(f.id).first);
    assert.equal(f.group, f.division);
    assert.equal(WORLD.floorAt(f.address), f);
  }
  assert.equal(FLOORS[6].code, "C0F7");
  assert.equal(FLOORS[6].address, "park/D02/1");
  assert.equal(FLOORS[63].address, "park/D12/4");
});

test("register-derived campuses keep every ordered section addressable", () => {
  for (const campus of CAMPUSES.slice(1)) {
    assert.ok(campus.floors.length > 0, campus.slug);
    assert.ok(campus.buildings.length > 0, campus.slug);
    const floors = campus.floors.map((id) => WORLD.floors[id - 1]);
    assert.equal(
      new Set(floors.map((floor) => floor.address)).size,
      floors.length,
    );
    // A floor of one section is named for it; a shared floor for its shed.
    for (const floor of floors.filter((f) => f.sections.length === 1))
      assert.equal(floor.name, floor.section);
    assert.equal(floors[0].section, floors[0].sections[0].name);
    assert.ok(floors.every((floor) => floor.sectionKind));
    assert.equal(WORLD.floorAt(floors.at(-1).address), floors.at(-1));
  }
});

test("the jute building treatments follow their existing floor addresses", () => {
  // A jute mill runs in one line on one storey (Status campus scope §4.2).
  const weave = WORLD.floorAt("jute-mill/D12/1"),
    planning = WORLD.floorAt("jute-mill/D24/1"),
    maintenance = WORLD.floorAt("jute-mill/D25/1");
  assert.equal(weave.code, "C2F12");
  assert.equal(divisionOf(weave.id).style, "jute-weaving");
  assert.equal(divisionOf(weave.id).last, weave.id);
  assert.equal(divisionOf(planning.id).style, "jute-mixed");
  assert.equal(planning.sectionKind, "planning");
  const workshop = divisionOf(maintenance.id);
  assert.equal(workshop.style, "jute-workshop");
  assert.equal(workshop.first, workshop.last);
});

test("a second campus reuses floor templates under new ids without disturbing the first", () => {
  // A jute mill 1,100 m beyond a spinning campus: the corridor's first two sites.
  const jute = {
    slug: "jute",
    name: "Jute mill",
    origin: { x: 3560, z: 0 },
    gate: { x: 0, y: 0, z: 120 },
    buildings: [
      {
        name: "Batching and preparing",
        short: "Preparing",
        color: "#bc8b4e",
        x: -60,
        z: 20,
        storeys: [7, 8],
      },
      {
        name: "Spinning and weaving",
        short: "Weaving",
        color: "#bc8b4e",
        x: 40,
        z: 20,
        storeys: [9],
      },
    ],
  };
  const world = buildWorld([PARK, jute]);
  assert.deepEqual(
    world.floors.slice(0, 64),
    WORLD.floors.slice(0, 64),
    "park floors are identical",
  );
  assert.deepEqual(
    world.buildings.slice(0, 12),
    WORLD.buildings.slice(0, 12),
    "park buildings are identical",
  );

  const [prep, weave] = world.buildings.slice(12);
  assert.deepEqual(
    [prep.id, prep.code, prep.campus, prep.first, prep.last],
    [13, "D01", 1, 65, 66],
  );
  assert.deepEqual(
    [weave.id, weave.code, weave.first, weave.last],
    [14, "D02", 67, 67],
  );
  assert.deepEqual(
    [prep.x, prep.z],
    [-60, 20],
    "a building keeps its campus's own coordinates",
  );
  assert.equal(world.toWorld(1, prep).x, 3500);

  const softening = world.floors[64],
    weaving = world.floors[66];
  assert.deepEqual(
    [
      softening.id,
      softening.code,
      softening.template,
      softening.level,
      softening.division,
      softening.group,
    ],
    [65, "C1F1", 7, 0, 13, 2],
  );
  assert.equal(softening.address, "jute/D01/1");
  assert.equal(world.floorAt("jute/D02/1"), weaving);
  assert.equal(world.floorAt("jute/D03/1"), null);

  // Everything a floor is comes from its template, wherever it is installed.
  assert.equal(softening.name, FLOORS[6].name);
  const equipment = floorDetail(7).equipment;
  assert.deepEqual(
    stationSpec({ ...softening, equipment }, 0),
    stationSpec({ ...FLOORS[6], equipment }, 0),
  );
  assert.deepEqual(handlingBay(world.floors[65]), handlingBay(FLOORS[7]));
  assert.deepEqual(floorRoom(weaving.template), floorRoom(9));
  assert.equal(jobName(softening, "operator"), "Jute mill operator");
  assert.equal(jobName(weaving, "desk"), "Despatch clerk");
});

test("the floor catalogue is looked up by template", () => {
  for (const f of FLOORS) {
    const detail = floorDetail(f.id);
    assert.equal(detail.template, f.template);
    assert.ok(detail.input && detail.output, f.code);
    if (f.campus === 0) {
      assert.ok(
        detail.equipment.length > 1 && detail.equipment.length <= 12,
        f.code,
      );
      assert.ok(detail.explain && detail.family, f.code);
    } else {
      assert.ok(detail.equipment.length > 0 && detail.section, f.code);
    }
    assert.equal(TEMPLATE_GROUP[f.template], f.group);
  }
  assert.equal(floorDetail(0), null);
});

test("the jute receiving address uses its register section and physical meter count", () => {
  const detail = floorDetail(
    WORLD.floorAtSection("jute-mill/raw-jute-grading").id,
  );
  assert.equal(detail.programme, "jute-grading");
  assert.equal(detail.section, "Raw jute grading and moisture check");
  assert.deepEqual(detail.equipment, [
    "Jute bale moisture meter",
    "Jute bale moisture meter",
  ]);
  assert.match(detail.input, /Raw jute bales/);
  assert.match(detail.output, /godown/);
  assert.deepEqual(detail.records, [
    "Purchase grade note",
    "Moisture test entry",
    "Grading sheet by stack",
  ]);
});

test("campus coordinates stay exact where world coordinates lose precision", () => {
  const far = {
    slug: "office",
    name: "Buying office",
    origin: { x: 18050, z: 0 },
    buildings: [
      {
        name: "Office",
        short: "Office",
        color: "#888888",
        x: 0,
        z: 0,
        storeys: [59],
      },
    ],
  };
  const world = buildWorld([PARK, far]);
  // A control 1.234567 m from the campus origin, as a graphics card stores it.
  const local = { x: 1.234567, y: 1.2, z: -0.654321 },
    there = world.toWorld(1, local);
  assert.ok(
    Math.abs(Math.fround(there.x) - there.x) > 1e-4,
    "32-bit world metres are off by more than a tenth of a millimetre at 18 km",
  );
  assert.ok(
    Math.abs(Math.fround(local.x) - local.x) < 1e-6,
    "campus metres are exact to a micrometre",
  );
  const back = world.toLocal(1, there);
  assert.ok(
    Math.abs(back.x - local.x) < 1e-9 &&
      back.z === local.z &&
      back.y === local.y,
  );
  assert.deepEqual(world.toLocal(0, { x: 5, y: 1, z: 7 }), {
    x: 5,
    y: 1,
    z: 7,
  });
});

test("a campus definition with a clashing name, no storeys or an unknown template is refused", () => {
  const building = {
    name: "A",
    short: "A",
    color: "#000000",
    x: 0,
    z: 0,
    storeys: [1],
  };
  const campus = (over) => ({
    slug: "extra",
    name: "Extra",
    origin: { x: 2000, z: 0 },
    buildings: [building],
    ...over,
  });
  assert.throws(
    () => buildWorld([PARK, campus({ slug: "park" })]),
    /unique slug/,
  );
  assert.throws(
    () => buildWorld([PARK, campus({ slug: "Bad Name" })]),
    /unique slug/,
  );
  assert.throws(
    () =>
      buildWorld([PARK, campus({ buildings: [{ ...building, storeys: [] }] })]),
    /no storeys/,
  );
  assert.throws(
    () =>
      buildWorld([
        PARK,
        campus({ buildings: [{ ...building, storeys: [65] }] }),
      ]),
    /unknown floor template/,
  );
});

test("a campus's road grid is data, and the vehicle lanes follow from it", () => {
  const { roads } = WORLD.campuses[0];
  assert.deepEqual(roads.eastWest, [-34, 28, 90]);
  assert.deepEqual(roads.northSouth, [-119, -60, 0, 60, 119]);
  assert.deepEqual(roads.junctions, [-117.7, -60, 0, 60, 117.7]);
  assert.equal(roads.reach, 121.5);

  // A smaller site with two roads each way gets its own lanes and reach.
  const mill = {
    slug: "mill",
    name: "Mill",
    origin: { x: 3000, z: 0 },
    roads: { eastWest: [-40, 40], northSouth: [-70, 70], edgeInset: 1.3 },
    buildings: [
      {
        name: "Mill",
        short: "Mill",
        color: "#777777",
        x: 0,
        z: 12,
        storeys: [7, 8, 9],
      },
    ],
  };
  assert.throws(
    () =>
      buildWorld([
        PARK,
        { ...mill, buildings: [{ ...mill.buildings[0], z: 0 }] },
      ]),
    /mill building 1 needs an east-west road at z 28/,
    "a building must stand where its door meets a road",
  );
  const world = buildWorld([PARK, mill]);
  assert.deepEqual(world.campuses[1].roads, {
    eastWest: [-40, 40],
    northSouth: [-70, 70],
    junctions: [-68.7, 68.7],
    reach: 72.5,
  });
  assert.deepEqual(world.campuses[0].roads, roads);
  assert.throws(
    () =>
      buildWorld([
        PARK,
        { ...mill, roads: { eastWest: [40, -40], northSouth: [-70, 70] } },
      ]),
    /rising order/,
  );
  assert.throws(
    () => buildWorld([PARK, { ...mill, roads: { eastWest: [0] } }]),
    /roads need eastWest and northSouth lists/,
  );
  assert.equal(
    buildWorld([PARK, { ...mill, roads: undefined }]).campuses[1].roads,
    null,
  );
});

test("roads, cart dispatch and the truck circuit can be built for a campus of any shape", async () => {
  const { createRoads, shuttleOverlaps } = await import("../shared/shuttle.js");
  const { createDeliveryLoop, TRUCK } = await import("../shared/traffic.js");
  const { siteOf } = await import("../shared/site.js");
  const PARK_ROADS = siteOf("park").carts,
    deliveryLoop = siteOf("park").loop;
  const { aabb } = await import("../shared/traversal.js");

  assert.deepEqual(
    PARK_ROADS.unreachable(),
    [],
    "every berth in the park reaches every other",
  );

  // A mill with a cross road: one building 28 m north of its service road, gate to the south.
  const mill = {
    slug: "mill",
    name: "Mill",
    origin: { x: 3000, z: 0 },
    gate: { x: -20, y: 0, z: 46 },
    roads: { eastWest: [-40, 40], northSouth: [-70, 0, 70], edgeInset: 1.3 },
    buildings: [
      {
        name: "Mill",
        short: "Mill",
        color: "#777777",
        x: 35,
        z: 12,
        storeys: [7, 8, 9],
      },
    ],
  };
  const world = buildWorld([PARK, mill]),
    campus = world.campuses[1],
    buildings = [world.buildings[12]],
    id = buildings[0].id;
  assert.equal(id, 13, "a stop is known by its building's id");
  const roads = createRoads(campus, buildings, mill.gate);
  assert.equal(roads.stops.length, 2);
  assert.equal(
    roads.stops[0].road,
    40,
    "the gate berth is on the road nearest the gate",
  );
  assert.equal(roads.stops[1].road, 40);
  assert.deepEqual(roads.unreachable(), []);

  // Without the cross road traffic can only circle one way, and the design check says so.
  const ring = buildWorld([
    PARK,
    {
      ...mill,
      roads: { eastWest: [-40, 40], northSouth: [-70, 70], edgeInset: 1.3 },
    },
  ]).campuses[1];
  assert.deepEqual(createRoads(ring, buildings, mill.gate).unreachable(), [
    ["Gate", "D01"],
    ["D01", "Gate"],
  ]);

  for (const [from, to] of [
    [0, id],
    [id, 0],
  ]) {
    const route = roads.route(from, to);
    assert.ok(
      route && route.length > 5,
      `a lane runs from stop ${from} to stop ${to}`,
    );
    const shell = aabb(35, 2.4, 12, 44, 4.8, 26);
    for (const p of route.samples) {
      assert.ok(
        Math.abs(p.x) <= campus.roads.reach && p.z >= -45 && p.z <= 45,
        "the lane stays on this campus's roads",
      );
      assert.equal(
        shuttleOverlaps(p, shell),
        false,
        "the lane does not cross the building",
      );
    }
  }
  const cart = roads.dispatch();
  assert.ok(cart.call(id));
  for (let i = 0; i < 60 * 240 && cart.stop === null; i++)
    cart.step(1 / 60, []);
  assert.equal(cart.stop, id, "the cart drives itself to the building");
  assert.ok(
    Math.hypot(
      cart.pose.x - roads.stops[1].bayX,
      cart.pose.z - roads.stops[1].bayZ,
    ) < 0.05,
  );

  // The truck circuit follows this campus's outer roads, not the park's.
  const loop = createDeliveryLoop(campus.roads);
  assert.ok(loop.length < deliveryLoop.length);
  for (let d = 0; d < loop.length; d += 0.5) {
    const a = loop.pose(d),
      b = loop.pose(d + 0.5);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.5) < 0.01);
    assert.ok(
      Math.abs(a.x) <= 68.7 + TRUCK.lane + 1e-9 &&
        Math.abs(a.z) <= 40 + TRUCK.lane + 1e-9,
    );
  }
});

test("every gate has a receptionist and a guard, and every floor a guard", () => {
  assert.ok(yardRoles.includes("Gate receptionist"));
  assert.ok(yardRoles.includes("Gate security guard"));
  assert.equal(jobName(null, "yard", 3), "Gate receptionist");
  assert.equal(jobName(null, "yard", 4), "Gate security guard");
  for (const f of FLOORS)
    assert.equal(jobName(f, "guard"), FLOOR_GUARD, f.code);
  assert.equal(FLOOR_GUARD, "Floor security guard");
});
