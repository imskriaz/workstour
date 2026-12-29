// Works out, from the park's own solids, how to walk about a floor and where
// to stand to select an object on it, so that one check serves every floor.
import { Raycaster, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { inside, rayBox } from "../core/boxes.js";
import { STOREY_HEIGHT } from "../core/world.js";
import { R } from "../shared/traversal.js";
import { lineHallOf } from "../core/line-layout.js";
import { floorDetail } from "../server/floors.js";
import { campusWorld } from "../src/campus-world.js";
import { createFloorPeople } from "../src/floor-people.js";
import { createLineFloor } from "../src/line-floor.js";
import { canvas } from "../tests/kit.js";

const EYE = 1.61,
  STEP = 0.1,
  // A little over the visitor's own radius (shared/traversal.js).
  BODY = R + 0.02;

export function floorRoute(site, floor) {
  const undo = [];
  const stub = (object, key, value) => {
    const had = Object.getOwnPropertyDescriptor(object, key);
    Object.defineProperty(object, key, { value, configurable: true });
    undo.push(() =>
      had ? Object.defineProperty(object, key, had) : delete object[key],
    );
  };
  canvas({ after: (f) => undo.push(f) }, () => {});
  stub(GLTFLoader.prototype, "loadAsync", () => new Promise(() => {}));
  const base = floor.level * STOREY_HEIGHT,
    d = site.building(floor.division),
    detail = floorDetail(floor.id),
    world = campusWorld(new Scene(), site, [], { trucks: false });
  // Build the same floor and crew collision sources used after the browser
  // loads a sector. A route that sees only the campus shell can choose a leg
  // through a worktop or a staff bench, then stop in the real engine.
  const interior = createLineFloor(detail);
  interior.group.position.set(d.x, base, d.z);
  interior.group.traverse((object) => object.layers.enable(1));
  world.root.add(interior.group);
  const people = createFloorPeople(
    interior.group,
    detail,
    interior.stations,
    interior.boxes,
  );
  world.root.updateMatrixWorld(true);
  const solid = [];
  world.root.traverseVisible((o) => {
    if (o.isMesh && o.layers.isEnabled(1) && o.material?.visible !== false)
      solid.push(o);
  });
  const crew = people.allBoxes(),
    boxes = [
      ...world.boxes.filter((b) => b.y0 < base + 1.5 && b.y1 > base + 0.1),
      ...crew,
      ...interior.boxes.map((b) => ({
        x0: b.x0 + d.x,
        x1: b.x1 + d.x,
        y0: b.y0 + base,
        y1: b.y1 + base,
        z0: b.z0 + d.z,
        z1: b.z1 + d.z,
      })),
      ...(interior.roomDoors?.blocks() ?? []),
    ],
    clear = (x, z, room = BODY) => !boxes.some((b) => inside(x, z, b, room));

  // Upstairs nothing solid stands outside, so the walk is kept to the hall.
  const hall = lineHallOf(d, floor),
    half = hall?.half ?? d.shell.hallHalfWidth,
    front = d.z + d.shell.hallHalfDepth,
    entry = [d.x, front - 0.9],
    indoors = (x, z) =>
      Math.abs(x - d.x) < half &&
      z > d.z + (hall?.north ?? -d.shell.hallHalfDepth) &&
      z < front;

  const targetOf = (item) =>
    world.targets.find((mesh) => mesh.name === item.code);

  function visiblePoint(item, target, eye) {
    const [w, h] = item.size;
    for (const across of [0, -0.3, 0.3])
      for (const up of [0.62, 0.85, 0.35]) {
        const point = target.localToWorld(new Vector3(w * across, h * up, 0));
        const ray = new Raycaster(eye, point.sub(eye).normalize(), 0, 4);
        const hit = ray.intersectObjects(world.targets)[0];
        if (hit?.object.userData.use !== target.userData.use) continue;
        if (
          crew.some(
            (box) =>
              rayBox(eye, ray.ray.direction, box, hit.distance) < hit.distance,
          )
        )
          continue;
        ray.far = hit.distance + 0.015;
        if (ray.intersectObjects(solid)[0]?.object === hit.object)
          return hit.point.toArray();
      }
    return null;
  }

  // Where to stand for an object, and the point of it that is in plain view.
  function approach(item) {
    const target = targetOf(item),
      centre = target.getWorldPosition(new Vector3());
    // Open floor first, then the narrower aisles.
    for (const room of [0.5, BODY])
      for (const distance of [1.3, 1.6, 1.9])
        for (let i = 0; i < 24; i++) {
          const angle = (i * Math.PI) / 12,
            eye = new Vector3(
              centre.x + distance * Math.sin(angle),
              base + EYE,
              centre.z + distance * Math.cos(angle),
            );
          if (!clear(eye.x, eye.z, room)) continue;
          const point = visiblePoint(item, target, eye);
          // Staff can leave a visible but unreachable gap behind a desk.
          const stand = [eye.x, eye.z];
          if (point && path(entry, stand)) return { stand, point };
        }
    return null;
  }

  // The straight legs of the shortest walk from one spot to another.
  const cells = new Map();
  const nearest = ([x, z]) => {
    const [i, j] = [Math.round(x / STEP), Math.round(z / STEP)];
    for (let ring = 0; ring < 5; ring++)
      for (let a = -ring; a <= ring; a++)
        for (let b = -ring; b <= ring; b++)
          if (free(i + a, j + b)) return [i + a, j + b];
    throw Error(`No open floor at ${x}, ${z}`);
  };
  const free = (i, j) => {
    const cell = i + "," + j;
    if (!cells.has(cell)) {
      const x = i * STEP,
        z = j * STEP;
      cells.set(cell, indoors(x, z) && clear(x, z));
    }
    return cells.get(cell);
  };
  function path(from, to) {
    const key = (i, j) => i + "," + j,
      at = (i, j) => [i * STEP, j * STEP],
      start = nearest(from),
      seen = new Map([[key(...start), null]]),
      queue = [start];
    const open = ([ax, az], [bx, bz]) => {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.08);
      for (let k = 1; k <= n; k++)
        if (!clear(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n))
          return false;
      return true;
    };
    for (let head = 0; head < queue.length; head++) {
      const [i, j] = queue[head],
        here = at(i, j);
      if (
        Math.hypot(here[0] - to[0], here[1] - to[1]) < STEP * 1.5 &&
        open(here, to)
      ) {
        const points = [to];
        for (let k = [i, j]; k; k = seen.get(key(...k)))
          points.unshift(at(...k));
        // Keep only the corners, as far as each can be seen from the last.
        const legs = [];
        for (let a = 0; a < points.length - 1; ) {
          let b = points.length - 1;
          while (
            b > a + 1 &&
            !(
              Math.hypot(
                points[b][0] - points[a][0],
                points[b][1] - points[a][1],
              ) < 9 && open(points[a], points[b])
            )
          )
            b--;
          legs.push(points[b]);
          a = b;
        }
        return legs;
      }
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = [i + di, j + dj];
        if (seen.has(key(...next)) || !free(...next)) continue;
        seen.set(key(...next), [i, j]);
        queue.push(next);
      }
    }
    return null;
  }
  return {
    base,
    approach,
    pointFrom(item, eye) {
      return visiblePoint(item, targetOf(item), new Vector3(...eye));
    },
    path,
    dispose() {
      people.dispose();
      interior.dispose();
      world.dispose();
      for (const f of undo.reverse()) f();
    },
  };
}
