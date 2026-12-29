import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Raycaster, Vector3 } from "three";
import { doorPostBox } from "../core/door-post.js";
import { WORLD } from "../core/world.js";
import { doorPostFixtures } from "../src/door-post-fixtures.js";
import { disposeGroup } from "../src/render-kit.js";
import { fakeCanvas } from "./kit.js";

const deskFloors = WORLD.floors.filter(({ doorPost }) =>
  doorPost?.fixtures?.some(({ form }) => form === "desk"),
);
const epsilon = 1e-6;

function renderDesk(t, f) {
  const root = new Group();
  t.after(() => disposeGroup(root));
  const d = WORLD.buildings.find(({ id }) => id === f.division);
  const door = { d, f, y: 0 };
  const desk = f.doorPost.fixtures.find(({ form }) => form === "desk");
  const targets = [];
  doorPostFixtures(root, door, [], targets);
  root.updateMatrixWorld(true);
  const parts = targets
    .filter(({ userData }) => userData.title === `${desk.code} · ${desk.name}`)
    .map((mesh) => {
      const bounds = new Box3().setFromObject(mesh, true);
      return { mesh, bounds, size: bounds.getSize(new Vector3()) };
    });
  const [width, height, depth] = desk.size;
  const ends = parts.filter(({ size }) => size.y > 0.6 && size.z > 0.55);
  const aprons = parts.filter(
    ({ size }) =>
      size.x > width / 2 && size.y > height / 8 && size.z < depth / 2,
  );
  return { desk, door, targets, parts, ends, aprons };
}

test("E113 has two pale end panels and an upper front apron with a clear knee space", (t) => {
  fakeCanvas(t);
  const floor = deskFloors.find(({ code }) => code === "C23F1");
  const { desk, door, targets, parts, ends, aprons } = renderDesk(t, floor);
  assert.equal(desk.code, "C23F1E113");
  assert.equal(ends.length, 2);
  assert.equal(aprons.length, 1);
  const apron = aprons[0];
  const [left, right] = ends.sort((a, b) => a.bounds.min.x - b.bounds.min.x);
  const { x0, x1, y0, y1, z0, z1 } = doorPostBox(desk, door);
  const envelope = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  const centre = envelope.getCenter(new Vector3());
  const top = parts.find(
    ({ size }) =>
      size.x > desk.size[0] - epsilon && size.z > desk.size[2] - epsilon,
  );
  assert.ok(top?.mesh.material.map);
  assert.ok(Math.abs(top.bounds.max.y - y1) < epsilon);
  const feet = parts.filter(
    ({ bounds }) => Math.abs(bounds.min.y - y0) < epsilon,
  );
  assert.equal(feet.length, 4);
  const steelLightness = feet[0].mesh.material.color.getHSL({}).l;
  for (const { mesh, bounds } of [...ends, apron]) {
    assert.ok(envelope.clone().expandByScalar(epsilon).containsBox(bounds));
    assert.ok(bounds.min.y > y0 && bounds.max.y <= top.bounds.min.y + epsilon);
    assert.ok(!mesh.material.map);
    assert.ok(mesh.material.color.getHSL({}).l > steelLightness);
  }
  assert.ok(left.bounds.max.x < centre.x && right.bounds.min.x > centre.x);
  assert.ok(apron.bounds.min.z > centre.z && apron.bounds.min.y > centre.y);

  const chair = floor.doorPost.fixtures.find(({ form }) => form === "chair");
  const seat = doorPostBox(chair, door);
  const knees = new Box3(
    new Vector3(seat.x0, y0, z0),
    new Vector3(seat.x1, chair.seatHeight, centre.z),
  );
  for (const { bounds } of parts) assert.ok(!bounds.intersectsBox(knees));

  for (const [part, dx, dz] of [
    [left, -1.1, 0],
    [right, 1.1, 0],
    [apron, 0, 1.4],
  ]) {
    const aim = part.bounds.getCenter(new Vector3());
    const eye = new Vector3(aim.x + dx, 1.61, aim.z + dz);
    const ray = new Raycaster(eye, aim.sub(eye).normalize());
    const [hit] = ray.intersectObjects(targets, false);
    assert.ok(
      hit?.object === part.mesh,
      "The visible desk panel receives the click",
    );
    const { subject, framing } = hit.object.userData.use();
    assert.equal(framing, undefined);
    assert.equal(subject.code, desk.code);
    assert.equal(subject.floor, floor.id);
    assert.equal(subject.use, desk.note);
  }
});

test("other installed floor-security desks retain open frames", (t) => {
  fakeCanvas(t);
  const otherFloors = deskFloors.filter(({ code }) => code !== "C23F1");
  assert.ok(otherFloors.length);
  for (const floor of otherFloors) {
    const { parts, ends, aprons } = renderDesk(t, floor);
    assert.equal(ends.length + aprons.length, 0, floor.code);
    assert.equal(parts.length, 7, floor.code);
  }
});
