import test from "node:test";
import assert from "node:assert/strict";
import { statusSnapshot } from "../server/status.js";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import {
  engineeringGuide,
  guideTitles,
  guideSections,
} from "../core/engineering-guides.js";
import {
  inventoryArticle,
  inventoryLinks,
  floorArticle,
} from "../src/library-inventory-article.js";
import { loadTeaching } from "../src/teaching-text.js";

await loadTeaching();

test("Every registered object links back to its section and only its own colleagues", async () => {
  const lib = buildLibraryCache(await statusSnapshot());
  const item = (type, id) =>
    buildLibraryItemPayload({ type, id, lib, posts: [], freeFloors: [] }).item;
  const floors = new Map();
  const visited = new Set();
  for (const [code] of lib.floorByCode) {
    const floor = item("floor", code);
    const text = floorArticle(floor);
    assert.doesNotMatch(text, /\b(?:null|undefined)\b|campus:commons\|/, code);
    assert.doesNotMatch(text, /\[\[(?:object|process|building|campus):/);
    floors.set(code, new Set(floor.objects.map((o) => o.id)));
    if (floor.clusterSlug !== "commons")
      assert.ok(
        lib.buildingByCode.has(floor.clusterSlug + "--" + floor.buildingCode),
        code,
      );
  }
  for (const [id, entry] of lib.objectById) {
    const page = item("object", id);
    const { object, workflow, related } = page;
    assert.match(workflow?.register ?? "", /\.js(?:on)?$/, id);
    assert.equal(workflow.id, object.sectionId, id);
    assert.equal(workflow.name, object.section, id);
    const text = inventoryArticle(page);
    const links = inventoryLinks(page);
    const targets = (kind) =>
      links
        .filter((row) => row.kind === kind)
        .flatMap((row) => row.entries.map((entry) => entry.id));
    assert.doesNotMatch(text, /\[\[(?:object|process|lesson|floor):/);
    assert.deepEqual(
      targets("process"),
      page.processes.map((p) => p.id),
    );
    assert.deepEqual(targets("lesson"), page.academicIds);
    assert.deepEqual(
      new Set(targets("object")),
      new Set(related.map((o) => o.id)),
    );
    assert.doesNotMatch(
      text,
      /\b(?:null|undefined)\b|Registered entry requiring|Record required by the campus register/,
      id,
    );
    assert.match(text, /## Verification scope/, id);
    if (page.floorCode) {
      assert.ok(floors.get(page.floorCode).has(id), id);
    }
    const site = entry.floor ?? entry.common;
    assert.equal(
      related.length,
      site.objects.filter((o) => o.sectionId === workflow.id).length - 1,
      id,
    );
    for (const other of related) {
      assert.notEqual(other.id, id);
      const peer = lib.objectById.get(other.id);
      assert.equal(peer.floor, entry.floor);
      assert.equal(peer.object.sectionId, object.sectionId);
    }
    for (const p of page.processes) assert.ok(lib.processById.has(p.id), p.id);
    for (const lesson of page.academicIds)
      assert.ok(lib.academyById.has(lesson), lesson);
    const guide = engineeringGuide(object);
    if (guide) {
      visited.add(object.title);
      for (const [key] of guideSections) {
        assert.ok(guide[key]?.trim().length > 60, object.title);
        assert.ok(text.includes(guide[key]), id);
      }
      assert.ok(guide.sources.length >= 2, id);
      for (const source of guide.sources) {
        assert.ok(source.title && source.supports, id);
        assert.equal(new URL(source.url).protocol, "https:");
      }
    }
  }
  assert.deepEqual(visited, new Set(guideTitles));
  assert.equal(
    engineeringGuide({ title: "Dye liquor pump", category: "record" }),
    undefined,
  );
});
