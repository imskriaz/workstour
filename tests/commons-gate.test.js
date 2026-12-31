import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import siteStandard from "../docs/campus-register/site-standard.json" with { type: "json" };
import { gateReviews } from "../server/gate-software-reviews.js";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusSnapshot } from "../server/status.js";
import { statusSlug } from "../server/status-object-reviews.js";
import { objectInteractions, objectProgress } from "../src/status-object.js";

test("main gate inventory preserves each remaining group across Status and Library", async (t) => {
  const section = siteStandard.sections.find(({ id }) => id === "main-gate");
  const categories = {
    equipment: "equipment",
    people: "role",
    records: "record",
  };
  const register = Object.entries(categories).flatMap(([field, category]) =>
    section[field].map((entry) => ({
      title: entry.name ?? entry.role ?? entry,
      count: entry.count ?? 1,
      category,
    })),
  );
  const snapshot = await statusSnapshot();
  const library = buildLibraryCache(snapshot);
  const groups = snapshot.inventory.commons.flatMap(({ objects }) => objects);

  assert.equal(gateReviews.length, 14);
  assert.equal(new Set(gateReviews.map(([id]) => id)).size, 14);
  for (const [id, review] of gateReviews) {
    await t.test(review.title, () => {
      const entry = register.find(({ title }) => title === review.title);
      assert.ok(entry);
      assert.equal(
        id,
        `commons-main-gate-${entry.category}-${statusSlug(entry.title)}`,
      );
      const group = groups.find((group) => group.id === id);
      assert.ok(group);
      assert.equal(group.title, entry.title);
      assert.equal(group.category, entry.category);
      assert.equal(group.section, section.name);
      assert.equal(group.count, entry.count);
      assert.equal(group.target, undefined);
      assert.equal(group.acceptance, undefined);
      assert.equal(group.review.state, "reset");
      assert.deepEqual(objectProgress(group), {
        lane: "unverified",
        status: "Unverified",
      });
      assert.equal(group.review.software, review.software);
      assert.equal(group.review.comparison, review.comparison);
      assert.equal(
        group.review.evidence,
        `${review.source}#${statusSlug(review.heading)}`,
      );
      assert.equal(
        objectInteractions(group).label,
        "Expected interactions. Check each installation.",
      );

      const { item, breadcrumbs } = buildLibraryItemPayload({
        type: "object",
        id,
        lib: library,
        posts: [],
        session: null,
        freeFloors: new Set(),
        isAdmin: false,
        public3d: true,
      });
      assert.deepEqual(item.object, group);
      assert.deepEqual(item.status, {
        lane: "unverified",
        status: "Unverified",
      });
      assert.equal(item.clusterSlug, "commons");
      assert.equal(item.floorDescriptor, null);
      assert.equal(breadcrumbs.at(-1).href, `/library/object/${id}`);
    });
  }

  const torch = groups.find(
    ({ id }) => id === "commons-main-gate-equipment-torch",
  );
  assert.equal(torch.count, 6);
  assert.equal(torch.objectCode, undefined);
});

test("the historical main gate reviews point to the gate evidence", async () => {
  const [[, { source, heading }]] = gateReviews;
  const evidence = await readFile(
    new URL(`../${source}`, import.meta.url),
    "utf8",
  );
  assert.ok(evidence.split(/\r?\n/).includes(`## ${heading}`));
});
