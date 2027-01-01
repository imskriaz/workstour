import test from "node:test";
import assert from "node:assert/strict";
import { statusSnapshot } from "../server/status.js";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildProductIndex } from "../server/library-products.js";

test("product index retains every registered object location", async () => {
  const lib = buildLibraryCache(await statusSnapshot());
  const index = buildProductIndex(lib);
  const reader = [...index.values()].find(
    ({ product }) => product.subjectTitle === "Door access card reader",
  );
  assert.equal(reader?.linkedObjects.length, 490);
  assert.equal(
    reader?.linkedObjects.at(-1)?.id,
    "commons-floor-security-machine-door-access-card-reader",
  );
  assert.ok(reader?.siblingIds.size >= 2);
});
