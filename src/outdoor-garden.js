import { scatter } from "../core/scatter.js";
import { bush } from "./outdoor-planting.js";
const stone = "#d1c7b2",
  LEAF = ["#ffffff", "#f1f5c8", "#e3f0dc", "#ffe9c4"],
  // No colour is a shrub grown for its leaves alone.
  BLOOM = ["#e8577a", null, "#f3a93b", null, "#f4efe6", "#d94b3d", null];
const greens = ["#365f39", "#4b7441", "#67894a", "#547640", "#75934e"];
export const gardenBedForms = {
  bed(
    batch,
    {
      x = 0,
      z = 0,
      w = 9,
      l = 4.3,
      planting = Math.ceil(w * l * 1.5),
      patch,
      sample,
      rand = scatter(621),
    },
  ) {
    batch.box(x, 0.035, z, w, 0.13, l, "#5b4a39", "concrete");
    for (const s of [-1, 1]) {
      batch.box(
        x,
        0.075,
        z + (s * l) / 2,
        w + 0.14,
        0.23,
        0.13,
        stone,
        "concrete",
      );
      batch.box(x + (s * w) / 2, 0.075, z, 0.13, 0.23, l, stone, "concrete");
    }
    // Low shrubs in three sorts, two of them in flower.
    for (let i = 0; i < planting; i++) {
      const size = 0.42 + rand() * 0.4,
        spec = {
          x: x + (rand() - 0.5) * (w - 0.75),
          y: 0.06,
          z: z + (rand() - 0.5) * (l - 0.75),
          w: size * 1.25,
          h: size,
          l: size * 1.25,
          tint: LEAF[i % LEAF.length],
          turn: i * 2.4,
          bloom: BLOOM[i % BLOOM.length],
        };
      bush(patch?.full ?? batch, patch || sample ? "mid" : "low", spec);
      if (patch && i % 3 !== 1) bush(patch.low, "low", spec);
    }
  },
  swale(batch, { rand = scatter(621) }) {
    batch.box(-103, 0.026, -15, 18.7, 0.15, 3.2, "#8d8460", "earth");
    batch.box(-103, 0.11, -15, 17.9, 0.05, 1.31, "#61735a", "open-water");
    for (const side of [-1, 1])
      for (let i = 0; i < 32; i++) {
        const size = 0.55 + rand() * 0.35;
        batch.add(
          "plant-grass-tuft",
          -111.9 + i * 0.56,
          0.08,
          -15 + side * (0.77 + rand() * 0.4),
          size,
          size * 1.25,
          size,
          greens[i % 5],
          "leaf-blade",
          0,
          rand() * 3,
        );
      }
  },
};
