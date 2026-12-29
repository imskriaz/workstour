import { STOREY_HEIGHT as H } from "../core/world.js";
import { cartBay } from "./cart-bay.js";
import { angleDelta } from "../core/math.js";
import { shuttlePosition, shuttleOverlaps } from "./shuttle.js";

const cabZ = cartBay.cabinZ,
  landingZ = cartBay.landingZ;

export function cartServesLanding(building, floor) {
  return Boolean(
    building &&
      floor &&
      !building.groundOnly &&
      (floor.level > 0 || !building.curbGroundFloor),
  );
}

// The cart swings a little wide of its berth line, turns through a quarter
// circle near its tightest lock, and rolls the last stretch straight onto the
// carriage. Without the swing its flank came inside its own clearance of the
// shaft wall and it never went in. Departure retraces the path in reverse.
export const APRON_SWING = 0.4;
export function liftApproach(site, division) {
  const { carts } = site;
  const s = carts.pickupPoint(division),
    d = site.building(division);
  const x = d.x + cartBay.x,
    z = s.bayZ,
    points = [];
  const cubic = (a, b, c, e) => {
    const start = points.length ? 1 : 0;
    for (let i = start; i <= 50; i++) {
      const t = i / 50,
        q = 1 - t;
      const xx =
        q ** 3 * a[0] +
        3 * q * q * t * b[0] +
        3 * q * t * t * c[0] +
        t ** 3 * e[0];
      const zz =
        q ** 3 * a[1] +
        3 * q * q * t * b[1] +
        3 * q * t * t * c[1] +
        t ** 3 * e[1];
      const dx =
        q * q * (b[0] - a[0]) +
        2 * q * t * (c[0] - b[0]) +
        t * t * (e[0] - c[0]);
      const dz =
        q * q * (b[1] - a[1]) +
        2 * q * t * (c[1] - b[1]) +
        t * t * (e[1] - c[1]);
      const last = points.at(-1);
      points.push({
        x: xx,
        z: zz,
        heading: Math.atan2(-dx, -dz),
        distance: last
          ? last.distance + Math.hypot(xx - last.x, zz - last.z)
          : 0,
        speed: 1.25,
        steering: 0,
      });
    }
  };
  // Turn within the receiving apron. Swinging back across the carriageway
  // would put a reversing cart broadside to the eastbound delivery truck.
  const radius = z - (d.z + cabZ),
    start = x - radius,
    lead = (start - s.bayX) / 3,
    wide = z + APRON_SWING,
    sill = d.z + cabZ + APRON_SWING;
  cubic([s.bayX, z], [s.bayX + lead, z], [start - lead, wide], [start, wide]);
  const control = (radius * 4 * (Math.SQRT2 - 1)) / 3;
  cubic([start, wide], [start + control, wide], [x, sill + control], [x, sill]);
  cubic(
    [x, sill],
    [x, sill - APRON_SWING / 3],
    [x, d.z + cabZ + APRON_SWING / 3],
    [x, d.z + cabZ],
  );
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i + 1];
    points[i].steering = Math.max(
      -0.61,
      Math.min(
        0.61,
        Math.atan(
          (2.37 * angleDelta(a.heading, b.heading)) /
            Math.max(0.01, b.distance - a.distance),
        ),
      ),
    );
  }
  return { samples: points, length: points.at(-1).distance };
}

// One cart serving one site, on that site's roads and to its floors.
export function cartJourney(site, grants, lifts) {
  const { carts } = site;
  // The pass is read as it stands: a floor bought during the visit counts.
  const road = carts.dispatch(),
    allows = (floor) => grants.includes(floor);
  let mode = "parked",
    job = null,
    pending = null,
    parkedFloor = null,
    liftID = null,
    level = 0,
    along = 0;
  let pose = { ...road.pose, y: 0 },
    lane = null,
    trace = [],
    occupied = false,
    arrived = false,
    message = "",
    wheel = 0;
  // A floor request still needs its pass when the cart serves it at the curb.
  const liftFloor = ({ floor, stop }) =>
    cartServesLanding(site.building(stop), site.floor(floor)) ? floor : null;
  function idleAt(goal) {
    return (
      !road.detached &&
      liftFloor(goal) === parkedFloor &&
      goal.stop === road.stop
    );
  }
  const stopLabel = (n) => carts.pickupPoint(n)?.short || "roadside pickup";
  const jobLabel = (j) =>
    j.floor
      ? site.floor(j.floor).code + (liftFloor(j) ? " landing" : " curb")
      : stopLabel(j.stop);
  const valid = (goal) =>
    carts.pickupPoint(goal.stop) &&
    (!goal.floor ||
      (allows(goal.floor) && site.floor(goal.floor)?.division === goal.stop));
  function travelling() {
    mode = "road";
    trace = road.route.samples.filter((_, i) => i % 6 === 0);
  }
  function finish() {
    parkedFloor = liftFloor(job);
    mode = "parked";
    trace = [];
    arrived = occupied;
    message = (occupied ? "Arrived at " : "Ready to board · ") + jobLabel(job);
    job = null;
    if (pending && !occupied) {
      const next = pending;
      pending = null;
      start(next);
    }
  }
  function claimLift(id) {
    liftID = id;
    lane = liftApproach(site, id);
  }
  function atRoad() {
    pose = { ...road.pose, y: 0 };
    liftID = null;
    parkedFloor = null;
    if (job.stop !== road.stop || road.detached) {
      if (!road.call(job.stop)) {
        mode = "parked";
        job = null;
        message = "Steer into a traffic lane to resume automatic service";
        return;
      }
      travelling();
      return;
    }
    const floor = liftFloor(job);
    if (!floor) {
      finish();
      return;
    }
    claimLift(job.stop);
    level = site.floor(floor).level;
    along = 0;
    mode = "outside";
    trace = lane.samples;
    lifts.get(liftID).request(0, "rear");
  }
  function start(goal) {
    if (mode !== "parked") {
      pending = goal;
      return;
    }
    job = goal;
    arrived = false;
    message = (occupied ? "Travelling to " : "Coming to ") + jobLabel(goal);
    if (idleAt(goal)) {
      finish();
      return;
    }
    if (parkedFloor) {
      claimLift(road.stop);
      const f = site.floor(parkedFloor);
      level = f.level;
      along = cabZ - landingZ;
      lifts.get(liftID).request(level, "front");
      mode = "reverseLounge";
      trace = [];
      return;
    }
    atRoad();
  }
  function localPose(next, boxes) {
    // Leave the same clearance used by the visitor collision proxy. The cart
    // must be able to stop before a moving truck's swept envelope, including
    // the final approach sample at a lift apron.
    if (boxes.some((b) => shuttleOverlaps(next, b, 0.12))) return false;
    // Give way before swinging into road that a moving truck needs to stop in.
    // Once already inside that space, keep going and clear it.
    const claimed = (at) => (b) =>
      b.claims?.some((c) => shuttleOverlaps(at, c, 0.12));
    if (boxes.some((b) => claimed(next)(b) && !claimed(pose)(b))) return false;
    wheel +=
      Math.hypot(next.x - pose.x, next.z - pose.z) *
      (mode.startsWith("reverse") ? -1 : 1);
    pose = next;
    return true;
  }
  return {
    get pose() {
      return pose;
    },
    get occupied() {
      return occupied;
    },
    get arrived() {
      return arrived;
    },
    get stop() {
      return mode === "parked" ? road.stop : null;
    },
    get target() {
      return job?.stop ?? null;
    },
    get floor() {
      return parkedFloor;
    },
    get destination() {
      return job?.floor ?? null;
    },
    get phase() {
      return mode;
    },
    get route() {
      return trace;
    },
    get status() {
      return message;
    },
    get wheel() {
      return wheel;
    },
    get speed() {
      return mode === "road" ? road.speed : 0;
    },
    parkRoad(p) {
      road.parkAt(p);
      pose = { ...p, y: 0 };
      mode = "parked";
      parkedFloor = liftID = job = pending = null;
      arrived = false;
      trace = [];
    },
    reroute(goal, from = pose, speed = this.speed) {
      if (
        !occupied ||
        !valid(goal) ||
        !(mode === "road" || (mode === "parked" && !parkedFloor))
      )
        return false;
      if (
        from === pose &&
        mode === "road" &&
        job.stop === goal.stop &&
        job.floor === goal.floor
      )
        return true;
      if (!road.rejoin(goal.stop, from, speed)) return false;
      job = goal;
      pending = null;
      arrived = false;
      pose = { ...road.pose, y: 0 };
      message = "Travelling to " + jobLabel(goal);
      travelling();
      return true;
    },
    sendTo(goal) {
      if (!occupied || !valid(goal)) return false;
      start(goal);
      return mode !== "parked" || arrived;
    },
    callAt(player) {
      return this.call(carts.pickupFor(player, grants));
    },
    call(goal) {
      if (occupied || !valid(goal)) return false;
      if (job?.floor === goal.floor && job.stop === goal.stop) {
        pending = null;
        return true;
      }
      start(goal);
      return true;
    },
    board() {
      if (mode !== "parked" || occupied) return false;
      occupied = true;
      arrived = false;
      message = "Choose a destination on board";
      return true;
    },
    select(floor) {
      if (
        !occupied ||
        mode !== "parked" ||
        (floor !== 0 && (!site.floor(floor) || !allows(floor)))
      )
        return false;
      start({
        stop: floor ? site.floor(floor).division : 0,
        floor: floor || null,
      });
      return true;
    },
    exit() {
      if (!occupied || mode !== "parked") return false;
      occupied = arrived = false;
      message = "Cart available";
      return true;
    },
    step(dt, boxes) {
      if (!job || mode === "parked") return;
      if (mode === "road") {
        wheel += road.step(dt, boxes);
        pose = { ...road.pose, y: 0 };
        if (road.stop !== null) atRoad();
        return;
      }
      const lift = lifts.get(liftID),
        d = site.building(liftID);
      const aligned = (target, side) =>
        Math.abs(lift.y - target * H) < 0.001 &&
        lift.openSide === side &&
        !lift.moving;
      if (mode === "outside" || mode === "reverseApron") {
        if (!aligned(0, "rear")) return;
        const reverse = mode === "reverseApron",
          step = reverse ? -1 : 1;
        const next = Math.max(
          0,
          Math.min(lane.length, along + step * dt * 1.55),
        );
        if (!localPose({ ...shuttlePosition(lane, next), y: 0 }, boxes)) return;
        along = next;
        if (!reverse && along === lane.length) {
          lift.request(level, "front");
          mode = "rideUp";
        }
        if (reverse && along === 0) {
          lift.request(0, null);
          atRoad();
        }
        return;
      }
      if (mode === "rideUp" || mode === "rideDown") {
        pose = { ...pose, y: lift.y, steering: 0 };
        if (
          !aligned(
            mode === "rideUp" ? level : 0,
            mode === "rideUp" ? "front" : "rear",
          )
        )
          return;
        if (mode === "rideUp") {
          along = 0;
          mode = "lounge";
        } else {
          along = lane.length;
          mode = "reverseApron";
        }
        return;
      }
      if (!aligned(level, "front")) return;
      const reverse = mode === "reverseLounge";
      const next = Math.max(
        0,
        Math.min(cabZ - landingZ, along + (reverse ? -1 : 1) * dt * 1.12),
      );
      if (
        !localPose(
          {
            x: d.x + cartBay.x,
            y: lift.y,
            z: d.z + cabZ - next,
            heading: 0,
            steering: 0,
          },
          boxes,
        )
      )
        return;
      along = next;
      if (!reverse && along === cabZ - landingZ) {
        lift.request(level, null);
        finish();
        return;
      }
      if (reverse && along === 0) {
        parkedFloor = null;
        if (job.stop === liftID && job.floor) {
          level = site.floor(job.floor).level;
          lift.request(level, "front");
          mode = "rideUp";
        } else {
          lift.request(0, "rear");
          mode = "rideDown";
        }
      }
    },
  };
}
