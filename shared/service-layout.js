import { H } from "./campus.js";
import { COMPACT_SERVICE_PLOTS, SERVICE_PLOT } from "../core/yard-layout.js";
// Each emitted placement is drawn and counted once. Design dimensions in metres.
export function serviceLayout(site, place) {
  if (!site.service || !site.facilities.length) return;
  if (site.slug !== "park") {
    for (const { x, z } of site.facilities)
      place("plot", { x, z, ...SERVICE_PLOT });
    return;
  }
  const { power, boiler, water } = COMPACT_SERVICE_PLOTS;
  for (const bay of [power, boiler, water])
    place("yard", { ...bay, thickness: bay === water ? 0.16 : 0.18 });
  for (const x of [-45, -37]) place("transformer", { x });
  place("generator");
  for (const x of [-15.8, -13.75, -11.7]) place("switchgear", { x });
  place("boilerhouse");
  for (const x of [18, 27.7]) {
    place("boiler", { x, z: -20.4 });
    place("chimney", { x });
  }
  for (const x of [36.8, 40.4]) place("feed", { x });
  place("cooling");
  place("equalisation");
  place("aeration");
  place("clarifier");
  place("pump");
  for (const z of [-18.3, -21.8]) place("reserve", { z });
  const d = site.service,
    roof = (d.last - d.first + 1) * H;
  for (const x of [-14, 1.7])
    for (let col = 0; col < 9; col++)
      for (let row = 0; row < 5; row++) {
        const xx = d.x + x + col * 1.47,
          z = d.z + 1.75 + row * 2.97;
        place("solar", { xx, z, roof, col });
      }
  place("inverter", { d, roof });
  place("welfare");
}
