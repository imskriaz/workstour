import { drawOutdoor } from "./outdoor-forms.js";
import { yardPlan } from "./yard-plan.js";
import { CAMPUS_ROAD } from "../core/yard-layout.js";
import { GATEHOUSE } from "../core/world.js";

// Flush details are painted rather than raised obstructions. All elevations,
// drain dimensions and paint widths are design dimensions in metres.
export function yardPaving(site, batch, overview) {
  const { streets, walks, crossings } = yardPlan(site);
  const slab = ({ x, z, w, l }, height, col, surface) =>
    drawOutdoor(batch, surface === "asphalt" ? "street" : "walk", {
      x,
      y: height - 0.09,
      z,
      w,
      l,
      col,
    });
  for (const { horizontal, parts } of streets)
    for (const road of parts)
      slab(road, horizontal ? 0 : 0.001, "#60696b", "asphalt");
  for (const walk of walks) slab(walk, 0.021, "#cec9b4", "paving");
  for (const { horizontal, dashes, edges } of streets) {
    for (const dash of dashes)
      drawOutdoor(batch, "dash", { ...dash, y: 0.024 });
    if (overview) continue;
    for (const { kerb, drain } of edges) {
      const y = horizontal ? 0.029 : 0.032;
      drawOutdoor(batch, "kerb", { ...kerb, y });
      drawOutdoor(batch, "drain", { horizontal, drain, y });
    }
  }
  for (const cross of crossings) drawOutdoor(batch, "crossing", cross);
  if (site.gate && walks.length) {
    const { gate } = site;
    const start = gate.z - GATEHOUSE.apron.length / 2,
      end = site.roads.eastWest.at(-1) + CAMPUS_ROAD.eastWestWidth / 2;
    if (start > end) {
      slab(
        {
          x: gate.x,
          z: (start + end) / 2,
          w: GATEHOUSE.apron.width,
          l: start - end,
        },
        0.008,
        "#868c88",
        "asphalt",
      );
    }
  }
}
