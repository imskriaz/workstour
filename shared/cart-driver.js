import { cartJourney } from "./cart-journey.js";
import { SHUTTLE_SIZE, shuttleOverlaps } from "./shuttle.js";
import { clamp, turnToward } from "../core/math.js";
import { CART_PACE, CART_PICKUP } from "../core/movement.js";

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Driving the cart by hand. The real cart (Cushman Shuttle 4, electric) has
// a dash-mounted Forward-Neutral-Reverse switch and a pedal, and no gears:
// the three speed ranges are a park teaching control, so a visitor can creep
// through a yard or use the top speed on an open road. The speeds, and the
// rated speed they start from, are in core/movement.js. Everything here is a
// design value.
export const CART_DRIVE = Object.freeze({
  ranges: Object.freeze([
    Object.freeze({ name: "1", label: "Yard", speed: CART_PACE.yard }),
    Object.freeze({ name: "2", label: "Works", speed: CART_PACE.works }),
    Object.freeze({ name: "3", label: "Road", speed: CART_PACE.road }),
  ]),
  startRange: 2,
  reverse: CART_PACE.reverse,
  brake: 3.4,
  fullLock: 0.54, // radians at the front wheels
  lateral: 3.7, // m/s2 the steering allows before it limits the lock
});
const reverseSpeed = CART_DRIVE.reverse,
  brake = CART_DRIVE.brake;
function followSteering(pose, steering, step) {
  const heading =
    pose.heading + (Math.tan(steering) * step) / SHUTTLE_SIZE.wheelbase;
  const middle = turnToward(pose.heading, heading, 0.5);
  return {
    x: pose.x - step * Math.sin(middle),
    z: pose.z - step * Math.cos(middle),
    y: 0,
    heading,
    steering,
  };
}

export function passengerDrive(site, grants, lifts) {
  const { carts } = site,
    service = cartJourney(site, grants, lifts);
  let control = "auto",
    range = CART_DRIVE.startRange,
    gear = 0,
    turn = 0,
    steer = 0,
    velocity = 0,
    wheel = 0,
    manualPose = null;
  let pending = null,
    exitRequest = false,
    track = [],
    remember = null,
    caution = "",
    held = false,
    returnIndex = null;
  const pose = () => manualPose || service.pose;
  const terminal = () => service.phase === "parked";
  const openRoad = () =>
    service.phase === "road" || (terminal() && !service.floor);
  // `holds` marks the words a rider needs to see why the car is not going.
  // The car is off its automatic route, or leaves it as soon as it can.
  const byHandOrBack = () => control === "handoff" || manualPose !== null;
  const setLabel = (s, holds = false) => {
    caution = s;
    held = holds;
  };
  function startManual() {
    manualPose = { ...service.pose };
    track = [manualPose];
    velocity = service.speed;
    steer = manualPose.steering || 0;
    gear = turn = 0;
    control = "manual";
    setLabel(velocity ? "Applying brake" : "Parking brake set");
  }
  function takeover() {
    if (!service.occupied) return false;
    if (control === "manual" || control === "handoff") return true;
    if (control === "returning") {
      remember = pending || remember;
      if (returnIndex !== null) track = track.slice(0, returnIndex + 1);
      if (track.at(-1) !== manualPose) track.push(manualPose);
      control = "manual";
      pending = null;
      exitRequest = false;
      gear = turn = 0;
      steer = manualPose.steering || 0;
      setLabel(velocity ? "Applying brake" : "Parking brake set");
      return true;
    }
    remember =
      pending ||
      (service.target !== null
        ? { stop: service.target, floor: service.destination }
        : null);
    pending = null;
    exitRequest = false;
    if (!openRoad()) {
      control = "handoff";
      setLabel("Drive requested · transfer interlocked", true);
      return true;
    }
    startManual();
    return true;
  }
  function restore() {
    pending = null;
    manualPose = null;
    control = "auto";
    gear = turn = velocity = 0;
    returnIndex = null;
    track = [];
    setLabel("");
  }
  function automatic(goal) {
    if (!service.occupied) return false;
    if (goal && goal.floor !== null && !grants.includes(goal.floor)) {
      setLabel("Floor locked on this pass");
      return false;
    }
    if (control === "manual" || control === "returning") {
      // On its way back to the lane, the car keeps the place chosen last.
      pending = goal || (control === "returning" && pending) || remember;
      if (control === "manual") returnIndex = null;
      gear = turn = 0;
      control = "returning";
      setLabel("Returning to the automatic lane");
      return true;
    }
    if (control === "handoff" && !goal) goal = remember;
    control = "auto";
    setLabel("");
    if (!goal) return true;
    if (terminal()) return service.sendTo(goal);
    if (openRoad() && service.reroute(goal)) {
      pending = null;
      return true;
    }
    pending = goal;
    setLabel("Destination queued · completing transfer");
    return true;
  }
  function requestExit() {
    if (!service.occupied) return false;
    exitRequest = true;
    if (manualPose || (openRoad() && !terminal())) {
      const point = pose(),
        next = carts.pickupFor({ ...point, y: 0 }, []);
      return automatic({ stop: next.stop, floor: null });
    }
    pending = null;
    control = "auto";
    setLabel(
      terminal() ? "Exit on the curb side" : "Exit requested at the landing",
    );
    return true;
  }
  function moveManually(dt, boxes) {
    // The faster the cart, the less lock it is given: a full turn at road
    // speed would tip a real one.
    const lock = Math.min(
        CART_DRIVE.fullLock,
        Math.atan(
          (SHUTTLE_SIZE.wheelbase * CART_DRIVE.lateral) /
            Math.max(velocity ** 2, 1e-6),
        ),
      ),
      driveSpeed = CART_DRIVE.ranges[range - 1].speed;
    steer += clamp(turn * lock - steer, -1.16 * dt, 1.16 * dt);
    const clear = (p) =>
      carts.cartOnRoad(p) && !boxes.some((b) => shuttleOverlaps(p, b, 0.14));
    let target = gear > 0 ? driveSpeed : gear < 0 ? -reverseSpeed : 0;
    if (gear && (!velocity || Math.sign(velocity) === gear)) {
      const lookAhead = velocity ** 2 / (2 * brake) + 0.45;
      for (let ahead = 0.16; ahead < lookAhead; ahead += 0.16) {
        if (clear(followSteering(manualPose, steer, ahead * gear))) continue;
        target =
          gear *
          Math.min(
            Math.abs(target),
            Math.sqrt(2 * brake * Math.max(0, ahead - 0.25)),
          );
        if (!target) gear = 0;
        setLabel("Brake applied · path obstructed");
        break;
      }
    }
    velocity += clamp(
      target - velocity,
      -(velocity > target && velocity > 0 ? brake : CART_PICKUP.byHand) * dt,
      (target > velocity && velocity < 0 ? brake : CART_PICKUP.byHand) * dt,
    );
    if (Math.abs(velocity) < 0.001) {
      velocity = 0;
      if (caution === "Applying brake") setLabel("Parking brake set");
      if (manualPose.steering !== steer)
        manualPose = { ...manualPose, steering: steer };
      return;
    }
    const step = velocity * dt;
    const next = followSteering(manualPose, steer, step);
    if (!clear(next)) {
      velocity = gear = 0;
      setLabel("Brake applied · path obstructed");
      return;
    }
    manualPose = next;
    wheel += step;
    if (Math.abs(target) === (gear > 0 ? driveSpeed : reverseSpeed))
      setLabel("");
    if (gap(track.at(-1), next) > 0.09) track.push(next);
  }
  function returnToLane(dt, boxes) {
    if (returnIndex === null) {
      if (velocity) {
        moveManually(dt, boxes);
        return;
      }
      if (
        pending &&
        gap(manualPose, service.pose) > 0.001 &&
        service.reroute(pending, manualPose, 0)
      ) {
        restore();
        return;
      }
      returnIndex = track.length - 1;
      setLabel("Returning to the automatic lane");
    }
    const to = track[returnIndex],
      remaining = gap(manualPose, to);
    if (remaining < 0.001) {
      if (returnIndex === 0) {
        if (
          !pending ||
          (terminal() ? service.sendTo(pending) : service.reroute(pending))
        ) {
          restore();
          return;
        }
        control = "manual";
        pending = null;
        setLabel("Steer into a traffic lane to resume automatic service");
        return;
      }
      returnIndex--;
      return;
    }
    const t = Math.min(1, (dt * 1.6) / remaining);
    const next = {
      x: manualPose.x + (to.x - manualPose.x) * t,
      y: 0,
      z: manualPose.z + (to.z - manualPose.z) * t,
      heading: turnToward(manualPose.heading, to.heading, t),
      steering: to.steering || 0,
    };
    if (
      carts.cartOnRoad(next) &&
      !boxes.some((b) => shuttleOverlaps(next, b, 0.09))
    ) {
      const x = next.x - manualPose.x,
        z = next.z - manualPose.z;
      const signed =
        -Math.sign(x * Math.sin(next.heading) + z * Math.cos(next.heading)) *
        remaining *
        t;
      velocity = signed / dt;
      wheel += signed;
      manualPose = next;
      setLabel("Returning to the automatic lane");
    } else {
      velocity = 0;
      setLabel("Waiting for a clear path to the automatic lane", true);
    }
  }
  return {
    get pose() {
      return pose();
    },
    get phase() {
      return manualPose ? control : service.phase;
    },
    get control() {
      return control;
    },
    // The visitor has the wheel, or has asked for it and gets it as soon as
    // the car is out of the lift.
    get byHand() {
      return control === "manual" || control === "handoff";
    },
    // Where the car goes, or will go once the wheel is given back.
    get goal() {
      if (pending) return pending;
      if (byHandOrBack()) return remember;
      return service.target === null
        ? null
        : { stop: service.target, floor: service.destination };
    },
    // Why the car is not on its way, in words, when something holds it.
    get held() {
      return held ? caution : "";
    },
    get gear() {
      return gear;
    },
    // The speed range in use, 1 to 3, and the cart's speed in m/s.
    get range() {
      return range;
    },
    get speed() {
      return Math.abs(manualPose ? velocity : service.speed);
    },
    get turn() {
      return turn;
    },
    get floor() {
      return manualPose ? null : service.floor;
    },
    get stop() {
      return manualPose ? null : service.stop;
    },
    get occupied() {
      return service.occupied;
    },
    get arrived() {
      return control === "auto" && service.arrived && !pending;
    },
    get wheel() {
      return service.wheel + wheel;
    },
    get exitRequested() {
      return exitRequest;
    },
    get route() {
      return manualPose ? [] : service.route;
    },
    get target() {
      return manualPose ? null : service.target;
    },
    get destination() {
      return this.goal?.floor ?? null;
    },
    get status() {
      return (
        caution ||
        (manualPose
          ? gear > 0
            ? "Driving forward"
            : gear < 0
              ? "Reversing"
              : "Parking brake set"
          : service.status)
      );
    },
    call: (goal) => service.call(goal),
    board() {
      const ok = service.board();
      if (ok) exitRequest = false;
      return ok;
    },
    takeover,
    automatic,
    requestExit,
    canLeaveRoad() {
      return (
        service.occupied &&
        (control === "manual"
          ? Math.abs(velocity) < 0.04
          : control === "auto" && openRoad() && service.speed < 0.04)
      );
    },
    leaveAtRoad() {
      if (!this.canLeaveRoad()) return false;
      service.parkRoad(pose());
      manualPose = null;
      control = "auto";
      pending = null;
      track = [];
      gear = turn = velocity = 0;
      return this.exit();
    },
    select(id) {
      if (id !== 0 && !site.floor(id)) return false;
      return this.go({
        stop: id ? site.floor(id).division : 0,
        floor: id || null,
      });
    },
    // To a stop, and to one of its floors when `floor` names it.
    go(goal) {
      exitRequest = false;
      return automatic(goal);
    },
    pedal(direction) {
      if (control !== "manual") return false;
      gear = clamp(direction, -1, 1);
      setLabel(gear ? "" : "Applying brake");
      return true;
    },
    // Choose a speed range by number. It can be changed on the move; the
    // cart then gathers or sheds speed to suit.
    setRange(number) {
      if (control !== "manual" || !CART_DRIVE.ranges[number - 1]) return false;
      range = number;
      return true;
    },
    steering(direction) {
      if (control !== "manual") return false;
      turn = clamp(direction, -1, 1);
      return true;
    },
    exit() {
      if (manualPose || control === "handoff") return false;
      const ok = service.exit();
      if (ok) {
        pending = null;
        exitRequest = false;
        setLabel("");
      }
      return ok;
    },
    step(dt, boxes) {
      if (control === "manual") {
        moveManually(dt, boxes);
        return;
      }
      if (control === "returning") {
        returnToLane(dt, boxes);
        return;
      }
      service.step(dt, boxes);
      if (control === "handoff") {
        if (openRoad()) startManual();
        else if (terminal() && service.floor) {
          setLabel("Drive requested · returning to grade", true);
          service.sendTo({ stop: service.stop, floor: null });
        }
      } else if (pending && terminal()) {
        const dest = pending;
        pending = null;
        setLabel("");
        service.sendTo(dest);
      }
    },
  };
}
