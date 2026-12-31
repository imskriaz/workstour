// Shared nearest-neighbor campus tour helpers used by both the hero park map
// and the capability showcase preview so route ordering stays identical.
export function campusCenter(campus) {
  const b = campus.bounds;
  return [
    campus.origin.x + (b.x0 + b.x1) / 2,
    campus.origin.z + (b.z0 + b.z1) / 2,
  ];
}

export function campusTourOrder(campuses) {
  if (campuses.length <= 1) return campuses.slice();
  const remaining = campuses.slice(1);
  const route = [campuses[0]];
  while (remaining.length) {
    const [cx, cz] = campusCenter(route[route.length - 1]);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const [nx, nz] = campusCenter(remaining[i]);
      const d = (nx - cx) ** 2 + (nz - cz) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    route.push(remaining.splice(bestIdx, 1)[0]);
  }
  return route;
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
