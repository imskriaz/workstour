import test from "node:test";
import assert from "node:assert/strict";
import {
  GATEHOUSE,
  PARK,
  STOREY_HEIGHT as H,
  WORLD,
  buildWorld,
} from "../core/world.js";
import { createSite, siteOf } from "../shared/site.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { cartJourney } from "../shared/cart-journey.js";
import { shuttleOverlaps } from "../shared/shuttle.js";
import { truckFleet, truckObstacle, trafficStep } from "../shared/traffic.js";
import * as traversal from "../shared/traversal.js";
import * as shuttle from "../shared/shuttle.js";
import * as traffic from "../shared/traffic.js";
import { allShaftWalls, fakeLifts } from "./kit.js";

// A two-building mill 3 km from the park, with a cross road so carts can
// serve both directions. Design values for the test only.
const mill = {
  slug: "mill",
  name: "Test mill",
  origin: { x: 3000, z: 400 },
  gate: { x: -30, y: 0, z: 46 },
  roads: { eastWest: [-40, 40], northSouth: [-70, 0, 70], edgeInset: 1.3 },
  buildings: [
    {
      name: "Preparing",
      short: "Preparing",
      color: "#777777",
      x: -35,
      z: 12,
      storeys: [7, 8],
    },
    {
      name: "Weaving",
      short: "Weaving",
      color: "#777777",
      x: 35,
      z: 12,
      storeys: [9, 16, 17],
    },
  ],
};
const world = buildWorld([PARK, mill]);

test("the park as a site is what the park always was", () => {
  const park = siteOf("park");
  assert.equal(siteOf(), park, "the first campus is the default");
  assert.equal(siteOf("park"), park, "a site is built once");
  assert.equal(park.buildings.length, 12);
  assert.equal(park.floors.length, 64);
  assert.equal(new Set(park.floors.map((f) => f.name)).size, 64);
  assert.deepEqual(park.bounds, { x0: -121, x1: 121, z0: -81, z1: 103 });
  assert.equal(park.walk.bridges.length, 9);
  assert.equal(park.service.code, "D12");
  assert.equal(park.facilities.length, 7);
  assert.equal(park.boards.length, 3);
  assert.ok(park.loop.length > 700);
  assert.equal(park.building(13), undefined);
  assert.equal(park.floor(64).code, "C0F64");
  assert.throws(() => createSite(WORLD, "nowhere"), /No campus is called/);
});

test("the public pedestrian approach stands on the paved side of the gate posts", () => {
  const { entryApproach, gate, bounds, walk } = siteOf("spinning"),
    { apron, lane } = GATEHOUSE,
    posts = gate.z + lane.z;
  // Gate plus the gate lane, on round centimetres.
  assert.equal(entryApproach.x, +(gate.x + lane.x).toFixed(2));
  assert.equal(entryApproach.y, 0);
  assert.equal(entryApproach.z, +(posts + lane.approachDepth).toFixed(2));
  assert.ok(entryApproach.z > posts + traversal.R);
  assert.ok(entryApproach.z < Math.min(bounds.z1, gate.z + apron.length / 2));
  assert.ok(Math.abs(entryApproach.x - gate.x) < apron.width / 2);
  const lifts = new Map();
  for (const z of [entryApproach.z, posts, posts - lane.approachDepth])
    assert.equal(walk.surface(entryApproach.x, z, entryApproach.y, lifts), 0);
});

test("every register-derived campus has an enterable local site", () => {
  for (const campus of WORLD.campuses.slice(1)) {
    const site = siteOf(campus.slug);
    assert.equal(site.slug, campus.slug);
    assert.equal(site.buildings.length, campus.buildings.length);
    assert.equal(site.floors.length, campus.floors.length);
    assert.ok(site.gate && site.roads && site.carts, campus.slug);
    if (campus.deliveryTraffic)
      assert.ok(site.loop && site.loop.length > 0, campus.slug);
    else assert.equal(site.loop, null, campus.slug);
    assert.deepEqual(site.carts.unreachable(), [], campus.slug);
    const grants = site.floors.map((floor) => floor.id);
    for (const floor of site.floors) {
      const route = site.walk.routeTo(site.gate, floor.id, grants);
      assert.ok(route.length > 3, `${campus.slug} ${floor.address}`);
      assert.equal(route.at(-1).key, `${floor.division}/${floor.level}/in`);
      assert.equal(route.at(-1).y, floor.level * H, floor.address);
    }
    assert.deepEqual(site.walk.routeTo(site.gate, site.floors[0].id, []), []);
    assert.deepEqual(site.walk.routeTo(site.gate, 1, [1]), []);
    assert.equal(site.floor(1), undefined);
    assert.equal(site.building(1), undefined);
  }
});

test("the buying office supports cart access in both directions without a truck yard", () => {
  const site = siteOf("visitor-centre"),
    [gate, , office] = site.carts.stops;
  assert.equal(site.loop, null);
  assert.equal(site.service, null);
  assert.deepEqual(site.facilities, []);
  for (const [from, to] of [
    [gate, office],
    [office, gate],
  ]) {
    const route = site.carts.route(from.id, to.id);
    assert.ok(route.length > 0);
    assert.ok(route.samples.every(site.carts.cartOnRoad));
  }
});

test("nothing about a site is built when the code loads", () => {
  for (const name of ["surface", "routeTo", "bridges", "buildingAt", "LIMIT"])
    assert.equal(traversal[name], undefined, "traversal." + name);
  for (const name of [
    "SHUTTLE_STOPS",
    "pickupFor",
    "shuttleRoute",
    "PARK_ROADS",
  ])
    assert.equal(shuttle[name], undefined, "shuttle." + name);
  assert.equal(traffic.deliveryLoop, undefined);
});

test("a second campus is walked in its own coordinates, on its own ids", () => {
  const site = createSite(world, "mill"),
    [prep, weave] = site.buildings,
    { walk } = site,
    none = new Map();
  assert.deepEqual([prep.id, weave.id], [13, 14]);
  assert.deepEqual(
    site.floors.map((f) => f.id),
    [65, 66, 67, 68, 69],
  );
  assert.equal(site.building(1), undefined, "a park building is not here");
  assert.equal(site.floor(1), undefined);
  assert.equal(site.service, null);

  // The fence follows this campus's roads and walls, not the park's.
  assert.ok(site.bounds.x0 < -70 && site.bounds.x1 > 70);
  assert.ok(site.bounds.z0 < -40 && site.bounds.z1 > 46);
  assert.ok(site.bounds.x1 < 121, "smaller than the park");
  assert.equal(walk.surface(site.bounds.x1 + 1, 0, 0, none), null);
  assert.equal(walk.surface(0, 40, 0, none), 0, "the road is ground");

  // Buildings are found where this campus puts them.
  assert.equal(walk.buildingAt(-35, 12), prep);
  assert.equal(walk.buildingAt(35, 12), weave);
  assert.equal(
    walk.buildingAt(-90, 62),
    undefined,
    "the park's D01 is not here",
  );
  assert.equal(
    walk.surface(35, 12, 2 * H, none),
    2 * H,
    "weaving has a third storey",
  );
  assert.equal(walk.surface(-35, 12, 2 * H, none), null, "preparing does not");

  // 26 m between the walls is too far to span: no footbridge.
  assert.deepEqual(walk.bridges, []);

  // A visitor is routed from the gate to every floor on their pass.
  const grants = site.floors.map((f) => f.id);
  for (const f of site.floors) {
    const route = walk.routeTo(site.gate, f.id, grants);
    assert.ok(route.length > 3, "a route to " + f.address);
    const end = route.at(-1),
      d = site.building(f.division);
    assert.deepEqual(
      [end.x, end.y, end.z],
      [d.x, f.level * H, d.z + 10],
      "it ends in the process aisle of " + f.address,
    );
    assert.ok(
      route.every(
        (p) =>
          p.x >= site.bounds.x0 &&
          p.x <= site.bounds.x1 &&
          p.z >= site.bounds.z0 &&
          p.z <= site.bounds.z1,
      ),
      "the route stays inside the fence",
    );
  }
  assert.deepEqual(
    walk.routeTo(site.gate, 1, [1]),
    [],
    "not a floor of this site",
  );
  assert.deepEqual(walk.routeTo(site.gate, 66, [65]), [], "not on the pass");

  // Click-to-walk uses this site's ground.
  const path = pointerRoute(
    walk.surface,
    { x: -30, y: 0, z: 44 },
    { x: -24, y: 0, z: 42 },
    [],
    none,
  );
  assert.ok(path.length && path.every((p) => p.y === 0));
});

test("neighbouring buildings close enough to span get a footbridge", () => {
  const close = buildWorld([
    PARK,
    {
      ...mill,
      roads: undefined,
      buildings: [
        { ...mill.buildings[0], x: -30 },
        { ...mill.buildings[1], x: 30 },
      ],
    },
  ]);
  const { walk, buildings } = createSite(close, "mill");
  assert.deepEqual(walk.bridges, [
    { x0: -8, x1: 8, z: 28, y: H, a: buildings[0].id, b: buildings[1].id },
  ]);
  assert.equal(walk.surface(0, 28, H, new Map()), H, "the deck is walkable");
  // The upper floor of one is reached from the other across the bridge.
  const route = walk.routeTo({ x: -30, y: H, z: 28 }, 68, [66, 68]);
  assert.ok(route.some((p) => p.key === buildings[1].id + "/1/hall"));
});

test("a campus's carts and trucks run on its own roads", () => {
  const site = createSite(world, "mill"),
    { carts } = site;
  assert.deepEqual(
    carts.stops.map((s) => s.id),
    [0, 13, 14],
    "the gate, then each building by its id",
  );
  assert.deepEqual(carts.unreachable(), []);
  assert.deepEqual(carts.pickupFor({ x: 35, y: H, z: 12 }, [68]), {
    stop: 14,
    floor: 68,
  });

  // A rider takes the cart to the second building's upper floor and back
  // to the gate, with this campus's trucks on the road and its shaft walls.
  const lifts = fakeLifts(site),
    walls = allShaftWalls(site),
    cart = cartJourney(site, [68], lifts),
    trucks = truckFleet(site.loop);
  assert.ok(site.loop.length < siteOf("park").loop.length);
  const drive = (label) => {
    for (let n = 0; n < 300 * 60 && cart.phase !== "parked"; n++) {
      trafficStep(trucks, 1 / 60, null, cart.pose);
      for (const lift of lifts.values()) lift.step(1 / 60);
      const near = trucks.map(truckObstacle);
      cart.step(1 / 60, near.concat(walls));
      assert.ok(
        !near.some((box) => shuttleOverlaps(cart.pose, box)),
        label + ": cart and truck overlapped",
      );
    }
    assert.equal(cart.phase, "parked", label + ": stopped in " + cart.phase);
  };
  assert.ok(cart.board() && cart.select(68));
  drive("out");
  assert.equal(cart.floor, 68);
  assert.ok(Math.abs(cart.pose.y - H) < 0.01, "on the mill's second storey");
  assert.ok(cart.select(0));
  drive("back");
  assert.equal(cart.stop, 0);
});

test("a campus without roads can be walked but has no carts or trucks", () => {
  const office = buildWorld([
    PARK,
    {
      slug: "office",
      name: "Buying office",
      origin: { x: 18050, z: 0 },
      gate: { x: 0, y: 0, z: 40 },
      buildings: [
        {
          name: "Office",
          short: "Office",
          color: "#888888",
          x: 0,
          z: 0,
          storeys: [59, 28],
        },
      ],
    },
  ]);
  const site = createSite(office, "office");
  assert.equal(site.carts, null);
  assert.equal(site.loop, null);
  assert.equal(site.roads, null);
  const route = site.walk.routeTo(site.gate, 66, [65, 66]);
  assert.ok(route.length > 3, "the gate leads straight to the landing");
  assert.equal(route.at(-1).y, H);
});
