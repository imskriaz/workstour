import assert from "node:assert/strict";
import test from "node:test";
import { aabb, boxesMeet } from "../core/boxes.js";
import { FACADE_ENTRY_HALF_WIDTH } from "../core/building-forms.js";
import { doorPostBox } from "../core/door-post.js";
import {
  closedEntrance,
  entranceTrack,
  trackClearance,
} from "../core/entrance-track.js";
import { siteOf } from "../shared/site.js";
import { blocked } from "../shared/traversal.js";
import { processFacade } from "../src/campus-building.js";

test("both D01 façade tiers replace only the two entrance bays with solid finishes", () => {
  const [d] = siteOf("visitor-centre").buildings;
  const { hall } = d.form;
  const capture = (detailed, insideTrack) => {
    const panels = [];
    processFacade(
      {
        box(x, y, z, w, h, depth, tint, surface) {
          panels.push({ ...aabb(x, y, z, w, h, depth), x, z, tint, surface });
        },
      },
      d.form,
      1,
      detailed,
      insideTrack,
    );
    return panels;
  };
  const bayEdge = 6.775;
  const entranceGlazing = (p) => p.z === hall.z1 && Math.abs(p.x) < bayEdge;
  const glazing = (p) => p.surface === "glazing";
  const entranceFaces = (p) =>
    p.z === hall.z1 && Math.abs(p.x) < bayEdge && p.z1 === hall.z1 + 0.09;
  const near = capture(true, true),
    far = capture(false, true);
  assert.deepEqual(near.filter(entranceFaces), far.filter(entranceFaces));
  for (const [detailed, panels] of [
    [true, near],
    [false, far],
  ]) {
    const original = capture(detailed, false).filter(glazing);
    assert.equal(original.filter(entranceGlazing).length, 2);
    assert.deepEqual(
      panels.filter(glazing),
      original.filter((p) => !entranceGlazing(p)),
    );
    for (const direction of [-1, 1]) {
      for (const [offset, height, surface] of [
        [1.72, 1.09, "concrete"],
        [4, 3.885, "concrete"],
        [6.77, 1.09, "pier-brick"],
        [6.77, 1.98, "pier-brick"],
        [6.77, 5.1, "pier-brick"],
        [5.55, 2.3, "concrete"],
      ]) {
        const x = direction * offset;
        const faces = panels.filter(
          (p) =>
            p.z === hall.z1 &&
            p.x0 < x &&
            x < p.x1 &&
            p.y0 < height &&
            height < p.y1,
        );
        assert.equal(faces.length, 1, `one wall at ${x}, ${height}`);
        assert.equal(faces[0].z1, hall.z1 + 0.09);
        assert.equal(faces[0].surface, surface);
      }
    }
  }
});

test("the moving D01 door, handle and signs clear both façade tiers and the post", () => {
  const site = siteOf("visitor-centre");
  const d = site.buildings[0],
    f = site.floor(d.first);
  const track = entranceTrack(d);
  assert.equal(track.inside, true);
  for (const detailed of [true, false]) {
    const walls = [];
    processFacade(
      {
        box(x, y, z, w, h, depth) {
          walls.push(aabb(d.x + x, y, d.z + z, w, h, depth));
        },
      },
      d.form,
      1,
      detailed,
      track.inside,
    );
    for (const side of [-1, 1]) {
      const end = d.x + side * FACADE_ENTRY_HALF_WIDTH;
      assert.ok(
        walls.some(
          (b) => b.x0 < end && b.x1 > end && b.y0 === 0 && b.y1 >= 3.92,
        ),
        "Both exposed wall ends need a jamb",
      );
    }
    const solids = [
      ...walls,
      ...f.doorPost.fixtures.map((item) => doorPostBox(item, { d, f, y: 0 })),
    ];
    for (let step = 0; step <= 50; step++) {
      const x = d.x - (track.travel * step) / 50,
        z = d.z + track.z;
      const parts = [
        aabb(x, 1.96, z, track.width, 3.92, track.depth),
        aabb(x + 0.95, 1.05, z + 0.13, 0.15, 0.48, 0.1),
        aabb(x, 2.18, z + 0.115, 2.8, 0.86, 0.02),
        aabb(x, 1.82, z - 0.12, 2.65, 0.62, 0.02),
      ];
      for (const part of parts)
        assert.ok(
          !solids.some((solid) => boxesMeet(part, solid)),
          "obstruction at step " + step,
        );
    }
  }
});

test("D01 protects the closed leaf from both sides and keeps its parked track clear", () => {
  const [d, ...others] = siteOf("visitor-centre").buildings;
  const sill = aabb(d.x, 2, d.z + 13, 3.45, 4, 0.24);
  const closed = closedEntrance(d, sill);
  const track = entranceTrack(d),
    parked = trackClearance(d, 0);
  assert.ok(closed.z0 < sill.z0);
  assert.equal(closed.z1, sill.z1);
  for (const z of [closed.z0 - 0.28, d.z + track.z, sill.z1 + 0.28]) {
    const p = { x: d.x, y: 0, z };
    assert.ok(blocked(p, [parked, closed]));
    assert.ok(!blocked(p, [parked]));
  }
  assert.ok(
    blocked({ x: d.x - track.travel, y: 0, z: d.z + track.z }, [parked]),
  );
  for (const other of others) {
    assert.equal(trackClearance(other, 0), null);
    assert.equal(closedEntrance(other, sill), sill);
  }
});
