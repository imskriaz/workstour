import { Vector3 } from "three";
import { angleDelta } from "../core/math.js";
import { blocked, clamp, rayBox } from "../shared/traversal.js";

// The entry in the pressed-keys set that says the visitor is running.
export const RUN = "Run";

export { makeBody } from "./people.js";

// Visitor movement design speeds in metres per second.
export const PACE = Object.freeze({ walk: 1.55, run: 3.65 });

export function move(p, keys, dt, world, boxes, stick) {
  if (!(dt > 0)) return;
  // The pad turns as the look keys do, only by as much as it is pushed.
  p.yaw +=
    (Number(keys.has("KeyJ")) - Number(keys.has("KeyL")) - (stick?.turn || 0)) *
    dt *
    1.55;
  p.pitch = clamp(
    p.pitch +
      (Number(keys.has("KeyI")) -
        Number(keys.has("KeyK")) +
        (stick?.tilt || 0)) *
        dt *
        1.05,
    -1.2,
    1.22,
  );
  if (p.seated) {
    p.vx = p.vz = p.walkSpeed = 0;
    p.running = false;
    return;
  }
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b));
  const x = clamp(
    pressed("KeyD", "ArrowRight") -
      pressed("KeyA", "ArrowLeft") +
      (stick?.x || 0),
    -1,
    1,
  );
  const z = clamp(
    pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp") + (stick?.z || 0),
    -1,
    1,
  );
  const startX = p.x,
    startZ = p.z,
    len = Math.max(1, Math.hypot(x, z));
  // Run is a toggle (R), not a held Shift: Shift pressed again and again
  // turns on the computer's Sticky Keys.
  const sprint = keys.has(RUN) || stick?.running === true;
  const power = Number.isFinite(stick?.power) ? stick.power : 1;
  const speed = ((sprint ? PACE.run : PACE.walk) * power) / len;
  const decay = 1 - Math.exp(-(x || z ? 10 : 17) * dt);
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  p.vx += (speed * (cos * x + sin * z) - p.vx) * decay;
  p.vz += (speed * (cos * z - sin * x) - p.vz) * decay;
  for (const [axis, velocity] of [
    ["x", "vx"],
    ["z", "vz"],
  ]) {
    const q = { x: p.x, y: p.y, z: p.z };
    q[axis] += p[velocity] * dt;
    const y = world.site.walk.surface(
      q.x,
      q.z,
      p.y,
      world.supportLifts ?? world.lifts,
    );
    if (y === null || blocked({ ...q, y }, boxes)) {
      p[velocity] = 0;
      continue;
    }
    p[axis] = q[axis];
    p.y = y;
  }
  const dx = p.x - startX,
    dz = p.z - startZ;
  p.walkSpeed = Math.hypot(dx, dz) / dt;
  p.running = p.walkSpeed > 1.82;
  if (p.walkSpeed > 0.035) p.travelYaw = Math.atan2(-dx, -dz);
}

const eye = new Vector3();
const aim = new Vector3();
const arm = new Vector3();
const view = new Vector3();
const cameraArms = new WeakMap();

export function follow(cam, p, body, third, boxes, dt, instant) {
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  const pitchSin = Math.sin(p.pitch),
    pitchCos = Math.cos(p.pitch);
  eye.set(p.x, p.y + (p.eyeHeight ?? 1.61), p.z);
  view.set(-sin * pitchCos, pitchSin, -cos * pitchCos);
  aim.copy(eye).addScaledVector(view, third ? 7.5 : 6.2);
  if (third) aim.y -= 0.72 * pitchCos;
  body.group.position.set(p.x, p.y, p.z);
  const rotation = body.group.rotation;
  const heading = (p.walkSpeed ?? 0) > 0.07 ? p.travelYaw : p.yaw;
  const delta = (heading ?? p.yaw) - rotation.y;
  rotation.y += angleDelta(0, delta) * (instant ? 1 : 1 - Math.exp(-13 * dt));

  if (third) {
    const back = 3.28 - 0.42 * Math.abs(pitchSin);
    const shoulder = 0.54;
    arm.set(
      sin * back + cos * shoulder,
      0.62 - pitchSin * 1.46,
      cos * back - sin * shoulder,
    );
    const length = arm.length();
    arm.divideScalar(length);
    // Clip the arm immediately and ease only its extension. Turning is independent of frame rate.
    let safe = length;
    for (const box of boxes)
      safe = Math.min(safe, rayBox(eye, arm, box, length, 0.115));
    const target = safe < length ? Math.max(0, safe - 0.045) : length;
    const previous = cameraArms.get(cam) ?? 0;
    const distance = instant
      ? target
      : Math.min(
          target,
          previous + (target - previous) * (1 - Math.exp(-15 * dt)),
        );
    cameraArms.set(cam, distance);
    cam.position.copy(eye).addScaledVector(arm, distance);
    body.group.visible = distance > 0.81;
  } else {
    cameraArms.set(cam, 0);
    cam.position.copy(eye);
    body.group.visible = false;
  }
  body.setMotion(p.stride, p.walkSpeed ?? 0, p.running, dt);
  cam.lookAt(aim);
  cam.updateMatrixWorld();
}
