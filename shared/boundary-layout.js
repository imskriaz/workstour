export const apronMargin = Object.freeze({ side: 4.5, north: 9.5, south: 5.5 });
export const dockBays = [-6, 4],
  postSides = [-1, 1];
export function fenceLayout({ bounds, gate }, place) {
  for (const z of [bounds.z0, bounds.z1])
    for (let x = bounds.x0; x < bounds.x1; x += 4) {
      if (gate && z === bounds.z1 && Math.abs(x - gate.x) < 8) continue;
      place({ x, z, horizontal: true });
    }
  for (const x of [bounds.x0, bounds.x1])
    for (let z = bounds.z0; z < bounds.z1; z += 4) {
      place({ x, z, horizontal: false });
    }
}
export function lampLayout({ roads }, place) {
  const southRoad = roads?.eastWest.at(-1);
  for (const x of (roads?.northSouth ?? []).filter((_, i) => i % 2))
    for (const z of roads.eastWest) {
      // Keep the post outside both road envelopes. The former one-metre
      // offset put its collision box in the turning lane at each junction.
      const offset = z === southRoad ? 5 : 5.5,
        lampX = x - 5.5,
        at = z - offset;
      place({ lampX, at });
    }
}
