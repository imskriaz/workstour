import { PAIR, isPointerPair } from "../core/pointer-pair.js";
import { pointerRoute } from "../shared/pointer-walk.js";
import { DOOR_WALK_OPEN } from "../core/door-crossing.js";
import { PACE } from "../core/movement.js";

export function pointerGestures() {
  let previous = null;
  return {
    reset() {
      previous = null;
    },
    viewChanged() {
      if (previous) previous.reframed = true;
    },
    select({ clientX, clientY, pointerType, timeStamp }, target) {
      const first = previous;
      const key = target?.anchor.userData?.keyAt?.(target.hit);
      previous = null;
      if (isPointerPair(first, { clientX, clientY, pointerType, timeStamp })) {
        const pixels = Math.hypot(
          clientX - first.clientX,
          clientY - first.clientY,
        );
        if (first.kind !== "ground") {
          // Opening a radio or framing a panel can put a different object
          // under the stationary pointer before the second release.
          if (
            !target ||
            first.reframed ||
            (target.anchor.id === first.id &&
              (pixels <= 1 || key === first.key))
          )
            return "repeat";
        } else if (target?.kind === "ground") {
          const at = target.point;
          if (
            Math.hypot(at.x - first.point.x, at.z - first.point.z) <=
              PAIR.groundMetres &&
            Math.abs(at.y - first.point.y) < PAIR.heightMetres
          )
            return "run";
        }
      }

      if (target)
        previous = {
          clientX,
          clientY,
          pointerType,
          timeStamp,
          kind: target.kind,
          id: target.anchor.id,
          key,
          point: target.point,
        };
      return "single";
    },
  };
}

/** Use the ordinary movement controller for each step, including its collisions. */
export function pointerNavigation(player, world, activeFloor) {
  let points = [],
    arrived = null,
    blockedTime = 0,
    previous = null,
    goal = null;
  let retries = 0,
    radius = 0.17,
    abandoned = 0,
    run = false;
  function stop() {
    if (points.length) player.vx = player.vz = 0;
    points = [];
    goal = arrived = previous = null;
    blockedTime = 0;
    run = false;
  }
  function plan() {
    const boxes = [...world.boxes, ...(activeFloor()?.inner.worldBoxes || [])];
    for (const d of world.doors.values())
      if (d.open < DOOR_WALK_OPEN) boxes.push(d.closed ?? d.block);
    for (const lift of world.lifts.values())
      for (const landing of lift.stops)
        if (lift.moving || Math.abs(landing.block.y0 - lift.y) > 0.25)
          boxes.push(landing.block);
    if (world.freight)
      for (const lift of world.freight.lifts.values())
        for (const door of lift.doorways)
          if (door.open < 0.98) boxes.push(door.box);
    return pointerRoute(
      world.site.walk.surface,
      player,
      goal,
      boxes,
      world.supportLifts ?? world.lifts,
      radius,
    );
  }
  function go(target, reach, action, running = false) {
    // One walk may follow on from another without a halt between them.
    const { vx, vz } = player;
    stop();
    goal = target;
    radius = reach;
    arrived = action;
    retries = 0;
    run = running;
    points = plan();
    if (!points.length) {
      abandoned++;
      stop();
      return false;
    }
    Object.assign(player, { vx, vz });
    return true;
  }
  function axes(manual, dt) {
    if (!points.length) return manual;
    const p = points[0],
      dx = p.x - player.x,
      dz = p.z - player.z,
      distance = Math.hypot(dx, dz);
    if (distance < 0.105 && Math.abs(p.y - player.y) < 0.36) {
      points.shift();
      if (!points.length) {
        const action = arrived;
        player.vx = player.vz = 0;
        stop();
        action?.();
      }
      return manual;
    }
    if (
      previous &&
      Math.hypot(player.x - previous.x, player.z - previous.z) < dt * 0.075
    )
      blockedTime += dt;
    else blockedTime = 0;
    previous = { x: player.x, z: player.z };
    if (blockedTime > 1.3) {
      blockedTime = 0;
      if (++retries > 4 || !(points = plan()).length) {
        abandoned++;
        stop();
      }
      return manual;
    }
    // A look drag can freely rotate the camera without changing the destination.
    const sin = Math.sin(player.yaw),
      cos = Math.cos(player.yaw);
    const running = run || manual.running;
    // Cap the approach speed in metres per second on both sides of a turn.
    const pace = running ? PACE.run : PACE.walk;
    const scale =
      Math.min(1, (distance * 3 * PACE.walk) / pace) /
      Math.max(distance, 0.0001);
    return {
      x: (cos * dx - sin * dz) * scale,
      z: (sin * dx + cos * dz) * scale,
      running,
    };
  }
  // `abandoned` counts walks given up because no way through was found.
  return {
    stop,
    go,
    axes,
    get active() {
      return points.length > 0;
    },
    get goal() {
      return goal;
    },
    get abandoned() {
      return abandoned;
    },
  };
}
