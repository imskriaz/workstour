import assert from "node:assert/strict";
import test from "node:test";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";
import { objectProgress } from "../src/status-object.js";

const cases = [
  [
    "commons-gate-reception-role-visitor-escort",
    "Visitor escort",
    "role",
    1,
    /gate-reception-visitor-escort-role-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-record-visitor-register",
    "Visitor register",
    "record",
    1,
    /gate-reception-visitor-register-record-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-record-visitor-pass",
    "Visitor pass",
    "record",
    1,
    /gate-reception-visitor-pass-record-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-record-safety-kit-issue-and-return-log",
    "Safety kit issue and return log",
    "record",
    1,
    /gate-reception-safety-kit-issue-and-return-log-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-record-courier-and-parcel-register",
    "Courier and parcel register",
    "record",
    1,
    /gate-reception-courier-and-parcel-register-software-check-31-december-2026/,
  ],
  [
    "commons-gate-reception-record-induction-sign-off",
    "Induction sign-off",
    "record",
    1,
    /gate-reception-induction-sign-off-software-check-31-december-2026/,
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
