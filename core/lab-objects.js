import { at, on } from "./object-placements.js";
import { LINE_FLOOR_FINISH } from "./line-layout.js";

const FIBRE = "fibre-and-microscopy-lab";
const PHYSICS = "physics-and-colour-lab";
const FABRIC = "fabric-testing-teaching";
const STATISTICS = "statistics-and-quality-room";
const DESIGN = "design-studio-and-computer-room";

const REFERENCE = "Fibre reference bench";
const SPECIMEN = "Specimen preparation bench";
const SAMPLING = "Sampling table";
const BENCH_SET = "Physics bench set";
const DRAWING = "Drawing table, studio";

// Each new bench stands clear of its partition and of the room's doorway.
export const LAB_SURFACES = [
  {
    name: REFERENCE,
    section: FIBRE,
    size: [2.4, 0.9, 0.72],
    positions: [[140, -10, 4.85]],
  },
  {
    name: SPECIMEN,
    section: FABRIC,
    size: [2, 0.9, 0.7],
    positions: [[157, -4.5, -6.1]],
  },
  {
    name: SAMPLING,
    section: STATISTICS,
    size: [2.4, 0.75, 0.75],
    positions: [
      [161, -10, -12.9],
      [168, -6.5, -12.9],
    ],
  },
];

// Numbers follow the floor's line and guard post. Positions are design values.
export const LAB_OBJECTS = [
  ...on(FIBRE, REFERENCE, 0, [
    [138, "fibre-slide-set", 0.3, -0.2, { units: 1 }],
    [139, "fibre-slide-set", 0.65, -0.2, { units: 1 }],
    [140, "microscope-camera", -0.6, -0.2, { units: 1 }],
    [141, "microscope-camera", -0.3, -0.2, { units: 1 }],
    [142, "fibre-identification-sheet", -0.81, 0.12],
    [143, "fibre-moisture-record", -0.27, 0.12],
    [144, "lab-attendance", 0.27, 0.12],
    [145, "equipment-booking-log", 0.81, 0.12],
  ]),
  ...at(FIBRE, [
    [146, "density-column", -6, LINE_FLOOR_FINISH.top, 4.65, { units: 1 }],
    [147, "density-column", -5.3, LINE_FLOOR_FINISH.top, 4.65, { units: 1 }],
  ]),
  ...on(PHYSICS, BENCH_SET, 0, [
    [148, "colour-tile-set", -0.45, 0.12, { units: 1 }],
    [149, "colour-tile-set", 0.45, 0.12, { units: 1 }],
    [150, "reference-light-tube", -0.4, -0.25, { units: 1 }],
    [151, "reference-light-tube", 0.4, -0.25, { units: 1 }],
  ]),
  ...on(PHYSICS, BENCH_SET, 1, [
    [152, "physics-practical-sheet", -0.5, 0.12],
    [153, "colour-practical-record", 0, 0.12],
    [154, "fabric-weight-record", 0.5, 0.12],
  ]),
  ...on(PHYSICS, BENCH_SET, 2, [
    [155, "yarn-test-sheet", -0.3, 0.12],
    [156, "equipment-booking-log", 0.3, 0.12],
  ]),
  ...on(FABRIC, SPECIMEN, 0, [
    [157, "abradant-fabric", -0.65, 0, { units: 20 }],
    [158, "pill-test-fabric", -0.2, 0, { units: 10 }],
    [159, "specimen-cutter-template", 0.2, 0, { units: 10 }],
    [160, "fabric-test-sheet", 0.65, 0],
  ]),
  ...on(STATISTICS, SAMPLING, 0, [
    [161, "sample-lot-set", -0.9, -0.22, { units: 1 }],
    [162, "sample-lot-set", -0.3, -0.22, { units: 1 }],
    [163, "sample-lot-set", 0.3, -0.22, { units: 1 }],
    [164, "sample-lot-set", 0.9, -0.22, { units: 1 }],
    [165, "student-data-file", -0.6, 0.14],
    [166, "control-chart-record", 0, 0.14],
    [167, "sampling-plan-record", 0.6, 0.14],
  ]),
  ...on(
    STATISTICS,
    SAMPLING,
    1,
    Array.from({ length: 6 }, (_, i) => [
      168 + i,
      "dice-sampling-kit",
      -0.75 + 0.3 * i,
      0.1,
      { units: 1 },
    ]),
  ),
  ...on(DESIGN, DRAWING, 3, [
    [174, "cad-file-log", -0.35, 0.12],
    [175, "computer-room-booking-log", 0.35, 0.12],
  ]),
  ...on(DESIGN, DRAWING, 4, [
    [176, "design-project-file", -0.35, 0.12],
    [177, "weave-draft-file", 0.35, 0.12],
  ]),
  // Wall pieces: the extinguisher's base is above 1.0 m, near the doorway.
  ...at(PHYSICS, [
    [178, "co2-extinguisher", -2.4, 1.05, -2.8, { wallSide: 1 }],
    [179, "wet-dry-hygrometer", -10.6, 1.3, -2.8, { wallSide: 1, units: 1 }],
    [180, "wet-dry-hygrometer", -5.2, 1.3, -2.8, { wallSide: 1, units: 1 }],
  ]),
  ...at(STATISTICS, [
    [181, "control-chart-board", -8.25, 1.2, -13.525, { wallSide: 1 }],
  ]),
];
