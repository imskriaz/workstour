import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Group, Matrix4, Vector3 } from "three";
import { regionalDesign } from "../core/park-region.js";
import { WORLD } from "../core/world.js";
import { angleDelta } from "../core/math.js";
import { regionalPose, regionalRoute } from "../shared/region-road.js";
import {
  campusPlots,
  clearOfRoads,
  clearRuns,
  inPlot,
  keepClear,
  roadGap,
  roadNetwork,
  roadPieces,
  roadsidePlots,
  signPlace,
} from "../shared/road-clearance.js";
import { siteOf } from "../shared/site.js";
import { regionalGround } from "../src/map-terrain.js";
import { perimeter } from "../src/perimeter.js";
import { regionalRoadsAround } from "../src/regional-roads.js";
import { regionalScene } from "../src/regional-scene.js";
import { canvas } from "./kit.js";

const { roadWidth, verge, chunkLength } = regionalDesign;
const campuses = WORLD.campuses.slice(1).map((c) => c.slug);

// The part of a whole shape below the top of a truck. A tree drawn as one
// shape may spread its boughs over a road as long as its trunk stands clear.
const TRUCK = 3.2;
function below(geometry, matrix) {
  const { position } = geometry.attributes,
    at = geometry.index,
    count = at ? at.count : position.count,
    box = new Box3(),
    ends = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < count; i += 3) {
    ends.forEach((end, k) =>
      end
        .fromBufferAttribute(position, at ? at.getX(i + k) : i + k)
        .applyMatrix4(matrix),
    );
    ends.forEach((a, k) => {
      const b = ends[(k + 1) % 3];
      if (a.y <= TRUCK) box.expandByPoint(a);
      if (a.y > TRUCK !== b.y > TRUCK)
        box.expandByPoint(a.clone().lerp(b, (TRUCK - a.y) / (b.y - a.y)));
    });
  }
  return box;
}

// The boxes of everything drawn that a car could meet, below the top of a
// truck. From 0.35 m up it is an object; from -0.02 m it rises through the
// surface of a road.
function* solids(root, above = 0.35) {
  const matrix = new Matrix4();
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => o.isInstancedMesh && meshes.push(o));
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const box = new Box3()
        .copy(mesh.geometry.boundingBox)
        .applyMatrix4(matrix.premultiply(mesh.matrixWorld));
      if (box.max.y <= above || box.min.y >= TRUCK) continue;
      // The plain shapes of the kit know their own measures.
      if (box.max.y > TRUCK && !mesh.geometry.parameters)
        yield below(mesh.geometry, matrix);
      else yield box;
    }
  }
}
// The nearest any corner, side or middle of a box comes to a carriageway.
function gapOf({ min, max }, pieces, { x, z } = { x: 0, z: 0 }) {
  let gap = Infinity;
  for (const px of [min.x, (min.x + max.x) / 2, max.x])
    for (const pz of [min.z, (min.z + max.z) / 2, max.z])
      gap = Math.min(gap, roadGap(pieces, px + x, pz + z));
  return gap;
}

test("no tree, house, pole, fence or bund round a campus stands on a road", (t) => {
  canvas(t);
  for (const slug of campuses) {
    const site = siteOf(slug),
      { gate, bounds } = site,
      root = new Group();
    perimeter(root, site);
    let count = 0;
    for (const box of solids(root, -0.02)) {
      // The gate's own paving is part of the road.
      if (
        box.max.y < 0.01 &&
        Math.abs((box.min.x + box.max.x) / 2 - gate.x) < 0.1 &&
        Math.abs(box.min.z - bounds.z1) < 0.1
      )
        continue;
      count++;
      assert.ok(
        gapOf(box, roadNetwork(), site.origin) > 0,
        `${slug} at ${box.min.x.toFixed(1)}, ${box.min.z.toFixed(1)}`,
      );
    }
    assert.ok(count > 200, `${slug} still has its landscape`);
  }
});

test("nothing round a campus stands inside its neighbour", (t) => {
  canvas(t);
  // Wool and silk are the closest pair.
  for (const slug of ["wool", "silk"]) {
    const site = siteOf(slug),
      root = new Group();
    perimeter(root, site);
    for (const { min, max } of solids(root, -0.15))
      assert.equal(
        inPlot(
          campusPlots(slug),
          (min.x + max.x) / 2 + site.origin.x,
          (min.z + max.z) / 2 + site.origin.z,
          0,
        ),
        false,
        slug,
      );
  }
});

test("every ride's trees, houses and signs keep off every road", () => {
  let houses = 0,
    trees = 0;
  for (const from of campuses)
    for (const to of campuses) {
      if (from === to) continue;
      const route = regionalRoute(from, to),
        { centre } = route,
        pieces = roadNetwork().concat(roadPieces(centre.points)),
        name = `${from} to ${to}`;
      for (let index = 0; index * chunkLength < centre.length; index++)
        for (const plot of roadsidePlots(
          centre,
          index * chunkLength,
          Math.min(centre.length, (index + 1) * chunkLength),
          index,
        )) {
          assert.ok(
            roadGap(pieces, plot.x, plot.z) >= verge + plot.radius,
            `${plot.kind} on ${name}`,
          );
          if (plot.kind === "tree") trees++;
          if (plot.kind === "homestead") houses++;
        }
      for (const place of [
        signPlace(centre, 0, centre.length),
        signPlace(centre, centre.length, 0),
      ]) {
        assert.ok(place, `${name} has a sign at each end`);
        assert.ok(roadGap(pieces, place.x, place.z) > 1, name);
        assert.equal(inPlot(campusPlots(), place.x, place.z, 0), false, name);
      }
    }
  assert.ok(trees > 10000 && houses > 1000, "the road keeps its scenery");
});

test("the ride and the live map draw what the clearance allows", (t) => {
  canvas(t);
  const from = siteOf("woven-fabric-mill"),
    to = siteOf("visitor-centre"),
    route = regionalRoute(from.slug, to.slug),
    ride = new Group();
  regionalScene(ride, route, from, to, route.length).update(0);
  const pieces = roadNetwork().concat(roadPieces(route.centre.points));
  // A bridge's parapets run beside its road; all else is roadside scenery.
  for (const box of solids(ride)) {
    if (box.max.x - box.min.x > 60 || box.max.z - box.min.z > 60) continue;
    assert.ok(gapOf(box, pieces, from.origin) > 0, "ride scenery");
  }
  const map = new Group();
  regionalGround(
    map,
    campusPlots().map(({ x0, x1, z0, z1 }) => [x0, z0, x1 - x0, z1 - z0]),
  );
  for (const box of solids(map)) {
    if (box.max.x - box.min.x > 60 || box.max.z - box.min.z > 60) continue;
    assert.ok(gapOf(box, roadNetwork()) > 0, "map scenery");
  }
});

test("a strip across a road stops at each verge and goes on beyond it", () => {
  const pieces = roadPieces([
      { x: 0, z: -100 },
      { x: 0, z: 100 },
    ]),
    free = (x, z, radius) => clearOfRoads(pieces, x, z, radius),
    runs = clearRuns(free, -30, 30, (x) => [x, 0], 0.2);
  assert.equal(runs.length, 2);
  assert.ok(runs[0][1] <= -(roadWidth / 2 + verge));
  assert.ok(runs[1][0] >= roadWidth / 2 + verge);
  assert.deepEqual(
    clearRuns(free, 40, 70, (x) => [x, 0], 0.2),
    [[40, 70]],
  );
});

test("a road is drawn from every campus's gate, and none inside its fence", (t) => {
  canvas(t);
  for (const slug of campuses) {
    const site = siteOf(slug),
      { bounds, gate } = site,
      root = new Group();
    regionalRoadsAround(root, site);
    let leaves = false;
    for (const { min, max } of solids(root, -1)) {
      // A trunk road's box is slanted, so only the gate road's own is exact.
      if (Math.abs(max.x - min.x - roadWidth) > 0.01) continue;
      assert.ok(
        min.z > bounds.z1 - 0.02 ||
          max.z < bounds.z0 + 0.02 ||
          min.x > bounds.x1 ||
          max.x < bounds.x0,
        `${slug} has a road inside its fence`,
      );
      leaves ||=
        Math.abs(min.z - bounds.z1) < 0.05 && min.x < gate.x && max.x > gate.x;
    }
    assert.ok(leaves, `${slug}'s gate road starts at its fence`);
  }
  const alone = new Group();
  assert.equal(regionalRoadsAround(alone, siteOf("park")), null);
});

test("the car keeps to the left of the road and takes every bend it can turn", () => {
  const { laneOffset } = regionalDesign;
  for (const from of campuses)
    for (const to of campuses) {
      if (from === to) continue;
      const route = regionalRoute(from, to),
        { centre } = route,
        name = `${from} to ${to}`,
        fences = campusPlots();
      for (const [i, p] of route.points.entries()) {
        const q = route.points[i + 1],
          before = route.points[i - 1];
        if (!q || !before || inPlot(fences, p.x, p.z, 9)) continue;
        // Turning radius at this point, from the change of heading.
        const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z),
          turn = Math.abs(angleDelta(heading(before, p), heading(p, q))),
          metres =
            (Math.hypot(q.x - p.x, q.z - p.z) +
              Math.hypot(p.x - before.x, p.z - before.z)) /
            2;
        if (turn > 0.001)
          assert.ok(metres / turn > 3.5, `${name} bends too tightly`);
      }
      // Halfway, the car is one lane's offset to the left of the centre line.
      const at = regionalPose(route, route.length / 2),
        near = roadPieces(centre.points)
          .map((piece) => {
            const t = Math.max(
              0,
              Math.min(
                1,
                ((at.x - piece.x) * piece.dx + (at.z - piece.z) * piece.dz) /
                  piece.length ** 2,
              ),
            );
            return {
              x: at.x - piece.x - piece.dx * t,
              z: at.z - piece.z - piece.dz * t,
            };
          })
          .reduce((a, b) =>
            Math.hypot(a.x, a.z) < Math.hypot(b.x, b.z) ? a : b,
          ),
        // Left of the way the car faces.
        left = -near.x * Math.cos(at.heading) + near.z * Math.sin(at.heading);
      assert.ok(Math.abs(left - laneOffset) < 0.02, `${name} keeps left`);
    }
});

test("the ground round every junction is open", () => {
  const discs = keepClear().filter((piece) => piece.pad);
  assert.ok(discs.length > campuses.length);
  for (const { x, z, pad } of discs) {
    assert.equal(clearOfRoads(keepClear(), x + pad, z, 0.1), false);
    assert.equal(pad, regionalDesign.junctionClear);
  }
});
