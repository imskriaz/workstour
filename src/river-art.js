import { drawOutdoor } from "./outdoor-forms.js";
// The river drawn in three dimensions: a bank, the water and, where a road
// crosses, a bridge's deck and parapets. The 3D map, the ride and the
// arrival campus use it, each in its own coordinates.
import { parkRiver, regionalDesign } from "../core/park-region.js";
import { riverCrossings } from "../shared/river.js";
import { Batch } from "./render-kit.js";
import { flatSurface } from "./outdoor-river.js";
export { flatSurface, RIVER_ART } from "./outdoor-river.js";
// `roads` are segments { x, z, dx, dz, length } that may cross the river.
export function riverSurfaces(
  root,
  surface = flatSurface,
  roads = [],
  dx = 0,
  dz = 0,
) {
  const batch = new Batch(root);
  for (const kind of ["bank", "river"])
    drawOutdoor(batch, kind, { surface, dx, dz });
  for (const road of roads) bridge(batch, road, dx, dz);
  batch.flush(false);
}

// A road segment's bridge: a deck as wide as the road and its verges, and a
// parapet each side, spanning the water and the banks.
export function bridge(
  batch,
  { x, z, dx: rx, dz: rz, length },
  dx = 0,
  dz = 0,
  width = regionalDesign.roadWidth + 2 * regionalDesign.verge,
) {
  const crossing = riverCrossings([
    { x, z },
    { x: x + rx, z: z + rz },
  ])[0];
  if (!crossing) return;
  const span = parkRiver.width + parkRiver.bank * 2 + 8,
    ux = rx / length,
    uz = rz / length,
    heading = Math.atan2(rx, rz),
    cx = crossing.x - dx,
    cz = crossing.z - dz;
  drawOutdoor(batch, "bridge", { cx, cz, width, span, ux, uz, heading });
}
