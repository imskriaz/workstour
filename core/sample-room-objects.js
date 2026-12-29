import { at, on } from "./object-placements.js";

// E76 belongs to the existing tagging station. The new objects have explicit
// numbers above the existing line and post, so adding one cannot renumber a room.
const LIBRARY = "swatch-and-trim-library";
const COLOUR = "colour-lab-and-lab-dip";
const PATTERN = "pattern-room";
const SAMPLE = "sample-room";
const FIT = "technical-and-fit";
export const SAMPLE_TAG_STOCK = 300;
export const LIBRARY_WORK_SHELF = {
  name: "Library shelf unit",
  index: 2,
  level: 2,
};

export const SAMPLE_ROOM_OBJECTS = [
  ...on(LIBRARY, LIBRARY_WORK_SHELF.name, LIBRARY_WORK_SHELF.index, [
    [100, "swatch-register", -0.51, 0.1],
    [101, "trim-library-register", 0, 0.1],
    [102, "reference-issue-record", 0.5, 0.1],
  ]),
  ...on(COLOUR, "Shielded bench, grey walls", 0, [
    [103, "lab-dip-card", -0.48, 0.13, { units: 250 }],
    [104, "lab-dip-card", 0.07, 0.13, { units: 250 }],
    [105, "lab-dip-approval-record", 0.55, 0.13],
  ]),
  ...on(COLOUR, "Shielded bench, grey walls", 1, [
    [106, "colour-reference-tile", -0.53, 0.13, { units: 20 }],
    [107, "colour-difference-report", 0, 0.13],
    [108, "colour-standard-log", 0.5, 0.13],
  ]),
  ...on(PATTERN, "Pattern table", 0, [
    [109, "pattern-ruler-set", -0.44, 0.22],
    [110, "pattern-ruler-set", -0.44, -0.16],
    [111, "pattern-file", 0.23, 0.16],
    [112, "grading-record", 0.59, 0.16],
  ]),
  ...on(PATTERN, "Pattern table", 1, [
    [113, "pattern-ruler-set", -0.44, 0.22],
    [114, "pattern-ruler-set", -0.44, -0.16],
    [115, "pattern-revision-log", 0.38, 0.16],
  ]),
  ...on(SAMPLE, "Cutting table", 0, [
    [116, "sample-request", -0.62, 0.19],
    [117, "sample-tracking-sheet", 0.62, 0.19],
  ]),
  ...on(SAMPLE, "Sample tag", 0, [
    [76, "sample-tag", 0, 0.11, { stock: SAMPLE_TAG_STOCK }],
    [118, "sample-dispatch-note", 0.39, 0.13],
    [119, "sample-approval-record", -0.39, 0.13],
  ]),
  ...on(FIT, "Digital measurement tablet", 0, [
    [120, "spec-sheet", -0.62, 0.21],
    [121, "measurement-chart", -0.23, 0.21],
    [122, "measuring-tape", 0.55, 0.21, { units: 10 }],
  ]),
  ...on(FIT, "Digital measurement tablet", 1, [
    [123, "fit-comment-sheet", -0.69, 0.21],
    [124, "fit-approval-record", -0.33, 0.21],
    [125, "size-set-record", 0.02, 0.21],
    [126, "measuring-tape", 0.6, 0.21, { units: 10 }],
  ]),
  ...at(FIT, [
    [
      127,
      "fit-mannequin",
      -11,
      0,
      -13.1,
      { variant: "XS", size: [0.46, 1.58, 0.46] },
    ],
    [
      128,
      "fit-mannequin",
      -9.7,
      0,
      -13.1,
      { variant: "S", size: [0.5, 1.62, 0.46] },
    ],
    [129, "fit-mannequin", -8.4, 0, -13.1, { variant: "M" }],
    [
      130,
      "fit-mannequin",
      -7.1,
      0,
      -13.1,
      { variant: "L", size: [0.58, 1.7, 0.46] },
    ],
    [
      131,
      "fit-mannequin",
      -5.8,
      0,
      -13.1,
      { variant: "XL", size: [0.62, 1.74, 0.46] },
    ],
  ]),
  // The divider is shared with sampling. Both pairs face the fit side.
  ...at(FIT, [
    [132, "size-chart-display", -11.8, 1.26, -9.605, { wallSide: -1 }],
    [133, "fit-comment-board", -10.65, 1.26, -9.605, { wallSide: -1 }],
    [134, "size-chart-display", 8, 1.26, -9.605, { wallSide: -1 }],
    [135, "fit-comment-board", 9.15, 1.26, -9.605, { wallSide: -1 }],
  ]),
];
