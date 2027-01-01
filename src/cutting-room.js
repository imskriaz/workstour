import { aabb } from "../shared/traversal.js";
import { hoverNote } from "./hover-note.js";
import { label, sign } from "./render-kit.js";

const safetyYellow = "#e7c16b";
const fixtures = {
  receipt: ["Lay handoff", "From spreading · match the lay sheet"],
  release: ["Cut panels", "Interlining to fusing · other panels to numbering"],
  waste: ["Cutting waste", "Weigh and enter in the cutting report"],
};

export function cuttingAisles(batch, { aisle, slab }) {
  const { half, front, rear } = aisle,
    { x0, x1, z0, z1 } = slab,
    stripe = 0.12,
    stripeY = 0.049;
  for (const x of [-half + stripe / 2, half - stripe / 2])
    batch.floorPaint(
      x,
      stripeY,
      (rear + front) / 2,
      stripe,
      front - rear,
      safetyYellow,
    );
  for (const z of [front - stripe / 2, rear + stripe / 2])
    for (const [lo, hi] of [
      [x0, -half],
      [half, x1],
    ])
      batch.floorPaint(
        (lo + hi) / 2,
        stripeY,
        z,
        hi - lo,
        stripe,
        safetyYellow,
      );
  for (const z of [z0 + 0.64, 0, z1 - 0.64])
    for (const side of [-1, 1])
      batch.floorPaint(
        side * 0.21,
        0.0605,
        z,
        0.085,
        0.66,
        "#f4edce",
        -side * 0.67,
      );
}

export function cuttingFixtures(batch, group, floor, boxes, targets) {
  for (const { id, x, z, width, depth, height } of floor.fitOut.fixtures ??
    []) {
    const [title, detail] = fixtures[id];
    const waste = id === "waste",
      y = waste ? 0.35 : 0.78,
      base = waste ? "#667c73" : "#51676a";
    batch.box(x, y, z, width, 0.09, depth, base, "metal");
    for (const dx of [-width / 2 + 0.09, width / 2 - 0.09])
      for (const dz of [-depth / 2 + 0.09, depth / 2 - 0.09])
        batch.box(x + dx, y / 2, z + dz, 0.06, y, 0.06, base, "metal");
    if (waste) {
      for (const side of [-1, 1]) {
        batch.box(
          x + (side * (width - 0.04)) / 2,
          0.58,
          z,
          0.04,
          0.48,
          depth,
          base,
        );
        batch.box(
          x,
          0.58,
          z + (side * (depth - 0.04)) / 2,
          width,
          0.48,
          0.04,
          base,
        );
      }
    }
    const bins = id === "receipt" ? [0] : [-0.25, 0.25];
    for (const dx of bins)
      for (let i = 0; i < 4; i++)
        batch.box(
          x + dx + i * (waste ? 0.025 : 0.005),
          y + 0.054 + i * 0.045,
          z,
          id === "receipt" ? 0.98 : 0.38,
          0.04,
          depth * 0.78,
          ["#536e83", "#81939d", "#788b95", "#9aacae"][i],
          "textile",
          0,
          waste ? i * 0.19 : 0,
        );
    sign(
      group,
      x,
      y - 0.058,
      z + depth / 2 + 0.005,
      width,
      0.16,
      label(title),
      { width: 600 },
    );
    boxes.push(aabb(x, height / 2, z, width, height, depth));
    hoverNote(
      group,
      targets,
      { x, y: height / 2, z, width, height, depth: depth + 0.03 },
      { code: floor.code, floor: floor.id, name: title, holds: detail },
    );
  }
}
