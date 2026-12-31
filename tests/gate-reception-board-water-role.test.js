import assert from "node:assert/strict";
import test from "node:test";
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

for (const [id, title, category, count, evidence] of cases) {
  test(`${title} is reviewed as its own Commons group`, async () => {
    const snapshot = await statusSnapshot(process.cwd());
    const object = snapshot.inventory.commons[0].objects.find(
      (entry) => entry.id === id,
    );
    assert.ok(object);
    assert.equal(object.title, title);
    assert.equal(object.category, category);
    assert.equal(object.section, "Gate reception");
    assert.equal(object.count, count);
    assert.equal(object.basis, "register");
    assert.deepEqual(objectProgress(object), {
      lane: "software",
      status: "Software checked",
    });
    assert.match(object.review.evidence, evidence);
    const lib = buildLibraryCache(snapshot);
    const item = buildLibraryItemPayload({
      type: "object",
      id,
      lib,
      posts: [],
      freeFloors: [],
      isAdmin: false,
    });
    assert.equal(item.item.object.id, id);
    assert.deepEqual(item.item.status, {
      lane: "software",
      status: "Software checked",
    });
    assert.equal(item.breadcrumbs.at(-2).href, "/library");
  });
}
