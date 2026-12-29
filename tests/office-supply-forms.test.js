import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { objectKinds, placeKind } from "../core/object-kinds.js";
import { pieceMesh } from "../src/object-model.js";
import { objectForms } from "../src/object-forms.js";

test("Buying Office CCTV uses the cited fixed-dome envelope", () => {
  const kind = objectKinds.get("cctv-camera");
  assert.equal(kind.form, "fixed-dome-cctv");
  assert.deepEqual(kind.size, [0.101, 0.049, 0.101]);
  assert.match(kind.basis.model, /AXIS M3067-P fixed dome/);
  assert.match(kind.basis.citation, /axis\.com/);

  const mesh = pieceMesh(placeKind("cctv-camera"));
  const size = new Box3().setFromObject(mesh).getSize(new Vector3());
  assert.ok(size.x <= 0.101 + 1e-8);
  assert.ok(size.y <= 0.049 + 1e-8);
  assert.ok(size.z <= 0.101 + 1e-8);
  assert.ok(size.y >= 0.049 * 0.6);
});

test("sample hanger names a Bangladesh reference while keeping its bundle envelope", () => {
  const kind = objectKinds.get("sample-hanger");
  assert.match(kind.basis.model, /RFL 42 cm polypropylene/);
  assert.match(kind.basis.citation, /rokomari\.com/);
  assert.deepEqual(kind.size, [0.43, 0.13, 0.24]);
});

test("range presentation record has its own binder form and envelope", () => {
  const range = objectKinds.get("range-presentation-record");
  const generic = objectKinds.get("price-list-binder");
  assert.equal(range.form, "range-presentation-binder");
  assert.deepEqual(range.size, [0.27, 0.05, 0.32]);
  assert.equal(generic.form, "binder");
});

test("range presentation binder emits four range-card cues inside its envelope", () => {
  const parts = [];
  objectForms["range-presentation-binder"](
    { size: [0.27, 0.05, 0.32] },
    (...part) => parts.push(part),
  );
  const cues = new Set(["#c88d61", "#7fa7a6", "#c1a85f", "#8c9cba"]);
  assert.equal(parts.filter((part) => cues.has(part[7])).length, 4);
  assert.equal(parts.filter((part) => part[0] === "cyl").length, 3);
  assert.ok(parts.every((part) => Math.abs(part[2]) <= 0.05));
});

test("order file folder has its own box form while keeping six twenty-folder packs", () => {
  const kind = objectKinds.get("order-file-folder");
  assert.equal(kind.form, "order-file-folder-box");
  assert.deepEqual(kind.size, [0.3, 0.24, 0.38]);
  const parts = [];
  objectForms[kind.form](kind, (...part) => parts.push(part));
  assert.equal(parts.filter((part) => part[0] === "box").length, 16);
});

test("tech pack has its own binder form and keeps the shared binder envelope", () => {
  const kind = objectKinds.get("tech-pack");
  const generic = objectKinds.get("price-list-binder");
  assert.equal(kind.form, "tech-pack-binder");
  assert.deepEqual(kind.size, generic.size);
  const parts = [];
  objectForms[kind.form](kind, (...part) => parts.push(part));
  assert.equal(parts.filter((part) => part[0] === "cyl").length, 3);
  assert.equal(parts.filter((part) => part[7] === "#d6c28e").length, 1);
});
