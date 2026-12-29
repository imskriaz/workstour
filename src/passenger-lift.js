import { H } from "../shared/campus.js";
import { aabb, R } from "../shared/traversal.js";

export const liftDoor = {
  width: 1.56,
  height: 2.22,
  half: 0.78,
  landingZ: 18.97,
  cabZ: 19.16,
};
const leafDepth = 0.12;
const easedAperture = (aperture) => aperture * aperture * (3 - 2 * aperture);
const leafOffset = (open) => liftDoor.half / 2 + liftDoor.half * open;

export function requestPassenger(lift, level) {
  if (!Number.isInteger(level) || level < 0 || level >= lift.stops.length)
    return false;
  const at = Math.round(lift.y / H);
  if (!lift.moving && Math.abs(lift.y - level * H) < 0.006) {
    lift.opening = true;
    lift.hold = lift.dwell;
    return true;
  }
  if (lift.moving || lift.dest !== at) {
    if (level !== lift.dest) lift.queue.add(level);
    return true;
  }
  lift.dest = level;
  lift.hold = Math.min(lift.hold, 0.45);
  return true;
}
export function passengerStep(lift, dt, p) {
  const level = Math.round(lift.y / H),
    aligned = !lift.moving && Math.abs(lift.y - level * H) < 0.006;
  const clearance = leafDepth / 2 + R;
  const localZ = p.z - lift.d.z;
  const onSill =
    aligned &&
    Math.abs(p.x - lift.d.x - 11) <= liftDoor.half + R &&
    Math.abs(p.y - lift.y) < 0.25 &&
    localZ >= liftDoor.landingZ - clearance &&
    localZ <= liftDoor.cabZ + clearance;
  if (onSill && lift.aperture > 0.005) {
    lift.opening = true;
    lift.hold = Math.max(lift.hold, 1.3);
  }
  if (lift.opening && aligned) {
    lift.aperture = Math.min(1, lift.aperture + dt / 1.18);
    if (lift.aperture === 1 && !onSill) {
      lift.hold = Math.max(0, lift.hold - dt);
      if (!lift.hold) lift.opening = false;
    }
  } else if (lift.aperture > 0)
    lift.aperture = Math.max(0, lift.aperture - dt / 1.48);
  else if (!lift.moving && lift.dest === level && lift.queue.size) {
    const next = lift.queue.values().next().value;
    lift.queue.delete(next);
    requestPassenger(lift, next);
  }
  if (lift.aperture === 0 && !lift.opening && lift.dest * H !== lift.y) {
    const old = lift.y,
      delta = lift.dest * H - old;
    lift.speed = Math.min(
      2.6,
      lift.speed + 1.18 * dt,
      Math.sqrt(2 * 1.52 * Math.abs(delta)),
    );
    lift.y += Math.sign(delta) * Math.min(Math.abs(delta), lift.speed * dt);
    const inside =
      Math.abs(p.x - lift.d.x - 11) < 1.58 &&
      p.z > lift.d.z + 19.19 &&
      p.z < lift.d.z + 22.69 &&
      Math.abs(p.y - old) < 0.19;
    if (inside) p.y += lift.y - old;
    if (Math.abs(lift.y - lift.dest * H) < 0.0001) {
      lift.y = lift.dest * H;
      lift.speed = 0;
      lift.moving = false;
      lift.opening = true;
      lift.hold = lift.dwell;
    } else lift.moving = true;
  }
  lift.car.position.y = lift.y;
  const eased = easedAperture(lift.aperture);
  const split = leafOffset(eased);
  lift.carLeft.position.x = 11 - split;
  lift.carRight.position.x = 11 + split;
  for (const [i, s] of lift.stops.entries()) {
    const open = !lift.moving && Math.abs(lift.y - i * H) < 0.006 ? eased : 0;
    const dx = leafOffset(open);
    s.open = open;
    s.left.position.x = 11 - dx;
    s.right.position.x = 11 + dx;
    s.indicator.material.color.set(
      open > 0
        ? "#efd075"
        : lift.dest === i && lift.moving
          ? "#ad7752"
          : "#4d6b61",
    );
    if (s.stripe) s.stripe.visible = open < 0.002;
  }
  const status = [
    Math.round(lift.y / H),
    lift.dest,
    lift.moving,
    lift.aperture === 1,
    lift.aperture === 0,
    lift.opening,
  ].join("/");
  if (status !== lift.display) {
    lift.display = status;
    lift.panel.userData.redraw();
  }
}
export function passengerBarriers(lift, p) {
  const { x, z } = lift.d;
  const boxes = [];
  const leaves = (height, localZ, open) => {
    for (const side of [-1, 1])
      boxes.push(
        aabb(
          x + 11 + side * leafOffset(open),
          height + 1.12,
          z + localZ,
          liftDoor.half,
          liftDoor.height,
          leafDepth,
        ),
      );
  };
  const i = Math.round(p.y / H);
  if (i >= 0 && i < lift.stops.length && Math.abs(p.y - i * H) <= 0.35)
    leaves(i * H, liftDoor.landingZ, lift.stops[i].open);
  if (Math.abs(p.y - lift.y) <= 2) {
    leaves(lift.y, liftDoor.cabZ, easedAperture(lift.aperture));
    // These follow the rendered side and rear walls of the moving cabin.
    for (const center of [9.38, 12.62])
      boxes.push(aabb(x + center, lift.y + 1.7, z + 20.85, 0.08, 3.4, 3.74));
    boxes.push(aabb(x + 11, lift.y + 1.7, z + 22.72, 3.39, 3.4, 0.13));
  }
  return boxes;
}
