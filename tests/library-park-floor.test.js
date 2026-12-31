import assert from "node:assert/strict";
import test from "node:test";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";

test("compact park process floor links resolve in Library", async () => {
  const snapshot = await statusSnapshot(process.cwd());
  const lib = buildLibraryCache(snapshot);
  const item = buildLibraryItemPayload({
    type: "floor",
    id: "C0F26",
    lib,
    posts: [],
    freeFloors: [],
    isAdmin: false,
  });
  assert.equal(item.item.code, "C0F26");
  assert.equal(item.item.title, "Lab-dip, color matching & fabric design");
  assert.equal(item.item.buildingName, "Training park");
  assert.equal(item.item.objects.length, 0);
  assert.equal(item.breadcrumbs.at(-2).href, "/library");
});
