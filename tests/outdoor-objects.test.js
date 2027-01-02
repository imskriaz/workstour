import assert from "node:assert/strict";
import test from "node:test";
import {
  registerOutdoorForms,
  outdoorObjects,
} from "../core/outdoor-objects.js";
import { drawOutdoor, outdoorForms } from "../src/outdoor-forms.js";
import { outdoorCounts } from "../shared/outdoor-counts.js";
import { siteOf } from "../shared/site.js";

import { Group, Box3 } from "three";
import { canvas } from "./kit.js";
import { outdoorInventory, networkLength } from "../shared/outdoor-counts.js";
import { outdoorCommons } from "../core/object-library.js";
import { viewerModels } from "../src/status-installations.js";
import { yardPlan } from "../shared/yard-plan.js";
import { WORLD } from "../core/world.js";
import { campusOverview } from "../src/campus-world.js";
import { serviceLayout } from "../shared/service-layout.js";
test("outdoor registry and forms are one-to-one", () => {
  const ids = new Set(outdoorObjects.map((item) => item.id));
  assert.equal(ids.size, outdoorObjects.length);
  assert.equal(outdoorForms.size, ids.size);
  for (const id of ids) assert.equal(typeof outdoorForms.get(id), "function");
  for (const id of outdoorForms.keys()) assert.ok(ids.has(id));
});

test("outdoor entries have required data", () => {
  const categories = new Set([
    "planting",
    "water",
    "roads",
    "boundary",
    "buildings",
    "vehicles",
    "services",
    "street furniture",
  ]);
  for (const item of outdoorObjects) {
    assert.ok(
      item.id && item.name && item.description && item.size && item.where,
    );
    assert.ok(categories.has(item.category), item.id);
    assert.ok(!item.size.includes("?"), item.id);
    assert.ok(
      item.source === "design" || item.source.url.startsWith("https://"),
      item.id,
    );
  }
});

test("registration rejects either unmatched side", () => {
  assert.throws(
    () => registerOutdoorForms([{ id: "tree" }], [{}]),
    /Missing outdoor form tree/,
  );
  assert.throws(
    () => registerOutdoorForms([], [{ tree() {} }]),
    /Unregistered outdoor form tree/,
  );
});
test("all campus quantities follow the layout, and all models have finite geometry", (t) => {
  canvas(t);
  const sites = outdoorInventory();
  for (const { slug, counts } of sites) {
    const site = siteOf(slug);
    assert.equal(counts.building, site.buildings.length);
    assert.equal(
      counts.stair,
      site.buildings.filter((d) => !d.groundOnly && d.last > d.first).length,
    );
    assert.equal(counts.gate, Number(!!site.gate));
    assert.equal(counts.walk, yardPlan(site).walks.length);
    assert.equal(counts.stop, site.carts?.stops.length ?? 0);
    const equipment = [];
    serviceLayout(site, (id) => equipment.push(id));
    assert.equal(counts.solar, equipment.filter((id) => id === "solar").length);
    for (const [id, n] of Object.entries(counts))
      assert.ok(Number.isSafeInteger(n) && n >= 0, slug + id);
  }
  for (const row of outdoorCommons(sites, networkLength())) {
    assert.ok(!row.review && !row.acceptance);
    const [model] = viewerModels(row);
    assert.equal(model.outdoor, row.outdoor);
    const root = new Group();
    drawOutdoor(root, model.outdoor);
    const bounds = new Box3().setFromObject(root);
    assert.ok(
      !bounds.isEmpty() &&
        [...bounds.min, ...bounds.max].every(Number.isFinite),
      row.title,
    );
  }
  assert.equal(outdoorCounts(siteOf("park")).counts.shop, 0);
});

test("the 3D map draws every campus with its own plain target", (t) => {
  canvas(t);
  for (const { slug } of WORLD.campuses) {
    const root = new Group();
    campusOverview(root, siteOf(slug));
    let meshes = 0;
    root.traverse((o) => o.isMesh && meshes++);
    assert.ok(meshes > 0, slug);
  }
});
