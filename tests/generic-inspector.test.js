import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { createGenericInspector } from "../src/generic-inspector.js";

function mesh(color, cover = false) {
  const item = new Mesh(
    new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ color }),
  );
  item.userData.cover = cover;
  return item;
}

test("generic inspector only exposes X-ray for a shell with an inner part", () => {
  const root = new Group();
  const shell = mesh(0x173a48, true);
  const inner = mesh(0xf2b24a);
  inner.position.y = 0.2;
  root.add(shell, inner);
  const inspector = createGenericInspector(root, 1, () => {});
  assert.ok(inspector.controls().some(({ id }) => id === "xray"));
  inspector.use("xray");
  assert.equal(inspector.state().transparency, 78);
  assert.equal(shell.material.transparent, true);
  assert.equal(shell.material.depthTest, false);
  assert.equal(shell.material.depthWrite, false);
  assert.equal(inner.material.opacity, 1);
  assert.equal(inner.material.depthTest, true);
  inspector.adjust("xray", 0);
  assert.equal(shell.material.transparent, false);
  assert.equal(shell.material.depthTest, true);
  assert.equal(shell.material.depthWrite, true);
  inspector.release();
});

test("generic inspector hides X-ray for a solid object", () => {
  const root = new Group();
  root.add(mesh(0x173a48));
  const inspector = createGenericInspector(root, 1, () => {});
  assert.equal(
    inspector.controls().some(({ id }) => id === "xray"),
    false,
  );
  inspector.use("xray");
  assert.equal(inspector.state().transparency, 0);
  inspector.release();
});
