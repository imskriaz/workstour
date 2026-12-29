import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Group, Quaternion, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { boxesMeet } from "../core/boxes.js";
import { doorPostBox } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { floorDoorGuard } from "../src/floor-door-guard.js";

const site = siteOf("visitor-centre");
const [floor, office] = site.floors;
const doors = new Map(
  [floor, office].map((f) => {
    const d = site.building(f.division);
    const reader = new Group();
    reader.position.set(d.x + 1.8, 1.2, d.z + 13);
    return [f.id, { f, d, y: 0, reader }];
  }),
);
const door = doors.get(floor.id);
const other = doors.get(office.id);
const atReader = ({ d }) => ({ x: d.x + 1.3, y: 0, z: d.z + 14 });
const visitor = atReader(door);
const visitorName = "training account";
const boxes = floor.doorPost.fixtures.map((fixture) =>
  doorPostBox(fixture, door),
);

function simulate(t, dt = 1 / 60, options = {}) {
  const session = new AbortController();
  const register = createFloorEntryRegister({
    floors: [floor],
    visitor: visitorName,
    signal: session.signal,
  });
  const guard = floorDoorGuard(new Group(), doors, {
    floorRegister: register,
    boxes,
    ...options,
  });
  t.after(() => guard.dispose());
  const step = (at = visitor, paused = false, aerial = false) => {
    guard.step(dt, at, aerial, paused);
    return guard.state();
  };
  return {
    guard,
    data: guard.group.userData,
    session,
    register,
    presentation: register.presentation(floor.id),
    step,
  };
}

const position = ({ x, y, z }) => ({ x, y, z });

test("only the visible, available guard at that post acknowledges the matched reader result", (t) => {
  const { guard, data, presentation, register, session, step } = simulate(t);
  const check = (p = presentation) => guard.checked(door, true, p);
  assert.equal(check(), false);
  assert.equal(step().visible, true);
  assert.equal(check(), false);
  data.modelReady = true;
  for (const p of [
    null,
    { ...presentation, floor: `${floor.id}` },
    { ...presentation, visitor: "other account" },
    { ...presentation, purpose: "other purpose" },
  ])
    assert.equal(check(p), false);
  assert.equal(guard.checked({ ...door }, true, presentation), false);
  step(atReader(other));
  assert.equal(check(), false);
  step();
  assert.equal(
    guard.checked(other, true, { ...presentation, floor: office.id }),
    false,
  );
  step();
  assert.equal(check(), true);
  const state = guard.state();
  assert.equal(state.passCheck, "reader");
  assert.deepEqual(state.log.at(-1), {
    floor: floor.code,
    granted: true,
    at: state.log.at(-1).at,
    passChecked: true,
  });
  assert.deepEqual(register.rows(floor.id), []);
  session.abort();
  assert.equal(step().passCheck, null);
  assert.equal(check(), false);
});

test("a new check has no gesture during a conversation, pause, refusal, register review or radio duty", (t) => {
  const radio = { request: null, show() {}, move() {}, reset() {} };
  const { guard, data, presentation, register, step } = simulate(t, 1 / 60, {
    radios: new Map([[floor.id, radio]]),
  });
  const check = () => guard.checked(door, true, presentation);
  data.modelReady = true;
  step();
  assert.equal(check(), true);
  data.talking = true;
  assert.equal(step().passCheck, null);
  assert.equal(check(), false);
  data.talking = false;
  data.waitUntil = performance.now() + 1000;
  assert.equal(check(), false);
  data.waitUntil = 0;
  assert.equal(check(), true);
  assert.equal(step(visitor, true).passCheck, null);
  assert.equal(check(), false);
  step();
  assert.equal(check(), true);
  assert.equal(radio.request(), true);
  assert.equal(guard.state().passCheck, null);
  assert.equal(check(), false);
  for (let i = 0; guard.state().radio && i < 300; i++) step();
  assert.equal(guard.state().radio, null);
  assert.equal(check(), true);
  assert.equal(guard.checked(door, false, presentation), false);
  assert.equal(guard.state().duty, "refusal");
  assert.equal(guard.state().passCheck, null);
  assert.equal(check(), false);
  for (let i = 0; guard.state().duty !== "post" && i < 300; i++) step();
  assert.equal(check(), true);
  register.crossed({ floor: floor.id, direction: "in", presentation });
  assert.equal(guard.state().passCheck, null);
  assert.equal(check(), false);
  for (let i = 0; guard.state().duty !== "review" && i < 300; i++) step();
  assert.equal(guard.state().duty, "review");
  assert.equal(check(), false);
  assert.equal(guard.state().log.at(-1).passChecked, undefined);
  register.crossed({ floor: floor.id, direction: "out" });
  assert.equal(register.rows(floor.id).at(-1).status, "Left");
});

test("subsequent readers and leaving the post clear the current gesture", (t) => {
  const { guard, data, presentation, step } = simulate(t);
  data.modelReady = true;
  step();
  assert.equal(guard.checked(door, true, presentation), true);
  assert.equal(guard.checked(door, true), false);
  assert.equal(guard.state().passCheck, null);
  assert.equal(guard.checked(door, true, presentation), true);
  assert.equal(step(visitor, false, true), null);
  assert.equal(data.passCheckPitch, undefined);
  step();
  assert.equal(guard.state().passCheck, null);
  assert.equal(guard.checked(door, true, presentation), true);
  assert.equal(step(atReader(other)).passCheck, null);
});

test("the guard's rig glances down, nods and clears at 30, 60 and 120 Hz", async (t) => {
  const file = await readFile(
    new URL("../public/people/visitor.glb", import.meta.url),
  );
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({
    width: 1,
    height: 1,
    close() {},
  });
  t.after(() => {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });
  const asset = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  t.mock.method(GLTFLoader.prototype, "loadAsync", async () => asset);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  globalThis.document = {};

  for (const rate of [30, 60, 120])
    await t.test(`${rate} Hz`, async (t) => {
      const { guard, data, presentation, step } = simulate(t, 1 / rate);
      const idle = simulate(t, 1 / rate);
      step();
      idle.step();
      await new Promise((resolve) => setImmediate(resolve));
      assert.ok(data.modelReady && idle.data.modelReady);
      assert.equal(guard.checked(door, true, presentation), true);

      const post = position(guard.state());
      const head = guard.group.getObjectByName("Head");
      const idleHead = idle.guard.group.getObjectByName("Head");
      const actual = new Quaternion(),
        baseline = new Quaternion(),
        inverseHeading = new Quaternion(),
        right = new Vector3(1, 0, 0),
        tilt = new Quaternion();
      const peak = { reader: 0, acknowledge: 0 };
      const stages = new Set();
      for (let i = 1; i <= 2 * rate; i++) {
        const state = step();
        idle.step();
        assert.equal(state.duty, "post");
        assert.deepEqual(position(state), post);
        for (const box of boxes)
          assert.equal(boxesMeet(guard.box(visitor), box), false);
        const pitch = data.passCheckPitch ?? 0;
        const { passCheck } = state;
        stages.add(passCheck);
        if (passCheck === "reader") assert.ok(i < 0.4 * rate);
        if (passCheck === "acknowledge") assert.ok(i >= 0.4 * rate);
        if (passCheck) peak[passCheck] = Math.max(peak[passCheck], pitch);

        head.getWorldQuaternion(actual);
        guard.group.getWorldQuaternion(inverseHeading).invert();
        actual.premultiply(inverseHeading);
        idleHead.getWorldQuaternion(baseline);
        idle.guard.group.getWorldQuaternion(inverseHeading).invert();
        baseline
          .premultiply(inverseHeading)
          .premultiply(tilt.setFromAxisAngle(right, -pitch));
        const difference = actual.normalize().angleTo(baseline.normalize());
        assert.ok(
          difference < 1e-6,
          `frame ${i}, pitch ${pitch}, error ${difference}`,
        );
        if (!passCheck) {
          assert.equal(data.passCheckPitch, undefined);
          assert.equal(i, Math.round(1.1 * rate));
          break;
        }
      }
      assert.deepEqual([...stages], ["reader", "acknowledge", null]);
      assert.ok(peak.reader > 0.1);
      assert.ok(peak.acknowledge > 0.27);
    });
});
