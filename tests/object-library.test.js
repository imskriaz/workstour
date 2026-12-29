import { sampleObjectForms } from "../src/sample-object-forms.js";
import test from "node:test";
import assert from "node:assert/strict";
import { objectLibrary } from "../core/object-library.js";
import {
  objectKinds,
  checkObjectKind,
  placeKind,
} from "../core/object-kinds.js";
import { PRACTICE_MARK } from "../core/record-pages.js";
import { pieceMesh } from "../src/object-model.js";
import { statusInventory } from "../server/status-inventory.js";

test("the library preserves every floor and standard row, including unresolved targets", async () => {
  const { inventory, errors } = await statusInventory(process.cwd());
  assert.deepEqual(errors, []);
  const { entries, types } = objectLibrary(inventory);
  const seen = new Set();
  function check(rows, location) {
    for (const row of rows) {
      const entry = entries.get(row.id);
      assert.deepEqual(entry, { ...location, ...row, type: entry.type });
      const type = types.get(entry.type);
      assert.ok(type.entries.includes(row.id));
      assert.equal(type.title, row.title);
      assert.equal(type.category, row.category);
      seen.add(row.id);
    }
  }
  for (const group of inventory.commons)
    check(group.objects, { standard: group.id });
  for (const site of inventory.campuses)
    for (const floor of site.floors)
      check(floor.objects, { campus: site.slug, floor: floor.code });
  assert.equal(entries.size, seen.size);
  assert.equal([...types.values()].flatMap((t) => t.entries).length, seen.size);
  let folderGeometry;
  for (const type of types.values()) {
    for (const id of type.models) {
      const model = objectKinds.get(id);
      assert.ok(model.registeredAs.includes(type.title));
      assert.equal(model.category, type.category);
    }
    if (type.category === "record" && !type.models.length) {
      const { practice } = type;
      assert.equal(practice.basis, "design");
      assert.equal(practice.page.heading, type.title);
      assert.ok(practice.page.lines.includes(PRACTICE_MARK));
      const { geometry } = pieceMesh(practice);
      folderGeometry ??= geometry;
      assert.equal(geometry, folderGeometry);
    } else assert.equal(type.practice, undefined);
  }
});

test("candidate lookup keeps pairs, variants, punctuation and categories distinct", () => {
  const row = {
    id: "1",
    title: "Torch and whistle",
    category: "equipment",
    count: 1,
  };
  const read = (...objects) =>
    objectLibrary({ commons: [{ id: "standard", objects }], campuses: [] });
  const { types, entries } = read(
    row,
    { ...row, id: "2", category: "record" },
    { ...row, id: "3", title: "Torch-and-whistle" },
  );
  assert.equal(types.size, 3);
  const type = types.get(entries.get("1").type);
  assert.deepEqual(type.models.toSorted(), [
    "guard-torch",
    "guard-whistle",
    "patrol-torch",
  ]);
  assert.equal(entries.get("1").target, undefined);
  assert.throws(() => read(row, row), /duplicate/);
  assert.throws(() => read({ ...row, count: 0 }), /Invalid/);
});

test("the mesh cache distinguishes shape changes and shares repeated placements", () => {
  for (const [id, overrides] of [
    ["guard-chair", { seatHeight: 0.6 }],
    ["guard-chair", { backInset: 0.04 }],
    ["guard-chair", { upperSlatTopGap: 0.08 }],
    ["patrol-torch", { barrelDiameter: 0.034 }],
    ["two-way-radio", { bodyHeight: 0.14 }],
  ]) {
    const mesh = (props) => pieceMesh(placeKind(id, props)).geometry;
    assert.equal(mesh(), mesh({ x: 4 }));
    assert.notEqual(mesh(), mesh(overrides));
  }
  for (const field of ["backInset", "upperSlatTopGap"])
    assert.throws(
      () =>
        checkObjectKind({
          ...objectKinds.get("guard-chair"),
          [field]: undefined,
        }),
      /chair/,
    );
});

test("product dimensions are in width, height, depth order, in metres", () => {
  assert.deepEqual(objectKinds.get("plastic-stool").size, [0.41, 0.478, 0.346]);
  assert.deepEqual(
    objectKinds.get("emergency-key-box").size,
    [0.12, 0.153, 0.04],
  );
  const torch = objectKinds.get("patrol-torch");
  assert.deepEqual(torch.size, [0.29845, 0.057, 0.057]);
  assert.equal(torch.barrelDiameter, 0.0381);
});

test("every wall board puts the chart in front of its backing", () => {
  for (const kind of objectKinds.all().filter((k) => k.form === "wall-board")) {
    const parts = [];
    sampleObjectForms[kind.form](kind, (_shape, _x, _y, z, _w, _h, d) =>
      parts.push({ z, d }),
    );
    const [back, sheet, ...marks] = parts;
    const front = (part) => part.z + part.d / 2;
    assert.ok(front(back) <= sheet.z - sheet.d / 2 + 1e-8, kind.id);
    assert.ok(
      marks.every((mark) => front(mark) > front(sheet)),
      kind.id,
    );
  }
});
