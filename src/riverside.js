import { drawOutdoor } from "./outdoor-forms.js";
// The river seen from a campus that stands near it, in the campus's own
// coordinates: the bank, the water, bridges on the trunk roads and, at the
// arrival campus, the ghat opposite its gate where the visit begins
// (requests 181, 192 and 213). Beyond the walk limits, like the rest of
// the landscape.
import { Group } from "three";
import { parkRiver } from "../core/park-region.js";
import { nearestOnRiver } from "../shared/river.js";
import { roadNetwork } from "../shared/road-clearance.js";
import { Batch, label, sign } from "./render-kit.js";
import { RIVER_ART, riverSurfaces } from "./river-art.js";
import { LANDSCAPE } from "./perimeter.js";

import { RIVERSIDE } from "../core/river-landing.js";
export { RIVERSIDE };

export function riverside(parent, site) {
  const { origin, bounds, gate } = site,
    front = { x: origin.x + (gate?.x ?? 0), z: origin.z + bounds.z1 },
    near = nearestOnRiver(front.x, front.z);
  if (near.distance > RIVERSIDE.reach) return null;
  const group = new Group();
  group.name = "River";
  parent.add(group);
  riverSurfaces(group, {
    roads: roadNetwork(),
    dx: origin.x,
    dz: origin.z,
  });
  if (site.arrival) ghat(group, near, origin);
  return group;
}

// A stepped landing rising from the campus side of the bank and stepping
// down to the water's edge, a walkway out to a pontoon, and the ghat's name
// board. Built on whichever bank the campus stands.
function ghat(group, near, origin) {
  const { jetty, pontoon } = RIVERSIDE.ghat,
    { waterY } = RIVER_ART,
    // From the campus towards the river's centre line.
    toward = Math.hypot(near.x - origin.x, near.z - origin.z) || 1,
    ax = (near.x - origin.x) / toward,
    az = (near.z - origin.z) / toward,
    heading = Math.atan2(ax, az),
    edge = parkRiver.width / 2 + parkRiver.bank,
    ground = LANDSCAPE.top,
    batch = new Batch(group),
    at = (d) => [near.x - origin.x - ax * d, near.z - origin.z - az * d];
  drawOutdoor(batch, "ghat", { at, heading, ground, waterY });
  drawOutdoor(batch, "jetty", { at, heading });
  const along = Math.atan2(near.dx, near.dz),
    ux = Math.sin(along),
    uz = Math.cos(along),
    // The launch is moored alongside the pontoon, which faces the campus and
    // not square across the river, with its bow the way the river runs.
    berth = heading + (Math.sin(along - heading) < 0 ? -1 : 1) * (Math.PI / 2),
    { launch } = RIVERSIDE,
    [lx, lz] = at(
      parkRiver.width / 2 - jetty - pontoon.width - launch.beam / 2 - 0.6,
    );
  drawOutdoor(batch, "launch", { lx, lz, along: berth });
  // Country boats out on the water, each with its mast and sail.
  for (const boat of RIVERSIDE.boats) {
    const across = parkRiver.width / 2 - parkRiver.width * (0.5 + boat.out);
    const [bx, bz] = at(across);
    const x = bx + ux * boat.along,
      z = bz + uz * boat.along;
    drawOutdoor(batch, "nouka", { x, z, boat, along });
  }
  batch.flush(false);
  const [sx, sz] = at(edge + 4);
  sign(group, sx, 2.2, sz, 3.4, 0.8, label("ঘাট  /  Ghat"), {
    two: true,
    ry: heading,
  });
}
