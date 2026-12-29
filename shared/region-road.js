import { inside } from "../core/boxes.js";
import { angleDelta, clamp, mix } from "../core/math.js";
import { parkRoads, regionalDesign } from "../core/park-region.js";
import { WORLD } from "../core/world.js";
import { siteOf } from "./site.js";

const point = (x, z) => ({ x, z });
const length = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const along = (a, b, t) => point(mix(a.x, b.x, t), mix(a.z, b.z, t));
const cross = (ax, az, bx, bz) => ax * bz - az * bx;
const centreLines = parkRoads.map((road) => road.map(([x, z]) => point(x, z)));
const trunk = centreLines.flatMap((line) =>
  line.slice(1).map((b, i) => ({ a: line[i], b })),
);
const project = ({ a, b }, p) =>
  clamp(
    ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / length(a, b) ** 2,
    0,
    1,
  );

// Extra metres charged for meeting a road at a sharp angle or on a bend, so
// that a gate road takes a slightly longer way to a proper junction.
function sharpness(before, join, { a, b }, t) {
  const own = Math.atan2(join.x - before.x, join.z - before.z),
    road = Math.atan2(b.x - a.x, b.z - a.z);
  return t < 0.001 || t > 0.999 || Math.abs(Math.sin(own - road)) < 0.85
    ? 60
    : 0;
}

const gateLinks = new Map();
function gateLink(slug) {
  if (gateLinks.has(slug)) return gateLinks.get(slug);
  const site = siteOf(slug);
  const { origin, gate, bounds } = site;
  const stop = site.carts.pickupPoint(0);
  const x = origin.x + gate.x + regionalDesign.gateLaneOffset;
  const exit = point(x, origin.z + bounds.z1 + regionalDesign.gateApproach);
  // A joining road approaching from the north must go around the visitor park.
  // A road running south is met square on, a little further down, rather
  // than at the sharp angle of the shortest way.
  const further = point(exit.x, exit.z + regionalDesign.squareJoin);
  const options = trunk
    .flatMap((road) => [
      [road, exit],
      [road, further],
    ])
    .map(([road, from]) => {
      const t = project(road, from),
        join = along(road.a, road.b, t),
        square = from === further && Math.abs(join.z - further.z) < 6;
      const edge = join.x < x ? bounds.x0 : bounds.x1;
      const turn = point(
        origin.x +
          edge +
          Math.sign(join.x - x || 1) * regionalDesign.gateApproach,
        exit.z,
      );
      const corners = square
        ? [exit, further, join]
        : join.z >= exit.z
          ? [exit, join]
          : [exit, turn, join];
      const crosses =
        join.z < origin.z + bounds.z1 &&
        join.x >= origin.x + bounds.x0 - regionalDesign.roadWidth &&
        join.x <= origin.x + bounds.x1 + regionalDesign.roadWidth;
      return {
        road,
        t,
        corners,
        cost:
          crosses || (from === further && !square)
            ? Infinity
            : corners
                .slice(1)
                .reduce((d, p, i) => d + length(corners[i], p), 0) +
              sharpness(corners.at(-2), join, road, t),
      };
    })
    .sort((a, b) => a.cost - b.cost);
  const { road, t, corners } = options[0];
  const bay = point(origin.x + stop.bayX, origin.z + stop.bayZ);
  const departure = [bay, point(x, bay.z), ...corners];
  const arrival = corners
    .toReversed()
    .concat(
      point(x, origin.z + stop.road + regionalDesign.parkingLaneOffset),
      point(
        bay.x + regionalDesign.roadWidth * 2,
        origin.z + stop.road + regionalDesign.parkingLaneOffset,
      ),
      point(bay.x + regionalDesign.roadWidth * 2, bay.z),
      bay,
    );
  const link = { road, t, departure, arrival };
  gateLinks.set(slug, link);
  return link;
}

// These are drawn on the atlas in the same unit system as the campus origins.
export const regionalRoads = () => [
  ...centreLines,
  ...WORLD.campuses.slice(1).map((campus) => gateLink(campus.slug).departure),
];

// How far along each of two pieces of road they cross, if they do.
function meeting(a, b) {
  const ax = a.b.x - a.a.x,
    az = a.b.z - a.a.z,
    bx = b.b.x - b.a.x,
    bz = b.b.z - b.a.z,
    div = cross(ax, az, bx, bz);
  if (Math.abs(div) < 1e-8) return null;
  const x = b.a.x - a.a.x,
    z = b.a.z - a.a.z,
    u = cross(x, z, bx, bz) / div,
    v = cross(x, z, ax, az) / div;
  return u < 0 || u > 1 || v < 0 || v > 1 ? null : [u, v];
}

function network(ends) {
  const cuts = new Map(trunk.map((segment) => [segment, [0, 1]]));
  for (const [i, a] of trunk.entries()) {
    for (const b of trunk.slice(i + 1)) {
      const at = meeting(a, b);
      if (!at) continue;
      cuts.get(a).push(at[0]);
      cuts.get(b).push(at[1]);
    }
  }
  for (const { road, t } of ends) cuts.get(road).push(t);
  const nodes = new Map();
  function node(p) {
    const key = [p.x, p.z].map((v) => v.toFixed(5)).join("/");
    if (!nodes.has(key)) nodes.set(key, { p, edges: new Map() });
    return nodes.get(key);
  }
  for (const [road, parts] of cuts) {
    const order = parts
      .sort((a, b) => a - b)
      .map((t) => node(along(road.a, road.b, t)));
    for (const [i, from] of order.slice(0, -1).entries()) {
      const to = order[i + 1];
      if (from === to) continue;
      const metres = length(from.p, to.p);
      from.edges.set(to, metres);
      to.edges.set(from, metres);
    }
  }
  return ends.map(({ road, t }) => node(along(road.a, road.b, t)));
}

function shortest(from, to) {
  const open = new Set([from]),
    cost = new Map([[from, 0]]),
    previous = new Map();
  while (open.size) {
    const current = [...open].reduce((a, b) =>
      cost.get(a) < cost.get(b) ? a : b,
    );
    if (current === to) {
      const points = [to.p];
      for (let last = to; previous.has(last); ) {
        last = previous.get(last);
        points.push(last.p);
      }
      return points.reverse();
    }
    open.delete(current);
    for (const [next, metres] of current.edges) {
      const effort = cost.get(current) + metres;
      if (effort >= (cost.get(next) ?? Infinity)) continue;
      previous.set(next, current);
      cost.set(next, effort);
      open.add(next);
    }
  }
  return null;
}

// Every corner becomes part of a circle, smaller only where the straights
// beside it are too short for it.
function roundCorners(points, radiusAt) {
  const rounded = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const before = points[i - 1],
      corner = points[i],
      after = points[i + 1],
      entering = length(corner, before),
      leaving = length(corner, after),
      ax = (before.x - corner.x) / entering,
      az = (before.z - corner.z) / entering,
      bx = (after.x - corner.x) / leaving,
      bz = (after.z - corner.z) / leaving,
      // Half the angle between the two straights.
      half = Math.acos(clamp(ax * bx + az * bz, -1, 1)) / 2;
    if (half > Math.PI / 2 - 0.001) {
      rounded.push(corner);
      continue;
    }
    const cut = Math.min(
        radiusAt(corner) / Math.tan(half),
        entering * 0.45,
        leaving * 0.45,
      ),
      radius = cut * Math.tan(half),
      size = Math.hypot(ax + bx, az + bz),
      reach = radius / Math.sin(half),
      cx = corner.x + ((ax + bx) / size) * reach,
      cz = corner.z + ((az + bz) / size) * reach,
      from = Math.atan2(corner.x + ax * cut - cx, corner.z + az * cut - cz),
      to = Math.atan2(corner.x + bx * cut - cx, corner.z + bz * cut - cz),
      turn = angleDelta(from, to),
      steps = Math.max(2, Math.ceil(Math.abs(turn) / 0.16));
    for (let step = 0; step <= steps; step++) {
      const angle = from + (turn * step) / steps;
      rounded.push(
        point(cx + Math.sin(angle) * radius, cz + Math.cos(angle) * radius),
      );
    }
  }
  return rounded.concat(points.at(-1));
}

// Where roads meet or turn sharply: crossings, gate roads' corners and joins.
export function regionalJunctions() {
  const found = [];
  for (const [i, one] of trunk.entries())
    for (const two of trunk.slice(i + 1)) {
      const at = meeting(one, two);
      if (at) found.push(along(one.a, one.b, at[0]));
    }
  for (const campus of WORLD.campuses.slice(1))
    found.push(...gateLink(campus.slug).departure.slice(2));
  return found;
}

export function regionalRoute(from, to) {
  if (
    from === to ||
    ![from, to].every((slug) => WORLD.campuses.some((c) => c.slug === slug))
  )
    return null;
  const departure = gateLink(from),
    arrival = gateLink(to);
  const trunkRoute = shortest(...network([departure, arrival]));
  if (!trunkRoute) return null;
  const raw = departure.departure.concat(trunkRoute, arrival.arrival);
  const fences = [from, to].map((slug) => {
    const { origin, bounds: b } = siteOf(slug);
    return {
      x0: origin.x + b.x0,
      x1: origin.x + b.x1,
      z0: origin.z + b.z0,
      z1: origin.z + b.z1,
    };
  });
  const centre = measured(
    roundCorners(
      raw.filter((p, i) => i === 0 || length(p, raw[i - 1]) > 0.5),
      (p) =>
        fences.some((fence) => inside(p.x, p.z, fence))
          ? regionalDesign.turnRadius
          : regionalDesign.roadTurnRadius,
    ),
  );
  const { path, open } = keepLeft(centre, fences);
  // `open` is the stretch of the centre line between the two fences.
  return { from, to, centre: { ...centre, open }, ...measured(path) };
}

// A line of points with its length at each of them.
function measured(points) {
  const distances = [0];
  for (const [i, p] of points.slice(1).entries())
    distances.push(distances[i] + length(points[i], p));
  return { points, distances, length: distances.at(-1) };
}

// The path a car takes: the gate's single lane, then the left half of the
// road, then the other campus's gate lane.
function keepLeft(centre, [source, destination]) {
  const { laneOffset, laneShift } = regionalDesign,
    { points, distances } = centre,
    // Where the car passes a gate, a little inside its fence.
    crossing = (z, order) => {
      for (const i of order) {
        const a = points[i - 1],
          b = points[i];
        if ((a.z - z) * (b.z - z) <= 0 && a.z !== b.z)
          return (
            distances[i - 1] +
            ((z - a.z) / (b.z - a.z)) * (distances[i] - distances[i - 1])
          );
      }
      throw Error("A road does not pass its campus's gate");
    },
    order = points.slice(1).map((_, i) => i + 1),
    left = crossing(source.z1 - laneShift.inside, order),
    back = crossing(destination.z1 - laneShift.inside, order.toReversed()),
    ease = (metres) => {
      const t = clamp(metres / laneShift.length, 0, 1);
      return t * t * (3 - 2 * t);
    },
    path = [];
  // Moving across takes a few points of its own on the straight at the gate.
  const stations = distances.slice();
  for (let i = 0; i <= 10; i++) {
    const along = (i / 10) * laneShift.length;
    stations.push(left + along, back - along);
  }
  stations.sort((a, b) => a - b);
  let index = 1;
  for (const [i, at] of stations.entries()) {
    if (i && at - stations[i - 1] < 0.001) continue;
    while (index < points.length - 1 && distances[index] < at) index++;
    const a = points[index - 1],
      b = points[index],
      p = along(
        a,
        b,
        (at - distances[index - 1]) / (distances[index] - distances[index - 1]),
      ),
      // Halfway between the directions either side of a corner's point.
      next =
        Math.abs(at - distances[index]) < 0.001 && points[index + 1]
          ? points[index + 1]
          : b,
      before = length(a, b),
      after = next === b ? before : length(b, next),
      dx = (b.x - a.x) / before + (next === b ? 0 : (next.x - b.x) / after),
      dz = (b.z - a.z) / before + (next === b ? 0 : (next.z - b.z) / after),
      size = Math.hypot(dx, dz),
      out = laneOffset * ease(at - left) * ease(back - at);
    path.push(
      out ? point(p.x + (dz / size) * out, p.z - (dx / size) * out) : p,
    );
  }
  return {
    path,
    open: [left + laneShift.inside, back - laneShift.inside],
  };
}

export function regionalPose(route, metres) {
  const at = clamp(metres, 0, route.length);
  const index = route.distances.findIndex((value, i) => i > 0 && value >= at);
  const a = route.points[index - 1],
    b = route.points[index];
  const span = route.distances[index] - route.distances[index - 1];
  return {
    ...along(a, b, (at - route.distances[index - 1]) / span),
    y: 0,
    heading: Math.atan2(a.x - b.x, a.z - b.z),
  };
}
