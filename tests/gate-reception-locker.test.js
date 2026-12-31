import assert from "node:assert/strict";
import test from "node:test";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";
import { objectProgress } from "../src/status-object.js";

test("Gate reception phone and bag locker has its own Commons group", async () => {
  const snapshot = await statusSnapshot(process.cwd());
  const object = snapshot.inventory.commons[0].objects.find(
    ({ id }) =>
      id === "commons-gate-reception-equipment-locker-for-phones-and-bags",
  );
  assert.ok(object);
  assert.equal(object.title, "Locker for phones and bags");
  assert.equal(object.category, "equipment");
  assert.equal(object.section, "Gate reception");
  assert.equal(object.count, 12);
  assert.equal(object.basis, "register");
  assert.equal(object.review.state, "reset");
  assert.deepEqual(objectProgress(object), {
    lane: "unverified",
    status: "Unverified",
  });
  assert.match(
    object.review.evidence,
    /gate-reception-phone-and-bag-locker-software-check-31-december-2026/,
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
