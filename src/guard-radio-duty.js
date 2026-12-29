import { MathUtils, Vector3 } from "three";
import { mix } from "../core/math.js";

// Stand beside the stool and slightly nearer the desk than at the book.
// The stance and training timings are design values.
const SIDE_CLEARANCE = 0.21;
const REACH_STEP = 0.04;
const APPROACH_WAIT = 2.5;
const PHASES = {
  pickup: { duration: 0.6, weight: 1, lift: 0, next: "lift" },
  lift: { duration: 0.7, weight: 1, lift: 1, next: "talk" },
  talk: { duration: 1.8, weight: 1, lift: 1, next: "listen" },
  listen: { duration: 1.8, weight: 1, lift: 1, next: "lower" },
  lower: { duration: 0.7, weight: 1, lift: 0, next: "replace" },
  replace: { duration: 0.6, weight: 0, lift: 0, next: "return" },
};

export function guardRadioDuty({ f, d, y }, standingZ, controller) {
  const fixture = f.doorPost.fixtures.find(({ form }) => form === "radio");
  if (!fixture) throw Error(f.code + " has no radio at its floor register");
  // The standing reach stays at the same distance from the desk on seated posts.
  // The guard faces the desk at Math.PI, reversing x and z.
  const stance = {
    x: d.x + fixture.x + SIDE_CLEARANCE,
    y,
    z: standingZ + REACH_STEP,
  };
  const pose = {
    base: new Vector3(SIDE_CLEARANCE, fixture.y, stance.z - d.z - fixture.z),
    weight: 0,
    lift: 0,
    pressed: false,
  };
  let stage = null,
    elapsed = 0,
    duration = 0,
    fromWeight = 0,
    fromLift = 0,
    interrupted = false;

  function show(next, scale = 1) {
    stage = next;
    elapsed = 0;
    duration = (PHASES[next]?.duration ?? 0) * scale;
    fromWeight = pose.weight;
    fromLift = pose.lift;
    pose.pressed = next === "talk";
    controller.show(next);
  }

  function reset() {
    if (!stage) return;
    stage = null;
    interrupted = false;
    pose.weight = 0;
    pose.lift = 0;
    pose.pressed = false;
    controller.reset();
  }

  function stow() {
    interrupted = false;
    if (stage === "approach") show("return");
    if (stage === "pickup") show("replace", pose.weight);
    if (stage === "lift" || stage === "talk" || stage === "listen")
      show("lower", pose.lift);
  }

  return {
    stance,
    get stage() {
      return stage;
    },
    get pose() {
      return PHASES[stage] ? pose : null;
    },
    start: () => show("approach"),
    interrupt() {
      if (stage) interrupted = true;
    },
    reset,
    step(dt, approach, back) {
      if (interrupted) stow();
      if (stage === "approach") {
        const progress = approach(stance);
        if (progress === "arrived") show("pickup");
        else if (progress === "moving") elapsed = 0;
        else if ((elapsed += dt) >= APPROACH_WAIT - 1e-9) show("return");
        return;
      }
      if (stage === "return") {
        if (back()) reset();
        return;
      }
      const target = PHASES[stage];
      elapsed = Math.min(duration, elapsed + dt);
      const progress = duration
        ? MathUtils.smoothstep(elapsed, 0, duration)
        : 1;
      pose.weight = mix(fromWeight, target.weight, progress);
      pose.lift = mix(fromLift, target.lift, progress);
      if (elapsed >= duration - 1e-9) {
        pose.weight = target.weight;
        pose.lift = target.lift;
        show(target.next);
      }
    },
    move(group) {
      if (PHASES[stage]) controller.move(group, pose);
    },
  };
}
