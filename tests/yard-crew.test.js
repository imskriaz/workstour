import assert from "node:assert/strict";
import test from "node:test";
import { aabb, boxesMeet, inside } from "../core/boxes.js";
import { bandFrontOf, lineHallOf } from "../core/line-layout.js";
import { GATEHOUSE, WORLD } from "../core/world.js";
import {
  CAMPUS_ROAD,
  COMPACT_SERVICE_PLOTS,
  SERVICE_PLOT,
  YARD_APPROACH_WIDTH,
} from "../core/yard-layout.js";
import { shuttleEnvelope } from "../shared/shuttle.js";
import { siteOf } from "../shared/site.js";
import { truckEnvelope } from "../shared/traffic.js";
import {
  YARD_PATROL,
  yardPatrolPose,
  yardPatrols,
} from "../shared/yard-crew.js";

test("both yard patrols stay on clear pedestrian ground throughout the cycle at every campus", () => {
  const clearance = YARD_PATROL.clearance;
  const duration = (2 * Math.PI * YARD_PATROL.halfLength) / YARD_PATROL.speed;
  for (const { slug } of WORLD.campuses) {
    const site = siteOf(slug);
    const { buildings, bounds, facilities, gate, roads } = site;
    const patrols = yardPatrols(site);
    assert.equal(patrols.length, 2, slug);
    assert.ok(!boxesMeet(patrols[0].space, patrols[1].space), slug);
    const plots =
      slug === "park"
        ? Object.values(COMPACT_SERVICE_PLOTS)
        : facilities.map((place) => ({ ...place, ...SERVICE_PLOT }));
    const apron = aabb(
      gate.x,
      0,
      gate.z,
      GATEHOUSE.apron.width,
      1,
      GATEHOUSE.apron.length,
    );
    for (const patrol of patrols) {
      const label = `${slug}: ${patrol.site}`;
      assert.ok(site.building(patrol.building), label);
      assert.ok(patrol.site, label);
      for (const { x, z, shell } of buildings) {
        const doorApproach = aabb(
          x,
          0.9,
          z + (shell.hallHalfDepth + shell.road) / 2,
          YARD_APPROACH_WIDTH,
          1.8,
          shell.road - shell.hallHalfDepth,
        );
        assert.ok(
          !boxesMeet(patrol.space, doorApproach),
          `${label}: floor door approach`,
        );
      }
      const { curbX, curbZ } = site.carts.stops[0];
      const gateLaneX = gate.x + GATEHOUSE.lane.x;
      const curbApproach = aabb(
        (gateLaneX + curbX) / 2,
        0.9,
        (gate.z + curbZ) / 2,
        Math.abs(gateLaneX - curbX) + YARD_APPROACH_WIDTH,
        1.8,
        Math.abs(gate.z - curbZ) + YARD_APPROACH_WIDTH,
      );
      assert.ok(
        !boxesMeet(patrol.space, curbApproach),
        `${label}: gate curb approach`,
      );
      for (let step = 0; step <= 360; step++) {
        const { x, z, vx, vz } = yardPatrolPose(
          patrol,
          (step * duration) / 360,
          0,
        );
        assert.ok(inside(x, z, bounds, -clearance), label);
        assert.equal(site.walk.surface(x, z, 0, new Map()), 0, label);
        assert.ok(Math.hypot(vx, vz) <= YARD_PATROL.speed, label);
        assert.ok(!inside(x, z, apron, clearance), label);
        for (const roadZ of roads.eastWest)
          assert.ok(
            Math.abs(z - roadZ) > CAMPUS_ROAD.eastWestWidth / 2 + clearance,
            label,
          );
        if (z - clearance <= roads.eastWest.at(-1) - CAMPUS_ROAD.southInset)
          for (const roadX of roads.northSouth)
            assert.ok(
              Math.abs(x - roadX) > CAMPUS_ROAD.northSouthWidth / 2 + clearance,
              label,
            );
        for (const building of buildings) {
          const { halfWidth, north, south, hallHalfDepth } = building.shell;
          assert.ok(
            Math.abs(x - building.x) > halfWidth + clearance ||
              z < building.z - north - clearance ||
              z >
                building.z +
                  (building.groundOnly ? hallHalfDepth : south) +
                  clearance,
            label,
          );
        }
        for (const plot of plots)
          assert.ok(
            Math.abs(x - plot.x) > plot.width / 2 + clearance ||
              Math.abs(z - plot.z) > plot.depth / 2 + clearance,
            label,
          );
      }
    }
  }
});

test("patrol envelopes stay clear of shuttle approaches and delivery turns", () => {
  for (const slug of ["park", "visitor-centre", "container-depot"]) {
    const site = siteOf(slug);
    const patrols = yardPatrols(site);
    const clear = (vehicle, label) => {
      for (const { space, site: post } of patrols)
        assert.ok(!boxesMeet(space, vehicle), `${slug}: ${label} at ${post}`);
    };
    for (const stop of site.carts.stops.slice(1))
      for (const route of [
        site.carts.route(0, stop.id),
        site.carts.route(stop.id, 0),
      ]) {
        assert.ok(route, `${slug}: shuttle route for ${stop.short}`);
        for (const pose of route.samples)
          clear(shuttleEnvelope(pose), "shuttle");
      }
    if (site.loop)
      for (let distance = 0; distance < site.loop.length; distance += 0.1)
        clear(truckEnvelope(site.loop.pose(distance)), "delivery truck");
  }
});

test("both visitor centre assignments are near the transport pool and avoid newly installed props", () => {
  const site = siteOf("visitor-centre");
  const sectionId = "transport-pool";
  const floor = site.floors.find((floor) =>
    floor.sections.some((section) => section.id === sectionId),
  );
  const pool = site.building(floor.division);
  const poolZ = pool.z + bandFrontOf(lineHallOf(pool), sectionId);
  const original = yardPatrols(site);
  assert.deepEqual(
    original.map(({ building }) => building),
    [pool.id, pool.id],
  );
  assert.ok(
    original.every(({ x, z }) => Math.hypot(x - pool.x, z - poolZ) < 30),
  );
  const { x, z } = original[0];
  const prop = aabb(x, 0.6, z, 0.4, 1.2, 0.4);
  const revised = yardPatrols(site, [prop]);
  assert.deepEqual(
    revised.map(({ building }) => building),
    [pool.id, pool.id],
  );
  assert.ok(revised.every(({ space }) => !boxesMeet(space, prop)));
});

test("a yard worker holds their place while in conversation and resumes from it", () => {
  const [patrol] = yardPatrols(siteOf("visitor-centre"));
  const before = yardPatrolPose(patrol, 8, 2.1);
  const listening = yardPatrolPose(patrol, 8, 2.1, false);
  assert.deepEqual(listening, { ...before, vx: 0, vz: 0 });
  const resumed = yardPatrolPose(patrol, 8 + 1 / 60, 2.1);
  assert.ok(
    Math.hypot(resumed.x - before.x, resumed.z - before.z) <=
      YARD_PATROL.speed / 60,
  );
});
