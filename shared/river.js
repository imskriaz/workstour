// Where the park's river runs, in park metres: its centre line and banks,
// how far a point is from it and where a road crosses it. The map, the
// road ride, the campus scenery and the tests all read it from here.
import { clamp } from "../core/math.js";
import { parkRiver } from "../core/park-region.js";

const centre = parkRiver.centre.map(([x, z]) => ({ x, z }));
const segments = centre.slice(1).map((b, i) => ({ a: centre[i], b }));

// The nearest point of the centre line, its distance and the river's
// direction there.
export function nearestOnRiver(x, z) {
  let best = null;
  for (const { a, b } of segments) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1),
      px = a.x + dx * t,
      pz = a.z + dz * t,
      distance = Math.hypot(x - px, z - pz);
    if (!best || distance < best.distance)
      best = { x: px, z: pz, distance, dx, dz };
  }
  return best;
}

export const riverDistance = (x, z) => nearestOnRiver(x, z).distance;
export const inRiver = (x, z, margin = 0) =>
  riverDistance(x, z) < parkRiver.width / 2 + margin;

// The two edges of a band along the centre line, `half` metres each side:
// the water is half the width, the bank half the width plus the bank.
export function riverBand(half = parkRiver.width / 2) {
  const left = [],
    right = [];
  for (const [i, p] of centre.entries()) {
    const before = centre[Math.max(0, i - 1)],
      after = centre[Math.min(centre.length - 1, i + 1)];
    const dx = after.x - before.x,
      dz = after.z - before.z,
      length = Math.hypot(dx, dz);
    left.push({ x: p.x + (dz / length) * half, z: p.z - (dx / length) * half });
    right.push({
      x: p.x - (dz / length) * half,
      z: p.z + (dx / length) * half,
    });
  }
  return { left, right };
}

// Where a polyline of points crosses the centre line: the crossing point,
// its index along the polyline and the polyline's heading there.
export function riverCrossings(points) {
  const found = [];
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i];
    for (const { a, b } of segments) {
      const rx = q.x - p.x,
        rz = q.z - p.z,
        sx = b.x - a.x,
        sz = b.z - a.z,
        div = rx * sz - rz * sx;
      if (Math.abs(div) < 1e-9) continue;
      const u = ((a.x - p.x) * sz - (a.z - p.z) * sx) / div,
        v = ((a.x - p.x) * rz - (a.z - p.z) * rx) / div;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      found.push({
        x: p.x + rx * u,
        z: p.z + rz * u,
        index: i - 1 + u,
        heading: Math.atan2(rx, rz),
      });
    }
  }
  return found;
}
