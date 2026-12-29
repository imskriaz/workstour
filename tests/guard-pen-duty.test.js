import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Group, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { doorPostBox } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { DOOR_GUARD, floorDoorGuard } from "../src/floor-door-guard.js";
import { penDock, penPath } from "../src/register-pen.js";

const site = siteOf("visitor-centre"),
  [floor, office] = site.floors,
  stages = [
    "approach-dock",
    "grasp",
    "lift",
    "approach-page",
    "mark",
    "return",
    "release",
    "withdraw",
  ];
const visitorAt = ({ d }) => ({ x: d.x, y: 0, z: d.z + 11 });

function simulate(t, rate) {
  const register = createFloorEntryRegister({
      floors: [floor],
      visitor: "demo",
    }),
    samples = [],
    resets = [],
    doors = new Map(
      [floor, office].map((f) => [
        f.id,
        { f, d: site.building(f.division), y: 0, reader: new Group() },
      ]),
    ),
    door = doors.get(floor.id),
    visitor = visitorAt(door);
  door.pen = {
    move(pose, group, row) {
      const { seatWeight, reviewWeight, pen, right } =
        group.userData.workTargets;
      assert.equal(pose, pen);
      assert.equal(seatWeight, 1);
      assert.ok(Object.isFrozen(row));
      samples.push({
        ...pose,
        tip: pose.tip.clone(),
        axis: pose.axis.clone(),
        right,
        reviewWeight,
        row,
      });
    },
    reset() {
      resets.push(samples.length);
    },
  };
  const guard = floorDoorGuard(new Group(), doors, {
    floorRegister: register,
    boxes: floor.doorPost.fixtures.map((fixture) => doorPostBox(fixture, door)),
  });
  t.after(() => guard.dispose());
  const data = guard.group.userData,
    step = (p = visitor, paused = false) => {
      guard.step(1 / rate, p, false, paused);
      return guard.state();
    },
    until = (condition) => {
      for (let i = 0; i < 20 * rate; i++) {
        const state = step();
        if (condition(state)) return state;
      }
      assert.fail("Guard did not reach the expected pen duty");
    },
    presentation = register.presentation(floor.id);
  step();
  return {
    data,
    guard,
    register,
    samples,
    resets,
    step,
    until,
    door,
    other: doors.get(office.id),
    scan: () => guard.checked(door, true, presentation),
    cross(direction) {
      register.crossed({ floor: floor.id, direction, presentation });
      return register.rows(floor.id).at(-1);
    },
  };
}

for (const rate of [30, 60, 120]) {
  test(`physical crossings queue distinct seated pen strokes at ${rate} Hz`, (t) => {
    const { data, scan, cross, until, register, samples, resets } = simulate(
      t,
      rate,
    );
    data.modelReady = true;
    assert.equal(scan(), true);
    until((state) => !state.passCheck);
    assert.deepEqual(samples, []);
    assert.deepEqual(register.rows(floor.id), []);

    const entry = cross("in");
    until(() => samples.at(-1)?.contact);
    const exit = cross("out");
    assert.equal(exit.status, "Left");
    assert.equal(exit.pass, entry.pass);
    until((state) => state.duty === "post" && state.reviews === 2);

    for (const row of [entry, exit]) {
      const frames = samples.filter((sample) => sample.row === row),
        ink = frames.filter((sample) => sample.contact),
        dock = penDock(frames[0]);
      assert.deepEqual([...new Set(frames.map(({ stage }) => stage))], stages);
      assert.equal(ink.at(-1).progress, 1);
      assert.deepEqual(frames[0].tip.toArray(), dock.tip.toArray());
      assert.deepEqual(frames.at(-1).tip.toArray(), dock.tip.toArray());
      assert.equal(frames.at(-1).grip, 0);
      assert.equal(frames.at(-1).reviewWeight, 0);
      for (const [i, pose] of frames.entries()) {
        assert.equal(pose.contact, pose.stage === "mark");
        assert.ok(Math.abs(pose.axis.length() - 1) < 1e-9);
        if (pose.contact) {
          const expected = penPath(pose, pose.progress, row.status);
          assert.deepEqual(pose.tip.toArray(), expected.tip.toArray());
          assert.equal(pose.grip, 1);
        }
        if (i) {
          const previous = frames[i - 1];
          assert.ok(pose.progress >= previous.progress);
          assert.ok(pose.tip.distanceTo(previous.tip) < 1.4 / rate);
        }
      }
    }
    assert.equal(resets.at(-1), samples.length);
    assert.equal(register.rows(floor.id).length, 1);
  });

  test(`the atlas freezes and a conversation docks the pen before continuing the same mark at ${rate} Hz`, (t) => {
    const { data, cross, until, step, samples, resets } = simulate(t, rate);
    const row = cross("in");
    until(() => samples.at(-1)?.contact && samples.at(-1).progress > 0.3);
    const checkpoint = samples.at(-1),
      start = samples.length;
    for (let i = 0; i < rate; i++) step(undefined, true);
    assert.equal(samples.length, start);
    assert.equal(data.workTargets.pen.progress, checkpoint.progress);
    assert.equal(data.workTargets.pen.contact, true);

    data.talking = true;
    let stood = false;
    until(() => {
      const weight = data.workTargets?.seatWeight ?? 0;
      if (weight < 1) {
        stood = true;
        assert.ok(!data.workTargets?.pen);
        assert.equal(resets.at(-1), samples.length);
      }
      return weight === 0;
    });
    assert.ok(stood);
    const stow = samples.slice(start);
    assert.deepEqual(
      [...new Set(stow.map(({ stage }) => stage))],
      ["return", "release", "withdraw"],
    );
    assert.ok(stow.every((pose) => !pose.contact && pose.row === row));
    assert.deepEqual(
      stow.at(-1).tip.toArray(),
      penDock(checkpoint).tip.toArray(),
    );
    assert.equal(stow.at(-1).grip, 0);

    const resume = samples.length;
    data.talking = false;
    until((state) => state.duty === "post");
    const marks = samples.slice(resume).filter((pose) => pose.contact);
    assert.ok(marks.every((pose) => pose.row === row));
    assert.ok(marks[0].progress > checkpoint.progress);
    assert.ok(marks[0].progress < checkpoint.progress + 0.06);
    assert.equal(marks.at(-1).progress, 1);
    assert.equal(step().reviews, 1);
  });
}

for (const event of ["cancel", "refuse"]) {
  test(`a ${event} during page contact docks before clearing the queued review`, (t) => {
    const { cross, until, register, guard, door, samples, resets } = simulate(
      t,
      60,
    );
    const previous = cross("in");
    until(() => samples.at(-1)?.contact && samples.at(-1).progress > 0.3);
    const first = samples.length;
    if (event === "cancel") {
      register.interrupted({ floor: floor.id });
      assert.equal(register.rows(floor.id).at(-1).status, "Interrupted");
      assert.equal(guard.state().duty, "return");
    } else {
      guard.checked(door, false);
      assert.equal(guard.state().duty, "refusal");
    }
    const queued = cross(event === "cancel" ? "in" : "out");
    assert.notEqual(queued, previous);
    until((state) => state.duty === "post" && state.reviews === 2);
    const stow = samples.slice(first).filter((pose) => pose.row === previous),
      next = samples.filter((pose) => pose.row === queued);
    assert.ok(stow.length > 0);
    assert.ok(stow.every((pose) => !pose.contact));
    assert.equal(stow.at(-1).stage, "withdraw");
    assert.equal(stow.at(-1).grip, 0);
    assert.ok(resets.includes(first + stow.length));
    assert.equal(next.filter((pose) => pose.contact).at(-1).progress, 1);
  });
}

test("changing posts or disposing forces an active pen back into its holder", (t) => {
  const { cross, other, step, until, guard, samples, resets } = simulate(t, 60);
  cross("in");
  until(() => samples.at(-1)?.contact);
  const swap = samples.length;
  assert.equal(step(visitorAt(other)).code, office.code);
  assert.equal(resets.at(-1), swap);
  assert.equal(samples.length, swap);
  step();
  cross("out");
  until(() => samples.length > swap && samples.at(-1)?.contact);
  const end = samples.length;
  guard.dispose();
  assert.equal(resets.at(-1), end);
  assert.equal(guard.state(), null);
});

test("standing turns keep moving hands clear of the desk at three frame rates and idle phases", async (t) => {
  const source = await readFile(
    new URL("../public/people/visitor.glb", import.meta.url),
  );
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({
    width: 1,
    height: 1,
    close() {},
  });
  globalThis.document = {};
  t.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });
  const asset = await new GLTFLoader().parseAsync(
    source.buffer.slice(
      source.byteOffset,
      source.byteOffset + source.byteLength,
    ),
    "",
  );
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => asset);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  for (const [rate, wait] of [
    [30, 0.1],
    [60, 0.43],
    [120, 0.86],
  ]) {
    const { guard, door, step, cross, until } = simulate(t, rate),
      { group } = guard,
      aisleEdge = door.d.x + DOOR_GUARD.post.x,
      table = doorPostBox(
        floor.doorPost.fixtures.find(({ form }) => form === "desk"),
        door,
      );
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(group.userData.modelReady);
    const fingers = ["Left", "Right"].map((side) => ({
      tip: group.getObjectByName(side + "HandMiddle4"),
      last: new Vector3(),
    }));
    const skin = [];
    group.traverse((mesh) => {
      if (mesh.isSkinnedMesh && mesh.visible && mesh.material.name === "Skin")
        skin.push({ mesh, vertices: new Set(mesh.geometry.index.array) });
    });
    assert.ok(skin.length > 0);
    const point = new Vector3();
    for (let i = 0; i < wait * rate; i++) step();
    for (const direction of ["in", "out"]) {
      const nextReview = guard.state().reviews + 1;
      let previous = false,
        checked = 0;
      cross(direction);
      until((state) => {
        const { guardTurning, workTargets } = group.userData;
        if (
          guardTurning > 0 &&
          !workTargets?.seatWeight &&
          state.x < aisleEdge
        ) {
          group.updateMatrixWorld(true);
          for (const { tip, last } of fingers) {
            tip.getWorldPosition(point);
            const movement = point.distanceTo(last);
            if (previous)
              assert.ok(
                movement < 3 / rate,
                `${rate} Hz ${direction}: ${tip.name} moved ${movement} m during ${state.duty}`,
              );
            last.copy(point);
          }
          for (const { mesh, vertices } of skin) {
            mesh.skeleton.update();
            for (const vertex of vertices) {
              mesh
                .getVertexPosition(vertex, point)
                .applyMatrix4(mesh.matrixWorld);
              if (
                point.y > table.y1 - 0.05 &&
                point.y < table.y1 &&
                point.x > table.x0 &&
                point.x < table.x1
              )
                assert.ok(
                  point.z < table.z0,
                  `${rate} Hz ${direction} approached the desktop`,
                );
            }
          }
          previous = true;
          checked++;
        } else previous = false;
        return state.duty === "post" && state.reviews === nextReview;
      });
      assert.ok(checked > rate);
    }
  }
});
