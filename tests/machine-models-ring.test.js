import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Matrix4, Vector3 } from "three";
import { frameTitle } from "../core/machine-models/ring-data.js";
import { modelFor } from "../core/machine-models/index.js";
import { buildModel } from "../src/machine-model.js";
import { machine } from "../src/line-machines.js";
import { inspectMachine } from "../src/object-inspection.js";
import { Batch, disposeGroup } from "../src/render-kit.js";
import { canvas } from "./kit.js";

const model = modelFor(frameTitle);
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} vs ${b}`);
const matrix = new Matrix4();
function active(mesh) {
  const centres = [];
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    if (matrix.elements[5] > 0)
      centres.push(new Vector3().setFromMatrixPosition(matrix));
  }
  return centres;
}
for (const along of ["x", "z"])
  test(
    "linked frame along " +
      along +
      " opens one bay, keeps its neighbours and restores the batch",
    (t) => {
      canvas(t);
      const drawn = new Group(),
        batch = new Batch(drawn);
      const items = [
        { x: 0, z: 0, along },
        { x: 4, z: 4, along },
      ];
      for (const item of items) {
        batch.owner = item;
        machine(batch, batch, { name: frameTitle, items }, item);
      }
      batch.flush(false);
      const packs = drawn.children.find((m) => m.count === 4800);
      assert.ok(packs);
      const width = along === "x" ? "z" : "x";
      const bounds = new Box3().setFromObject(drawn).getSize(new Vector3());
      close(bounds[along] - 4, 46.18);
      close(bounds[width] - 4, 1.062);
      const atRest = active(packs);
      const cops = atRest.filter((p) => p.y < 1 && Math.abs(p[width]) < 1);
      assert.equal(cops.length, 1200);
      for (const s of [-1, 1]) {
        const bank = cops
          .filter((p) => s * p[width] > 0)
          .sort((a, b) => a[along] - b[along]);
        assert.equal(bank.length, 600);
        for (const [i, p] of bank.entries()) {
          close(p[width], s * 0.33);
          if (i) close(p[along] - bank[i - 1][along], 0.07);
        }
      }
      const inspection = inspectMachine(
        { name: frameTitle, item: items[0], drawn, size: model.size },
        () => () => {},
      );
      inspection.use("xray");
      assert.equal(active(packs).length, 4800 - 96);
      const section = drawn.getObjectByName("Opened machine");
      close(
        section.position[along],
        model.section.offset * (along === "x" ? 1 : -1),
      );
      inspection.release();
      assert.deepEqual(active(packs), atRest);
      disposeGroup(drawn);
    },
  );

test("traveller lags the spindle by the length delivered and follows the rail", (t) => {
  canvas(t);
  const opened = buildModel(model, { x: 0, z: 0, along: "x" });
  const part = (name) => opened.parts.find((p) => p.name === name);
  const rail = part("Ring rail, rings and travellers");
  const traveller = rail.pieces.find((p) => p.side === 1 && p.sample);
  const cop = part("Spindles and cops").pieces.find(
    (p) => p.side === 1 && p.sample,
  );
  const yarn = part("Roving and yarn").pieces.filter(
    (p) => p.side === 1 && p.sample && p.from,
  );
  for (let i = 0; i <= 160; i++) {
    opened.turn = i / 160;
    const angle = (2 * Math.PI * i) / 160;
    const bobbin = cop.sample(angle),
      runner = traveller.sample(angle);
    close(bobbin.turn[1], 12 * angle);
    close(((bobbin.turn[1] - runner.turn[1]) * 0.031) / 2, (0.02 * i) / 160);
    const end = yarn.at(-1).sample(angle);
    close(end.from[0], runner.at[0]);
    close(end.from[2], runner.at[2]);
    close(end.from[1] + 0.002, runner.at[1] + rail.holder.position.y);
    close(Math.hypot(end.to[0], end.to[2] - 0.33), 0.031 / 2);
  }
  opened.dispose();
});

test("Stop freezes the strand, both apart inputs interlock, and blades clear the rings before leaving sideways", (t) => {
  canvas(t);
  const drawn = new Group();
  let tick;
  const control = inspectMachine(
    { drawn, item: { x: 0, z: 0, along: "x" }, name: frameTitle },
    (step) => {
      tick = step;
      return () => {};
    },
  );
  control.use("run");
  tick(0.6);
  control.use("apart");
  control.adjust("apart", 100);
  tick(0.6);
  assert.equal(control.state().apart, 0);
  assert.ok(control.state().running);
  control.use("run");
  const part = (name) => drawn.getObjectByName(name);
  const strand = part("Roving and yarn");
  const snapshot = () =>
    strand.children.map((mesh) => mesh.instanceMatrix.array.slice());
  const before = snapshot();
  control.use("xray");
  tick(4);
  assert.equal(control.state().running, false);
  assert.deepEqual(snapshot(), before);
  assert.ok(part("Drive guards").children.every((m) => m.material.transparent));
  const blade = part("Spindles and cops"),
    rail = part("Ring rail, rings and travellers");
  const box = (holder) => new Box3().setFromObject(holder);
  for (let i = 0; i <= 100; i++) {
    control.adjust("apart", i);
    if (i <= 68) close(blade.children[0].position.z, 0);
    else assert.ok(box(blade).min.y > box(rail).max.y);
    if (i >= 81) assert.ok(box(blade).max.z < 0.68);
  }
  assert.equal(strand.visible, false);
  control.use("run");
  assert.equal(control.state().running, false);
  control.use("apart");
  tick(2);
  assert.equal(strand.visible, true);
  assert.deepEqual(snapshot(), before);
  control.release();
});
