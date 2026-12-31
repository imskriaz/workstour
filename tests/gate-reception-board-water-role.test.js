import assert from "node:assert/strict";
import test, { before } from "node:test";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";
import { objectProgress } from "../src/status-object.js";

const cases = [
  [
    "commons-gate-reception-equipment-safety-induction-board",
    "Safety induction board",
    "equipment",
    1,
    /gate-reception-safety-induction-board-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-equipment-drinking-water-dispenser",
    "Drinking water dispenser",
    "equipment",
    1,
    /gate-reception-drinking-water-dispenser-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-role-gate-receptionist",
    "Gate receptionist",
    "role",
    1,
    /gate-reception-receptionist-role-software-check-31-december-2026/,
  ],
];

let objects, lib;
before(async () => {
  const snapshot = await statusSnapshot();
  objects = snapshot.inventory.commons[0].objects;
  lib = buildLibraryCache(snapshot);
});

for (const [id, title, category, count, evidence] of cases) {
  test(`${title} has its own Commons group`, () => {
    const object = objects.find((entry) => entry.id === id);
    assert.ok(object);
    assert.equal(object.title, title);
    assert.equal(object.category, category);
    assert.equal(object.section, "Gate reception");
    assert.equal(object.count, count);
    assert.equal(object.basis, "register");
    assert.equal(object.review.state, "reset");
    assert.deepEqual(objectProgress(object), {
      lane: "unverified",
      status: "Unverified",
    });
    assert.match(object.review.evidence, evidence);
    const item = buildLibraryItemPayload({
      type: "object",
      id,
      lib,
      posts: [],
      freeFloors: [],
      isAdmin: false,
    });
    assert.deepEqual(item.item.object, object);
    assert.deepEqual(item.item.status, {
      lane: "unverified",
      status: "Unverified",
    });
    assert.equal(item.breadcrumbs.at(-2).href, "/library");
  });
}
