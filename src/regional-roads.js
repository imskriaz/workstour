// The trunk and gate roads beyond a campus's fence, with their verges, in
// the campus's own coordinates. Drawn at every campus on the network, so the
// road a car leaves by is there before it leaves.
import { Group } from "three";
import { regionalDesign } from "../core/park-region.js";
import {
  onRoadNetwork,
  piecesNear,
  roadNetwork,
} from "../shared/road-clearance.js";
import { Batch } from "./render-kit.js";

// Tops in metres: over the frontage road and the landscape, and under the
// gate's own paving and the road drawn during a ride. Design values.
const ROAD = Object.freeze({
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

export function regionalRoadsAround(parent, site) {
  if (!onRoadNetwork(site.slug)) return null;
  const { origin, bounds } = site,
    { roadWidth, verge } = regionalDesign,
    group = new Group(),
    batch = new Batch(group);
  group.name = "Regional roads";
  parent.add(group);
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
      for (const [top, width, overlap, colour] of [
        [ROAD.verge, roadWidth + verge * 2, roadWidth / 2, "#aaa58a"],
        [ROAD.carriageway, roadWidth, roadWidth / 4, "#5f6866"],
      ]) {
        // Pieces run on a little at a join, but never in through a fence.
        const back = from > 0 ? 0 : overlap,
          on = to < road.length ? 0 : overlap,
          at = (middle + (on - back) / 2) / road.length;
        batch.box(
          road.x + road.dx * at - origin.x,
          top - ROAD.depth / 2,
          road.z + road.dz * at - origin.z,
          width,
          ROAD.depth,
          span + back + on,
          colour,
          "concrete",
          0,
          heading,
        );
      }
    }
  batch.flush(false);
  return group;
}
