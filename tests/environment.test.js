import assert from "node:assert/strict";
import test from "node:test";
import { WORLD } from "../core/world.js";
import { CAMPUS_ROAD } from "../core/yard-layout.js";
import { siteOf } from "../shared/site.js";
import { clearOfRoads, keepClear } from "../shared/road-clearance.js";
import { boundaryGarden, yardPlan } from "../src/yard-plan.js";
import { roofLayout } from "../src/roof-layout.js";
import { yardPaving } from "../src/yard-paving.js";
import { Batch } from "../src/render-kit.js";
import { Group } from "three";
import { processFacade } from "../src/campus-building.js";
import { frontWindows } from "../src/facade-layout.js";
import { entranceTrack } from "../core/entrance-track.js";

test("atlas front glazing follows the actual bays at both levels of detail", () => {
  for (const building of WORLD.buildings) {
    const { form } = building;
    if (!form || form.inherited || form.skin === "service") continue;
    const inside = entranceTrack(building).inside;
    const expected = frontWindows(form, inside);
    for (const detailed of [false, true]) {
      const panels = [];
      processFacade(
        {
          box(x, y, z, w, h, l, t, surface) {
            if (z === form.hall.z1 && surface === "glazing")
              panels.push({
                x: x - w / 2,
                end: x + w / 2,
                bottom: y - h / 2,
                top: y + h / 2,
              });
          },
        },
        form,
        1,
        detailed,
        inside,
      );
      assert.equal(panels.length, expected.length);
      for (const pane of expected)
        assert.ok(
          panels.some((p) =>
            Object.keys(p).every((k) => Math.abs(p[k] - pane[k]) < 1e-6),
          ),
        );
    }
  }
});

test("every campus keeps the original road grid, clear crossings and a footway beside each road", () => {
  for (const campus of WORLD.campuses) {
    const site = siteOf(campus.slug);
    const { streets, crossings, walks } = yardPlan(site);
    const { eastWest, northSouth } = site.roads;
    assert.deepEqual(
      streets.map((s) => s.axis),
      [...eastWest, ...northSouth],
    );
    assert.deepEqual(yardPlan(campus, site.buildings), yardPlan(site));
    for (const { horizontal, axis, width, edges, dashes } of streets) {
      assert.equal(
        width,
        horizontal ? CAMPUS_ROAD.eastWestWidth : CAMPUS_ROAD.northSouthWidth,
      );
      assert.ok(
        walks.some(({ x, z, w, l }) =>
          horizontal
            ? w > 2 && z === axis - 5
            : l > 2 && Math.abs(Math.abs(x - axis) - width / 2) < 1,
        ),
      );
      if (!horizontal) continue;
      for (const c of crossings.filter((c) => c.z === axis)) {
        for (const { x, w } of [...edges.map((e) => e.kerb), ...dashes])
          assert.ok(Math.abs(c.x - x) + 1e-6 >= (w + c.width) / 2, site.slug);
      }
    }
    for (const d of site.buildings)
      assert.ok(
        crossings.some((c) => c.x === d.x && Math.abs(c.z - d.z - 28) < 0.01),
      );
    const batch = new Batch(new Group());
    yardPaving(site, batch, false);
    for (const entries of batch.bins.values())
      for (const [matrix] of entries)
        assert.ok(matrix.determinant() > 0, site.slug);
  }
});

test("new trunks and hedges are beyond the fence, in the same place on both maps and clear of road traffic", () => {
  for (const campus of WORLD.campuses) {
    const site = siteOf(campus.slug),
      beds = boundaryGarden(site),
      { x0, x1, z0, z1 } = site.bounds;
    assert.ok(beds.length > 0);
    assert.deepEqual(beds, boundaryGarden(campus));
    for (const { x, z } of beds) {
      assert.ok(x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1);
      assert.ok(
        clearOfRoads(keepClear(), x + site.origin.x, z + site.origin.z, 4),
      );
      assert.ok(z < site.gate.z || Math.abs(x - site.gate.x) >= 14);
    }
  }
});

test("flat roof plant stays inside its parapet and off pitched and inherited roofs", () => {
  for (const { form } of WORLD.buildings) {
    if (!form) continue;
    const { equipment } = roofLayout(form);
    const { x0, x1, z0, z1 } = form.eave;
    assert.equal(equipment.length > 0, form.roof === "flat" && !form.inherited);
    for (const { x, z, width, depth } of equipment) {
      assert.ok(x - width / 2 > x0 + 0.3 && x + width / 2 < x1 - 0.3);
      assert.ok(z - depth / 2 > z0 + 0.3 && z + depth / 2 < z1 - 0.3);
    }
  }
});
