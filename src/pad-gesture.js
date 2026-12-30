// What a finger on the pad means, with no page attached, so it can be tested.
import { clamp } from "../core/math.js";

// A press that moves less than this, in CSS pixels, is a tap and not a drag.
export const TOUCH_TAP_TRAVEL = 7;

// Design values. Distances are in cap travels: 1 is the cap against the ring,
// and a little over 2 is the finger past the pad's own edge.
export const PAD = Object.freeze({
  hold: 200, // ms after which a still press on an arrow starts moving
  menu: 450, // ms after which a still press on the middle opens the choices
  side: 0.2, // how far off an axis a push may lean and still be straight
  creep: 0.25, // within this the car keeps to its slowest range
  work: 0.55, // the middle range starts before the thumb reaches the edge
  run: 0.9, // past this a visitor runs and the car takes its top range
  walk: 0.7, // and back inside this they walk again
});

// The neutral zone is round; travel outside the ring saturates at full speed.
export function stickVector(dx, dy, travel, dead = 0.12) {
  const distance = Math.hypot(dx, dy);
  if (!(travel > 0) || distance === 0) return { x: 0, z: 0, px: 0, py: 0 };
  const ratio = Math.min(distance / travel, 1),
    power = Math.max(0, (ratio - dead) / (1 - dead));
  return {
    x: (dx / distance) * power,
    z: (dy / distance) * power,
    px: (dx / distance) * ratio * travel,
    py: (dy / distance) * ratio * travel,
  };
}

export const STILL = Object.freeze({
  x: 0,
  z: 0,
  turn: 0,
  tilt: 0,
  running: false,
  // Null means the keyboard or a planned walk controls pace. A pad reading
  // supplies the actual drag power so a small push stays gentle.
  power: null,
  pedal: 0,
  steer: 0,
  range: 0,
});

// A thumb never pushes exactly straight, so a small lean is left out.
const straight = (v) =>
  v === 0
    ? 0
    : Math.sign(v) * clamp((Math.abs(v) - PAD.side) / (1 - PAD.side), 0, 1);

// The same push walks, looks about from a seat or drives. `out` is how far
// the finger is from where it began, in travels; `fast` is whether the last
// reading was a run, so that the edge does not flicker between the two.
export function padReading(
  v,
  out,
  { mode = "walk", looking = false, fast, boost = false } = {},
) {
  const far = boost || out > (fast ? PAD.walk : PAD.run),
    side = straight(v.x),
    ahead = straight(v.z),
    power = clamp(Math.hypot(v.x, v.z), 0, 1);
  if (mode === "drive")
    return {
      ...STILL,
      power,
      running: far,
      pedal: Math.abs(v.z) < PAD.side ? 0 : v.z < 0 ? 1 : -1,
      steer: side ? -side : 0,
      range: far || boost ? 3 : out < PAD.creep ? 1 : out < PAD.work ? 2 : 3,
    };
  if (mode === "ride")
    return { ...STILL, power, turn: side, tilt: -ahead || 0 };
  // One thumb has to turn as well as walk. When a second finger is already
  // turning the view, a sideways push steps aside instead.
  return looking
    ? { ...STILL, power, x: v.x, z: v.z, running: far }
    : { ...STILL, power, z: ahead, turn: side, running: far };
}

// Tells a tap from a drag and from a hold.
export function padPress() {
  let down = null,
    dragging = false;
  function moved(e) {
    if (!down) return false;
    if (
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) >=
      TOUCH_TAP_TRAVEL
    )
      dragging = true;
    return dragging;
  }
  return {
    start(e) {
      down = e;
      dragging = false;
    },
    moved,
    hold() {
      dragging = true;
    },
    // True when the press that ends here was a tap.
    finish(e) {
      const tap =
        Boolean(down && e) &&
        !moved(e) &&
        e.timeStamp - down.timeStamp < PAD.hold;
      down = null;
      dragging = false;
      return tap;
    },
  };
}
