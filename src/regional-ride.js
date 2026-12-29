import { regionalDesign } from "../core/park-region.js";
import { clamp } from "../core/math.js";
import { regionalRoute, regionalPose } from "../shared/region-road.js";
import { roadPace, roadLimit } from "../shared/road-pace.js";
import { shuttleOverlaps } from "../shared/shuttle.js";
import { siteOf } from "../shared/site.js";
import { mapName } from "./map-names.js";
import { regionalScene } from "./regional-scene.js";

const PACE = regionalDesign.pace,
  PACE_KEY = "park.roadPace";
// The visitor's chosen pace, kept in the browser between visits.
function storedPace() {
  try {
    const kept = localStorage.getItem(PACE_KEY),
      pace = kept === "quick" ? kept : Number(kept);
    return PACE.choices.includes(pace) ? pace : PACE.start;
  } catch {
    return PACE.start;
  }
}

export function createRegionalRide(scene, site, shuttle, hooks) {
  let trip = null,
    pace = storedPace();
  const lapse = () => {
    const times = trip ? roadPace(trip.route.length, pace).lapse : 1;
    return times > 1.01 ? ` · ${Math.round(times)}× time` : "";
  };
  const sourcePoint = (p) => ({
    ...p,
    x: p.x - site.origin.x,
    z: p.z - site.origin.z,
  });
  function status() {
    if (!trip) return "";
    const { destination, phase, paused, speed, blocked, retry } = trip;
    if (phase === "pickup") return "Board the cart when it reaches the pickup.";
    if (phase === "to-gate" && trip.waitingFor)
      return `Waiting at the gate for ${trip.waitingFor} to take the seat you offered.`;
    if (phase === "to-gate")
      return trip.leaving
        ? "At the gate. The guard is checking your pass out."
        : "Driving to the gate.";
    if (phase === "arrival")
      return retry
        ? "At the destination gate. Select the destination again to retry entry."
        : "At the destination gate. Checking your session.";
    if (paused)
      return speed > 0.03
        ? "Braking on the regional road."
        : "Journey paused. Select Resume trip to continue.";
    if (trip.checking && !trip.admitted)
      return "At the gate. The guard is checking your pass.";
    if (blocked) return "Waiting for a clear road.";
    return "To " + destination.name + lapse();
  }
  function finish() {
    if (!trip) return;
    trip?.scenery?.dispose();
    trip?.preview?.dispose();
    hooks.gate(false);
    trip = null;
    shuttle.regionalControl(null);
  }
  function cancel() {
    if (!trip) return;
    if (trip.phase === "arrival") return;
    if (trip.phase === "road") {
      trip.paused = true;
      shuttle.regionalControl(control);
      return;
    }
    finish();
  }
  // The button in the bar pauses the trip and then, relabelled, resumes it.
  function exit() {
    if (trip?.phase === "arrival" && trip.retry) return arrive();
    if (trip?.phase !== "road") return cancel();
    trip.paused = !trip.paused;
    shuttle.regionalControl(control);
  }
  const control = {
    status,
    // The road for the map on the car's screen: how far along it is the car.
    journey: () => ({
      points: trip.route.points,
      done: trip.route.distances.filter((d) => d <= trip.distance).length,
      at: regionalPose(trip.route, trip.distance),
      from: mapName(site),
      to: mapName(trip.destination),
      slug: trip.destination.slug,
      left: Math.max(0, trip.route.length - trip.distance),
      length: trip.route.length,
    }),
    // Until it is out on the road, a trip can be given up for another place.
    abandon() {
      if (trip?.phase === "pickup" || trip?.phase === "to-gate") finish();
    },
    pace: () => pace,
    paces: PACE.choices,
    setPace(next) {
      if (!PACE.choices.includes(next)) return;
      pace = next;
      try {
        localStorage.setItem(PACE_KEY, String(next));
      } catch {
        // A browser that keeps nothing still drives at the chosen pace.
      }
    },
    exit,
  };
  function gate() {
    trip.phase = "to-gate";
    if (!shuttle.goToGate()) {
      finish();
      return "The cart cannot reach the departure gate right now.";
    }
    shuttle.regionalControl(control);
  }
  function start(slug, floorCode) {
    if (trip && trip.destination.slug !== slug) control.abandon();
    if (trip) {
      if (trip.destination.slug === slug) {
        if (trip.phase === "road" && trip.paused) {
          trip.paused = false;
          shuttle.regionalControl(control);
          return;
        }
        if (trip.phase === "arrival" && trip.retry) {
          arrive();
          return;
        }
      }
      return trip.destination.slug === slug
        ? "The car is already on its way there."
        : `The car is on the road to ${mapName(trip.destination)}. Choose the next campus when it arrives.`;
    }
    const route = regionalRoute(site.slug, slug);
    if (!route) return "There is no road to the chosen campus.";
    const destination = siteOf(slug);
    if (floorCode && !destination.floors.some((f) => f.code === floorCode))
      return "That floor is unavailable at the destination.";
    trip = {
      route,
      destination,
      floorCode,
      phase: "pickup",
      distance: 0,
      speed: 0,
    };
    if (shuttle.riding) return gate();
    const nearGate =
      Math.hypot(hooks.player.x - site.gate.x, hooks.player.z - site.gate.z) <
      regionalDesign.gateApproach;
    if (nearGate ? shuttle.callAtGate() : shuttle.call()) return;
    finish();
    return "The cart is unavailable at this pickup.";
  }
  function arrive() {
    const current = trip;
    current.phase = "arrival";
    current.retry = false;
    hooks.arrive(current.destination, current.floorCode).catch(() => {
      if (trip === current) {
        current.retry = true;
        shuttle.regionalControl(control);
      }
    });
    shuttle.regionalControl(control);
  }

  return {
    start,
    cancel,
    get onRoad() {
      return trip && (trip.phase === "road" || trip.phase === "arrival");
    },
    state() {
      return (
        trip && {
          destination: trip.destination.slug,
          phase: trip.phase,
          status: status(),
          distance: trip.distance,
          total: trip.route.length,
          speed: trip.speed,
          paused: Boolean(trip.paused),
          checking: Boolean(trip.checking && !trip.admitted),
          leaving: +(trip.leaving ?? 0).toFixed(2),
          admitted: Boolean(trip.admitted),
          // Where the car stood at the boom and for how long, in seconds.
          gateStop: trip.checking
            ? { distance: trip.stopAt, held: +(trip.checked ?? 0).toFixed(2) }
            : null,
          retry: Boolean(trip.retry),
        }
      );
    },
    step(dt, time) {
      if (!trip) return;
      if (trip.phase === "pickup" && shuttle.riding) {
        const message = gate();
        if (message) hooks.error(message);
      }
      // Leaving, the car waits at the gate berth for a visitor offered the
      // other seat to take it, then while the gate guard checks the pass, as
      // he does for a car coming in.
      if (
        trip?.phase === "to-gate" &&
        shuttle.onGateBerth() &&
        shuttle.riding &&
        ((trip.waitingFor = hooks.passenger?.() ?? null) ||
          (trip.leaving = (trip.leaving ?? 0) + dt) < regionalDesign.gateCheck)
      )
        return;
      if (
        trip?.phase === "to-gate" &&
        shuttle.onGateBerth() &&
        shuttle.riding
      ) {
        hooks.checkedOut?.(site);
        const { route, destination } = trip;
        trip.scenery = regionalScene(
          scene,
          route,
          site,
          destination,
          hooks.range,
        );
        trip.scenery.update(0);
        trip.phase = "road";
        hooks.gate(true);
        hooks.depart();
        shuttle.regionalControl(control);
      }
      if (trip?.phase !== "road") return;
      const { route, destination, distance } = trip;
      const remaining = route.length - distance;
      const prepare = hooks.range * 1.4;
      if (!trip.preview && remaining < prepare)
        trip.preview = hooks.preview(destination);
      const next = sourcePoint(
        regionalPose(route, distance + Math.max(0.18, trip.speed * dt)),
      );
      trip.preview?.step(dt, time, next);
      const occupied = hooks
        .obstacles(next, trip.preview)
        .some((box) => shuttleOverlaps(next, box, 0.045));
      trip.blocked = occupied;
      // The destination's boom stays down until its guard has checked the pass
      // of the stopped car; then it rises and the car drives in.
      const boom = !trip.admitted && trip.preview?.barrier();
      if (boom && shuttleOverlaps(next, boom, 0.045)) {
        trip.checking = true;
        trip.stopAt ??= +trip.distance.toFixed(2);
      }
      // The check runs while the car stands at the boom.
      if (trip.checking && !trip.admitted && trip.speed < 0.05) {
        trip.checked = (trip.checked ?? 0) + dt;
        if (trip.checked >= regionalDesign.gateCheck) {
          trip.admitted = true;
          trip.preview.raise();
          hooks.checked(destination);
        }
      }
      const speeds = roadPace(route.length, pace);
      // Stopped at the lowered boom, the car holds still until the guard has
      // checked the pass, however fast it arrived.
      const held = occupied || (trip.checking && !trip.admitted);
      const allowed =
        trip.paused || held ? 0 : roadLimit(speeds, distance, remaining);
      trip.speed += clamp(
        allowed - trip.speed,
        -speeds.brake * dt,
        speeds.rise * dt,
      );
      if (!held)
        trip.distance = Math.min(route.length, distance + trip.speed * dt);
      if (!trip.paused && !occupied && remaining < 0.025)
        trip.distance = route.length;
      shuttle.moveRegional(sourcePoint(regionalPose(route, trip.distance)), dt);
      hooks.gate(distance < regionalDesign.gateApproach * 3);
      trip.scenery.update(trip.distance);
      if (trip.distance === route.length) arrive();
    },
    dispose: finish,
  };
}
