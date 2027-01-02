import { stripes } from "../shared/yard-plan.js";
import { Frame } from "./outdoor-kit.js";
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
// A run of precast pieces; their pattern follows the longer side.
function blocks(surface, tint, height, w, l) {
  return (batch, { x = 0, y = 0, z = 0, w: a = w, l: c = l }) => {
    const along = c >= a;
    batch.box(
      x,
      y - height / 2 + 0.012,
      z,
      along ? a : c,
      height,
      along ? c : a,
      tint,
      surface,
      0,
      along ? 0 : Math.PI / 2,
    );
  };
}
const ivory = "#e4ddc0";
const coverSlabs = blocks("draincover", "#a5a396", 0.05, 0.21, 24);
export const pavingForms = {
  lawn: ground,
  apron(batch, p) {
    ground(batch, { w: 20, l: 12, col: "#bdc6ba", off: 0.035, ...p });
  },
  street: strip(8, 32, "#60696b", "asphalt", 0.18),
  walk: strip(1.8, 24, "#cec9b4", "paving", 0.18),
  dash: mark(ivory, 0.13, 3),
  // Precast blocks, painted by turns, laid low enough for a cart to cross.
  kerb: blocks("kerbstone", "#e9e4d3", 0.05, 0.18, 20),
  drain(
    batch,
    { horizontal = false, drain = { x: 0, z: 0, w: 0.21, l: 24 }, y = 0 },
  ) {
    const paint = ({ x, z, w, l }, y, tint) =>
      batch.floorPaint(x, y, z, w, l, tint);
    coverSlabs(batch, { ...drain, y });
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
  // A bolted rubber speed breaker: rounded modules in two colours, a cat's
  // eye in each, and tapered ends.
  hump(batch) {
    const b = new Frame(batch),
      width = 0.5,
      across = 0.46,
      rise = 0.08;
    for (let i = 0; i < 12; i++) {
      const x = i * width,
        dark = i % 2 === 0;
      b.cyl(
        x,
        0,
        0,
        rise * 2,
        width - 0.008,
        across,
        dark ? "#25292b" : "#e0ab2f",
        "enamel",
        0,
        0,
        Math.PI / 2,
      );
      for (const s of [-1, 1]) {
        // Grooves for grip, a bolt at each side and the reflector.
        for (const g of [0.06, 0.11])
          b.box(
            x,
            rise * Math.sqrt(1 - (g / (across / 2)) ** 2) + 0.002,
            s * g,
            width - 0.1,
            0.006,
            0.012,
            dark ? "#3b4143" : "#b9861f",
          );
        b.cyl(x + 0.17, 0.05, s * 0.165, 0.045, 0.02, 0.045, "#a8afae");
        b.box(x - 0.1, 0.046, s * 0.185, 0.1, 0.022, 0.03, "#f4efdc");
      }
    }
    for (const x of [-width / 2, 11.5 * width])
      b.add("sphere", x, 0, 0, 0.34, rise * 2, across, "#25292b");
  },
};
