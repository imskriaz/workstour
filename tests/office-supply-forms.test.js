import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { objectKinds, placeKind } from "../core/object-kinds.js";
import { pieceMesh } from "../src/object-model.js";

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
