import { scatter } from "../core/scatter.js";
import { Batch } from "./render-kit.js";
import { Group } from "three";
const stone = "#d1c7b2",
  bark = "#735d46";
const greens = ["#365f39", "#4b7441", "#67894a", "#547640", "#75934e"];
function crown(
  patch,
  x,
  y,
  z,
  w,
  h,
  l,
  tint,
  surface,
  keepDistant,
  rx,
  ry,
  rz,
) {
  patch.full.add("crown", x, y, z, w, h, l, tint, surface, rx, ry, rz);
  if (keepDistant)
    patch.low.add(
      "crownLow",
      x,
      y,
      z,
      w * 1.16,
      h * 1.07,
      l * 1.16,
      tint,
      surface,
      rx,
      ry,
      rz,
    );
}
function isolated(batch) {
  return { full: batch, low: new Batch(new Group()) };
}
export const gardenBedForms = {
  gardenTree(
    batch,
    {
      x = 0,
      z = 0,
      size = 1,
      palm = false,
      patch = isolated(batch),
      rand = scatter(621),
      addbox = () => {},
    },
  ) {
    const height = (palm ? 6.25 : 4.65) * size;
    batch.beam(
      [x, 0, z],
      [x + 0.23 * size, height, z - 0.2 * size],
      0.33 * size,
      bark,
      "concrete",
    );
    addbox(x, height / 2, z, 0.57 * size, height, 0.57 * size);
    if (palm) {
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const reach = (1.6 + rand() * 0.57) * size,
          tint = greens[i % greens.length];
        for (let j = 0; j < 5; j++) {
          const f = 0.27 + j * 0.16,
            droop = -0.42 + Math.sin(f * Math.PI) * 0.77 - f * 0.5;
          crown(
            patch,
            x + 0.23 * size + dx * f * reach,
            height + droop * size,
            z - 0.2 * size + dz * f * reach,
            0.81 * size,
            0.17 * size,
            (0.49 - j * 0.05) * size,
            tint,
            "foliage",
            j % 2 === 0,
            0,
            -a,
            0.1 - j * 0.105,
          );
        }
      }
      return;
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        r = (0.48 + rand() * 0.76) * size;
      const bx = x + Math.cos(a) * r,
        bz = z + Math.sin(a) * r;
      const y = height + (rand() - 0.48) * 1.08 * size;
      batch.beam(
        [x, height * 0.54, z],
        [bx, y, bz],
        0.105 * size,
        bark,
        "concrete",
        "cylLow",
      );
      crown(
        patch,
        bx,
        y,
        bz,
        2.4 * size,
        1.75 * size,
        2.25 * size,
        greens[i % 5],
        "foliage",
        true,
        0.3,
        a,
        -0.16,
      );
      for (let j = 0; j < 3; j++)
        crown(
          patch,
          bx + (rand() - 0.5) * 1.75 * size,
          y + (0.35 + rand() * 0.95) * size,
          bz + (rand() - 0.5) * 1.75 * size,
          1.48 * size,
          1.07 * size,
          1.3 * size,
          greens[(i + j + 1) % 5],
          "foliage",
          j === 1,
        );
    }
  },
  bed(
    batch,
    {
      x = 0,
      z = 0,
      w = 9,
      l = 4.3,
      planting = Math.ceil(w * l * 0.64),
      patch = isolated(batch),
      rand = scatter(621),
    },
  ) {
    batch.box(x, 0.035, z, w, 0.13, l, "#626a4c", "concrete");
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
    for (let i = 0; i < planting; i++) {
      const px = x + (rand() - 0.5) * (w - 0.45),
        pz = z + (rand() - 0.5) * (l - 0.43);
      const scale = 0.25 + rand() * 0.35;
      crown(
        patch,
        px,
        0.18 + scale * 0.39,
        pz,
        scale * 1.3,
        scale,
        scale,
        greens[i % 5],
        "foliage",
        i % 3 !== 1,
      );
      if (i % 7 === 0)
        patch.full.add(
          "crown",
          px + 0.12,
          0.23 + scale * 0.78,
          pz,
          0.12,
          0.098,
          0.12,
          i % 2 ? "#c87888" : "#eab16a",
          "enamel",
        );
    }
  },
  swale(batch, { rand = scatter(621) }) {
    batch.box(-103, 0.026, -15, 18.7, 0.15, 3.2, "#7b7a58", "concrete");
    batch.box(-103, 0.11, -15, 17.9, 0.05, 1.31, "#63847f", "water");
    for (const side of [-1, 1])
      for (let i = 0; i < 32; i++) {
        const x = -111.9 + i * 0.56,
          z = -15 + side * (0.77 + rand() * 0.4);
        batch.add(
          "cone",
          x,
          0.28,
          z,
          0.13,
          0.45 + rand() * 0.28,
          0.13,
          greens[i % 5],
          "foliage",
          0.1,
          0,
          rand() - 0.5,
        );
      }
  },
};
