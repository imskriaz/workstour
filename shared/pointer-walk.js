import { blocked } from "./traversal.js";

const spacing = 0.7;
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Sample capsule clearance and connected support together. Two surfaces may
// share the same plan coordinates beneath a bridge or in a lift gallery.
// `surface` is the site's own: where there is something to stand on.
export function pointerRoute(
  surface,
  start,
  goal,
  boxes,
  lifts,
  radius = 0.17,
) {
  const pad = 9;
  const x0 = Math.min(start.x, goal.x) - pad,
    x1 = Math.max(start.x, goal.x) + pad;
  const z0 = Math.min(start.z, goal.z) - pad,
    z1 = Math.max(start.z, goal.z) + pad;
  const buckets = new Map();
  const bucket = (x, z) => Math.floor(x / 4) + "," + Math.floor(z / 4);
  for (const b of boxes) {
    if (b.x1 + 1 < x0 || b.x0 - 1 > x1 || b.z1 + 1 < z0 || b.z0 - 1 > z1)
      continue;
    for (
      let x = Math.floor((b.x0 - 0.34) / 4);
      x <= Math.floor((b.x1 + 0.34) / 4);
      x++
    )
      for (
        let z = Math.floor((b.z0 - 0.34) / 4);
        z <= Math.floor((b.z1 + 0.34) / 4);
        z++
      ) {
        const key = x + "," + z;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(b);
      }
  }
  function sweep(from, to) {
    let y = from.y;
    const count = Math.max(1, Math.ceil(distance(from, to) / 0.24));
    for (let n = 1; n <= count; n++) {
      const t = n / count,
        x = from.x + (to.x - from.x) * t,
        z = from.z + (to.z - from.z) * t;
      y = surface(x, z, y, lifts);
      if (y === null || blocked({ x, y, z }, buckets.get(bucket(x, z)) || []))
        return null;
    }
    return { x: to.x, y, z: to.z };
  }
  function goalOnSegment(from) {
    const d = distance(from, goal),
      t = Math.max(0, (d - radius * 0.89) / Math.max(d, 0.001));
    const end = sweep(from, {
      x: from.x + (goal.x - from.x) * t,
      z: from.z + (goal.z - from.z) * t,
    });
    return end && Math.abs(end.y - goal.y) < 0.62 ? end : null;
  }
  const first = goalOnSegment(start);
  if (first) return [first];
  const cellKey = (i, j, y) => i + "," + j + "," + Math.round(y / 0.35);
  // Binary heap keeps picking a distant point on a factory floor inexpensive.
  const heap = [],
    visited = new Map();
  function push(node) {
    let i = heap.length;
    heap.push(node);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].score <= node.score) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = node;
  }
  function pop() {
    const node = heap[0],
      tail = heap.pop();
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let child = i * 2 + 1;
        if (
          child + 1 < heap.length &&
          heap[child + 1].score < heap[child].score
        )
          child++;
        if (heap[child].score >= tail.score) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = tail;
    }
    return node;
  }
  const seed = {
    x: start.x,
    y: start.y,
    z: start.z,
    i: 0,
    j: 0,
    cost: 0,
    score: 0,
  };
  push(seed);
  visited.set(cellKey(0, 0, start.y), seed);
  // Search no more than the box holds, a few times over for stale heap
  // entries and stacked surfaces: a fixed budget gave up on long walks
  // across the larger campuses when a fence stood before the goal.
  const cells = ((x1 - x0) / spacing + 1) * ((z1 - z0) / spacing + 1),
    budget = Math.max(9000, Math.ceil(cells * 3));
  for (let n = 0; heap.length && n < budget; n++) {
    const here = pop();
    if (visited.get(cellKey(here.i, here.j, here.y)) !== here) continue;
    if (distance(here, goal) < radius + spacing * 1.7) {
      const end = goalOnSegment(here);
      if (end) {
        const path = [end];
        for (let node = here; node.previous; node = node.previous)
          path.push({ x: node.x, y: node.y, z: node.z });
        path.reverse();
        const result = [];
        let from = start;
        for (let i = 0; i < path.length; ) {
          let j = i;
          while (j + 1 < path.length) {
            const farther = sweep(from, path[j + 1]);
            if (!farther || Math.abs(farther.y - path[j + 1].y) > 0.28) break;
            j++;
          }
          from = path[j];
          result.push(from);
          i = j + 1;
        }
        return result;
      }
    }
    for (const [di, dj] of directions) {
      const i = here.i + di,
        j = here.j + dj,
        x = start.x + i * spacing,
        z = start.z + j * spacing;
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const next = sweep(here, { x, z });
      if (!next) continue;
      const k = cellKey(i, j, next.y);
      const cost =
        here.cost + Math.hypot(x - here.x, next.y - here.y, z - here.z);
      if ((visited.get(k)?.cost ?? Infinity) <= cost) continue;
      const node = {
        ...next,
        i,
        j,
        cost,
        previous: here,
        score: cost + Math.hypot(x - goal.x, next.y - goal.y, z - goal.z),
      };
      visited.set(k, node);
      push(node);
    }
  }
  return [];
}
