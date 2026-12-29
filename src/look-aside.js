// The middle of the view at eye height is where a conversation puts the
// person. The panel takes part of the view, so the visitor looks a little
// past them: how far, in radians, for a view this size.
const LENS = Math.tan((33 * Math.PI) / 180);
export function lookAside(panel, width, height, object = false) {
  const focal = height / 2 / LENS,
    middle = { x: width / 2, y: height / 2 },
    clear =
      middle.x > panel.left - 40 &&
      middle.x < panel.right + 40 &&
      middle.y > panel.top - 60;
  // A bottom sheet can leave the midpoint clear but cover the lower half
  // of a machine. Centre it in the available space after phone rotation.
  if (
    object &&
    height > width &&
    panel.bottom >= height * 0.9 &&
    panel.left <= width * 0.3 &&
    panel.right >= width * 0.7
  )
    return {
      yaw: 0,
      pitch: Math.atan(Math.min(0, panel.top * 0.6 - middle.y) / focal),
    };
  if (!clear) return { yaw: 0, pitch: 0 };
  // Beside the panel where that leaves more room, or above it.
  return panel.left > width * 0.3
    ? { yaw: -Math.atan((middle.x - panel.left * 0.62) / focal), pitch: 0 }
    : { yaw: 0, pitch: -Math.atan((middle.y - panel.top * 0.6) / focal) };
}
