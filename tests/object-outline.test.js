import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { objectOutline } from "../src/object-outline.js";

const corners = (frame) => {
  frame.updateMatrixWorld(true);
  const at = frame.geometry.attributes.position,
    seen = new Set();
  for (let i = 0; i < at.count; i++)
    seen.add(
      new T.Vector3()
        .fromBufferAttribute(at, i)
        .applyMatrix4(frame.matrixWorld)
        .toArray()
        .map((n) => n.toFixed(3))
        .join(),
    );
  return [...seen].map((words) => words.split(",").map(Number));
};

test("the frame round a screen on a turned car is the size of the screen and follows it", () => {
  const car = new T.Group(),
    screen = new T.Mesh(new T.PlaneGeometry(0.45, 0.265));
  screen.position.set(0.23, 1.02, -0.386);
  car.add(screen);
  car.rotation.y = 0.8;
  const frame = objectOutline(screen);
  for (const [x, turn] of [
    [0, 0.8],
    [14, 2.1],
  ]) {
    car.position.x = x;
    car.rotation.y = turn;
    frame.follow();
    const points = corners(frame),
      middle = screen.getWorldPosition(new T.Vector3());
    for (const point of points)
      assert.ok(
        Math.abs(
          new T.Vector3(...point).distanceTo(middle) -
            Math.hypot(0.45, 0.265) / 2,
        ) < 0.002,
      );
  }
});

test("the frame round a group holds every part of it", () => {
  const group = new T.Group(),
    part = new T.Mesh(new T.BoxGeometry(1, 1, 1)),
    copies = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), undefined, 2);
  part.position.set(-2, 0, 0);
  copies.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 0, 0));
  copies.setMatrixAt(1, new T.Matrix4().makeTranslation(0, 4, 0));
  group.add(part, copies);
  const frame = objectOutline(group);
  frame.follow();
  const points = corners(frame),
    span = (axis) => [
      Math.min(...points.map((p) => p[axis])),
      Math.max(...points.map((p) => p[axis])),
    ];
  assert.deepEqual(span(0), [-2.5, 3.5]);
  assert.deepEqual(span(1), [-0.5, 4.5]);
  assert.deepEqual(span(2), [-0.5, 0.5]);
});
