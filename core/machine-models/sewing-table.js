// What stands under and beside every sewing head in the park: the table, the
// thread stand, the handwheel and motor, and the cloth being sewn. The
// operator sits at +z, the needle is to their left and the handwheel to
// their right. Every length is a design value drawn from the usual form.
import { box, line, part, round } from "./shapes.js";

export const CASE = "#dfe3df",
  DARK = "#2f3a3d",
  STEEL = "#b9c2c4",
  BRIGHT = "#dde4e6",
  BRASS = "#c9a24a",
  RED = "#b5452f",
  BLUE = "#3f6f9a",
  WOOD = "#d9d2bf",
  THREAD = "#f1e6c8",
  CLOTH = "#7fa3bd";
export const TOP = 0.76, // the table's upper face
  NEEDLE = { x: -0.17, z: 0 };
export const DEGREE = Math.PI / 180;

// Table, stand, pedal, thread stand and motor are the same under every head.
// The top and the cloth turn clear with the covers: the hook and the loopers
// work below them.
export const table = () => [
  part("Table top", [box([0, TOP - 0.02, 0], [1.2, 0.04, 0.6], WOOD)], {
    clear: true,
  }),
  part("Stand and pedal", [
    ...[-0.5, 0.5].flatMap((x) => [
      box([x, 0.38, 0], [0.05, 0.68, 0.05], STEEL, "metal"),
      box([x, 0.03, 0], [0.06, 0.06, 0.56], STEEL, "metal"),
      box([x, 0.71, 0], [0.05, 0.03, 0.5], STEEL, "metal"),
    ]),
    box([0, 0.2, -0.05], [0.98, 0.04, 0.04], STEEL, "metal"),
    box([0, 0.1, 0.1], [0.42, 0.02, 0.26], DARK, "metal", [0.18, 0, 0]),
    line([0.16, 0.12, 0.02], [0.2, 0.46, -0.02], 0.012, STEEL),
  ]),
];
export const threadStand = (x, cones) =>
  part("Thread stand", [
    round("y", [x, TOP + 0.24, -0.22], 0.014, 0.48, STEEL),
    box(
      [x, TOP + 0.05, -0.22],
      [0.05 + 0.085 * cones.length, 0.012, 0.1],
      STEEL,
      "metal",
    ),
    box(
      [x, TOP + 0.47, -0.22],
      [0.05 + 0.085 * cones.length, 0.01, 0.02],
      STEEL,
      "metal",
    ),
    ...cones.map((tint, i) => ({
      shape: "cone",
      at: [x + (i - (cones.length - 1) / 2) * 0.085, TOP + 0.13, -0.22],
      size: [0.075, 0.15, 0.075],
      tint,
      surface: "textile",
    })),
  ]);
// Wheel, shaft and motor turn together; the belt between them only runs.
export const drive = (y, from, wheelX, name = "Handwheel and main shaft") => [
  part(
    name,
    [
      round("x", [wheelX, y, 0], 0.115, 0.03, DARK),
      round("x", [wheelX + 0.018, y, 0], 0.05, 0.02, STEEL),
      // A mark on the rim shows it turning.
      box([wheelX + 0.02, y + 0.04, 0], [0.012, 0.022, 0.012], BRASS, "metal"),
      round("x", [(from + wheelX) / 2, y, 0], 0.015, wheelX - from, BRIGHT),
    ],
    {
      motion: { kind: "turn", axis: "x", about: [0, y, 0] },
      apart: [0.22, 0, 0],
    },
  ),
  part(
    "Motor and belt guard",
    [
      round("x", [0.17, 0.55, -0.04], 0.15, 0.2, DARK),
      box([0.17, 0.66, -0.04], [0.12, 0.08, 0.1], STEEL, "metal"),
      box([wheelX, 0.74, -0.02], [0.03, 0.36, 0.08], DARK),
      box([0.42, 0.62, 0.22], [0.11, 0.14, 0.09], DARK),
      box([0.42, 0.65, 0.268], [0.07, 0.035, 0.006], "#89c7a5"),
    ],
    { apart: [0.3, -0.1, 0.1] },
  ),
];
// Cloth on the plate, with the stitches made so far behind the needle.
export const cloth = (y, pitch, rows = [NEEDLE.x], tint = THREAD) => [
  part(
    "Cloth",
    [box([rows[0], y, -0.03], [0.24, 0.002, 0.34], CLOTH, "textile")],
    {
      apart: [0, 0, 0.34],
      work: true,
      clear: true,
    },
  ),
  part(
    "Stitches",
    rows.flatMap((x) =>
      Array.from({ length: 26 }, (_, i) =>
        box(
          [x, y + 0.0016, -0.003 - i * pitch],
          [0.0016, 0.0012, pitch * 0.72],
          tint,
          "textile",
        ),
      ),
    ),
    {
      motion: { kind: "advance", travel: pitch },
      apart: [0, 0, 0.34],
      work: true,
    },
  ),
];
