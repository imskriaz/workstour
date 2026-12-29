import { aabb } from "./boxes.js";

// Design dimensions in metres. The arrival hall's leaf runs on the inside
// of its glazed wall, behind the projecting window trim and security post.
const standard = Object.freeze({
  z: 13.02,
  depth: 0.19,
  width: 3.38,
  travel: 3.5,
});
const arrival = Object.freeze({ ...standard, z: 12.66, inside: true });

export function entranceTrack(building) {
  return building.registerSlug === "visitor-centre" ? arrival : standard;
}

export function trackClearance(d, y) {
  const track = entranceTrack(d);
  if (!track.inside) return null;
  // Reserve the full parked panel, labels and handle on the hall side.
  // The doorway itself continues to record crossings at the original sill.
  return aabb(d.x - track.travel, y + 2, d.z + track.z, track.width, 4, 0.45);
}

// Keep the existing crossing plane at the hall entrance. The inside face
// also stops an exiting visitor before they can walk into the closed leaf.
export function closedEntrance(d, sill) {
  const track = entranceTrack(d);
  return track.inside ? { ...sill, z0: d.z + track.z - track.depth / 2 } : sill;
}
