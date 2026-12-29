import test from "node:test";
import assert from "node:assert/strict";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import {
  regionalPose,
  regionalRoads,
  regionalRoute,
} from "../shared/region-road.js";
import { siteOf } from "../shared/site.js";
import { aabb } from "../core/boxes.js";
import { shuttleOverlaps } from "../shared/shuttle.js";
import { regionalDesign } from "../core/park-region.js";
import { roadLimit, roadPace } from "../shared/road-pace.js";
import { CART_DRIVE } from "../shared/cart-driver.js";

test("each regional destination connects two physical gate berths in world metres", () => {
  const slugs = PUBLIC_CAMPUSES.map(({ slug }) => slug);
  assert.ok(regionalRoads().length > slugs.length);
  for (const from of slugs) {
    for (const to of slugs) {
      if (from === to) continue;
      const route = regionalRoute(from, to);
      assert.ok(route, from + " → " + to);
      for (const [slug, metres] of [
        [from, 0],
        [to, route.length],
      ]) {
        const { carts, origin } = siteOf(slug);
        const berth = carts.pickupPoint(0),
          pose = regionalPose(route, metres);
        assert.equal(pose.x, origin.x + berth.bayX);
        assert.equal(pose.z, origin.z + berth.bayZ);
        assert.ok(Math.abs(pose.heading - berth.heading) < 0.001);
      }
      assert.ok(
        route.distances.every((d, i) => i === 0 || d > route.distances[i - 1]),
      );
      const middle = regionalPose(route, route.length / 2);
      assert.ok([middle.x, middle.z, middle.heading].every(Number.isFinite));
      for (const [slug, start, end] of [
        [from, 0, 65],
        [to, route.length - 75, route.length],
      ]) {
        const { boards, origin } = siteOf(slug);
        for (let distance = start; distance <= end; distance += 0.4) {
          const pose = regionalPose(route, distance);
          for (const board of boards) {
            const fixture = aabb(
              origin.x + board.x,
              1.25,
              origin.z + board.z,
              3,
              2.6,
              0.26,
            );
            assert.equal(
              shuttleOverlaps(pose, fixture, 0.045),
              false,
              slug + " " + board.name,
            );
          }
        }
      }
    }
  }
  assert.equal(regionalRoute("spinning", "missing"), null);
  assert.equal(regionalRoute("spinning", "spinning"), null);
});

test("the road car's pace: rated at 1, the road part of any quick trip within a minute", () => {
  const rated = CART_DRIVE.ranges.at(-1).speed;
  assert.equal(roadPace(4000, 1).top, rated);
  assert.equal(roadPace(4000, 2).top, rated * 2);
  assert.equal(regionalDesign.pace.start, "quick");
  // Drive the longest route the way the ride does, frame by frame.
  const slugs = PUBLIC_CAMPUSES.map((c) => c.slug);
  let longest = 0;
  for (const a of slugs)
    for (const b of slugs)
      if (a !== b)
        longest = Math.max(longest, regionalRoute(a, b)?.length ?? 0);
  const drive = (length, pace) => {
    const speeds = roadPace(length, pace),
      dt = 1 / 30;
    let distance = 0,
      speed = 0,
      time = 0;
    while (length - distance > 0.025 && time < 3600) {
      const allowed = roadLimit(speeds, distance, length - distance);
      speed += Math.max(
        -speeds.brake * dt,
        Math.min(speeds.rise * dt, allowed - speed),
      );
      distance = Math.min(length, distance + speed * dt);
      time += dt;
    }
    return time;
  };
  const quick = drive(longest, "quick");
  assert.ok(
    quick < 60 - regionalDesign.gateCheck,
    `longest trip took ${quick.toFixed(0)} s`,
  );
  assert.ok(
    drive(longest, 2) < drive(longest, 1) / 1.8,
    "2× is about twice as fast",
  );
});
