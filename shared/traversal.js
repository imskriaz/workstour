// Where a visitor can stand and how they get from one place to another on
// foot. The rules of a building shell are the same everywhere; the surfaces
// and the walking graph are built per site by createTraversal.
import { cartBay } from "./cart-bay.js";
import { aabb, inside, rayBox } from "../core/boxes.js";
import { clamp } from "../core/math.js";
import { SHELL, STOREY_HEIGHT as H } from "../core/world.js";
import { lineHallOf } from "../core/line-layout.js";
// Re-exported for the modules that have always found them here.
export { aabb, inside, rayBox, clamp };

// The visitor's body radius.
export const R = 0.29;

// A footbridge joins two neighbouring buildings of one row at the first
// upper storey when the gap between their walls is short enough to span.
// Design values.
export const BRIDGE = Object.freeze({
  level: 1,
  maxSpan: 16,
  z: 16, // north-south position, from the building's own
  halfWidth: 1.58,
});

export function blocked(p, boxes) {
  return boxes.some(
    (b) => p.y + 0.12 < b.y1 && p.y + 1.68 > b.y0 && inside(p.x, p.z, b, R),
  );
}

// Height of the stair flight at a position across the building.
export function stairY(x) {
  return H * clamp((x + 18) / 12, 0, 1);
}

// One site's walking: `buildings` and `floors` are the site's own, in its
// coordinates; `roads` its road grid (or null); `gate` its entrance (or
// null); `bounds` its fence line.
export function createTraversal({ buildings, floors, gate, roads, bounds }) {
  const limit = bounds,
    buildingById = new Map(buildings.map((d) => [d.id, d])),
    floorById = new Map(floors.map((f) => [f.id, f])),
    storeys = (d) => d.last - d.first;

  const bridges = buildings.flatMap((d) => {
    const other = buildings
      .filter((v) => v.z === d.z && v.x > d.x)
      .sort((a, b) => a.x - b.x)[0];
    const span = other && other.x - d.x - 2 * SHELL.hallHalfWidth;
    return other &&
      d.footbridges !== false &&
      other.footbridges !== false &&
      span <= BRIDGE.maxSpan + 1e-9 &&
      storeys(d) >= BRIDGE.level &&
      storeys(other) >= BRIDGE.level
      ? [
          {
            x0: d.x + SHELL.hallHalfWidth,
            x1: other.x - SHELL.hallHalfWidth,
            z: d.z + BRIDGE.z,
            y: BRIDGE.level * H,
            a: d.id,
            b: other.id,
          },
        ]
      : [];
  });

  const shellOf = (d) => d.shell ?? SHELL;
  function buildingAt(x, z) {
    return buildings.find(
      (d) =>
        Math.abs(x - d.x) <= shellOf(d).halfWidth &&
        z >= d.z - shellOf(d).north &&
        z <= d.z + shellOf(d).south,
    );
  }
  // The whole enclosed hall of a building: the standard storey, or the
  // production hall that takes its place.
  function hallOf(d) {
    const s = shellOf(d),
      line = lineHallOf(d);
    return {
      half: line?.half ?? s.hallHalfWidth,
      north: line ? -line.north : s.hallHalfDepth,
      south: s.hallHalfDepth,
    };
  }

  // Only retain a walk surface connected to the player's elevation; no snapping up through slabs.
  function surface(x, z, prev, lifts) {
    let candidates = [];
    if (x < limit.x0 || x > limit.x1 || z < limit.z0 || z > limit.z1)
      return null;
    const d = buildingAt(x, z);
    if (d && !d.groundOnly) {
      const lx = x - d.x,
        lz = z - d.z,
        line = lineHallOf(d),
        last = storeys(d),
        shaft = Math.abs(lx - 11) <= 1.68 && lz >= 18.94 && lz <= 22.8,
        freight =
          Math.abs(lx - cartBay.x) <= cartBay.shutterWidth / 2 &&
          Math.abs(lz - cartBay.cabinZ) <= cartBay.shutterOffset;
      if (shaft || freight) {
        const lift = lifts.get(freight ? "cart/" + d.id : d.id);
        if (!lift) return null;
        candidates.push(lift.y);
      } else if (lx >= -20.7 && lx <= -3.3 && lz >= 19 && lz <= 23.8) {
        for (let l = 0; l <= last; l++) {
          if (lx <= -18 || lx >= -6) candidates.push(l * H);
          else if (l < last) candidates.push(l * H + stairY(lx));
        }
      } else if (
        Math.abs(lx) <= SHELL.hallHalfWidth &&
        lz >= -shellOf(d).hallHalfDepth &&
        lz <= 19.07
      ) {
        for (let l = 0; l <= last; l++) candidates.push(l * H);
      } else if (line && Math.abs(lx) <= line.half && lz >= line.north) {
        // One-storey lines and stacked halls share the same shell geometry.
        if (lz <= line.front)
          for (let l = 0; l <= last; l++) candidates.push(l * H);
      }
    }
    for (const b of bridges)
      if (
        x >= b.x0 - 0.04 &&
        x <= b.x1 + 0.04 &&
        Math.abs(z - b.z) < BRIDGE.halfWidth
      )
        candidates.push(0, b.y);
    if (!candidates.length) candidates.push(0);
    return (
      candidates
        .filter((v) => Math.abs(v - prev) < 0.39)
        .sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev))[0] ?? null
    );
  }

  const nodes = [],
    connections = [],
    by = new Map();
  function node(key, x, y, z, label = "") {
    const p = { key, x, y, z, label };
    by.set(key, p);
    nodes.push(p);
    return key;
  }
  function edge(a, b, cost, grant) {
    const p = by.get(a),
      q = by.get(b);
    connections.push({
      a,
      b,
      cost: cost ?? Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z),
      grant,
    });
  }
  const outdoors = [],
    nearest = (list, at) =>
      list.reduce((a, b) =>
        Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z)
          ? b
          : a,
      );

  // Walking nodes along each east-west road: at every cross road and opposite
  // every building. Only the cross roads join one road to the next.
  if (roads) {
    const crossRoads = new Set(roads.northSouth),
      xs = [
        ...new Set([...roads.northSouth, ...buildings.map((d) => d.x)]),
      ].sort((a, b) => a - b);
    for (const [r, z] of roads.eastWest.entries())
      for (const [i, x] of xs.entries()) {
        const k = node(`r${r}:${i}`, x, 0, z, "Works road");
        outdoors.push(by.get(k));
        if (i) edge(k, `r${r}:${i - 1}`);
        if (r && crossRoads.has(x)) edge(k, `r${r - 1}:${i}`);
      }
  }
  if (gate) {
    node("gate", gate.x, 0, gate.z, "South gate");
    if (outdoors.length) edge("gate", nearest(outdoors, gate).key);
    outdoors.push(by.get("gate"));
  }
  for (const d of buildings) {
    const last = storeys(d);
    for (let l = 0; l <= last; l++) {
      const y = l * H,
        k = `${d.id}/${l}/`,
        add = (s, x, z, label) => node(k + s, d.x + x, y, d.z + z, label);
      add("hall", 0, 16, d.groundOnly ? "Ground entrance" : "Landing");
      add("door", 0, 13.8, `Entry ${floorById.get(d.first + l).code}`);
      add("in", 0, 10, "Process aisle");
      // Deep in a production hall, the way out is the walkway that runs
      // from the far wall to the floor door.
      const line = lineHallOf(d, floorById.get(d.first + l));
      if (line) {
        add(
          "line",
          0,
          Math.max(line.back - 1.5, line.north + 1),
          "Hall walkway",
        );
        edge(k + "line", k + "in");
      }
      edge(k + "hall", k + "door");
      edge(k + "door", k + "in", 3.8, d.first + l);
      if (!d.groundOnly) {
        add("lift", 11, 17.6, "Lift bank");
        add("car", 11, 20.8, "Passenger / goods lift");
        add("west", -19.3, 16, "Stair gallery");
        add("foot", -19.3, 21.4, "Stair foot");
        add("east", -4.6, 16, "Stair gallery");
        add("top", -4.6, 21.4, "Stair head");
        edge(k + "hall", k + "lift");
        edge(k + "lift", k + "car");
        edge(k + "hall", k + "east");
        edge(k + "east", k + "west");
        edge(k + "west", k + "foot");
        edge(k + "east", k + "top");
        if (l) {
          edge(`${d.id}/${l - 1}/foot`, k + "top", 18);
          for (let lower = 0; lower < l; lower++)
            edge(`${d.id}/${lower}/car`, k + "car", 5 + (l - lower) * 3.4);
        }
      }
      // The ground landing opens onto the nearest point outdoors: the road
      // in front of the building, or the gate where there is no road.
      if (!l && outdoors.length)
        edge(
          k + "hall",
          nearest(outdoors, { x: d.x, z: d.z + SHELL.road }).key,
        );
    }
  }
  for (const b of bridges)
    edge(`${b.a}/${BRIDGE.level}/hall`, `${b.b}/${BRIDGE.level}/hall`, 60);
  const outdoorWalks = connections
    .filter(({ a, b }) => [a, b].some((key) => key.startsWith("r")))
    .map(({ a, b }) => [by.get(a), by.get(b)]);
  const adj = new Map(nodes.map((n) => [n.key, []]));
  for (const e of connections) {
    adj.get(e.a).push({ ...e, to: e.b });
    adj.get(e.b).push({ ...e, to: e.a });
  }

  // The walk from where the visitor stands to a floor they may enter, or
  // nothing when the floor is not on this site or not on their pass.
  function routeTo(p, target, grants) {
    const f = floorById.get(target);
    if (!f || !grants.includes(target)) return [];
    const d = buildingAt(p.x, p.z);
    let candidates;
    if (d) {
      const l = clamp(Math.round(p.y / H), 0, storeys(d)),
        prefix = `${d.id}/${l}/`;
      const line = lineHallOf(d, floorById.get(d.first + l)),
        inside = p.z < d.z + shellOf(d).hallHalfDepth,
        behind = line && p.z < d.z + line.back,
        end = behind ? "/line" : "/in";
      candidates = nodes.filter(
        (n) =>
          n.key.startsWith(prefix) &&
          (inside
            ? n.key.endsWith(end)
            : !n.key.endsWith("/in") && !n.key.endsWith("/line")),
      );
    } else if (p.y > 1)
      candidates = nodes.filter(
        (n) => Math.abs(n.y - p.y) < 0.4 && n.key.endsWith("/hall"),
      );
    else {
      const open = outdoors.length
        ? outdoors
        : nodes.filter((n) => n.key.endsWith("/0/hall"));
      candidates = open.filter(
        (n) =>
          !buildings.some(
            (d) =>
              rayBox(
                { x: p.x, y: 0.7, z: p.z },
                { x: n.x - p.x, y: 0, z: n.z - p.z },
                aabb(
                  d.x,
                  1,
                  d.z + (hallOf(d).south - hallOf(d).north) / 2,
                  2 * hallOf(d).half,
                  2,
                  hallOf(d).south + hallOf(d).north,
                ),
                1,
              ) < 1,
          ),
      );
      if (!candidates.length) candidates = open;
    }
    const dist = (n) => Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z);
    const origin = candidates.reduce((a, b) => (dist(a) < dist(b) ? a : b));
    const end = `${f.division}/${f.level}/in`,
      cost = new Map([[origin.key, 0]]),
      prev = new Map(),
      open = new Set([origin.key]);
    while (open.size) {
      let k;
      for (const v of open)
        if (k === undefined || cost.get(v) < cost.get(k)) k = v;
      open.delete(k);
      if (k === end) break;
      for (const e of adj.get(k)) {
        if (e.grant && !grants.includes(e.grant)) continue;
        if (e.to.endsWith("/car") && k.endsWith("/car")) {
          const [id, l] = e.to.split("/").map(Number);
          if (l !== 0 && !grants.includes(buildingById.get(id).first + l))
            continue;
        }
        const c = cost.get(k) + e.cost;
        if (c < (cost.get(e.to) ?? Infinity)) {
          prev.set(e.to, k);
          cost.set(e.to, c);
          open.add(e.to);
        }
      }
    }
    if (!cost.has(end)) return [];
    const path = [];
    for (let k = end; k; k = prev.get(k)) path.unshift(by.get(k));
    return [{ x: p.x, y: p.y, z: p.z }, ...path];
  }

  return { limit, bridges, buildingAt, surface, routeTo, outdoorWalks, nodes };
}
