// Riding in another visitor's car. A driver offers a seat; the guest who
// takes it walks with the driver until the driver is in the car, then sits
// beside them and goes where the car goes, on the campus and along the road
// to another campus, where they arrive in the same car. A driver's car
// waits at the departure gate for an offered seat to be answered.
import * as T from "three";
import { PRESENCE, TOGETHER } from "../shared/presence.js";
import { regionalRoute } from "../shared/region-road.js";
import { siteOf } from "../shared/site.js";
import { regionalScene } from "./regional-scene.js";

// Beside the car, on its left, then its right, then behind it.
function besideCar(car) {
  const c = Math.cos(car.heading),
    s = Math.sin(car.heading);
  return [
    [-1.4, 0.2],
    [1.4, 0.2],
    [0, 2.6],
  ].map(([lx, lz]) => ({
    x: car.x + lx * c + lz * s,
    y: car.y || 0,
    z: car.z - lx * s + lz * c,
  }));
}

// `others` is the map of visitors near this one, by name, each with its
// latest report and where it is shown.
export function createRide({ scene, site, range, post, hooks, others }) {
  const seat = new T.Vector3(),
    // Seats this visitor has offered and not had answered: who, and when.
    offers = new Map(),
    clock = () => performance.now() / 1000;
  let guestOf = null,
    facing = false,
    // Whether the guest has sat down in the host's car yet.
    aboard = false,
    // Until when an arriving guest waits for their driver to be seen.
    rejoinUntil = 0,
    road = null,
    lastTrip = null;

  function getOut() {
    if (!guestOf) return;
    const host = guestOf,
      car = others.get(host)?.shown.car;
    guestOf = null;
    facing = false;
    aboard = false;
    road?.dispose();
    road = null;
    post("presence/say", { to: host, kind: "ride-leave" }).catch(() => {});
    hooks.seated(false, car ? besideCar(car) : []);
  }
  // The guest sits in the host's car: their place follows the car.
  function hold(p) {
    const host = guestOf && others.get(guestOf);
    if (!host?.shown.car) return false;
    aboard = true;
    const { car } = host.shown,
      [sx, sz] = TOGETHER.seat.guest,
      c = Math.cos(car.heading),
      s = Math.sin(car.heading);
    seat.set(
      car.x + sx * c + sz * s,
      (car.y || 0) + TOGETHER.seat.lift,
      car.z - sx * s + sz * c,
    );
    // Taking the seat, the guest faces the way the car does, and their
    // view turns as the car turns, as a passenger's does.
    if (facing === false) {
      p.yaw = car.heading;
      p.pitch = -0.12;
    } else
      p.yaw += Math.atan2(
        Math.sin(car.heading - facing),
        Math.cos(car.heading - facing),
      );
    facing = car.heading;
    Object.assign(p, {
      x: seat.x,
      y: seat.y,
      z: seat.z,
      seated: true,
      walkSpeed: 0,
      vx: 0,
      vz: 0,
      eyeHeight: 1.01,
    });
    return true;
  }
  // Every frame: the host's road drawn as they travel it, and what happens
  // when the host is no longer near.
  function step() {
    const host = guestOf && others.get(guestOf);
    const trip = host?.report.trip;
    if (trip && !road) {
      const route = regionalRoute(site.slug, trip.destination);
      if (route)
        road = regionalScene(
          scene,
          route,
          site,
          siteOf(trip.destination),
          range,
        );
    }
    if (trip) {
      road?.update(trip.distance);
      lastTrip = trip;
    }
    if (guestOf && !host && clock() < rejoinUntil) return;
    if (rejoinUntil && host) {
      rejoinUntil = 0;
      post("presence/say", { to: guestOf, kind: "ride-accept" }).catch(
        () => {},
      );
    }
    if (guestOf && !host && lastTrip) {
      // The driver left the road: at its end they arrived, and the guest
      // arrives with them; further back they have gone.
      const { destination, distance, total } = lastTrip,
        driver = guestOf;
      lastTrip = null;
      road?.dispose();
      road = null;
      if (distance >= total - TOGETHER.arriveWithin)
        hooks.arrive(destination, driver);
      else {
        getOut();
        hooks.say(`${driver} left the road. You are back at the gate.`);
      }
    } else if (guestOf && !host) getOut();
    if (host && !host.report.driving && aboard) getOut();
  }
  return {
    hold,
    step,
    getOut,
    // Taking a seat offered by `who`.
    take(who) {
      guestOf = who;
      hooks.seated(true);
    },
    // Arriving at a campus as another visitor's passenger: take the seat in
    // their car again, and tell them once they are seen.
    rejoin(host) {
      guestOf = host;
      aboard = false;
      rejoinUntil = clock() + PRESENCE.staleSeconds;
    },
    offered: (to) => offers.set(to, clock()),
    answered: (from) => offers.delete(from),
    // The visitor a driver is still waiting for, offered a seat and near,
    // until they answer or the wait runs out.
    waitingFor() {
      for (const [name, at] of offers)
        if (!others.has(name) || clock() - at > TOGETHER.offerWait)
          offers.delete(name);
      return offers.keys().next().value ?? null;
    },
    get guestOf() {
      return guestOf;
    },
    // Walking with a driver who is not in the car yet.
    get waiting() {
      return Boolean(guestOf && !aboard);
    },
    state: () => ({
      guestOf,
      aboard,
      offers: [...offers.keys()],
      road: Boolean(road),
    }),
    dispose: () => road?.dispose(),
  };
}
