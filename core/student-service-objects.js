import { LINE_FLOOR_FINISH } from "./line-layout.js";
import { at, on } from "./object-placements.js";

export const SEMINAR = "seminar-room";
const LIBRARY = "library-and-resource-room";
const WELFARE = "student-rest-and-prayer-room";
const STAFF = "staff-room";

const BRIEFING = "Briefing desk";
const WELFARE_DESK = "Rest-room log stand";
const FINISHED_FLOOR = LINE_FLOOR_FINISH.top;
export const STUDENT_SERVICE_SURFACES = [
  {
    name: BRIEFING,
    section: SEMINAR,
    size: [2.4, 0.88, 0.72],
    positions: [[160, -19.5, 12.05]],
  },
  {
    name: WELFARE_DESK,
    section: WELFARE,
    size: [0.65, 0.9, 0.62],
    positions: [[198, -3.4, -2.25]],
  },
];

export function arrangeStudentServices(group) {
  if (group.section === SEMINAR && group.name === "Projector and screen")
    return {
      ...group,
      furnishing: "projection",
      items: group.items.map((item) => ({
        ...item,
        along: "z",
        yaw: Math.PI / 2,
      })),
    };
  if (group.section === WELFARE && group.name === "Rest bench")
    return {
      ...group,
      // Leave a side aisle from the opening to the east prayer area.
      items: group.items.map((item) =>
        item.x > 0 ? { ...item, x: item.x + 0.5 } : item,
      ),
    };
  return group;
}

// Design positions. The seating banks leave a cross aisle at the seminar
// entrance. Mats lie beyond the rest benches, away from the room entrance.
export const STUDENT_SERVICE_OBJECTS = [
  ...at(SEMINAR, [
    ...[
      [100, 9.39],
      [112, 10.03],
      [124, 11.4],
      [136, 12.04],
      [148, 12.57],
    ].flatMap(([first, z]) =>
      Array.from({ length: 12 }, (_, i) => [
        first + i,
        "seminar-seat",
        -15.4 + i,
        FINISHED_FLOOR,
        z,
        { turn: -Math.PI / 2, units: 1 },
      ]),
    ),
  ]),
  ...on(SEMINAR, BRIEFING, 0, [
    [
      160,
      "visitor-sign-in-book",
      -0.92,
      0.12,
      {
        recordVariant: "seminar",
      },
    ],
    [161, "induction-attendance-record", -0.46, 0.12],
    [162, "visit-briefing-record", 0, 0.12],
    [163, "question-log", 0.46, 0.12],
    [164, "ppe-issue-register", 0.92, 0.12],
  ]),
  ...on(LIBRARY, "Reading table", 0, [
    [165, "current-standards-file", -0.48, 0.15],
    [166, "loan-register", 0, 0.15],
    [167, "sample-library-register", 0.48, 0.15],
  ]),
  ...at(WELFARE, [
    ...[
      [168, -1.38],
      [183, -2.75],
    ].flatMap(([first, z]) =>
      Array.from({ length: 15 }, (_, i) => [
        first + i,
        "prayer-mat",
        4.5 + i,
        FINISHED_FLOOR,
        z,
        { units: 1 },
      ]),
    ),
  ]),
  ...on(WELFARE, WELFARE_DESK, 0, [[198, "rest-room-use-log", 0, 0.04]]),
  ...Array.from({ length: 6 }, (_, i) =>
    on(STAFF, "Staff desk", i, [
      [199 + i, "marking-tray", -0.38, 0.13, { units: 1 }],
    ]),
  ).flat(),
  ...at(STAFF, [
    [205, "teaching-timetable", 11.35, 1.2, -3.575, { wallSide: -1 }],
  ]),
  ...on(STAFF, "Staff desk", 0, [[206, "marks-register", 0.42, 0.13]]),
];
