import { homestead } from "./roadside-art.js";
import { LANDSCAPE } from "../shared/perimeter-layout.js";
import { ROADSIDE } from "../shared/road-clearance.js";
const borderSteel = "#48616b";
export function strip(
  width,
  length,
  tone,
  surface = "concrete",
  height = 0.15,
) {
  return (
    batch,
    {
      x = 0,
      y = 0,
      z = 0,
      w = width,
      l = length,
      h = height,
      col = tone,
      surf = surface,
      heading = 0,
    },
  ) => batch.box(x, y, z, w, h, l, col, surf, 0, heading);
}
export const landForms = {
  shrub(
    batch,
    {
      x = 0,
      y = 0,
      z = 0,
      w = 2,
      h = 1,
      l = 1.4,
      col = "#4f6b3d",
      turn = 0,
      detail = true,
    },
  ) {
    batch.add(
      detail ? "crown" : "crownLow",
      x,
      y,
      z,
      w,
      h,
      l,
      col,
      "foliage",
      0.12,
      turn,
    );
  },
  terrain(
    batch,
    {
      x = 0,
      z = 0,
      w = 32,
      l = 32,
      y = LANDSCAPE.top - LANDSCAPE.depth / 2,
      h = LANDSCAPE.depth,
      col = "#6e8056",
    },
  ) {
    batch.box(x, y, z, w, h, l, col, "foliage");
  },
  access: strip(8.2, 9.6, "#5c6563", "enamel", 0.14),
  locked(base, { limit = { z1: 0 }, gate = { x: 0 } }) {
    const boundary = limit.z1 + 0.1;
    for (const [from, to] of [
      [gate.x - 7, gate.x - 0.06],
      [gate.x + 0.06, gate.x + 9],
    ]) {
      const center = (from + to) / 2;
      for (const height of [0.46, 1.18])
        base.box(center, height, boundary, to - from, 0.105, 0.1, borderSteel);
      for (let x = from; x <= to; x += 1)
        base.box(x, 0.66, boundary, 0.09, 1.32, 0.1, borderSteel);
    }
    for (const x of [gate.x - 0.1, gate.x + 0.1])
      base.box(x, 1.16, boundary, 0.12, 0.27, 0.13, "#e1b966", "enamel");
  },
  pole(batch, { x = 0, z = 0 }) {
    batch.add("cylLow", x, 3.82, z, 0.2, 7.75, 0.2, "#b1ada0", "concrete");
    batch.box(x, 7.13, z, 0.16, 0.14, 1.62, "#666f70", "metal");
    for (const offset of [-0.64, 0, 0.64]) {
      batch.add("cylLow", x, 7.28, z + offset, 0.1, 0.23, 0.1, "#bdb6a4");
    }
  },
  cable(batch, { x = 0, z = 0, span = 32 }) {
    for (const offset of [-0.64, 0, 0.64]) {
      const line = (t) => [x + span * t, 7.35 - 4.4 * t * (1 - t), z + offset];
      for (let i = 0; i < 4; i++)
        batch.beam(
          line(i / 4),
          line((i + 1) / 4),
          0.023,
          "#4f5753",
          "metal",
          "cylLow",
        );
    }
  },
  home(
    batch,
    { x = 0, z = 0, heading = 0, base = 0, seed = 142, side = 1, part, atlas },
  ) {
    if (atlas) {
      const props = batch,
        hx = x;
      props.box(hx, 1.35, z, 11, 3.2, 6.8, "#ab8b73", "brick");
      for (const side of [-1, 1])
        props.box(
          hx,
          3.37,
          z + side * 1.8,
          11.9,
          0.2,
          3.99,
          seed < 0.91 ? "#778786" : "#8b7364",
          "metal",
          side * 0.27,
        );
      return;
    }
    homestead(batch, x, z, heading, base, seed, side, part);
  },
  banana(batch, opts) {
    landForms.home(batch, { ...opts, part: "banana" });
  },
  shed(batch, opts) {
    landForms.home(batch, { ...opts, part: "shed" });
  },
  local: strip(32, 6.4, "#5c6563"),
  verge: strip(32, 8.4, "#998e72"),
  track: strip(32, 3.1, "#a39d7c"),
  canal: strip(32, 7.8, "#5d827d", "water"),
  bund: strip(20, 0.48, "#928e66"),
  field: strip(24, 14, "#89965a", "foliage"),
  furrow: strip(20, 0.32, "#89965a", "foliage"),
  pond(b, { x = 0, z = 0, heading = 0 }) {
    const { width, depth } = ROADSIDE.pond;
    b.box(x, -0.17, z, width, 0.04, depth, "#617f77", "glazing", 0, heading);
  },
  crops(b, { x = 0, z = 0, heading = 0 }) {
    const colours = ["#73834d", "#88905a", "#536a46", "#7d8b53"];
    const c = Math.cos(heading),
      s = Math.sin(heading);
    for (let row = -2; row <= 2; row++)
      b.box(
        x + row * c * 2.3,
        -0.13,
        z - row * s * 2.3,
        1.4,
        0.08,
        ROADSIDE.crops.depth,
        colours[(row + 2) % colours.length],
        "foliage",
        0,
        heading,
      );
  },
};
