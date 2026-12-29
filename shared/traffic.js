// Delivery trucks on the works roads. Metres; Y up, north = -Z.
//
// Traffic keeps left, as it does in Bangladesh and as the campus carts already
// do. The trucks circle the perimeter road clockwise, so every corner is a
// wide right turn a rigid truck can actually make, and a truck always travels
// the same way as the cart lane beside it. Earlier the trucks kept right and
// turned on the spot at each road end: they met carts nose to nose, swung
// their tails across the lane, and neither vehicle had anywhere to go.
import { boxesMeet } from "../core/boxes.js";
import { shuttleOverlaps, vehicleEnvelope } from "./shuttle.js";

export const TRUCK = Object.freeze({
  width: 2.84, // over mirrors and wheel hubs, plus a small service margin
  height: 3.04,
  length: 5.92,
  cruise: 4.3,
  acceleration: 1.1,
  brake: 2.0, // service braking
  emergency: 5.5,
  gap: 1.6, // clear distance kept from whatever is ahead
  creep: 0.6, // reversing speed when giving a cart room
  headway: 1.6, // seconds of travel reserved ahead, so a cart at speed can still stop short
  clearance: 0.06, // lateral margin; less than the 0.215 m to a berthed cart
  lane: 1.38, // lane centre, from the road centreline
  turn: 6, // corner radius at the lane centre
  count: 3,
});

// Clockwise circuit: east along the north road, south down the east road,
// west along the south road, north up the west road.
export function createDeliveryLoop(roads) {
  // The outermost roads of the site.
  const WEST = roads.junctions[0],
    EAST = roads.junctions.at(-1),
    NORTH = roads.eastWest[0],
    SOUTH = roads.eastWest.at(-1);
  const o = TRUCK.lane,
    r = TRUCK.turn,
    q = Math.PI / 2;
  const x0 = WEST - o + r,
    x1 = EAST + o - r,
    z0 = NORTH - o + r,
    z1 = SOUTH + o - r;
  const parts = [
    [x1 - x0, (d) => ({ x: x0 + d, z: NORTH - o, heading: -q })],
    [
      q * r,
      (d, a = d / r) => ({
        x: x1 + r * Math.sin(a),
        z: z0 - r * Math.cos(a),
        heading: -q - a,
      }),
    ],
    [z1 - z0, (d) => ({ x: EAST + o, z: z0 + d, heading: Math.PI })],
    [
      q * r,
      (d, a = d / r) => ({
        x: x1 + r * Math.cos(a),
        z: z1 + r * Math.sin(a),
        heading: Math.PI - a,
      }),
    ],
    [x1 - x0, (d) => ({ x: x1 - d, z: SOUTH + o, heading: q })],
    [
      q * r,
      (d, a = d / r) => ({
        x: x0 - r * Math.sin(a),
        z: z1 + r * Math.cos(a),
        heading: q - a,
      }),
    ],
    [z1 - z0, (d) => ({ x: WEST - o, z: z1 - d, heading: 0 })],
    [
      q * r,
      (d, a = d / r) => ({
        x: x0 - r * Math.cos(a),
        z: z0 - r * Math.sin(a),
        heading: -a,
      }),
    ],
  ];
  const length = parts.reduce((sum, [span]) => sum + span, 0);
  return Object.freeze({
    length,
    pose(travelled) {
      let d = ((travelled % length) + length) % length;
      for (const [span, at] of parts) {
        if (d < span) return at(d);
        d -= span;
      }
      return parts[0][1](0);
    },
  });
}

export const truckEnvelope = (pose) =>
  vehicleEnvelope(pose, TRUCK.width, TRUCK.height, TRUCK.length);

// The front metre of the truck. A person stops a truck by being in front of
// it, not by standing beside it: someone who walks up to the side of a passing
// truck waits for it to go by, and the truck keeps going.
const NOSE = 1;
function truckNose(pose) {
  const reach = (TRUCK.length - NOSE) / 2;
  return vehicleEnvelope(
    {
      ...pose,
      x: pose.x - Math.sin(pose.heading) * reach,
      z: pose.z - Math.cos(pose.heading) * reach,
    },
    TRUCK.width,
    TRUCK.height,
    NOSE,
  );
}

// One truck's progress round the circuit. `occupied(envelope)` reports whether
// a person or vehicle stands in that space; `cartIn(envelope)` whether a cart does.
export function truckDrive(loop, start = 0) {
  let travelled = start,
    speed = TRUCK.cruise,
    hardStops = 0;
  const at = (ahead) => {
    const pose = loop.pose(travelled + ahead);
    return { ...truckEnvelope(pose), nose: truckNose(pose) };
  };
  return {
    get travelled() {
      return travelled;
    },
    get speed() {
      return speed;
    },
    get hardStops() {
      return hardStops;
    },
    get pose() {
      return loop.pose(travelled);
    },
    get envelope() {
      return at(0);
    },
    // The road a moving truck needs in order to stop. A stopped truck claims
    // nothing beyond its own body, so nobody waits on a vehicle that is
    // itself waiting.
    claims() {
      const reach = speed * TRUCK.headway + speed ** 2 / (2 * TRUCK.brake),
        list = [];
      if (reach < 0.05) return list;
      for (
        let ahead = Math.min(reach, 1.5);
        ;
        ahead = Math.min(reach, ahead + 1.5)
      ) {
        list.push(at(ahead));
        if (ahead >= reach) return list;
      }
    },
    step(dt, occupied, cartIn = () => false) {
      if (!occupied) {
        // nothing within range: no need to sample the road ahead
        speed = Math.min(TRUCK.cruise, speed + TRUCK.acceleration * dt);
        travelled += speed * dt;
        return speed * dt;
      }
      // Look as far ahead as it takes to stop with the gap intact, then follow
      // a braking curve down to a stand.
      const plan = TRUCK.brake * 0.8,
        reach = speed ** 2 / (2 * plan) + TRUCK.gap + 0.75;
      let clear = Infinity;
      for (let ahead = 0.25; ahead <= reach; ahead += 0.25)
        if (occupied(at(ahead))) {
          clear = ahead;
          break;
        }
      // The obstacle lies somewhere in the last sampling step, so plan from its near end.
      const free = clear - 0.25;
      const limit =
        clear === Infinity
          ? TRUCK.cruise
          : Math.min(
              TRUCK.cruise,
              Math.sqrt(2 * plan * Math.max(0, free - TRUCK.gap)),
            );
      // Service braking unless that would no longer stop short of the obstacle.
      const needed = speed ** 2 / (2 * Math.max(0.01, free - 0.4));
      const hardest = needed > TRUCK.brake ? TRUCK.emergency : TRUCK.brake;
      speed = Math.max(
        0,
        speed +
          Math.max(
            -hardest * dt,
            Math.min(TRUCK.acceleration * dt, limit - speed),
          ),
      );
      const moved = speed * dt;
      if (!moved) {
        // Stopped closer to a cart than the gap, as after an emergency stop
        // at a junction: ease back so the cart has room to finish its turn.
        const back = -TRUCK.creep * dt;
        if (
          clear < TRUCK.gap * 0.75 &&
          cartIn(at(clear)) &&
          !occupied(at(-TRUCK.length / 2))
        ) {
          travelled += back;
          return back;
        }
        return 0;
      }
      // Last resort if something appears inside the braking distance.
      if (occupied(at(moved))) {
        speed = 0;
        hardStops++;
        return 0;
      }
      travelled += moved;
      return moved;
    },
  };
}

// The trucks start a third of a lap apart.
export const truckFleet = (loop, offset = 0) =>
  Array.from({ length: TRUCK.count }, (_, i) =>
    truckDrive(loop, offset + 60 + (i * loop.length) / TRUCK.count),
  );

// Advance every truck one tick. `person` is a collision box or null; `cart` is
// a cart pose ({ x, y, z, heading }) or null. Trucks also follow one another.
export function trafficStep(drives, dt, person, cart) {
  const bodies = drives.map((drive) => drive.envelope);
  for (const [i, drive] of drives.entries()) {
    // Only what is close enough to matter is tested against the path ahead.
    const { x, z } = drive.pose,
      near = (o) => o && Math.abs(o.x - x) < 30 && Math.abs(o.z - z) < 30;
    const walker =
      person &&
      near({ x: (person.x0 + person.x1) / 2, z: (person.z0 + person.z1) / 2 })
        ? person
        : null;
    const vehicle = near(cart) ? cart : null;
    const others = bodies.filter((body, j) => j !== i && near(body.footprint));
    const cartIn = (envelope) =>
      Boolean(vehicle && shuttleOverlaps(vehicle, envelope, TRUCK.clearance));
    const occupied = (envelope) =>
      Boolean(walker && boxesMeet(envelope.nose ?? envelope, walker)) ||
      cartIn(envelope) ||
      others.some((body) => boxesMeet(envelope, body));
    drive.step(
      dt,
      walker || vehicle || others.length ? occupied : null,
      cartIn,
    );
    bodies[i] = drive.envelope;
  }
}

// What other road users must avoid: the truck's body, and the road it claims.
export const truckObstacle = (drive) => ({
  ...drive.envelope,
  claims: drive.claims(),
});
