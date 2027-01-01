import { drawOutdoor } from "./outdoor-forms.js";
import { serviceLayout } from "../shared/service-layout.js";
// The yard services are authored for the campus that lists them; a site
// without them, or without a utilities building, has none drawn yet.
export function facilities(root, batch, addbox, targets, site) {
  if (!site.facilities.length || !site.service) return { update() {} };
  const animated = [];
  const near = (x, z, run) => animated.push({ x, z, run });
  serviceLayout(site, (kind, placement) =>
    drawOutdoor(batch, kind, { ...placement, site, near, addbox }),
  );
  return {
    update(time, player) {
      for (const { x, z, run } of animated)
        if (Math.hypot(x - player.x, z - player.z) < 78) run(time);
    },
  };
}
