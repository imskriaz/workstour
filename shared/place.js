// Where a visitor last stood, so the next log-in puts them back there
// (request 219). Only a place on the open ground of a public campus is kept:
// inside a floor, in a car or on the road between campuses, the last place on
// foot outside stands, which is the door or the kerb they left from.

// Design values: how often the browser sends the place while the visitor
// moves, and how far they must have moved for it to be sent again.
export const PLACE = Object.freeze({
  saveMs: 20000,
  moveMetres: 4,
  // How long a request about the place may take; a log-in waiting longer
  // starts at the gate.
  readMs: 5000,
});

// How far beyond a campus's own ground a kept place may lie, in metres: its
// approach road and gate apron.
const MARGIN = 60;

// The place a browser reported, or null when it is not one the park keeps.
// `campuses` is the list of public campuses, each with its bounds.
export function cleanPlace(raw, campuses) {
  if (!raw || typeof raw !== "object") return null;
  const campus = campuses.find((c) => c.id === raw.campus);
  if (!campus) return null;
  const { x, z } = raw;
  if (![x, z].every(Number.isFinite)) return null;
  // In the campus's own coordinates, as every position in a scene is.
  const { bounds } = campus;
  const inside =
    x >= bounds.x0 - MARGIN &&
    x <= bounds.x1 + MARGIN &&
    z >= bounds.z0 - MARGIN &&
    z <= bounds.z1 + MARGIN;
  if (!inside) return null;
  const yaw = Number.isFinite(raw.yaw) ? raw.yaw : 0;
  return {
    campus: campus.id,
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    yaw: Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 1000) / 1000,
  };
}

// Whether the visitor has moved far enough from the last place sent.
export const movedFrom = (last, next) =>
  !last ||
  last.campus !== next.campus ||
  Math.hypot(last.x - next.x, last.z - next.z) >= PLACE.moveMetres;
