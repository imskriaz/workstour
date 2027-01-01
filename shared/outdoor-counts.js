import { outdoorObjects } from "../core/outdoor-objects.js";
import { roofLayout } from "../core/roof-layout.js";
import { RIVERSIDE } from "../core/river-landing.js";
import { siteOf } from "./site.js";
import { CAMPUSES } from "./campus.js";
import { truckFleet } from "./traffic.js";
import { boundaryGarden, yardPlan } from "./yard-plan.js";
import { serviceLayout } from "./service-layout.js";
import {
  fenceLayout,
  lampLayout,
  postSides,
  dockBays,
  apronMargin,
} from "./boundary-layout.js";
import { gardenLayout } from "./garden-layout.js";
import { perimeterLayout, LANDSCAPE } from "./perimeter-layout.js";
import { regionalLayout } from "./region-layout.js";
import { nearestOnRiver, riverCrossings } from "./river.js";
import { roadNetwork, onRoadNetwork } from "./road-clearance.js";

// Count layout placements once, independent of LOD and visitor permissions.
// Ride-only scenery is regional and has no campus placement.
export function outdoorCounts(site) {
  const counts = Object.fromEntries(outdoorObjects.map(({ id }) => [id, 0])),
    lengths = {};
  const add = (id, n = 1) => {
    if (!Object.hasOwn(counts, id))
      throw Error(site.slug + " unknown placement " + id);
    counts[id] += n;
  };
  const { bounds, gate, buildings } = site;
  const width = bounds.x1 - bounds.x0,
    depth = bounds.z1 - bounds.z0;
  for (const id of ["sky", "terrain", "header", "lawn", "access"]) add(id);
  lengths.terrain = Math.max(width, depth) + 2 * LANDSCAPE.ground;
  lengths.header = width - 9;
  lengths.lawn = Math.max(
    width + 2 * apronMargin.side,
    depth + apronMargin.north + apronMargin.south,
  );
  fenceLayout(site, () => add("fence"));
  lampLayout(site, () => add("lamp"));
  if (gate) {
    for (const id of ["gate", "reception", "booth", "boom", "apron"]) add(id);
    add("bollard", postSides.length);
  }
  if (!onRoadNetwork(site.slug)) add("locked");
  if (site.carts) {
    add("cart");
    add("stop", site.carts.stops.length);
  }
  if (site.loop) add("truck", truckFleet(site.loop).length);
  add("footbridge", site.walk.bridges.length);
  for (const d of buildings) {
    add("building");
    add("apron");
    if (!d.groundOnly && d.last > d.first) add("stair");
    if (d.form && !d.form.inherited)
      for (const item of roofLayout(d.form).equipment) add(item.kind);
  }
  if (site.service && site.slug === "park") {
    add("dock");
    add("weighbridge");
    add("apron");
    add("bollard", postSides.length * dockBays.length);
  }
  serviceLayout(site, (id) => add(id));
  const { streets, walks, crossings } = yardPlan(site);
  add("walk", walks.length);
  add("crossing", crossings.length);
  for (const s of streets) {
    add("street");
    add("drain", s.edges.length);
    add("kerb", s.edges.length);
    add("dash", s.dashes.length);
    lengths.street = Math.max(lengths.street ?? 0, s.to - s.from);
  }
  for (const p of boundaryGarden(site)) {
    add(p.species);
    add("hedge");
  }
  if (site.garden) {
    gardenLayout(
      () => 0.5,
      () => add("bed"),
      (x, z, size, palm) => add(palm ? "palm" : "gardenTree"),
    );
    add("swale");
  }
  perimeterLayout(
    site,
    () => (kind, p) => {
      add(kind);
      if (kind === "home") {
        add("banana");
        add("shed");
      }
      if (kind === "cable")
        lengths.cable = Math.max(lengths.cable ?? 0, p.span);
    },
    () => {},
  );
  regionalLayout(site, ({ span }) => {
    add("trunk");
    lengths.trunk = Math.max(span, lengths.trunk ?? 0);
  });
  const { origin } = site;
  if (
    nearestOnRiver(origin.x + (gate?.x ?? 0), origin.z + bounds.z1).distance <=
    RIVERSIDE.reach
  ) {
    add("river");
    add("bank");
    for (const { x, z, dx, dz } of roadNetwork())
      if (
        riverCrossings([
          { x, z },
          { x: x + dx, z: z + dz },
        ]).length
      )
        add("bridge");
    if (site.arrival) {
      for (const id of ["ghat", "jetty", "launch"]) add(id);
      add("nouka", RIVERSIDE.boats.length);
    }
  }
  return { counts, lengths };
}
export function outdoorInventory() {
  return CAMPUSES.map(({ slug, name }) => ({
    slug,
    name,
    ...outdoorCounts(siteOf(slug)),
  }));
}
export function networkLength() {
  return roadNetwork().reduce((n, r) => n + r.length, 0);
}
