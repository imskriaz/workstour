// The camera targets the ground. Scale is measured across that point, in
// metres per CSS pixel. Both picking and drawing use this same perspective.
export const mapFieldOfView = 34;
const halfAngle = (mapFieldOfView * Math.PI) / 360;

function smooth(min, max, value) {
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

export function mapProjection(cx, cz, mpp, width, height, targetY = 0) {
  const halfW = width / 2,
    halfH = height / 2,
    slope = Math.tan(halfAngle) / halfH,
    distance = mpp / slope,
    angle =
      (1 - smooth(0.48, 2.4, mpp)) * (0.51 + 0.49 * smooth(0.16, 0.34, mpp)),
    tilt = angle * 0.98,
    bearing = angle * 0.52,
    facing = Math.cos(bearing),
    across = Math.sin(bearing),
    rise = Math.cos(tilt),
    run = Math.sin(tilt);
  function ground(px, py) {
    const depth = (py - halfH) * slope,
      v = (depth * distance) / (rise + depth * run),
      u = (px - halfW) * slope * (distance - v * run);
    return [cx + u * facing + v * across, cz - u * across + v * facing];
  }
  function project(x, y, z) {
    y -= targetY;
    const dx = x - cx,
      dz = z - cz,
      v = dx * across + dz * facing,
      depth = distance - v * run - y * rise;
    if (depth <= 1) return null;
    const scale = slope * depth;
    return [
      halfW + (dx * facing - dz * across) / scale,
      halfH + (v * rise - y * run) / scale,
      depth,
    ];
  }
  const points = [
    ground(0, 0),
    ground(width, 0),
    ground(width, height),
    ground(0, height),
  ];
  const xs = points.map(([x]) => x),
    zs = points.map(([, z]) => z),
    left = Math.min(...xs),
    top = Math.min(...zs);
  return {
    ground,
    project,
    footprint: [left, top, Math.max(...xs) - left, Math.max(...zs) - top],
    target: [cx, targetY, cz],
    eye: [
      cx + across * run * distance,
      targetY + rise * distance,
      cz + facing * run * distance,
    ],
    up: [-across * rise, run, -facing * rise],
    bearing,
    width,
    height,
  };
}

// The point of the screen a chosen place is brought to: the middle of the
// map, or of the part beside or below a panel that covers the middle.
export function clearMiddle(width, height, insets = {}) {
  const { left = 0, right = 0, top = 0, bottom = 0 } = insets,
    middle = [width / 2, height / 2],
    room = 60;
  if (left > middle[0] - room) middle[0] = (width + left - right) / 2;
  if (Math.max(top, bottom) > middle[1] - room)
    middle[1] = (height + top - bottom) / 2;
  return middle;
}

// Where the map's centre must be for a place to stand at a point of the
// screen. `elevation` is the live camera's; null is the flat drawing.
export function centreFor(place, at, mpp, width, height, elevation = null) {
  const [x, z] = place;
  if (elevation === null)
    return [x - (at[0] - width / 2) * mpp, z - (at[1] - height / 2) * mpp];
  const [groundX, groundZ] = mapProjection(
    x,
    z,
    mpp,
    width,
    height,
    elevation,
  ).ground(...at);
  return [2 * x - groundX, 2 * z - groundZ];
}
