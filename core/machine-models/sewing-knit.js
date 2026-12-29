// The sewing machines that make loop stitches: overlock and flatlock. Their
// lengths are design values, and their parts move as the notes' sources say
// (core/notes/sewing-knit-seams.js).
import { box, line, machineModels, part, rounded, round } from "./shapes.js";
import {
  BLUE,
  BRASS,
  BRIGHT,
  CASE,
  DARK,
  DEGREE,
  STEEL,
  THREAD,
  TOP,
  cloth,
  drive,
  table,
  threadStand,
} from "./sewing-table.js";

// A head with two loopers under the plate, which trims the edge it sews. It
// stands on the table's edge with its plate raised, so that the trimmed
// waste falls away in front.
const BED = 0.905, // the plate of the raised heads
  YELLOW = "#e0b64f";
function overlock() {
  const x = -0.1,
    shaft = 1.03,
    edge = x + 0.022; // where the knives cut, to the right of the needle
  return [
    ...table(),
    threadStand(0.44, [THREAD, YELLOW, YELLOW]),
    part(
      "Casing",
      [
        rounded([0.03, 0.83, -0.02], [0.3, 0.14, 0.26], CASE),
        rounded([0.085, 1.0, -0.03], [0.18, 0.2, 0.2], CASE),
        rounded([-0.03, 1.055, -0.05], [0.12, 0.08, 0.13], CASE),
        box([0.03, 0.83, 0.111], [0.22, 0.09, 0.003], DARK),
      ],
      { cover: true, apart: [0, 0.3, -0.12] },
    ),
    ...drive(shaft, x + 0.02, 0.215),
    part(
      "Needle",
      [
        round("y", [x, 0.995, 0], 0.008, 0.09, BRIGHT),
        box([x, 0.952, 0], [0.014, 0.014, 0.014], STEEL, "metal"),
        round("y", [x, 0.928, 0], 0.0018, 0.04, BRIGHT),
      ],
      {
        motion: { kind: "slide", axis: "y", travel: 0.025 },
        apart: [-0.17, 0.12, 0.08],
      },
    ),
    part(
      "Upper and lower knives",
      [
        box([edge, 0.921, 0.022], [0.004, 0.03, 0.02], BRIGHT, "metal"),
        box([edge + 0.02, 0.94, 0.022], [0.04, 0.012, 0.014], STEEL, "metal"),
      ],
      // The upper knife comes down before the needle reaches the cloth.
      {
        motion: {
          kind: "slide",
          axis: "y",
          travel: 0.012,
          phase: -40 * DEGREE,
        },
        apart: [0.1, 0.06, 0.26],
      },
    ),
    part(
      "Lower knife",
      [
        box(
          [edge - 0.004, 0.894, 0.022],
          [0.004, 0.022, 0.02],
          BRIGHT,
          "metal",
        ),
      ],
      { apart: [0.1, -0.04, 0.26] },
    ),
    part(
      "Upper and lower loopers",
      [
        line([x - 0.03, 0.85, 0.004], [x - 0.004, 0.893, 0.004], 0.005, BRIGHT),
        line(
          [x - 0.004, 0.893, 0.004],
          [x + 0.012, 0.896, 0.004],
          0.0035,
          BRIGHT,
        ),
        line(
          [x + 0.03, 0.845, -0.006],
          [x + 0.016, 0.89, -0.006],
          0.005,
          BRASS,
        ),
      ],
      {
        motion: {
          kind: "swing",
          axis: "z",
          angle: 0.5,
          phase: Math.PI,
          about: [x, 0.83, 0],
        },
        inside: true,
        apart: [-0.24, -0.02, 0.24],
      },
    ),
    part(
      "Differential feed",
      [-0.018, 0.012].flatMap((z) => [
        box([x - 0.008, BED + 0.001, z], [0.005, 0.004, 0.024], STEEL, "metal"),
        box([x + 0.006, BED + 0.001, z], [0.005, 0.004, 0.024], STEEL, "metal"),
      ]),
      {
        motion: { kind: "carry", rise: 0.003, travel: 0.003 },
        inside: true,
        apart: [0.02, 0.02, 0.34],
      },
    ),
    part(
      "Thread tension nuts",
      [0, 1, 2].map((i) =>
        round(
          "z",
          [0.03 + i * 0.045, 1.06, 0.078],
          0.024,
          0.024,
          [THREAD, YELLOW, YELLOW][i],
        ),
      ),
      { apart: [0.06, 0.06, 0.22] },
    ),
    part(
      "Upper thread",
      [
        line(
          [0.42, TOP + 0.47, -0.22],
          [0.03, 1.074, 0.07],
          0.0013,
          THREAD,
          "textile",
        ),
        line([0.03, 1.048, 0.07], [x, 0.95, 0.008], 0.0013, THREAD, "textile"),
        line([x, 0.95, 0.008], [x, BED + 0.004, 0], 0.0013, THREAD, "textile"),
      ],
      { work: true },
    ),
    part(
      "Presser foot",
      [
        box(
          [x + 0.004, BED + 0.006, 0.004],
          [0.026, 0.005, 0.05],
          BRIGHT,
          "metal",
        ),
        line(
          [x + 0.004, BED + 0.008, -0.018],
          [x + 0.004, 1.0, -0.075],
          0.01,
          STEEL,
        ),
      ],
      { apart: [-0.26, 0, 0.12] },
    ),
    part(
      "Oil tank and filter",
      [
        box([0.03, 0.775, -0.02], [0.27, 0.03, 0.23], "#c08a35", "glazing"),
        round("y", [0.1, 0.8, -0.06], 0.045, 0.03, STEEL),
      ],
      { inside: true, apart: [0, -0.3, 0.12] },
    ),
    ...cloth(BED + 0.0035, 0.003, [x, x + 0.008, x + 0.014]),
  ];
}
machineModels.define("overlock-machine", {
  names: [/^overlock(,| machine)/i, /^sample overlock/i],
  size: [1.2, 1.24, 0.6],
  basis: "design",
  simplified:
    "Main parts only, drawn for a three-thread head. Heads with four or five threads add a needle or a chain looper. Lengths are design values.",
  moments: [
    { step: "Feed in", from: 0 },
    { step: "Trim", from: 0.14 },
    { step: "Pierce", from: 0.3 },
    { step: "Loop round", from: 0.52 },
    { step: "Deliver", from: 0.84 },
  ],
  parts: overlock(),
});

// Two needles side by side, one looper below and a spreader above.
function flatlock() {
  const x = -0.13,
    shaft = 1.05,
    needles = [x - 0.003, x + 0.003];
  return [
    ...table(),
    threadStand(0.39, [THREAD, THREAD, YELLOW, BLUE]),
    part(
      "Casing",
      [
        rounded([0.02, 0.83, -0.01], [0.36, 0.14, 0.2], CASE),
        rounded([0.13, 0.99, -0.02], [0.13, 0.2, 0.15], CASE),
        rounded([0.0, shaft, -0.01], [0.36, 0.1, 0.12], CASE),
      ],
      { cover: true, apart: [0, 0.3, -0.12] },
    ),
    ...drive(shaft, x + 0.02, 0.235),
    part(
      "Needle clamp and needles",
      [
        round("y", [x, 1.0, 0], 0.009, 0.09, BRIGHT),
        box([x, 0.955, 0], [0.02, 0.014, 0.014], STEEL, "metal"),
        ...needles.map((at) =>
          round("y", [at, 0.929, 0], 0.0018, 0.042, BRIGHT),
        ),
      ],
      {
        motion: { kind: "slide", axis: "y", travel: 0.031 },
        apart: [-0.17, 0.12, 0.08],
      },
    ),
    part(
      "Looper",
      [
        line([x - 0.03, 0.84, 0.003], [x - 0.02, 0.89, 0.003], 0.005, BRIGHT),
        line(
          [x - 0.02, 0.89, 0.003],
          [x + 0.014, 0.893, 0.003],
          0.0035,
          BRIGHT,
        ),
      ],
      {
        motion: {
          kind: "swing",
          axis: "z",
          angle: 0.42,
          phase: Math.PI,
          about: [x - 0.03, 0.83, 0],
        },
        inside: true,
        apart: [-0.22, -0.04, 0.24],
      },
    ),
    part(
      "Spreader",
      [
        line(
          [x + 0.03, 0.955, 0.012],
          [x + 0.03, BED + 0.014, 0.012],
          0.004,
          BRASS,
        ),
        line(
          [x + 0.03, BED + 0.014, 0.012],
          [x - 0.006, BED + 0.013, 0.006],
          0.0025,
          BRASS,
        ),
      ],
      // It crosses in front of the needles while they are up.
      {
        motion: {
          kind: "swing",
          axis: "y",
          angle: 0.7,
          about: [x + 0.03, 0, 0.012],
        },
        apart: [0.02, 0.06, 0.26],
      },
    ),
    part(
      "Differential feed",
      [-0.016, 0.012].flatMap((z) =>
        [-0.009, 0.009].map((dx) =>
          box([x + dx, BED + 0.001, z], [0.005, 0.004, 0.022], STEEL, "metal"),
        ),
      ),
      {
        motion: { kind: "carry", rise: 0.003, travel: 0.003 },
        inside: true,
        apart: [0.06, 0.02, 0.36],
      },
    ),
    part(
      "Presser foot",
      [
        box(
          [x - 0.009, BED + 0.006, 0.002],
          [0.008, 0.005, 0.046],
          BRIGHT,
          "metal",
        ),
        box(
          [x + 0.009, BED + 0.006, 0.002],
          [0.008, 0.005, 0.046],
          BRIGHT,
          "metal",
        ),
        box([x, BED + 0.007, -0.016], [0.026, 0.006, 0.012], BRIGHT, "metal"),
        round("y", [x, 0.97, -0.02], 0.009, 0.12, STEEL),
      ],
      { apart: [-0.26, 0, 0.12] },
    ),
    part(
      "Thread tension nuts",
      [0, 1, 2, 3].map((i) =>
        round(
          "y",
          [-0.06 + i * 0.045, 1.112, 0.01],
          0.022,
          0.026,
          [THREAD, THREAD, YELLOW, BLUE][i],
        ),
      ),
      { apart: [0.04, 0.14, 0.12] },
    ),
    part(
      "Finger, eye and belt guards",
      [
        box([x, 0.99, 0.052], [0.09, 0.05, 0.003], "#a9d3dc", "glazing"),
        box([x, BED + 0.02, 0.034], [0.05, 0.004, 0.004], STEEL, "metal"),
      ],
      { apart: [-0.1, 0.02, 0.28] },
    ),
    part(
      "Upper threads",
      needles.flatMap((at) => [
        line(
          [0.31, TOP + 0.47, -0.22],
          [-0.05, 1.12, 0.01],
          0.0013,
          THREAD,
          "textile",
        ),
        line([-0.05, 1.1, 0.01], [at, 0.95, 0.008], 0.0013, THREAD, "textile"),
        line(
          [at, 0.95, 0.008],
          [at, BED + 0.004, 0],
          0.0013,
          THREAD,
          "textile",
        ),
      ]),
      { work: true },
    ),
    ...cloth(BED + 0.0035, 0.0028, needles),
  ];
}
machineModels.define("flatlock-machine", {
  names: [/^flatlock machine/i, /^sample flatlock/i],
  size: [1.2, 1.24, 0.6],
  basis: "design",
  simplified:
    "Main parts only, drawn with two needles. Drive cams and the oil pump are left out, and lengths are design values.",
  moments: [
    { step: "Feed in", from: 0 },
    { step: "Pierce", from: 0.27 },
    { step: "Link below", from: 0.54 },
    { step: "Cover above", from: 0.84 },
  ],
  parts: flatlock(),
});
