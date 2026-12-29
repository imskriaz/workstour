import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { follow } from "../src/motion.js";
import { aabb } from "../shared/traversal.js";
test("spring arm grows from first person, retracts before wall, then recovers", () => {
  const c = new T.PerspectiveCamera(66, 1.6, 0.055, 240),
    body = { group: new T.Group(), setMotion() {} },
    p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, stride: 0, vx: 0, vz: 0 };
  follow(c, p, body, false, [], 1 / 60, true);
  for (let i = 0; i < 75; i++) follow(c, p, body, true, [], 1 / 60, false);
  assert.ok(c.position.z > 2.8 && body.group.visible);
  assert.ok(
    new T.Vector3(p.x, p.y, p.z).project(c).y > -0.9,
    "the over-the-shoulder framing leaves room for the visitor's feet",
  );
  const b = aabb(0, 2, 0.86, 4, 4, 0.25);
  follow(c, p, body, true, [b], 1 / 60, false);
  assert.ok(c.position.z < 0.73 && c.position.z >= 0);
  for (let i = 0; i < 60; i++) follow(c, p, body, true, [], 1 / 60, false);
  assert.ok(c.position.z > 2.8);
  follow(c, p, body, false, [], 1 / 60, false);
  assert.equal(body.group.visible, false);
  assert.equal(c.position.z, 0);
});
