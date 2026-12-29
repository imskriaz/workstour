// Industrial sewing machines on their 1.2 by 0.6 metre table. Every length
// here is a design value drawn from the machines' usual form; how the parts
// move follows the cycles in the notes' sources (core/notes/sewing-room.js,
// sewing-knit-seams.js).
import { box, line, machineModels, part, rounded, round } from "./shapes.js";
import {
  BLUE,
  BRASS,
  BRIGHT,
  CASE,
  DARK,
  DEGREE,
  NEEDLE,
  RED,
  STEEL,
  THREAD,
  TOP,
  cloth,
  drive,
  table,
  threadStand,
} from "./sewing-table.js";

function lockstitch() {
  const { x } = NEEDLE,
    arm = 0.955; // the main shaft
  return [
    ...table(),
    threadStand(0.46, [THREAD, BLUE]),
    part(
      "Arm and bed casing",
      [
        // Bed, set into the table, and the column that carries the arm.
        rounded([0.015, TOP + 0.004, 0], [0.476, 0.014, 0.178], CASE),
        rounded([0.17, 0.865, 0], [0.12, 0.2, 0.135], CASE),
        rounded([0.02, arm, 0], [0.4, 0.105, 0.11], CASE),
        rounded([x, 0.92, 0], [0.075, 0.17, 0.095], CASE),
        box([0.02, arm, 0.0565], [0.2, 0.035, 0.002], DARK),
      ],
      { cover: true, apart: [0, 0.3, -0.12] },
    ),
    ...drive(arm, x + 0.02, 0.265, "Handwheel, belt and motor"),
    part(
      "Needle bar and needle",
      [
        round("y", [x, 0.9, 0], 0.0075, 0.15, BRIGHT),
        box([x, 0.832, 0], [0.013, 0.014, 0.013], STEEL, "metal"),
        round("y", [x, 0.807, 0], 0.0018, 0.045, BRIGHT),
      ],
      {
        motion: { kind: "slide", axis: "y", travel: 0.031 },
        apart: [-0.16, 0.14, 0.06],
      },
    ),
    part(
      "Thread take-up lever",
      [
        line(
          [x + 0.012, 0.945, 0.055],
          [x + 0.012, 0.972, 0.064],
          0.006,
          BRIGHT,
        ),
        box([x + 0.012, 0.975, 0.064], [0.006, 0.012, 0.006], BRASS, "metal"),
      ],
      // It is highest a little after the needle bar, and pulls the stitch tight.
      {
        motion: { kind: "slide", axis: "y", travel: 0.055, phase: 60 * DEGREE },
        apart: [-0.05, 0.12, 0.2],
      },
    ),
    part(
      "Thread tension and take-up spring",
      [
        round("z", [x + 0.045, 0.895, 0.058], 0.024, 0.008, BRIGHT),
        round("z", [x + 0.045, 0.895, 0.068], 0.02, 0.006, STEEL),
        round("z", [x + 0.045, 0.895, 0.076], 0.012, 0.012, DARK),
        line(
          [x + 0.032, 0.9, 0.062],
          [x + 0.022, 0.918, 0.062],
          0.0015,
          BRIGHT,
        ),
      ],
      { apart: [0.04, 0.02, 0.22] },
    ),
    part(
      "Upper thread",
      [
        line(
          [0.46, TOP + 0.47, -0.22],
          [0.1, 1.03, 0.02],
          0.0013,
          THREAD,
          "textile",
        ),
        line(
          [0.1, 1.03, 0.02],
          [x + 0.045, 0.907, 0.066],
          0.0013,
          THREAD,
          "textile",
        ),
        line(
          [x + 0.045, 0.883, 0.066],
          [x + 0.012, 0.968, 0.066],
          0.0013,
          THREAD,
          "textile",
        ),
        line(
          [x + 0.012, 0.968, 0.066],
          [x, 0.84, 0.01],
          0.0013,
          THREAD,
          "textile",
        ),
        line([x, 0.84, 0.01], [x, TOP + 0.012, 0], 0.0013, THREAD, "textile"),
      ],
      { work: true },
    ),
    part(
      "Presser foot",
      [
        round("y", [x, 0.875, -0.018], 0.0085, 0.17, STEEL),
        box([x, 0.79, -0.01], [0.012, 0.03, 0.022], BRIGHT, "metal"),
        box(
          [x - 0.0065, TOP + 0.015, 0.004],
          [0.005, 0.004, 0.034],
          BRIGHT,
          "metal",
        ),
        box(
          [x + 0.0065, TOP + 0.015, 0.004],
          [0.005, 0.004, 0.034],
          BRIGHT,
          "metal",
        ),
        box([x, TOP + 0.015, -0.014], [0.018, 0.004, 0.012], BRIGHT, "metal"),
      ],
      { apart: [-0.24, 0.05, 0.1] },
    ),
    part(
      "Feed dog and throat plate",
      [
        ...[-0.007, 0.007].flatMap((dx) =>
          Array.from({ length: 7 }, (_, i) =>
            box(
              [x + dx, TOP + 0.0095, -0.015 + i * 0.005],
              [0.0035, 0.004, 0.003],
              STEEL,
              "metal",
            ),
          ),
        ),
        box([x, TOP + 0.004, 0], [0.03, 0.006, 0.05], STEEL, "metal"),
        box([x + 0.05, 0.725, -0.03], [0.09, 0.008, 0.012], STEEL, "metal"),
      ],
      // Up and away from the operator while the needle is out of the cloth.
      {
        motion: { kind: "carry", rise: 0.003, travel: 0.004 },
        inside: true,
        apart: [0.02, 0.1, 0.3],
      },
    ),
    part(
      "Rotary hook",
      [
        round("x", [x + 0.012, 0.72, 0], 0.036, 0.014, BRIGHT),
        box([x + 0.004, 0.737, 0.006], [0.004, 0.006, 0.016], RED, "metal"),
        round("x", [0.05, 0.72, 0], 0.012, 0.4, STEEL),
        round("x", [0.2, 0.72, 0], 0.04, 0.02, DARK),
      ],
      // Two turns for each stitch: one to take the loop, one empty.
      {
        motion: { kind: "turn", axis: "x", ratio: 2, about: [0, 0.72, 0] },
        inside: true,
        apart: [0.05, -0.16, 0.2],
      },
    ),
    part(
      "Bobbin and bobbin case",
      [
        round("x", [x - 0.002, 0.72, 0], 0.022, 0.012, BRASS),
        round("x", [x - 0.009, 0.72, 0], 0.026, 0.003, BRIGHT),
        box([x - 0.012, 0.72, 0.004], [0.003, 0.006, 0.02], STEEL, "metal"),
        line(
          [x - 0.002, 0.731, 0],
          [x, TOP + 0.008, 0],
          0.0013,
          BLUE,
          "textile",
        ),
      ],
      { inside: true, apart: [-0.2, -0.16, 0.2] },
    ),
    part(
      "Oil pan and hook lubrication",
      [
        box([0.015, 0.672, 0], [0.46, 0.008, 0.17], DARK, "metal"),
        box([0.015, 0.69, 0.082], [0.46, 0.036, 0.006], DARK, "metal"),
        box([0.015, 0.69, -0.082], [0.46, 0.036, 0.006], DARK, "metal"),
        box([0.015, 0.68, 0], [0.44, 0.006, 0.15], "#c08a35", "glazing"),
      ],
      { inside: true, apart: [0, -0.34, 0.1] },
    ),
    ...cloth(TOP + 0.0125, 0.0045),
  ];
}

machineModels.define("lockstitch-machine", {
  names: [
    /^single[- ]needle lockstitch/i,
    /^sample lockstitch/i,
    /^lockstitch machine/i,
  ],
  size: [1.2, 1.24, 0.6],
  basis: "design",
  // Parts of the note this model shows, and what it leaves out.
  simplified:
    "Main parts only. Gears, bearings and the thread trimmer are left out, and lengths are design values.",
  // In shares of a turn from the needle bar's highest point. The order is the
  // one of the lockstitch cycle; the shares are design values.
  moments: [
    { step: "Clamp", from: 0 },
    { step: "Pierce", from: 0.27 },
    { step: "Catch the loop", from: 0.54 },
    { step: "Wrap", from: 0.62 },
    { step: "Set the stitch", from: 0.75 },
    { step: "Feed", from: 0.88 },
  ],
  parts: lockstitch(),
});
