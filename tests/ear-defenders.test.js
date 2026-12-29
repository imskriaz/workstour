import assert from "node:assert/strict";
import test from "node:test";
import { Bone, Group } from "three";
import { EAR_DEFENDERS, fitEarDefenders } from "../src/ear-defenders.js";

function body() {
  const model = new Group(),
    chest = new Bone(),
    head = new Bone();
  chest.name = "Spine2";
  head.name = "Head";
  head.position.y = 1.6;
  chest.position.y = 1.35;
  model.add(chest, head);
  model.updateMatrixWorld(true);
  return { model, chest, head };
}
const fit = {
  head: { top: 1.76, z: 0.043, w: 0.91 },
  neck: [0.066, 0.866, 0.018],
};

test("ear defenders ride the head when worn and the chest when hung", () => {
  const { model, chest, head } = body(),
    ears = fitEarDefenders(model, fit),
    worn = head.getObjectByName("Ear defenders, worn"),
    hung = chest.getObjectByName("Ear defenders, round the neck");
  assert.ok(worn && hung);
  assert.equal(worn.visible || hung.visible, false);
  ears.set("neck");
  assert.deepEqual([worn.visible, hung.visible], [false, true]);
  ears.set("on");
  assert.deepEqual([worn.visible, hung.visible], [true, false]);
  ears.set("none");
  assert.deepEqual([worn.visible, hung.visible], [false, false]);
  assert.throws(() => ears.set("pocket"), /pocket/);
});

test("worn cups sit at ear height, either side of the head", () => {
  const { model, head } = body();
  fitEarDefenders(model, fit);
  const worn = head.getObjectByName("Ear defenders, worn");
  model.updateMatrixWorld(true);
  const y = worn.getWorldPosition(worn.position.clone()).y;
  assert.ok(Math.abs(y - (fit.head.top - EAR_DEFENDERS.ear.drop)) < 1e-6);
  const cups = worn.children.filter(
    (mesh) => mesh.geometry.type === "CylinderGeometry",
  );
  assert.equal(cups.length, 2);
  assert.ok(cups[0].position.x < 0 && cups[1].position.x > 0);
});
