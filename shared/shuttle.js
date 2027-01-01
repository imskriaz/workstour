import { cartBay } from "./cart-bay.js";
import { aabb } from "../core/boxes.js";
import { angleDelta, clamp, mix } from "../core/math.js";
import { CART_PACE, CART_PICKUP } from "../core/movement.js";
import { SHELL, STOREY_HEIGHT as H } from "../core/world.js";

// Vehicle sizes, speeds and geometry helpers are the same on every site. The
// road network is not: createRoads builds one from a campus's own layout.

const headings = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const maxSpeed = CART_PACE.road;
const acceleration = CART_PICKUP.own;
export const SHUTTLE_BRAKE = 2.7;
export const SHUTTLE_SIZE = Object.freeze({
  width: 1.23,
  length: 3.43,
  height: 1.83,
  wheelbase: 2.37,
  tireRadius: 0.229,
});

const point = (x, z, dx, dz) => ({
  x,
  z,
  dx,
  dz,
  heading: Math.atan2(-dx, -dz),
});
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

// One site's roads: its berths, the lanes between them, and the routes and
// dispatch that run on them. `campus` supplies the road grid, `buildings`
// their positions in the same coordinates, `gate` the public entrance, and
// `locate(x, z)` the building a point is inside, if any. A stop is known by
// its building's id; the gate's stop is 0.
export function createRoads(campus, buildings, gate, locate = () => null) {
  const junctionX = campus.roads.junctions,
    roadZ = campus.roads.eastWest,
    reach = campus.roads.reach;
  // The gate's berth is on the road nearest the gate.
  const gateRoad = roadZ.reduce((a, b) =>
    Math.abs(b - gate.z) < Math.abs(a - gate.z) ? b : a,
  );
  function stop(d, bayX, road, direction) {
    return Object.freeze({
      ...d,
      x: bayX - 1.75,
      z: road - direction * 5.24,
      curbX: bayX + direction * 0.22,
      curbZ: road - direction * 5.13,
      bayX,
      bayZ: d.id ? d.z + cartBay.roadBayZ : road - direction * 3.68,
      heading: (-direction * Math.PI) / 2,
      road,
      direction,
    });
  }

  const SHUTTLE_STOPS = Object.freeze([
    stop(
      {
        id: 0,
        code: "Gate",
        name: "South gate",
        short: "South gate",
        bn: "দক্ষিণ ফটক",
        color: "#dda962",
      },
      gate.x + 8.2,
      gateRoad,
      gate.z > gateRoad ? -1 : 1,
    ),
    ...buildings.map((d) =>
      stop(d, d.x + (d.berth ?? 6.3), d.z + SHELL.road, 1),
    ),
  ]);

  const network = [];
  function node(position) {
    const n = { ...position, edges: [] };
    network.push(n);
    return n;
  }

  function measure(a, b, curved) {
    const length = distance(a, b);
    const px = b.x - a.x,
      pz = b.z - a.z;
    const tangent = curved ? 0.54 : 1 / 3;
    const ax = a.x + (px * a.dx + pz * a.dz) * tangent * a.dx;
    const az = a.z + (px * a.dx + pz * a.dz) * tangent * a.dz;
    const bx = b.x - (px * b.dx + pz * b.dz) * tangent * b.dx;
    const bz = b.z - (px * b.dx + pz * b.dz) * tangent * b.dz;
    const samples = [a];
    const count = Math.ceil(length / 0.42);
    let weight = 0;
    for (let i = 1; i <= count; i++) {
      const t = i / count,
        s = 1 - t;
      const dx =
        s * s * (ax - a.x) + 2 * s * t * (bx - ax) + t * t * (b.x - bx);
      const dz =
        s * s * (az - a.z) + 2 * s * t * (bz - az) + t * t * (b.z - bz);
      const norm = Math.hypot(dx, dz);
      const next =
        i === count
          ? b
          : point(
              s ** 3 * a.x +
                3 * s * s * t * ax +
                3 * s * t * t * bx +
                t ** 3 * b.x,
              s ** 3 * a.z +
                3 * s * s * t * az +
                3 * s * t * t * bz +
                t ** 3 * b.z,
              dx / norm,
              dz / norm,
            );
      weight += distance(samples.at(-1), next);
      samples.push(next);
    }
    return { samples, weight };
  }
  function connect(a, b, curved = false) {
    // Every campus lays its lanes when the site is made, and most are never
    // driven: a lane is measured out the first time a trip considers it.
    let lane;
    const measured = () => (lane ??= measure(a, b, curved));
    a.edges.push({
      to: b,
      get samples() {
        return measured().samples;
      },
      get weight() {
        return measured().weight;
      },
    });
  }

  // Indexed by stop id. Building ids of a later campus do not start at 1, so
  // these lists have gaps; roadside pickups take the ids after the last stop.
  const berths = [],
    pickupPoints = [];
  for (const s of SHUTTLE_STOPS) {
    berths[s.id] = node(point(s.bayX, s.bayZ, s.direction, 0));
    pickupPoints[s.id] = s;
  }
  const pickupPoint = (id) => pickupPoints[id];
  function pickupFor(player, grants) {
    const d = locate(player.x, player.z);
    if (d && (player.y >= H / 2 || player.z <= d.z + 19.07)) {
      const floor =
        d.first + clamp(Math.round(player.y / H), 0, d.last - d.first);
      return {
        stop: d.id,
        floor: grants.includes(floor) ? floor : null,
      };
    }
    const near = pickupPoints.reduce((a, b) =>
      Math.hypot(player.x - a.curbX, player.z - a.curbZ) <=
      Math.hypot(player.x - b.curbX, player.z - b.curbZ)
        ? a
        : b,
    );
    return { stop: near.id, floor: null };
  }
  const grid = roadZ.map((z, rz) =>
    junctionX.map((x, rx) => {
      const adjacent = (r, c) =>
        r >= 0 && r < roadZ.length && c >= 0 && c < junctionX.length;
      const lanePoint = (dx, dz, along) => {
        const offset = dx
          ? 1.64
          : rx === 0 || rx === junctionX.length - 1
            ? 1.34
            : 1.85;
        return node(
          point(
            x + along * dx + offset * dz,
            z + along * dz - offset * dx,
            dx,
            dz,
          ),
        );
      };
      return headings.map(([dx, dz]) => ({
        entry: adjacent(rz - dz, rx - dx) ? lanePoint(dx, dz, -5.25) : null,
        exit: adjacent(rz + dz, rx + dx) ? lanePoint(dx, dz, 5.25) : null,
      }));
    }),
  );
  for (const [rz, row] of grid.entries()) {
    for (const [rx, approaches] of row.entries()) {
      for (const [i, { entry, exit }] of approaches.entries()) {
        if (entry) {
          for (const [j, direction] of approaches.entries()) {
            if (direction.exit && (i + 2) % 4 !== j)
              connect(entry, direction.exit, i !== j);
          }
        }
        if (!exit) continue;
        const [dx, dz] = headings[i];
        const end = grid[rz + dz][rx + dx][i].entry;
        // Unmarked curb pickups also connect to the directional road. Spacing keeps
        // the cart near the caller without stopping in the centre of an intersection.
        const span = distance(exit, end);
        for (let offset = 7; offset < span - 5; offset += 6) {
          const cx = exit.x + dx * offset,
            cz = exit.z + dz * offset;
          const nx = dz,
            nz = -dx,
            side = dx ? 1.63 : 1.07;
          const bay = point(cx + nx * side, cz + nz * side, dx, dz);
          if (
            SHUTTLE_STOPS.some(
              (s) => Math.hypot(bay.x - s.bayX, bay.z - s.bayZ) < 3.5,
            )
          )
            continue;
          const id = pickupPoints.length,
            curbX = bay.x + nx * 1.25,
            curbZ = bay.z + nz * 1.25;
          pickupPoints.push({
            id,
            code: "Road",
            short: "Roadside pickup",
            bayX: bay.x,
            bayZ: bay.z,
            curbX,
            curbZ,
            x: curbX,
            z: curbZ,
            heading: bay.heading,
          });
          const landing = node(bay);
          berths[id] = landing;
          connect(exit, landing);
          connect(landing, end);
        }
        let from = exit;
        const stops = SHUTTLE_STOPS.filter(
          (s) =>
            s.road === roadZ[rz] &&
            s.direction === dx &&
            (s.bayX - exit.x) * dx > 0 &&
            (end.x - s.bayX) * dx > 0,
        );
        stops.sort((a, b) => (a.bayX - b.bayX) * dx);
        for (const s of stops) {
          const inLane = node(point(s.bayX - 11 * dx, from.z, dx, 0));
          const outLane = node(point(s.bayX + 11 * dx, from.z, dx, 0));
          const beforeBay = node(point(s.bayX - 2.2 * dx, s.bayZ, dx, 0));
          const afterBay = node(point(s.bayX + 2.2 * dx, s.bayZ, dx, 0));
          connect(from, inLane);
          connect(inLane, outLane);
          connect(inLane, beforeBay);
          connect(beforeBay, berths[s.id]);
          connect(berths[s.id], afterBay);
          connect(afterBay, outLane);
          from = outLane;
        }
        connect(from, end);
      }
    }
  }

  function roadSurface(x, z) {
    return (
      (x >= -reach &&
        x <= reach &&
        roadZ.some((r) => Math.abs(z - r) <= 4.58)) ||
      (z >= roadZ[0] - 4.25 &&
        z <= roadZ.at(-1) + 4.25 &&
        junctionX.some((r) => Math.abs(x - r) <= 4.4))
    );
  }
  function cartOnRoad(p) {
    const c = Math.cos(p.heading),
      s = Math.sin(p.heading);
    return [-1, 1].every((i) =>
      [-1, 1].every((j) => {
        const x = i * SHUTTLE_SIZE.width * 0.5,
          z = j * SHUTTLE_SIZE.length * 0.5;
        return roadSurface(p.x + x * c + z * s, p.z - x * s + z * c);
      }),
    );
  }
  // Join a directional lane with a tangent curve from the actual driven position.
  // The temporary node only has outgoing edges and never changes the campus graph.
  function joinLane(pose) {
    const start = {
      ...point(
        pose.x,
        pose.z,
        -Math.sin(pose.heading),
        -Math.cos(pose.heading),
      ),
      edges: [],
    };
    const options = network
      .map((n) => ({
        n,
        gap: distance(start, n),
        ahead: (n.x - start.x) * start.dx + (n.z - start.z) * start.dz,
      }))
      .filter(
        (o) =>
          o.gap > 0.03 &&
          o.gap < 67 &&
          o.ahead > 0.42 &&
          start.dx * o.n.dx + start.dz * o.n.dz > -0.45,
      )
      .sort((a, b) => a.gap - b.gap);
    for (const { n } of options) {
      const fake = { ...start, edges: [] };
      connect(fake, n, true);
      const e = fake.edges[0];
      if (e.samples.some((s) => !cartOnRoad(s))) continue;
      if (
        e.samples.some(
          (p, i, a) =>
            i > 0 &&
            Math.abs(angleDelta(a[i - 1].heading, p.heading)) >
              Math.max(0.1, distance(a[i - 1], p) * 0.42),
        )
      )
        continue;
      start.edges.push(e);
      if (start.edges.length === 6) break;
    }
    return start;
  }
  function shuttleRoute(from, to) {
    const start = typeof from === "object" ? joinLane(from) : berths[from],
      end = berths[to];
    if (!start || !end) return null;
    const costs = new Map([[start, 0]]),
      previous = new Map(),
      open = new Set([start]);
    while (open.size) {
      let current;
      for (const n of open)
        if (!current || costs.get(n) < costs.get(current)) current = n;
      if (current === end) break;
      open.delete(current);
      for (const edge of current.edges) {
        const cost = costs.get(current) + edge.weight;
        if (cost >= (costs.get(edge.to) ?? Infinity)) continue;
        costs.set(edge.to, cost);
        previous.set(edge.to, { current, samples: edge.samples });
        open.add(edge.to);
      }
    }
    if (!costs.has(end)) return null;
    const sections = [];
    for (let n = end; n !== start; ) {
      const { current, samples } = previous.get(n);
      sections.push(samples.slice(1));
      n = current;
    }
    const samples = [start, ...sections.reverse().flat()].map(
      ({ x, z, heading }) => ({ x, z, heading }),
    );
    let length = 0;
    for (const [i, sample] of samples.entries()) {
      if (i) length += distance(samples[i - 1], sample);
      const a = samples[Math.max(0, i - 1)],
        b = samples[Math.min(samples.length - 1, i + 1)];
      const turn =
        angleDelta(a.heading, b.heading) / Math.max(0.01, distance(a, b));
      sample.distance = length;
      sample.steering = clamp(
        Math.atan(SHUTTLE_SIZE.wheelbase * turn),
        -0.59,
        0.59,
      );
      sample.speed = Math.min(
        maxSpeed,
        Math.sqrt(2.25 / Math.max(0.001, Math.abs(turn))),
      );
    }
    samples.at(-1).speed = 0;
    for (let i = samples.length - 2; i >= 0; i--) {
      const a = samples[i],
        b = samples[i + 1];
      a.speed = Math.min(
        a.speed,
        Math.sqrt(b.speed ** 2 + 2 * SHUTTLE_BRAKE * (b.distance - a.distance)),
      );
    }
    return { length, samples };
  }

  function shuttleDispatch() {
    let stop = 0,
      target = null,
      route = null,
      distance = 0,
      requested = null;
    let speed = 0,
      occupied = false,
      arrived = false,
      detached = false;
    let pose = shuttlePosition(shuttleRoute(0, 0), 0);
    function depart(next, from = detached ? pose : stop, initialSpeed = 0) {
      const trip = shuttleRoute(from, next);
      if (!trip?.length) return false;
      route = trip;
      pose = trip.samples[0];
      speed = initialSpeed;
      detached = false;
      target = next;
      requested = null;
      distance = 0;
      stop = null;
      arrived = false;
      return true;
    }

    return {
      get pose() {
        return pose;
      },
      get detached() {
        return detached;
      },
      get route() {
        return route;
      },
      parkAt(p) {
        pose = { ...p, speed: 0, steering: 0 };
        speed = 0;
        distance = 0;
        route = null;
        target = requested = null;
        stop = pickupFor({ ...p, y: 0 }, []).stop;
        detached = true;
        arrived = false;
      },
      get speed() {
        return speed;
      },
      rejoin(next, from, initialSpeed) {
        return depart(next, from, initialSpeed);
      },
      get occupied() {
        return occupied;
      },
      get stop() {
        return stop;
      },
      get target() {
        return target;
      },
      get arrived() {
        return arrived;
      },
      get remaining() {
        return stop === null ? route.length - distance : 0;
      },
      call(next) {
        if (occupied || !pickupPoints[next]) return false;
        if (stop !== null) return (!detached && next === stop) || depart(next);
        requested = next === target ? null : next;
        return true;
      },
      board() {
        if (stop === null || occupied) return false;
        occupied = true;
        arrived = false;
        return true;
      },
      select(next) {
        return occupied && stop !== null && depart(next);
      },
      exit() {
        if (!occupied || stop === null) return false;
        occupied = false;
        arrived = false;
        return true;
      },
      step(dt, boxes) {
        if (stop !== null || !(dt > 0)) return 0;
        let limit = pose.speed;
        const lookAhead = Math.max(
          0.25,
          speed ** 2 / (2 * SHUTTLE_BRAKE) + 0.8,
        );
        // Give way before pulling out or crossing in front of a moving truck:
        // the road it needs to stop in counts as occupied. A cart already inside
        // that stretch carries on and clears it.
        const claimed = (at) => (box) =>
          box.claims?.some((claim) => shuttleOverlaps(at, claim, 0.045));
        const giveWay = boxes.filter(
          (box) => box.claims?.length && !claimed(pose)(box),
        );
        for (let ahead = 0.18; ahead <= lookAhead; ahead += 0.18) {
          const sample = shuttlePosition(route, distance + ahead);
          if (
            boxes.some((box) => shuttleOverlaps(sample, box, 0.045)) ||
            giveWay.some(claimed(sample))
          ) {
            limit = Math.min(
              limit,
              Math.sqrt(2 * SHUTTLE_BRAKE * Math.max(0, ahead - 0.36)),
            );
            break;
          }
        }
        speed += clamp(limit - speed, -SHUTTLE_BRAKE * dt, acceleration * dt);
        const next = Math.min(route.length, distance + speed * dt);
        const nextPose = shuttlePosition(route, next);
        if (boxes.some((box) => shuttleOverlaps(nextPose, box, 0.005))) {
          speed = 0;
          return 0;
        }
        const moved = next - distance;
        distance = next;
        pose = nextPose;
        if (distance >= route.length - 0.005) {
          pose = route.samples.at(-1);
          speed = 0;
          stop = target;
          target = null;
          route = null;
          arrived = occupied;
          if (requested !== null) {
            const nextStop = requested;
            requested = null;
            depart(nextStop);
          }
        }
        return moved;
      },
    };
  }

  // Every pair of marked berths that has no lane between them. Traffic keeps
  // to one side and never turns back on itself, so a plain ring of four roads
  // cannot serve berths on both sides; it needs a cross road. Run this when a
  // campus is designed, not on every load.
  function unreachable() {
    const missing = [];
    for (const a of SHUTTLE_STOPS)
      for (const b of SHUTTLE_STOPS)
        if (a !== b && !shuttleRoute(a.id, b.id))
          missing.push([a.code, b.code]);
    return missing;
  }
  return {
    stops: SHUTTLE_STOPS,
    pickupPoint,
    pickupFor,
    roadSurface,
    cartOnRoad,
    route: shuttleRoute,
    dispatch: shuttleDispatch,
    unreachable,
  };
}

export function shuttlePosition(route, distanceAlong) {
  const { samples, length } = route;
  if (distanceAlong <= 0) return samples[0];
  if (distanceAlong >= length) return samples.at(-1);
  let low = 0,
    high = samples.length - 1;
  while (high - low > 1) {
    const i = Math.floor((high + low) / 2);
    if (samples[i].distance <= distanceAlong) low = i;
    else high = i;
  }
  const a = samples[low],
    b = samples[high],
    t = (distanceAlong - a.distance) / (b.distance - a.distance);
  return {
    x: mix(a.x, b.x, t),
    z: mix(a.z, b.z, t),
    heading: a.heading + angleDelta(a.heading, b.heading) * t,
    steering: mix(a.steering, b.steering, t),
    speed: Math.sqrt(mix(a.speed ** 2, b.speed ** 2, t)),
  };
}

export function vehicleEnvelope(
  { x, y = 0, z, heading },
  width,
  height,
  length,
) {
  const c = Math.abs(Math.cos(heading)),
    s = Math.abs(Math.sin(heading));
  return {
    ...aabb(
      x,
      y + height / 2,
      z,
      width * c + length * s,
      height,
      width * s + length * c,
    ),
    footprint: { x, z, heading, width, length },
  };
}
export const shuttleEnvelope = (pose) =>
  vehicleEnvelope(
    pose,
    SHUTTLE_SIZE.width,
    SHUTTLE_SIZE.height,
    SHUTTLE_SIZE.length,
  );

export function shuttleOverlaps({ x, y = 0, z, heading }, box, padding = 0) {
  if (box.y0 >= y + SHUTTLE_SIZE.height || box.y1 <= y + 0.09) return false;
  let px = (box.x0 + box.x1) / 2 - x,
    pz = (box.z0 + box.z1) / 2 - z;
  let rx = (box.x1 - box.x0) / 2,
    rz = (box.z1 - box.z0) / 2;
  if (box.footprint) {
    const body = box.footprint,
      c = Math.cos(body.heading),
      s = Math.sin(body.heading);
    const dx = body.x - x,
      dz = body.z - z;
    px = dx * c - dz * s;
    pz = dx * s + dz * c;
    rx = body.width / 2;
    rz = body.length / 2;
    heading -= body.heading;
  }
  const c = Math.cos(heading),
    s = Math.sin(heading);
  const w = SHUTTLE_SIZE.width / 2 + padding,
    l = SHUTTLE_SIZE.length / 2 + padding;
  const ac = Math.abs(c),
    as = Math.abs(s);
  return (
    Math.abs(px) < rx + w * ac + l * as &&
    Math.abs(pz) < rz + w * as + l * ac &&
    Math.abs(px * c - pz * s) < w + rx * ac + rz * as &&
    Math.abs(px * s + pz * c) < l + rx * as + rz * ac
  );
}
