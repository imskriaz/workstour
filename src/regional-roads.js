import { drawOutdoor } from "./outdoor-forms.js";
// The trunk and gate roads beyond a campus's fence, with their verges, in
// the campus's own coordinates. Drawn at every campus on the network, so the
// road a car leaves by is there before it leaves.
import { Group } from "three";
import { onRoadNetwork } from "../shared/road-clearance.js";
import { Batch } from "./render-kit.js";
import { regionalLayout } from "../shared/region-layout.js";
export function regionalRoadsAround(parent, site) {
  if (!onRoadNetwork(site.slug)) return null;
  const group = new Group(),
    batch = new Batch(group);
  group.name = "Regional roads";
  parent.add(group);
  regionalLayout(site, (options) => drawOutdoor(batch, "trunk", options));
  batch.flush(false);
  return group;
}
