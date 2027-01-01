import { stripes } from "../shared/yard-plan.js";
import { strip } from "./outdoor-land.js";
function ground(
  batch,
  { x = 0, z = 0, w = 32, l = 32, col = "#879961", off = 0 },
) {
  batch.box(x, -0.11 + off, z, w, 0.18, l, col, off ? "paving" : "lawn");
}
function mark(tint, w, l) {
  return (
    batch,
    { x = 0, y = 0, z = 0, w: width = w, l: length = l, col = tint, h, surf },
  ) =>
    h
      ? batch.box(x, y, z, width, h, length, col, surf)
      : batch.floorPaint(x, y, z, width, length, col);
}
const ivory = "#e4ddc0";
export const pavingForms = {
  lawn: ground,
  apron(batch, p) {
    ground(batch, { w: 20, l: 12, col: "#bdc6ba", off: 0.035, ...p });
  },
  street: strip(8, 32, "#60696b", "asphalt", 0.18),
  walk: strip(1.8, 24, "#cec9b4", "paving", 0.18),
  dash: mark(ivory, 0.13, 3),
  kerb: mark("#e1d9c3", 0.18, 20),
  drain(
    batch,
    { horizontal = false, drain = { x: 0, z: 0, w: 0.21, l: 24 }, y = 0 },
  ) {
    const paint = ({ x, z, w, l }, y, tint) =>
      batch.floorPaint(x, y, z, w, l, tint);
    paint(drain, y, "#434b48");
    const span = horizontal ? drain.w : drain.l;
    for (let at = 6; at < span - 1; at += 12) {
      const along = at - span / 2;
      const grate = horizontal
        ? { x: drain.x + along, z: drain.z, w: 0.85, l: 0.32 }
        : { x: drain.x, z: drain.z + along, w: 0.32, l: 0.85 };
      paint(grate, y + 0.004, "#222f32");
      for (let i = -2; i <= 2; i++) {
        const bar = i * 0.155;
        paint(
          horizontal
            ? { ...grate, x: grate.x + bar, w: 0.072 }
            : { ...grate, z: grate.z + bar, l: 0.072 },
          y + 0.008,
          "#78817e",
        );
      }
    }
  },
  crossing(batch, { x = 0, z = 0, width = 4.8, length = 8 }) {
    for (let i = 0; i < stripes.count; i++)
      batch.floorPaint(
        x + stripes.pitch * (i + 0.5) - width / 2,
        0.037,
        z,
        stripes.width,
        length - 2 * stripes.inset,
        ivory,
      );
  },
  hump(batch) {
    for (let i = 0; i < 12; i++)
      batch.box(i * 0.5, 0, 0, 0.5, 0.08, 0.46, i % 2 ? "#dbaf45" : "#353d40");
  },
};
