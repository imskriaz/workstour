import assert from "node:assert/strict";
import test from "node:test";
import { Group, Vector3 } from "three";
import { REGISTER_PEN } from "../core/door-post.js";
import { createFloorEntryRegister } from "../core/floor-entry-register.js";
import { siteOf } from "../shared/site.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { DOOR_GUARD, registerStation } from "../src/guard-station.js";
import { penDock, penPath } from "../src/register-pen.js";
import { disposeGroup } from "../src/render-kit.js";

const site = siteOf("visitor-centre"),
  f = site.floors.find(({ code }) => code === "C23F1"),
  d = site.building(f.division),
  post = { x: d.x + DOOR_GUARD.post.x, y: 0, z: d.z + DOOR_GUARD.post.z };

function setup(t, book, floor = f) {
  const root = new Group(),
    door = {
      f: floor,
      d: site.building(floor.division),
      y: floor === f ? 0 : 4,
    },
    picks = [],
    stop = doorPostFixtures(root, door, [], picks, book, new Map());
  t.after(() => {
    stop?.();
    disposeGroup(root);
  });
  return { root, door, picks, pen: door.pen };
}

function fakePage(t) {
  const labels = [],
    context = new Proxy(
      {
        fillText: (text) => labels.push(text),
        measureText: (text) => ({ width: text.length * 10 }),
      },
      { get: (methods, name) => methods[name] ?? (() => {}) },
    );
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  t.after(() => delete globalThis.document);
  return labels;
}

function near(actual, wanted) {
  assert.ok(
    new Vector3(...actual).distanceTo(wanted) < 1e-6,
    `${actual} · ${wanted.toArray()}`,
  );
}

test("E115 uses one moving pen mesh and keeps the book action for its holder", (t) => {
  fakePage(t);
  const opened = [],
    book = {
      ...createFloorEntryRegister({ floors: [f], visitor: "demo" }),
      open: (floor) => opened.push(floor),
    },
    { root, door, picks, pen } = setup(t, book),
    mesh = root.getObjectByName("C23F1E115 red writing pen"),
    holder = root.getObjectByName("C23F1E115 pen holder"),
    { stance, targets } = registerStation(door, post),
    guard = new Group(),
    rest = pen.sample();
  assert.equal(REGISTER_PEN.count, 1);
  assert.ok(mesh.isMesh && holder.isMesh);
  assert.equal(picks.filter((pick) => pick === mesh).length, 1);
  assert.ok(picks.includes(holder));
  for (const part of [mesh, holder]) {
    assert.equal(part.userData.title, "C23F1E115 · Floor entry register");
    assert.ok(part.userData.use().framing);
  }
  assert.deepEqual(opened, [f.id, f.id]);
  const floor = site.floors.find(({ code }) => code === "C23F2");
  assert.equal(setup(t, book, floor).pen, undefined);
  guard.position.copy(stance);
  guard.rotation.y = Math.PI;
  root.add(guard);
  near(rest.tip, guard.localToWorld(penDock(targets).tip));
  const pose = penPath(targets, 0.37, "Inside");
  pen.move(pose, guard);
  const sample = pen.sample();
  near(sample.tip, guard.localToWorld(pose.tip.clone()));
  near(sample.axis, pose.axis.clone().transformDirection(guard.matrixWorld));
  assert.equal(root.getObjectByName(mesh.name), mesh);
  assert.equal(mesh.parent, holder.parent);
  assert.deepEqual(sample.marks, []);
  pen.reset();
  near(pen.sample().tip, new Vector3(d.x - 4.635, 0.758, d.z + 14.355));
  assert.deepEqual(pen.sample(), rest);
});

test("only physical ink contact records a current entry or exit stroke", (t) => {
  const labels = fakePage(t),
    lifetime = new AbortController(),
    book = createFloorEntryRegister({
      floors: [f],
      visitor: "demo",
      signal: lifetime.signal,
    }),
    { door, pen } = setup(t, book),
    { stance, targets } = registerStation(door, post),
    guard = new Group(),
    latest = () => book.rows(f.id).at(-1),
    cross = (direction) => book.crossed({ floor: f.id, direction });
  guard.position.copy(stance);
  guard.rotation.y = Math.PI;
  cross("in");
  const entry = latest();
  const draw = (pen, row, progress, contact = true, offset = 0) => {
    const pose = penPath(targets, progress, row.status);
    pose.tip.y += offset;
    pen.move({ ...pose, progress, contact }, guard, row);
  };
  assert.deepEqual(pen.sample().marks, []);
  assert.ok(!labels.includes(`Exit · ${entry.pass}`));
  draw(pen, entry, 0.3, false);
  draw(pen, entry, 0.4, true, 0.017);
  draw(pen, { ...entry, status: "Left" }, 1);
  assert.deepEqual(pen.sample().marks, []);
  const canvas = document.createElement("canvas");
  canvas.width = 288;
  canvas.height = 72;
  let updates = 0;
  const off = pen.view.listen(() => updates++);
  assert.equal(pen.view.draw(canvas, entry.pass, "Inside"), "Blank");
  draw(pen, entry, 0.24);
  draw(pen, entry, 0.15);
  assert.equal(updates, 1);
  assert.equal(pen.view.draw(canvas, entry.pass, "Inside"), "Partial mark");
  assert.equal(pen.view.draw(canvas, entry.pass, "Left"), "Blank");
  off();
  pen.reset();
  assert.deepEqual(pen.sample().marks, [
    { pass: entry.pass, status: "Inside", progress: 0.24 },
  ]);
  assert.equal(latest(), entry);
  const reloaded = setup(t, book).pen;
  assert.deepEqual(reloaded.sample().marks, pen.sample().marks);
  draw(reloaded, entry, 1);
  cross("out");
  const exit = latest();
  assert.equal(exit.pass, entry.pass);
  draw(reloaded, exit, 1);
  assert.equal(reloaded.view.draw(canvas, entry.pass, "Inside"), "Marked");
  assert.equal(reloaded.view.draw(canvas, entry.pass, "Left"), "Marked");
  assert.equal(updates, 1);
  assert.deepEqual(reloaded.sample().marks, [
    { pass: entry.pass, status: "Inside", progress: 1 },
    { pass: exit.pass, status: "Left", progress: 1 },
  ]);
  assert.ok(labels.includes(`Entry · ${entry.pass}`));
  assert.ok(labels.includes(`Exit · ${exit.pass}`));
  cross("in");
  assert.deepEqual(reloaded.sample().marks, []);
  assert.equal(reloaded.view.draw(canvas, entry.pass, "Left"), "Blank");
  assert.equal(reloaded.view.draw(canvas, latest().pass, "Inside"), "Blank");
  draw(reloaded, entry, 1);
  assert.deepEqual(reloaded.sample().marks, []);
  draw(reloaded, latest(), 0.6);
  assert.equal(reloaded.sample().marks.length, 1);
  lifetime.abort();
  assert.deepEqual(reloaded.sample().marks, []);
  assert.deepEqual(setup(t, book).pen.sample().marks, []);
});
