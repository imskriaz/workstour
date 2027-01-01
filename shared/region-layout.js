import { onRoadNetwork, piecesNear, roadNetwork } from "./road-clearance.js";
// Tops in metres: over the frontage road and the landscape, and under the
// gate's own paving and the road drawn during a ride. Design values.
export const ROAD = Object.freeze({
  reach: 700,
  verge: -0.08,
  carriageway: -0.012,
  depth: 0.1,
});

// The stretches of a straight piece, in metres along it, outside a fence.
function outside({ x, z, dx, dz, length }, box) {
  let enter = 0,
    leave = 1;
  for (const [at, by, low, high] of [
    [x, dx, box.x0, box.x1],
    [z, dz, box.z0, box.z1],
  ]) {
    if (Math.abs(by) < 1e-9) {
      if (at < low || at > high) return [[0, length]];
      continue;
    }
    const a = (low - at) / by,
      b = (high - at) / by;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  if (enter >= leave) return [[0, length]];
  return [
    [0, enter * length],
    [leave * length, length],
  ].filter(([from, to]) => to - from > 0.01);
}

export function regionalLayout(site, place) {
  if (!onRoadNetwork(site.slug)) return;
  const { origin, bounds } = site;
  const around = {
    x0: origin.x + bounds.x0,
    x1: origin.x + bounds.x1,
    z0: origin.z + bounds.z0,
    z1: origin.z + bounds.z1,
  };
  for (const road of piecesNear(roadNetwork(), around, ROAD.reach))
    for (const [from, to] of outside(road, around)) {
      const span = to - from,
        middle = (from + to) / 2,
        heading = Math.atan2(road.dx, road.dz);
      place({ span, middle, heading, from, to, road, origin });
    }
}
