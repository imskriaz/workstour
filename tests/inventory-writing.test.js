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
  floorArticle,
} from "../src/library-inventory-article.js";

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
    floors.set(code, text);
    for (const match of text.matchAll(/\[\[building:([^|]+)\|/g))
      assert.ok(lib.buildingByCode.has(match[1]), match[1]);
  }
  for (const [id, entry] of lib.objectById) {
    const page = item("object", id);
    const { object, workflow, related } = page;
    assert.ok(workflow?.register.endsWith(".json"), id);
    assert.equal(workflow.id, object.sectionId, id);
    assert.equal(workflow.name, object.section, id);
    const text = inventoryArticle(page);
    assert.doesNotMatch(
      text,
      /\b(?:null|undefined)\b|Registered entry requiring|Record required by the campus register/,
      id,
    );
    if (page.floorCode) {
      assert.ok(floors.get(page.floorCode).includes(`[[object:${id}|`), id);
      assert.ok(text.includes(`[[floor:${page.floorCode}|`), id);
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
      assert.ok(text.includes(`[[object:${other.id}|`), id);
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
