import { drawOutdoor } from "./outdoor-forms.js";
import { gardenLayout } from "../shared/garden-layout.js";
import * as T from "three";
import { H } from "../shared/campus.js";
import { Batch } from "./render-kit.js";

const stone = "#d1c7b2",
  clay = "#985f4b",
  frame = "#62737a";
const glass = "#365864";

export function landscape(root, batch, addbox) {
  let seed = 621;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
  const patches = new Map();
  function canopy(x, z) {
    const col = Math.floor((x + 145) / 72);
    const row = Math.floor((z + 100) / 54);
    const key = col + "/" + row;
    if (!patches.has(key)) {
      const detailed = new T.Group(),
        distant = new T.Group();
      detailed.name = "Garden foliage";
      distant.name = "Distant foliage";
      distant.visible = false;
      root.add(detailed, distant);
      patches.set(key, {
        x: col * 72 - 109,
        z: row * 54 - 73,
        detailed,
        distant,
        full: new Batch(detailed),
        low: new Batch(distant),
      });
    }
    return patches.get(key);
  }
  gardenLayout(
    rand,
    (x, z, w, l, planting) =>
      drawOutdoor(batch, "bed", {
        x,
        z,
        w,
        l,
        planting,
        rand,
        patch: canopy(x, z),
      }),
    (x, z, size, palm) =>
      drawOutdoor(batch, palm ? "palm" : "gardenTree", {
        x,
        z,
        size,
        palm,
        rand,
        patch: canopy(x, z),
        addbox,
      }),
  );
  drawOutdoor(batch, "swale", { rand });
  for (const { full, low } of patches.values()) {
    full.flush();
    low.flush(false);
  }
  return (player) => {
    for (const { x, z, detailed, distant } of patches.values()) {
      const dx = Math.max(0, Math.abs(x - player.x) - 36);
      const dz = Math.max(0, Math.abs(z - player.z) - 27);
      const range = detailed.visible && !distant.visible ? 25 : 20;
      detailed.visible = Math.hypot(dx, dz) < range;
      distant.visible = !detailed.visible;
    }
  };
}

export function facade(batch, division, count, detailed = true) {
  const accent = division.color ?? frame;
  for (let floor = 0; floor < count; floor++) {
    const y = floor * H;
    batch.box(0, y + 0.99, -13.165, 42.1, 1.59, 0.14, clay, "brick");
    batch.box(0, y + 4.79, -13.18, 44, 0.29, 0.21, stone, "concrete");
    batch.box(0, y + 4.96, -13.34, 44.2, 0.08, 0.2, accent, "enamel");
    for (let x = -18; x <= 18; x += 6) {
      batch.box(x, y + 3.05, -13.18, 5.53, 2.43, 0.145, glass, "glazing");
      batch.box(x, y + 4.16, -13.43, 5.64, 0.17, 0.7, stone, "concrete");
      if (!detailed) continue;
      batch.box(x, y + 2.01, -13.28, 5.56, 0.115, 0.32, frame, "enamel");
      for (let dx = -2.65; dx <= 2.67; dx += 1.066)
        batch.box(
          x + dx,
          y + 3.05,
          -13.274,
          0.085,
          2.42,
          0.067,
          frame,
          "enamel",
        );
      if (detailed) {
        batch.box(x, y + 2.01, -13.52, 5.7, 0.09, 0.08, accent, "enamel");
        batch.box(x, y + 4.53, -13.5, 5.7, 0.08, 0.08, accent, "enamel");
      }
    }
    for (const side of [-1, 1]) {
      batch.box(side * 22.16, y + 1.08, 0, 0.15, 1.4, 25.68, clay, "brick");
      batch.box(side * 22.22, y + 4.41, 0, 0.48, 0.18, 24.9, stone, "concrete");
      batch.box(side * 21.04, y + 2.46, 13.19, 1.48, 4.41, 0.18, clay, "brick");
      batch.box(
        side * 11.68,
        y + 1.66,
        13.175,
        18.07,
        1.59,
        0.13,
        clay,
        "brick",
      );
      batch.box(
        side * 11.73,
        y + 4.06,
        13.35,
        18.72,
        0.18,
        0.57,
        stone,
        "concrete",
      );
      batch.box(
        side * 11.78,
        y + 2.51,
        13.27,
        18.72,
        0.11,
        0.39,
        frame,
        "enamel",
      );
      if (detailed && (division.id + floor) % 4 === 1) {
        const xf = side * 17.75;
        batch.box(xf, y + 1.79, 13.36, 1.26, 0.79, 0.35, frame, "enamel");
        for (let n = 0; n < 6; n++)
          batch.box(
            xf - 0.48 + n * 0.19,
            y + 1.8,
            13.546,
            0.065,
            0.61,
            0.066,
            "#aab2a4",
            "enamel",
          );
      }
    }
  }
}
