import { homestead } from "./roadside-art.js";
import { scatter } from "../core/scatter.js";
import { Frame } from "./outdoor-kit.js";
import { LANDSCAPE } from "../shared/perimeter-layout.js";
import { ROADSIDE } from "../shared/road-clearance.js";
const borderSteel = "#48616b";
const CROPS = ["#8fae55", "#a2ab5c", "#7fa04f", "#b0ad62"];
// Clumps of reed or grass along a wet edge, `long` metres in local x.
export function reeds(b, { x = 0, y = -0.06, z = 0, long, seed = 3 }) {
  const random = scatter(Math.abs(seed) + 17);
  for (let at = 0.3; at < long; at += 0.55 + random() * 0.9) {
    const size = 0.34 + random() * 0.42;
    b.add(
      "plant-grass-tuft",
      x - long / 2 + at,
      y,
      z + (random() - 0.5) * 0.4,
      size * 1.1,
      size,
      size * 1.1,
      random() < 0.3 ? "#c3bd7a" : "#9db566",
      "leaf-blade",
      0,
      random() * 3,
    );
  }
}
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
const channel = strip(32, 7.8, "#61735a", "open-water");
const plot = strip(24, 14, "#8fae55", "paddy");
export const landForms = {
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
  access: strip(8.2, 9.6, "#676d6c", "asphalt", 0.14),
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
  // A spun concrete pole with a galvanised cross-arm on braces, three pin
  // insulators and its number plate.
  pole(batch, { x = 0, z = 0, sample }) {
    const b = new Frame(batch).at(x, 0, z),
      top = 7.75;
    b.add(
      "taper",
      0,
      top / 2 - 0.1,
      0,
      0.33,
      top + 0.2,
      0.33,
      "#b9b4a6",
      "concrete",
    );
    b.box(0, top - 0.5, 0, 0.1, 0.1, 1.7, "#a9b1b0");
    for (const s of [-1, 1])
      b.beam(
        [0.08, top - 1.1, 0],
        [0.06, top - 0.52, s * 0.52],
        0.045,
        "#a9b1b0",
        "metal",
        "cylLow",
      );
    b.cyl(0, top - 0.5, 0, 0.27, 0.06, 0.27, "#8b9493");
    for (const offset of [-0.64, 0, 0.64]) {
      const foot = offset ? top - 0.45 : top;
      b.beam(
        [0, foot, offset],
        [0, 7.3, offset],
        0.03,
        "#7e8786",
        "metal",
        "cylLow",
      );
      b.add("cone", 0, 7.27, offset, 0.15, 0.09, 0.15, "#6f4536");
      b.add("cone", 0, 7.34, offset, 0.11, 0.1, 0.11, "#6f4536");
    }
    b.box(-0.145, 2, 0, 0.012, 0.22, 0.16, "#e3c14a");
    if (!sample) return;
    // Steel hoops hold the earth wire and the danger plate.
    for (const y of [1.84, 2.16]) b.cyl(0, y, 0, 0.3, 0.02, 0.3, "#8b9493");
    b.beam(
      [0.14, 0, 0.05],
      [0.09, top - 0.5, 0.05],
      0.014,
      "#5f6a6a",
      "metal",
      "cylLow",
    );
  },
  cable(batch, { x = 0, z = 0, span = 32 }) {
    const pieces = 8;
    for (const offset of [-0.64, 0, 0.64]) {
      const line = (t) => [x + span * t, 7.38 - 4.4 * t * (1 - t), z + offset];
      for (let i = 0; i < pieces; i++)
        batch.beam(
          line(i / pieces),
          line((i + 1) / pieces),
          0.023,
          "#4f5753",
          "enamel",
          "cylLow",
        );
    }
  },
  home(
    batch,
    {
      x = 0,
      z = 0,
      heading = 0,
      base = 0,
      seed = 142,
      side = 1,
      part,
      atlas,
      sample,
    },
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
    homestead(batch, x, z, heading, base, seed, side, part, sample);
  },
  shed(batch, opts) {
    landForms.home(batch, { ...opts, part: "shed" });
  },
  local: strip(32, 6.4, "#676d6c", "asphalt"),
  verge: strip(32, 8.4, "#a3906c", "earth"),
  track: strip(32, 3.1, "#a8956f", "earth"),
  canal(batch, options) {
    channel(batch, options);
    if (!options.sample) return;
    // The park lays earth beside the channel as verges and bunds of its own.
    const b = new Frame(batch);
    for (const s of [-1, 1]) {
      b.box(0, -0.02, s * 5.1, 32, 0.3, 2.5, "#8d8460", "earth");
      reeds(b, { x: 0, z: s * 4.1, long: 31, seed: 31 + s });
    }
  },
  bund: strip(20, 0.48, "#8b7f58", "earth"),
  // Young rice: rows of hills over wet mud, with standing rows that the
  // layout draws as `furrow`.
  field(batch, options) {
    plot(batch, options);
    if (options.sample)
      for (let z = -6.4; z <= 6.4; z += 0.55)
        landForms.furrow(batch, { z, y: 0.02, w: 23.4, col: "#8fae55" });
  },
  furrow(
    batch,
    { x = 0, y = 0, z = 0, w = 20, l = 0.32, heading = 0, col = "#8fae55" },
  ) {
    const along = w >= l,
      long = along ? w : l,
      b = new Frame(batch).at(x, y, z, heading + (along ? Math.PI / 2 : 0)),
      n = Math.max(1, Math.round(long / 2.4));
    for (let i = 0; i < n; i++)
      b.add(
        "plant-grass-row",
        0,
        -0.03,
        (long * (i + 0.5)) / n - long / 2,
        0.5,
        0.5 + 0.06 * Math.sin(i * 5 + x + z),
        long / n,
        col,
        "leaf-blade",
      );
  },
  // A village pond: a worn earth rim, green water, reeds and water hyacinth
  // in one corner, and a few brick steps for bathing and washing.
  pond(batch, { x = 0, z = 0, heading = 0, seed = 12 }) {
    const { width, depth } = ROADSIDE.pond,
      b = new Frame(batch).at(x, 0, z, heading),
      random = scatter(seed);
    b.box(0, -0.2, 0, width, 0.1, depth, "#8a8160", "earth");
    b.box(0, -0.12, 0, width - 1.9, 0.08, depth - 1.9, "#5f7355", "open-water");
    for (const s of [-1, 1]) {
      b.box((s * (width - 1)) / 2, -0.1, 0, 1, 0.24, depth, "#86805a", "earth");
      b.box(
        0,
        -0.1,
        (s * (depth - 1)) / 2,
        width - 2,
        0.24,
        1,
        "#86805a",
        "earth",
      );
      reeds(b.at((s * (width - 1.7)) / 2, 0, 0, Math.PI / 2), {
        long: depth - 2,
        seed: seed + s,
      });
      reeds(b, {
        z: (s * (depth - 1.7)) / 2,
        long: width - 2,
        seed: seed + 9 * s,
      });
    }
    for (let i = 0; i < 42; i++) {
      const r = Math.sqrt(random()) * 3.1,
        a = random() * Math.PI * 2,
        size = 0.2 + random() * 0.22;
      b.add(
        "disc",
        width / 2 - 3.1 + Math.cos(a) * r * 0.62,
        -0.07,
        depth / 2 - 3 + Math.sin(a) * r * 0.6,
        size,
        0.02,
        size * 0.85,
        i % 3 ? "#5f8a3d" : "#77a04b",
      );
    }
    for (let i = 0; i < 4; i++)
      b.box(
        -width / 2 + 1.0 + i * 0.34,
        0.06 - i * 0.075,
        -1.5,
        0.36,
        0.14,
        2.2,
        "#a0654f",
        "masonry",
      );
  },
  crops(batch, { x = 0, z = 0, heading = 0, seed = 5 }) {
    const { width, depth } = ROADSIDE.crops,
      b = new Frame(batch).at(x, 0, z, heading),
      tint = CROPS[Math.abs(seed) % CROPS.length];
    b.box(0, -0.15, 0, width, 0.1, depth, tint, "paddy");
    for (const s of [-1, 1]) {
      b.box(
        (s * width) / 2,
        -0.1,
        0,
        0.48,
        0.24,
        depth + 0.48,
        "#8b7f58",
        "earth",
      );
      b.box(0, -0.1, (s * depth) / 2, width, 0.24, 0.48, "#8b7f58", "earth");
    }
    for (let u = -width / 2 + 0.7; u < width / 2 - 0.4; u += 0.62)
      landForms.furrow(b, {
        x: u,
        y: -0.1,
        w: 0.32,
        l: depth - 0.7,
        col: tint,
      });
  },
};
