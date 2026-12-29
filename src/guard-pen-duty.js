import { ease, mix } from "../core/math.js";
import { penDock, penPath } from "./register-pen.js";

// Seconds and metres for the D01 training simulation.
const timing = {
  grasp: 0.18,
  lift: 0.2,
  "approach-page": 0.32,
  mark: 0.72,
  return: 0.48,
  release: 0.2,
};
const liftClearance = 0.055;
const travelEdge = 0.24;

export function guardPenDuty(targets, prop, reachTime) {
  const dock = penDock(targets),
    clearance = Math.max(dock.tip.y, targets.right.y) + liftClearance,
    elevated = { ...dock, tip: dock.tip.clone().setY(clearance) },
    pose = {
      tip: dock.tip.clone(),
      axis: dock.axis.clone(),
      stage: null,
      grip: 0,
      contact: false,
      progress: 0,
    },
    from = { tip: dock.tip.clone(), axis: dock.axis.clone() };
  let row,
    segment,
    elapsed = 0,
    returning = false;

  function show(stage, end, grip, reach, seconds = timing[stage]) {
    segment = { end, grip, reach, seconds };
    elapsed = 0;
    from.tip.copy(pose.tip);
    from.axis.copy(pose.axis);
    from.grip = pose.grip;
    from.reach = targets.reviewWeight;
    pose.stage = stage;
    pose.contact = false;
    targets.pen = pose;
  }

  function hide() {
    segment = null;
    returning = false;
    pose.contact = false;
    pose.tip.copy(dock.tip);
    pose.axis.copy(dock.axis);
    pose.grip = 0;
    delete targets.pen;
    prop.reset();
  }

  function next() {
    switch (pose.stage) {
      case "approach-dock":
        show("grasp", dock, 1, 1);
        break;
      case "grasp":
        show("lift", elevated, 1, 1);
        break;
      case "lift":
        show(
          "approach-page",
          penPath(targets, pose.progress, row.status),
          1,
          1,
        );
        break;
      case "approach-page":
        show("mark", null, 1, 1, timing.mark * (1 - pose.progress));
        from.progress = pose.progress;
        break;
      case "mark":
        show("return", dock, 1, 1);
        break;
      case "return":
        show("release", dock, 0, 1);
        break;
      case "release":
        show("withdraw", dock, 0, 0, reachTime);
        break;
      case "withdraw":
        hide();
        break;
    }
  }

  function fly(end, t) {
    const start = from.tip.y < clearance ? travelEdge : 0,
      across = ease((t - start) / (1 - travelEdge - start)),
      aboveDesk = mix(from.tip.y, clearance, ease(t / travelEdge));
    pose.tip.lerpVectors(from.tip, end.tip, across);
    pose.tip.y = mix(
      aboveDesk,
      end.tip.y,
      ease((t - (1 - travelEdge)) / travelEdge),
    );
    pose.axis.lerpVectors(from.axis, end.axis, across).normalize();
  }

  function tick(dt) {
    if (elapsed >= segment.seconds) {
      next();
      if (!segment) return;
    }
    const { end, grip, reach, seconds } = segment;
    elapsed = Math.min(seconds, elapsed + dt);
    const t = seconds > 0 ? elapsed / seconds : 1;
    if (pose.stage === "mark") {
      pose.progress = mix(from.progress, 1, t);
      const mark = penPath(targets, pose.progress, row.status);
      pose.tip.copy(mark.tip);
      pose.axis.copy(mark.axis);
      pose.contact = true;
    } else if (pose.stage === "approach-page" || pose.stage === "return") {
      fly(end, t);
    } else {
      pose.tip.lerpVectors(from.tip, end.tip, ease(t));
      pose.axis.lerpVectors(from.axis, end.axis, ease(t)).normalize();
    }
    pose.grip = mix(from.grip, grip, ease(t));
    targets.reviewWeight = mix(from.reach, reach, t);
  }

  function stow() {
    returning = true;
    switch (pose.stage) {
      case "approach-dock":
        show("withdraw", dock, 0, 0, reachTime * targets.reviewWeight);
        break;
      case "grasp":
        show("release", dock, 0, 1, timing.release * pose.grip);
        break;
      case "lift":
      case "approach-page":
      case "mark":
        show("return", dock, 1, 1);
        break;
    }
  }

  return {
    advance(nextRow, dt) {
      if (!segment) {
        if (row !== nextRow) {
          row = nextRow;
          pose.progress = 0;
        }
        if (pose.progress === 1) return true;
        show("approach-dock", dock, 0, 1, reachTime);
      }
      tick(dt);
      return !segment && pose.progress === 1;
    },
    withdraw(dt) {
      if (!segment) return true;
      if (!returning) stow();
      tick(dt);
      return !segment;
    },
    move(group) {
      if (segment) prop.move(pose, group, row);
    },
    reset(discard) {
      hide();
      if (discard) row = undefined;
    },
  };
}
