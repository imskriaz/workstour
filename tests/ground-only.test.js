import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { H } from "../shared/campus.js";
import { cartBay } from "../shared/cart-bay.js";
import { passengerDrive } from "../shared/cart-driver.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { siteOf } from "../shared/site.js";
import { cartLifts } from "../src/cart-lifts.js";

test("the visitor centre has a guarded entrance and continuous grade support", () => {
  const site = siteOf("visitor-centre"),
    [building] = site.buildings,
    [floor] = site.floors,
    { walk } = site,
    lifts = new Map();
  assert.equal(building.groundOnly, true);
  assert.equal(building.registerSlug, "visitor-centre");
  assert.equal(building.last, building.first);
  assert.equal(floor.doorPost.id, "floor-security");
  assert.ok(
    walk.nodes
      .filter(
        ({ x, z }) =>
          Math.abs(x - building.x) < 22 && Math.abs(z - building.z) < 25,
      )
      .every(({ label }) => !/lift|stair/i.test(label)),
  );
  const curb = site.carts.pickupPoint(building.id),
    outside = { x: curb.curbX, y: 0, z: curb.curbZ },
    route = walk.routeTo(outside, floor.id, [floor.id]);
  assert.ok(route.some(({ label }) => label === `Entry ${floor.code}`));
  assert.ok(route.every(({ y }) => y === 0));
  assert.deepEqual(walk.routeTo(outside, floor.id, []), []);
  for (const [x, z] of [
    [11, 20.8],
    [cartBay.x, cartBay.cabinZ],
    [-12, 21.4],
  ]) {
    const formerCore = { x: building.x + x, y: 0, z: building.z + z };
    assert.equal(walk.surface(formerCore.x, formerCore.z, 0, lifts), 0);
    assert.equal(walk.surface(formerCore.x, formerCore.z, H, lifts), null);
    for (const [from, to] of [
      [outside, formerCore],
      [formerCore, outside],
    ]) {
      const path = pointerRoute(walk.surface, from, to, [], lifts);
      assert.ok(path.length);
      assert.ok(path.every(({ y }) => y === 0));
    }
  }
});

test("grade-only buildings have no cart-lift assembly or shaft collision", () => {
  const site = siteOf("visitor-centre"),
    parent = new Group(),
    boxes = [],
    freight = cartLifts(parent, boxes, {
      ...site,
      buildings: site.buildings.filter((b) => b.groundOnly),
    });
  assert.equal(site.buildings.filter((b) => b.groundOnly).length, 1);
  assert.equal(freight.lifts.size, 0);
  assert.deepEqual(boxes, []);
  assert.deepEqual(freight.near(site.buildings[1]), []);
  assert.deepEqual(freight.near(site.buildings[0]), []);
  freight.dispose();
});

test("the buying office checks floor requests and serves its curb in both directions", () => {
  const site = siteOf("visitor-centre"),
    [gate, , office] = site.carts.stops,
    [, floor] = site.floors,
    goal = { stop: office.id, floor: floor.id };
  const refused = passengerDrive(site, [], new Map());
  assert.equal(refused.call(goal), false);
  assert.ok(refused.board());
  assert.equal(refused.select(floor.id), false);
  assert.equal(refused.stop, gate.id);
  assert.match(refused.status, /locked/i);

  for (const dt of [1 / 120, 1 / 60, 1 / 30]) {
    const cart = passengerDrive(site, [floor.id], new Map());
    const drive = (stop) => {
      for (let elapsed = 0; elapsed < 150; elapsed += dt) {
        assert.equal(cart.pose.y, 0);
        if (cart.stop === stop.id) break;
        assert.ok(["road", "returning"].includes(cart.phase), cart.phase);
        cart.step(dt, []);
      }
      assert.equal(cart.phase, "parked");
      assert.equal(cart.stop, stop.id);
      assert.equal(cart.floor, null);
      assert.ok(
        Math.hypot(cart.pose.x - stop.bayX, cart.pose.z - stop.bayZ) < 0.01,
      );
    };
    assert.ok(cart.board() && cart.select(floor.id));
    assert.equal(cart.destination, floor.id);
    drive(office);
    assert.ok(cart.arrived);
    assert.match(cart.status, /Arrived at C23F2 curb/);
    assert.ok(cart.exit() && cart.board());
    assert.ok(cart.takeover());
    assert.equal(cart.control, "manual");
    assert.ok(cart.select(0));
    drive(gate);
    assert.ok(cart.arrived && cart.exit());
    assert.ok(cart.call(goal));
    drive(office);
    assert.match(cart.status, /Ready to board.*C23F2 curb/);
    assert.ok(cart.board());
  }
});
