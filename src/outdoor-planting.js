// The planting: trees, palms, banana clumps, hedges and bushes, each placed
// as instances of the shapes in plant-models.js.
import { scatter } from "../core/scatter.js";
import { HEDGE, PALM_TIP } from "./plant-models.js";

const VARIANTS = 3,
  // A little difference in colour from one tree to the next.
  TINTS = ["#ffffff", "#eef4dc", "#dfead2", "#f6f0d8"],
  // A palm's fronds stay near their full length on a young, short stem.
  FROND = Object.freeze({ part: 0.34, least: 2.1, most: 4.4 }),
  BASE = -0.02;

// How closely a plant is seen: the Library's specimen and a garden beside
// the visitor are fine, the boundary is mid, and the distance is low.
const levelOf = ({ atlas, distant, overview, sample, patch }) =>
  atlas || distant || overview ? "low" : sample || patch ? "fine" : "mid";

// Draws at the level asked for, and a garden's distant stand-in beside it.
function planted(batch, options, draw) {
  const { patch } = options;
  draw(patch?.full ?? batch, levelOf(options));
  if (patch) draw(patch.low, "low");
}

function tree(species, usual) {
  return (batch, options) => {
    const {
        x = 0,
        z = 0,
        size = 1,
        height = usual * size,
        seed = Math.round(x * 31 + z * 17 + 417),
        base = BASE,
        addbox,
      } = options,
      random = scatter(Math.abs(Math.floor(seed * 1000)) + 5),
      variant = Math.floor(random() * VARIANTS),
      turn = random() * Math.PI * 2,
      tint = TINTS[Math.floor(random() * TINTS.length)];
    planted(batch, options, (to, level) => {
      const put = (part, surface, colour) =>
        to.add(
          `plant-${species}-${part}-${variant}-${level}`,
          x,
          base,
          z,
          height,
          height,
          height,
          colour,
          surface,
          0,
          turn,
        );
      put("wood", "bark", "#ffffff");
      put("leaves", "leaf-" + species, tint);
    });
    addbox?.(x, height * 0.2, z, height * 0.08, height * 0.4, height * 0.08);
  };
}

function palm(batch, options) {
  const {
      x = 0,
      z = 0,
      size = 1,
      height = (options.sample ? 12 : 6.25) * size,
      seed = Math.round(x * 31 + z * 17 + 417),
      base = BASE,
      addbox,
    } = options,
    random = scatter(Math.abs(Math.floor(seed * 1000)) + 9),
    turn = random() * Math.PI * 2,
    spread = Math.min(FROND.most, Math.max(FROND.least, height * FROND.part)),
    // `height` is the top of the stem; the turn carries its lean round.
    tip = [
      x + height * (PALM_TIP.x * Math.cos(turn) + PALM_TIP.z * Math.sin(turn)),
      base + height * PALM_TIP.y,
      z + height * (PALM_TIP.z * Math.cos(turn) - PALM_TIP.x * Math.sin(turn)),
    ];
  planted(batch, options, (to, level) => {
    to.add(
      `plant-palm-stem-0-${level}`,
      x,
      base,
      z,
      height,
      height,
      height,
      "#ffffff",
      "palm-bark",
      0,
      turn,
    );
    for (const [part, surface] of [
      ["stalks", "bark"],
      ["leaves", "leaf-palm"],
    ])
      to.add(
        `plant-palm-${part}-0-${level}`,
        ...tip,
        spread,
        spread,
        spread,
        "#ffffff",
        surface,
        0,
        turn * 3,
      );
  });
  addbox?.(x, height / 2, z, 0.5, height, 0.5);
}

function banana(batch, options) {
  const { x = 0, z = 0, height = 3.4, base = 0, seed = 621 } = options,
    random = scatter(seed),
    variant = Math.floor(random() * 2),
    turn = random() * Math.PI * 2;
  planted(batch, options, (to, level) => {
    for (const [part, surface] of [
      ["wood", "bark"],
      ["leaves", "leaf-banana"],
    ])
      to.add(
        `plant-banana-${part}-${variant}-${level}`,
        x,
        base,
        z,
        height,
        height,
        height,
        "#ffffff",
        surface,
        0,
        turn,
      );
  });
}

function hedge(batch, options) {
  const { x = 0, z = 0, horizontal = true } = options,
    turn = horizontal ? 0 : Math.PI / 2,
    { length, height, depth } = HEDGE;
  // Shade between the leaves, so that no daylight shows through.
  batch.box(
    x,
    height / 2 - 0.02,
    z,
    length - 0.16,
    height - 0.12,
    depth - 0.14,
    "#22361f",
    "concrete",
    0,
    turn,
  );
  planted(batch, options, (to, level) =>
    to.add(
      `plant-hedge-leaves-0-${level}`,
      x,
      0,
      z,
      1,
      1,
      1,
      "#ffffff",
      "leaf-hedge",
      0,
      turn,
    ),
  );
}

// A bush filling w × h × l, in blossom where a `bloom` colour is given.
export function bush(batch, level, { x, y, z, w, h, l, tint, turn, bloom }) {
  batch.add(
    `plant-bush-leaves-0-${level}`,
    x,
    y,
    z,
    w,
    h,
    l,
    tint,
    "leaf-hedge",
    0,
    turn,
  );
  if (bloom)
    batch.add(
      `plant-bush-bloom-0-${level}`,
      x,
      y,
      z,
      w,
      h,
      l,
      bloom,
      "bloom",
      0,
      turn,
    );
}
function shrub(batch, options) {
  const { x = 0, y = 0, z = 0, w = 2, h = 1, l = 1.4, turn = 0 } = options,
    level = options.sample ? "fine" : options.detail === false ? "low" : "mid";
  // Callers give the bush's middle; the shape stands on its foot.
  const foot = options.sample ? 0 : y - h / 2;
  bush(batch, level, { x, y: foot, z, w, h, l, tint: "#f2f4e0", turn });
}

export const gardenForms = {
  palm,
  narrow: tree("narrow", 12),
  broadleaf: tree("broadleaf", 12),
  gardenTree: tree("mango", 5.6),
  banana,
  shrub,
  hedge,
};
