// Axis-aligned boxes: the collision proxy for walls, machines, vehicles and
// people. Metres; Y up. A box is { x0, x1, y0, y1, z0, z1 }.

// A box from its centre and its width (x), height (y) and length (z).
export const aabb = (x, y, z, w, h, l) => ({
  x0: x - w / 2,
  x1: x + w / 2,
  y0: y - h / 2,
  y1: y + h / 2,
  z0: z - l / 2,
  z1: z + l / 2,
});

// Whether a point on the ground lies within a box's footprint, grown by `m`.
export const inside = (x, z, b, m = 0) =>
  x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;

// Whether two boxes share any volume.
export const boxesMeet = (a, b) =>
  a.x0 < b.x1 &&
  a.x1 > b.x0 &&
  a.z0 < b.z1 &&
  a.z1 > b.z0 &&
  a.y0 < b.y1 &&
  a.y1 > b.y0;

// How far along a ray from `o` in direction `v` it enters box `b`, up to
// `limit`; Infinity if it misses. `margin` grows the box on every side.
export function rayBox(o, v, b, limit, margin = 0) {
  let lo = 0,
    hi = limit;
  for (const k of ["x", "y", "z"]) {
    const a = b[k + "0"] - margin,
      c = b[k + "1"] + margin;
    if (Math.abs(v[k]) < 1e-8) {
      if (o[k] < a || o[k] > c) return Infinity;
    } else {
      const u = (a - o[k]) / v[k],
        w = (c - o[k]) / v[k];
      lo = Math.max(lo, Math.min(u, w));
      hi = Math.min(hi, Math.max(u, w));
      if (hi < lo) return Infinity;
    }
  }
  return lo;
}
