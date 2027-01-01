import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { Box3, Group } from "three";
import { machineModels, modelFor } from "../core/machine-models/index.js";
import { pose } from "../core/machine-models/shapes.js";
import { noteFor } from "../core/notes/index.js";
import { buildModel, drawModel } from "../src/machine-model.js";
import { inspectMachine } from "../src/object-inspection.js";
import { Batch } from "../src/render-kit.js";
import { canvas } from "./kit.js";

const AT = { x: 3, z: -2, along: "x" };
const nameOf = (model) =>
  [
    "Single-needle lockstitch machine",
    "Overlock, 5-thread",
    "Flatlock machine, 3-thread",
    "Ring frame, 1,200 spindles",
  ].find((name) => modelFor(name) === model);
const near = (a, b, within, what) =>
  assert.ok(Math.abs(a - b) <= within, `${what}: ${a} and ${b}`);

test("every file of models is in the one import", async () => {
  const before = machineModels.ids().length;
  for (const file of readdirSync("core/machine-models"))
    await import("../core/machine-models/" + file);
  assert.equal(machineModels.ids().length, before);
});

test("a model shows every part its note names, inside its register size", (t) => {
  canvas(t);
  for (const model of machineModels.all()) {
    const parts = model.parts.map(({ name }) => name),
      name = nameOf(model);
    assert.ok(name, "a machine to try " + model.names[0]);
    for (const part of noteFor(name).parts)
      assert.ok(parts.includes(part.name), `${name} shows no ${part.name}`);
    const steps = noteFor(name).flow.steps.map((step) => step.name);
    if (model.moments)
      assert.deepEqual(
        model.moments.map(({ step }) => step),
        steps,
      );
    const opened = buildModel(model, AT),
      size = new Box3().setFromObject(opened.group);
    const [w, h, d] = model.size;
    near(size.min.y, 0, 0.02, name + " stands on the floor");
    assert.ok(size.max.x - AT.x <= w / 2 + 0.02, name + " width");
    assert.ok(AT.x - size.min.x <= w / 2 + 0.02, name + " width");
    assert.ok(size.max.y <= h + 0.02, name + " height");
    assert.ok(size.max.z - AT.z <= d / 2 + 0.03, name + " depth");
    assert.ok(AT.z - size.min.z <= d / 2 + 0.03, name + " depth");
    opened.dispose();
  }
});

test("the lockstitch cycle keeps its order: two hook turns, and cloth fed with the needle up", () => {
  const model = modelFor("Single-needle lockstitch machine"),
    motion = (name) => model.parts.find((p) => p.name === name).motion,
    needle = motion("Needle bar and needle"),
    lever = motion("Thread take-up lever"),
    feed = motion("Feed dog and throat plate"),
    hook = motion("Rotary hook"),
    fed = motion("Stitches");
  assert.ok(pose(needle, 0).move[1] > 0 && pose(needle, Math.PI).move[1] < 0);
  near(pose(hook, 2 * Math.PI).turn[0], 4 * Math.PI, 1e-9, "hook turns");
  // The lever is still rising when the needle bar has begun to fall.
  assert.ok(pose(lever, 0.6).move[1] > pose(lever, 0).move[1]);
  assert.ok(pose(feed, 0).move[1] > 0 && pose(feed, Math.PI).move[1] < 0);
  // Cloth stands still while the needle is down in it.
  near(pose(fed, 2.4).move[2], pose(fed, 3.9).move[2], 1e-9, "cloth");
  near(
    Math.abs(pose(fed, 1.5).move[2] - pose(fed, -1.5).move[2]),
    fed.travel,
    fed.travel * 0.05,
    "one stitch",
  );
});

test("opening a machine takes only that one out of the hall and puts it back", (t) => {
  canvas(t);
  const drawn = new Group(),
    batch = new Batch(drawn),
    model = modelFor("Single-needle lockstitch machine"),
    items = [AT, { ...AT, x: 6 }];
  for (const item of items) {
    batch.owner = item;
    drawModel(batch, model, item);
  }
  batch.flush();
  drawn.traverse((node) => node.layers.enable(1));
  const sum = () =>
      drawn.children
        .filter((m) => m.isInstancedMesh)
        .map((m) => [...m.instanceMatrix.array].reduce((a, b) => a + b, 0)),
    before = sum();
  let step = null;
  const machine = inspectMachine(
    { name: "Single-needle lockstitch machine", drawn, item: AT },
    (run) => {
      step = run;
      return () => (step = null);
    },
  );
  assert.deepEqual(sum(), before, "nothing changes until a control is used");
  machine.use("run");
  assert.notDeepEqual(sum(), before);
  const needle = drawn
    .getObjectByName("Opened machine")
    .getObjectByName("Needle bar and needle");
  const high = needle.position.y;
  const { turn } = machine.state();
  assert.equal(turn, 0);
  step(0.5 / 0.11); // half a turn of the shaft
  near(high - needle.position.y, 0.031, 0.001, "needle bar stroke");
  // A press on a step stops the machine at that moment, and while it runs the
  // steps are told in their order.
  machine.moment("Catch the loop");
  assert.equal(machine.state().running, false);
  near(machine.state().turn, 0.56, 1e-9, "the hook meets the loop");
  const told = [],
    unfollow = machine.follow(
      (name) => told.at(-1) !== name && told.push(name),
    );
  machine.use("run");
  for (let i = 0; i < 100; i++) step(0.1);
  assert.deepEqual(told.slice(0, 5), [
    "Catch the loop",
    "Wrap",
    "Set the stitch",
    "Feed",
    "Clamp",
  ]);
  unfollow();
  machine.use("apart");
  assert.equal(machine.state().running, false, "switched off first");
  assert.equal(machine.controls()[0].disabled, true);
  step(2);
  assert.ok(machine.state().names >= 9, "each part is named");
  drawn.getObjectByName("Opened machine").traverse((node) => {
    if (node.isMesh || node.isSprite)
      assert.equal(
        node.layers.mask,
        drawn.layers.mask,
        "visible inside the hall",
      );
  });
  machine.light("Rotary hook");
  assert.equal(machine.state().lit, "Rotary hook");
  machine.release();
  assert.equal(step, null);
  assert.equal(drawn.getObjectByName("Opened machine"), undefined);
  assert.deepEqual(sum(), before);
});

test("X-ray starts each assembled machine and never drives separated parts", (t) => {
  canvas(t);
  for (const model of machineModels.all()) {
    const drawn = new Group();
    let tick;
    const machine = inspectMachine(
      { name: nameOf(model), drawn, item: AT },
      (step) => {
        tick = step;
        return () => (tick = null);
      },
    );
    machine.use("xray");
    assert.ok(machine.state().xray && machine.state().running);
    const group = drawn.getObjectByName("Opened machine");
    const moving = model.parts
      .filter((part) => part.motion)
      .map((part) => group.getObjectByName(part.name));
    const poses = () =>
      moving.map((part) => [...part.position, ...part.quaternion]);
    const start = poses();
    tick(1.2);
    assert.ok(moving.length > 1);
    assert.notDeepEqual(poses(), start);
    machine.use("run");
    const stopped = poses();
    tick(0.7);
    assert.deepEqual(poses(), stopped);
    machine.use("run");
    tick(0.6);
    assert.notDeepEqual(poses(), stopped);
    machine.use("xray");
    assert.ok(machine.state().running && !machine.state().xray);
    if (model.section) {
      machine.use("apart");
      machine.adjust("apart", 45);
      tick(0.1);
      assert.ok(machine.state().running && machine.state().apart === 0);
      machine.use("run");
    }
    machine.use("apart");
    tick(2);
    machine.use("xray");
    assert.equal(machine.state().running, false);
    let joined = 0;
    machine.onProgress(() => {
      if (machine.state().apart === 0) joined++;
    });
    machine.use("apart");
    tick(0.25);
    const locked = machine.state().turn;
    machine.moment(model.moments[1].step);
    assert.equal(machine.state().turn, locked);
    machine.use("xray");
    machine.use("xray");
    assert.equal(machine.state().running, false);
    machine.use("run");
    assert.equal(machine.state().running, false);
    assert.ok(machine.controls().find(({ id }) => id === "run").disabled);
    tick(2);
    assert.equal(joined, 1);
    assert.equal(machine.state().running, false);
    machine.use("run");
    assert.equal(machine.state().running, true);
    machine.release();
    assert.equal(tick, null);
  }
});

test("inspection sliders place the parts, veil and speed without drift", (t) => {
  canvas(t);
  for (const model of machineModels.all()) {
    const drawn = new Group();
    let tick;
    const machine = inspectMachine(
      { name: nameOf(model), drawn, item: AT },
      (step) => {
        tick = step;
        return () => (tick = null);
      },
    );
    const set = (id, value) => machine.adjust(id, value);
    set("xray", 35);
    const group = drawn.getObjectByName("Opened machine");
    const cover = model.parts.find((p) => p.cover);
    const shell = group.getObjectByName(cover.name);
    near(shell.children[0].material.opacity, 0.65, 1e-6, "veil");
    tick(0.4);
    const normal = machine.state().turn;
    set("run", 2);
    tick(0.4);
    near(machine.state().turn, normal * 3, 1e-6, "twice the teaching rate");
    machine.use("run");
    const material = shell.children[0].material;
    const version = material.version;
    set("xray", 0);
    assert.equal(material.version, version + 1);
    set("xray", 70);
    assert.equal(material.version, version + 2);
    set("xray", 75);
    assert.equal(material.version, version + 2);
    assert.equal(machine.state().running, false);
    for (const percent of [1, 25, 50, 99, 100, 67, 10]) {
      set("apart", percent);
      machine.use("run");
      tick(1.2);
      const s = machine.state();
      assert.equal(s.running, false);
      assert.equal(s.apart, percent / 100);
      near(
        shell.position.y,
        (cover.apart[1] * percent) / 100,
        1e-6,
        "actual cover travel",
      );
    }
    set("apart", 0);
    assert.equal(machine.state().running, false);
    assert.equal(machine.state().names, 0);
    set("xray", 0);
    assert.equal(shell.children[0].material.opacity, 1);
    machine.release();
  }
});
