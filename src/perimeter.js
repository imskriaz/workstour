import { drawOutdoor } from "./outdoor-forms.js";
import { Group } from "three";
import { Batch } from "./render-kit.js";
import { LANDSCAPE, perimeterLayout } from "../shared/perimeter-layout.js";
import { onRoadNetwork } from "../shared/road-clearance.js";
export { LANDSCAPE };
// A low floodplain surrounds the park. These features sit beyond the walk limits.
export function perimeter(parent, site) {
  const gate = site.gate ?? { x: (site.bounds.x0 + site.bounds.x1) / 2 },
    limit = site.bounds;
  const group = new Group();
  group.name = "Landscape beyond the works";
  parent.add(group);
  const base = new Batch(group),
    { ground: reach } = LANDSCAPE;
  drawOutdoor(base, "terrain", {
    x: (limit.x0 + limit.x1) / 2,
    z: (limit.z0 + limit.z1) / 2,
    w: limit.x1 - limit.x0 + 2 * reach,
    l: limit.z1 - limit.z0 + 2 * reach,
  });
  drawOutdoor(base, "access", { x: gate.x, y: -0.066, z: limit.z1 + 4.8 });
  if (!onRoadNetwork(site.slug)) drawOutdoor(base, "locked", { gate, limit });
  base.flush(false);
  const sections = [];
  let chunk, batch;
  perimeterLayout(
    site,
    () => {
      chunk = new Group();
      group.add(chunk);
      batch = new Batch(chunk);
      return (kind, p) => drawOutdoor(batch, kind, p);
    },
    (x, z) => {
      batch.flush(false);
      sections.push({ chunk, x, z });
    },
  );
  return (player) => {
    for (const { chunk, x, z } of sections)
      chunk.visible = Math.hypot(player.x - x, player.z - z) < 205;
  };
}
