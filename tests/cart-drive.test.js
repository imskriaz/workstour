import test from "node:test";
import assert from "node:assert/strict";
import { CART_DRIVE, passengerDrive } from "../shared/cart-driver.js";
import { fakeLifts, park } from "./kit.js";

const tick = 1 / 60;

// A rider takes the wheel on the long south road, heading east at speed.
function onTheRoad() {
  const cart = passengerDrive(park, [12], fakeLifts(park));
  assert.ok(cart.board() && cart.select(12));
  for (let i = 0; i < 60 * 60; i++) {
    cart.step(tick, []);
    if (cart.phase === "road" && cart.speed > 5 && cart.pose.x > -70) break;
  }
  assert.ok(cart.speed > 5, "the automatic cart is under way");
  assert.ok(cart.takeover());
  assert.equal(cart.control, "manual");
  return cart;
}
const settle = (cart, seconds) => {
  for (let i = 0; i < seconds * 60; i++) cart.step(tick, []);
};

test("the speed ranges are three, rising, and top out at the cart's rated speed", () => {
  const speeds = CART_DRIVE.ranges.map((r) => r.speed);
  assert.deepEqual(speeds, [1.4, 3.8, 6.2]);
  assert.ok(
    speeds.at(-1) * 3.6 <= 22.5 + 0.8,
    "no faster than the maker's 14 mph +/- 0.5",
  );
});

test("each speed range holds its own speed, and can be changed on the move", () => {
  const cart = onTheRoad();
  assert.equal(cart.range, 2, "driving starts in the works range");
  assert.ok(cart.pedal(1));
  settle(cart, 3);
  assert.ok(Math.abs(cart.speed - 3.8) < 0.01, "works range: " + cart.speed);

  assert.ok(cart.setRange(3));
  settle(cart, 3);
  assert.ok(Math.abs(cart.speed - 6.2) < 0.01, "road range: " + cart.speed);

  assert.ok(cart.setRange(1));
  settle(cart, 0.5);
  assert.ok(cart.speed < 6.2 - 1.2, "it brakes down to the lower range");
  settle(cart, 2.5);
  assert.ok(Math.abs(cart.speed - 1.4) < 0.01, "yard range: " + cart.speed);

  assert.equal(cart.setRange(4), false, "there is no fourth range");
  assert.equal(cart.setRange(0), false);
  assert.equal(cart.range, 1);
  assert.ok(cart.pedal(0));
  settle(cart, 1);
  assert.equal(cart.speed, 0);
});

test("the steering gives less lock at road speed than at walking pace", () => {
  const fast = onTheRoad();
  fast.setRange(3);
  fast.pedal(1);
  settle(fast, 3);
  fast.steering(1);
  // At every moment the lock stays within what the speed allows; as the
  // cart slows for the kerb it is given more.
  let most = 0;
  for (let i = 0; i < 18; i++) {
    fast.step(tick, []);
    const allowed = Math.atan((2.37 * CART_DRIVE.lateral) / fast.speed ** 2);
    assert.ok(
      fast.pose.steering <= Math.min(CART_DRIVE.fullLock, allowed) + 0.02,
      `lock ${fast.pose.steering.toFixed(3)} at ${fast.speed.toFixed(2)} m/s exceeds ${allowed.toFixed(3)}`,
    );
    most = Math.max(most, fast.pose.steering);
  }
  assert.ok(most > 0.15 && most < 0.4, "it does steer, gently: " + most);

  const slow = onTheRoad();
  slow.setRange(1);
  slow.pedal(1);
  settle(slow, 4);
  slow.steering(1);
  settle(slow, 0.3);
  assert.ok(
    slow.pose.steering > most + 0.05,
    "the same turn of the wheel gives more lock when slow",
  );
});

test("a speed range cannot be chosen while the cart drives itself", () => {
  const cart = passengerDrive(park, [12], fakeLifts(park));
  assert.ok(cart.board());
  assert.equal(cart.setRange(3), false);
  assert.equal(cart.range, CART_DRIVE.startRange);
});

test("a place chosen while driving is kept while the cart finds its lane", () => {
  const cart = onTheRoad();
  assert.equal(cart.goal.floor, 12);
  cart.pedal(1);
  settle(cart, 2);
  cart.pedal(0);
  settle(cart, 3);
  const gate = { stop: 0, floor: null };
  assert.ok(cart.go(gate));
  assert.equal(cart.byHand, false, "the wheel can be taken back");
  assert.deepEqual(cart.goal, gate);
  // Automatic pressed again names no place, so the last one stands.
  assert.ok(cart.automatic());
  assert.deepEqual(cart.goal, gate);
  assert.ok(cart.takeover());
  assert.ok(cart.byHand);
  assert.deepEqual(cart.goal, gate, "and it is the one to go back to");
});

test("a floor bought during the visit is served at once", () => {
  const grants = [12],
    cart = passengerDrive(park, grants, fakeLifts(park));
  assert.ok(cart.board());
  assert.equal(cart.select(13), false);
  grants.push(13);
  assert.ok(cart.select(13));
  assert.equal(cart.destination, 13);
});
