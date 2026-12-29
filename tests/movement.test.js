import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { makeBody, move, RUN } from "../src/motion.js";
import { park } from "./kit.js";
import { floorDetail } from "../server/floors.js";
import { STATION_ROWS, stationSpec } from "../shared/station-forms.js";
test("arrows move, and run while the R toggle is on; duplicate bindings do not double speed", () => {
  function simulate(keys) {
    const p = { x: -90, y: 0, z: 96, vx: 0, vz: 0, pitch: 0, yaw: 0 };
    for (let i = 0; i < 60; i++)
      move(p, new Set(keys), 1 / 60, { site: park, lifts: new Map() }, []);
    return p;
  }
  const w = simulate(["ArrowUp"]),
    wasd = simulate(["KeyW", "ArrowUp"]),
    run = simulate([RUN, "ArrowUp"]),
    shift = simulate(["ShiftLeft", "ArrowUp"]);
  assert.ok(w.z < 95);
  assert.equal(w.z, wasd.z);
  assert.ok(96 - run.z > (96 - w.z) * 2);
  // Shift no longer runs: it would turn on Sticky Keys.
  assert.equal(shift.z, w.z);
  assert.equal(simulate(["ArrowLeft"]).yaw, 0);
  assert.ok(simulate(["ArrowRight"]).x > -89);
});
test("humans have grounded, alternating skinned gait clips and no object actions", () => {
  const scene = new T.Scene();
  const person = makeBody(scene);
  person.group.position.y = 4;
  person.setMotion(0, 1.55);
  assert.equal(person.group.position.y, 4);
  person.group.traverse((object) =>
    assert.equal(object.userData.use, undefined),
  );
  person.dispose();
  assert.equal(person.group.parent, null);

  for (const name of ["visitor", "technician", "operator"]) {
    const bytes = readFileSync(
      new URL(`../public/people/${name}.glb`, import.meta.url),
    );
    assert.equal(bytes.toString("ascii", 0, 4), "glTF");
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const jsonLength = bytes.readUInt32LE(12);
    const file = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength));
    const body = file.meshes[0].primitives[0].attributes;
    assert.ok(file.skins[0].joints.length > 25);
    assert.ok(
      Number.isInteger(body.JOINTS_0) && Number.isInteger(body.WEIGHTS_0),
    );
    assert.ok(Math.abs(file.accessors[body.POSITION].min[1]) < 0.001);
    assert.ok(file.images.every((image) => image.bufferView !== undefined));
    assert.deepEqual(
      file.animations.map((clip) => clip.name),
      ["Idle", "Walk", "Run"],
    );
    for (const clip of file.animations.slice(1)) {
      const rotations = ["LeftLeg", "RightLeg"].map((side) => {
        const node = file.nodes.findIndex((joint) => joint.name === side);
        const channel = clip.channels.find(
          ({ target }) => target.node === node && target.path === "rotation",
        );
        const accessor = file.accessors[clip.samplers[channel.sampler].output];
        const offset =
          28 + jsonLength + file.bufferViews[accessor.bufferView].byteOffset;
        return Array.from({ length: accessor.count }, (_, frame) => {
          const component = (i) =>
            bytes.readFloatLE(offset + frame * 16 + i * 4);
          return new T.Quaternion(
            component(0),
            component(1),
            component(2),
            component(3),
          );
        });
      });
      const bend = rotations.map((frames) =>
        frames.map((q) => q.angleTo(frames[0])),
      );
      const swing = bend[0].map((angle, i) => angle - bend[1][i]);
      assert.ok(
        Math.max(...swing) - Math.min(...swing) > 0.4,
        `${name}'s ${clip.name} needs alternating knee bend`,
      );
    }
  }
});
test("all catalogue entries are explicitly assigned a form and interaction class", () => {
  let total = 0;
  for (let i = 1; i <= 64; i++) {
    const f = floorDetail(i);
    assert.equal(STATION_ROWS[i - 1].length, f.equipment.length, "F" + i);
    total += f.equipment.length;
    f.equipment.forEach((n, j) => assert.equal(stationSpec(f, j).title, n));
  }
  assert.ok(total >= 415, "Expanded floor inventory regressed");
});
