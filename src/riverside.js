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

// How near the river must be to be drawn, and the ghat's steps and jetty.
// Design values: a Bangladesh river ghat is a flight of concrete steps
// down the bank with a pontoon for boats.
export const RIVERSIDE = Object.freeze({
  reach: 700,
  // The landing's top stands `rise` metres above the landscape's ground.
  ghat: Object.freeze({
    width: 14,
    steps: 8,
    jetty: 24,
    pontoon: 6,
    rise: 0.9,
  }),

  // A river passenger launch at the pontoon and country boats under sail.
  // Design values in the proportions of the double-deck launches and the
  // wooden nouka seen on Bangladesh rivers.
  launch: Object.freeze({ length: 32, beam: 7, decks: 2, deck: 2.4 }),
  boats: Object.freeze([
    { along: -140, out: 0.15, length: 11, sail: 6 },
    { along: 90, out: -0.2, length: 9, sail: 5 },
    { along: 260, out: 0.05, length: 12, sail: 6.5 },
  ]),
});

export function riverside(parent, site) {
  const { origin, bounds, gate } = site,
    front = { x: origin.x + (gate?.x ?? 0), z: origin.z + bounds.z1 },
    near = nearestOnRiver(front.x, front.z);
  if (near.distance > RIVERSIDE.reach) return null;
  const group = new Group();
  group.name = "River";
  parent.add(group);
  riverSurfaces(group, undefined, roadNetwork(), origin.x, origin.z);
  if (site.arrival) ghat(group, near, origin);
  return group;
}

// A stepped landing rising from the campus side of the bank and stepping
// down to the water's edge, a walkway out to a pontoon, and the ghat's name
// board. Built on whichever bank the campus stands.
function ghat(group, near, origin) {
  const { width, steps, jetty, pontoon, rise } = RIVERSIDE.ghat,
    { waterY } = RIVER_ART,
    // From the campus towards the river's centre line.
    toward = Math.hypot(near.x - origin.x, near.z - origin.z) || 1,
    ax = (near.x - origin.x) / toward,
    az = (near.z - origin.z) / toward,
    heading = Math.atan2(ax, az),
    edge = parkRiver.width / 2 + parkRiver.bank,
    tread = parkRiver.bank / steps,
    ground = LANDSCAPE.top,
    batch = new Batch(group),
    at = (d) => [near.x - origin.x - ax * d, near.z - origin.z - az * d];
  for (let i = 0; i < steps; i++) {
    const [x, z] = at(edge - (i + 0.5) * tread);
    const top = rise - (i * (rise - waterY)) / (steps - 1);
    batch.box(
      x,
      (top + ground) / 2,
      z,
      width,
      top - ground,
      tread + 0.02,
      "#b8b2a2",
      "concrete",
      0,
      heading,
    );
  }
  const [jx, jz] = at(parkRiver.width / 2 - jetty / 2);
  batch.box(jx, -0.05, jz, 3, 0.2, jetty, "#7b6a55", "concrete", 0, heading);
  const [px, pz] = at(parkRiver.width / 2 - jetty - pontoon / 2);
  batch.box(
    px,
    -0.1,
    pz,
    pontoon * 1.6,
    0.35,
    pontoon,
    "#4f5c5e",
    "metal",
    0,
    heading,
  );
  batch.box(
    px,
    -0.02,
    pz,
    pontoon * 1.5,
    0.08,
    pontoon * 0.9,
    "#8a7a62",
    "concrete",
    0,
    heading,
  );
  // The launch lies along the river beside the pontoon.
  const along = Math.atan2(near.dx, near.dz),
    ux = Math.sin(along),
    uz = Math.cos(along),
    { launch } = RIVERSIDE,
    [lx, lz] = at(parkRiver.width / 2 - jetty - pontoon - launch.beam / 2 - 1);
  batch.box(
    lx,
    0.4,
    lz,
    launch.beam,
    1.6,
    launch.length,
    "#f1efe6",
    "enamel",
    0,
    along,
  );
  batch.box(
    lx,
    -0.1,
    lz,
    launch.beam * 1.02,
    0.6,
    launch.length * 1.01,
    "#3f6f8f",
    "enamel",
    0,
    along,
  );
  for (let d = 0; d < launch.decks; d++) {
    const y = 1.2 + d * launch.deck + launch.deck / 2;
    batch.box(
      lx,
      y,
      lz,
      launch.beam * 0.92,
      launch.deck * 0.9,
      launch.length * (0.8 - d * 0.12),
      "#f6f4ec",
      "enamel",
      0,
      along,
    );
    const reach = Math.floor(
      (launch.length * (0.8 - d * 0.12)) / 2 / 2.4 - 0.3,
    );
    for (let w = -reach; w <= reach; w++)
      for (const side of [-1, 1])
        batch.box(
          lx + ux * w * 2.4 + uz * side * launch.beam * 0.47,
          y + 0.2,
          lz + uz * w * 2.4 - ux * side * launch.beam * 0.47,
          0.06,
          0.8,
          1.4,
          "#2e4b5a",
          "glazing",
          0,
          along,
        );
  }
  batch.box(
    lx,
    1.2 + launch.decks * launch.deck + 0.12,
    lz,
    launch.beam,
    0.25,
    launch.length * 0.7,
    "#c45b3c",
    "metal",
    0,
    along,
  );
  // Country boats out on the water, each with its mast and sail.
  for (const boat of RIVERSIDE.boats) {
    const across = parkRiver.width / 2 - parkRiver.width * (0.5 + boat.out);
    const [bx, bz] = at(across);
    const x = bx + ux * boat.along,
      z = bz + uz * boat.along;
    batch.box(
      x,
      0.05,
      z,
      2.2,
      0.7,
      boat.length,
      "#6b4f35",
      "concrete",
      0,
      along,
    );
    batch.box(
      x,
      0.45,
      z,
      1.6,
      0.3,
      boat.length * 0.3,
      "#8f7a52",
      "concrete",
      0,
      along,
    );
    batch.cyl(
      x,
      0.2 + boat.sail / 2,
      z,
      0.12,
      boat.sail,
      0.12,
      "#5b4631",
      "concrete",
    );
    batch.box(
      x + uz * 0.1,
      0.9 + boat.sail / 2,
      z - ux * 0.1,
      0.05,
      boat.sail * 0.8,
      boat.sail * 0.55,
      "#d9c9a3",
      "concrete",
      0,
      along,
    );
  }
  batch.flush(false);
  const [sx, sz] = at(edge + 4);
  sign(
    group,
    sx,
    2.2,
    sz,
    3.4,
    0.8,
    label("Ghat · ঘাট", parkRiver.name + " landing · design"),
    {
      two: true,
      ry: heading,
    },
  );
}
