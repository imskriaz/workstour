import { drawOutdoor } from "./outdoor-forms.js";

import { boundaryGarden } from "./yard-plan.js";

// Reuse the local roadside species, with fine branches and mipmapped
// foliage instead of stacks of spheres. The atlas uses the same planting list.
export function yardPlanting(site, batch, overview) {
  for (const plant of boundaryGarden(site)) {
    const options = { ...plant, overview };
    drawOutdoor(batch, plant.species, options);
    drawOutdoor(batch, "hedge", options);
  }
}
