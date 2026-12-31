import assert from "node:assert/strict";
import test from "node:test";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";
import { objectProgress } from "../src/status-object.js";

test("Gate reception visitor safety kit rack has its own Commons group", async () => {
  const snapshot = await statusSnapshot(process.cwd());
  const object = snapshot.inventory.commons[0].objects.find(
    ({ id }) =>
      id ===
      "commons-gate-reception-equipment-visitor-safety-kit-rack-vest-cap-ear-plugs-mask",
  );
  assert.ok(object);
  assert.equal(
    object.title,
    "Visitor safety kit rack (vest, cap, ear plugs, mask)",
  );
  assert.equal(object.category, "equipment");
  assert.equal(object.section, "Gate reception");
  assert.equal(object.count, 1);
  assert.equal(object.basis, "register");
  assert.equal(object.review.state, "reset");
  assert.deepEqual(objectProgress(object), {
    lane: "unverified",
    status: "Unverified",
  });
  assert.match(
    object.review.evidence,
    /gate-reception-visitor-safety-kit-rack-software-check-31-december-2026/,
  );
  const lib = buildLibraryCache(snapshot);
  const item = buildLibraryItemPayload({
    type: "object",
    id: object.id,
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
