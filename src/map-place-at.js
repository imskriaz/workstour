// What the map is looking at: the campus under the middle of the view, its
// hall when close enough to tell halls apart, and a floor of it when closer
// still. Zooming by hand follows this, so the panel names what is in view.
import { DIVISIONS, FLOORS } from "../shared/campus.js";
import { fallbackHall } from "./map-art.js";

// Metres per pixel at which a campus, then a hall, then a floor is in view.
export const MAP_PLACE_SCALE = { campus: 4.6, hall: 0.7, floor: 0.24 };

export function placeAt(metres, [x, z], candidates, current = {}) {
  if (metres > MAP_PLACE_SCALE.campus) return {};
  const c = candidates.find(
    (c) =>
      x >= c.origin.x + c.bounds.x0 &&
      x <= c.origin.x + c.bounds.x1 &&
      z >= c.origin.z + c.bounds.z0 &&
      z <= c.origin.z + c.bounds.z1,
  );
  if (!c) return { outside: true };
  if (metres >= MAP_PLACE_SCALE.hall) return { campus: c };
  const b = c.buildings
    .map((id) => DIVISIONS[id - 1])
    .find((b) => {
      const hall = b.form?.eave ?? fallbackHall,
        lx = x - c.origin.x - b.x,
        lz = z - c.origin.z - b.z;
      return lx >= hall.x0 && lx <= hall.x1 && lz >= hall.z0 && lz <= hall.z1;
    });
  if (!b || metres >= MAP_PLACE_SCALE.floor) return { campus: c, building: b };
  const floor =
    current.building === b && current.floor
      ? current.floor
      : FLOORS[b.first - 1];
  return { campus: c, building: b, floor };
}
