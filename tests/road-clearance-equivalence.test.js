import assert from "node:assert/strict";
import test from "node:test";
import { regionalDesign } from "../core/park-region.js";
import { scatter } from "../core/scatter.js";
import {
  clearOfRoads,
  keepClear,
  roadGap,
  roadNetwork,
} from "../shared/road-clearance.js";

const { roadWidth, verge } = regionalDesign;

function assertClearance(pieces, x, z, radius) {
  const gap = roadGap(pieces, x, z);
  const clear = clearOfRoads(pieces, x, z, radius);
  assert.equal(clear, gap >= verge + radius, `(${x}, ${z}), radius ${radius}`);
  return clear;
}

test("road clearance agrees with road gap across the park and around road pieces", () => {
  const random = scatter(302);
  const radii = [0, 0.04, 1.6, 8.75];
  for (const pieces of [roadNetwork(), keepClear()]) {
    const minX = Math.min(...pieces.map((p) => Math.min(p.x, p.x + p.dx)));
    const maxX = Math.max(...pieces.map((p) => Math.max(p.x, p.x + p.dx)));
    const minZ = Math.min(...pieces.map((p) => Math.min(p.z, p.z + p.dz)));
    const maxZ = Math.max(...pieces.map((p) => Math.max(p.z, p.z + p.dz)));
    let clear = 0;
    let blocked = 0;
    const check = (x, z, radius) => {
      if (assertClearance(pieces, x, z, radius)) clear++;
      else blocked++;
    };

    for (let i = 0; i < 1000; i++) {
      check(
        minX + (maxX - minX) * random(),
        minZ + (maxZ - minZ) * random(),
        radii[i % radii.length],
      );
    }
    for (const { x, z, dx, dz, length, pad = 0 } of pieces) {
      const nx = length ? -dz / length : 1;
      const nz = length ? dx / length : 0;
      for (const radius of radii) {
        const reach = roadWidth / 2 + verge + radius + pad;
        for (const along of [0, 0.5, 1]) {
          for (const offset of [-1.01, -0.99, 0, 0.99, 1.01]) {
            check(
              x + dx * along + nx * offset * reach,
              z + dz * along + nz * offset * reach,
              radius,
            );
          }
        }
      }
    }
    assert.ok(clear > 1000 && blocked > 1000);
  }
  assert.equal(assertClearance([], 0, 0, 10), true);
});

test("road clearance includes the exact verge boundary when the gap equals the required distance", () => {
  const pieces = [{ x: 0, z: 0, dx: 10, dz: 0, length: 10 }];
  const radius = 0.1;
  const reach = verge + radius + roadWidth / 2;
  assert.equal(roadGap(pieces, 5, reach), verge + radius);
  assert.equal(assertClearance(pieces, 5, reach, radius), true);
  assert.equal(assertClearance(pieces, 5, reach - 0.01, radius), false);
  assert.equal(assertClearance(pieces, 5, reach + 0.01, radius), true);
});

test("road clearance agrees with road gap at a rounded verge boundary", () => {
  const pieces = [{ x: 0, z: 0, dx: 10, dz: 0, length: 10 }];
  const radius = 0.04;
  const reach = verge + radius + roadWidth / 2;
  assert.equal(assertClearance(pieces, 5, reach, radius), false);
});
