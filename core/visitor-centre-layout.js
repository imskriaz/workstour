// The installed visitor rooms of C23. Sizes, placement and working posts
// are design values until checked against a measured Bangladesh layout.
// Points use the building frame. Optional third coordinates set the centre
// height for props resting on a counter or mounted above the ground.
import { PRAYER_MAT_SIZE } from "./student-service-kinds.js";

const [matWidth, matHeight, matDepth] = PRAYER_MAT_SIZE;
const lockers = Array.from({ length: 40 }, (_, index) => [
  4.8 + 0.48 * Math.floor(index / 4),
  -4.2,
  0.26 + 0.44 * (index % 4),
]);
const mats = Array.from({ length: 10 }, (_, index) => [
  6.4 + 1.8 * (index % 5),
  -6.1 - 2.7 * Math.floor(index / 5),
  0.05,
]);

// Design locations for cameras below the hall's 5.31 m roof underside.
// The first pair of coordinates places the pendant. The second aims it
// towards an indoor checkpoint, public waiting area or transport pool.
const cameraHeight = 1.17;
const cameraPoints = [
  [-2.5, 7.5, 0, 12.7], // Shared entrance and exit, from inside the hall
  [7, 9.7, 4.1, 5], // Screening lane
  [-1.5, 2.75, -4.65, -0.4], // Reception aisle camera, clear of the counter
  [1.5, -2.2, 7.7, -7.8], // Visitor waiting area, clear of the sofa
  [-1.5, -46.7, -4.65, -40.4], // Dispatch aisle camera, clear of the desk
  [1.5, -43.2, 2, -49.5], // Vehicle aisle camera
].map(([x, z, aimX, aimZ]) => [
  x,
  z,
  5.31 - cameraHeight / 2,
  Math.atan2(aimX - x, aimZ - z),
]);

const rooms = {
  "transport-pool": {
    offset: -41,
    fixtures: {
      "Trip dispatch and vehicle tracking terminal": [
        "bench",
        [1.2, 0.65, 1.32],
        [[-8, 0]],
      ],
      "Pool car, sedan": [
        "vehicle",
        [5, 2, 2.2],
        [
          [-14, -6],
          [-7, -6],
          [7, -6],
          [14, -6],
        ],
      ],
      "Microbus, 11-seat": [
        "vehicle",
        [5, 2, 2.2],
        [
          [-14, -13],
          [-7, -13],
          [7, -13],
          [14, -13],
        ],
      ],
      "Vehicle key cabinet": ["cabinet", [0.9, 0.5, 1.9], [[-10, 0]]],
      "Trip dispatch desk": ["table", [1.8, 0.9, 0.9], [[-4.65, 0]]],
      "Drivers' rest bench": [
        "bench",
        [2, 0.8, 0.9],
        [
          [6, 0],
          [10, 0],
        ],
      ],
      "Vehicle log book": [
        "desk-book",
        [0.25, 0.18, 0.04],
        Array.from({ length: 8 }, (_, i) => [
          -5.18 + (i % 4) * 0.34,
          -0.2 + Math.floor(i / 4) * 0.4,
          0.92,
        ]),
      ],
    },
    crew: {
      "Transport officer": [[-4.65, -1.2]],
      Driver: [
        [-14, -4],
        [-7, -4],
        [7, -4],
        [14, -4],
        [-14, -11],
        [-7, -11],
        [7, -11],
        [14, -11],
      ],
    },
    partitions: [-12, 12].map((x) => ({
      id: "bay-" + x,
      x,
      z: 2.5,
      width: 20,
      depth: 0.15,
      height: 3,
    })),
  },
  "visitor-gate-and-security": {
    offset: 0,
    fixtures: {
      "CCTV camera": ["cctv", [0.17, 0.17, cameraHeight], cameraPoints],
      "Walk-through metal detector": [
        "visitor-arch",
        [1.02, 0.55, 2.2],
        [[4.1, 8]],
      ],
      "Security desk": ["table", [2.2, 0.85, 0.78], [[-5.2, 8.5]]],
      "Visitor register book": [
        "desk-book",
        [0.29, 0.23, 0.038],
        [
          [-5.9, 8.6, 0.799],
          [-5.45, 8.6, 0.799],
        ],
      ],
      "Vehicle movement register": [
        "desk-book",
        [0.31, 0.26, 0.045],
        [[-4.75, 8.6, 0.8025]],
      ],
      "Fire extinguisher, dry powder": [
        "extinguisher",
        [0.21, 0.23, 0.52],
        [
          [-16, 10],
          [15, 10],
        ],
      ],
    },
    crew: {
      "Security guard": [
        [-3.25, 9.1],
        [5.5, 8.6],
      ],
      "Security supervisor": [[-5.2, 7.15]],
    },
  },
  "visitor-reception": {
    offset: -10,
    fixtures: {
      "Visitor pass printer": [
        "pass-printer",
        [0.3, 0.27, 0.23],
        [
          [-5.35, 8.4, 1.165],
          [-4.88, 8.4, 1.165],
        ],
      ],
      "Self check-in workstation": [
        "bench",
        [0.8, 0.58, 1.46],
        [
          [4.9, 8.5],
          [7, 8.5],
        ],
      ],
      "Briefing display screen": ["fixture", [1.85, 0.32, 1.75], [[-5, -2.2]]],
      "Intercom and telephone set": [
        "visitor-phone",
        [0.26, 0.23, 0.12],
        [[-3.65, 8.39, 1.11]],
      ],
      "Reception counter": ["table", [2.9, 0.88, 1.05], [[-4.65, 8.55]]],
      "Visitor waiting sofa": [
        "sofa",
        [2.05, 0.83, 0.88],
        [
          [4.5, 3],
          [7.7, 3],
          [10.9, 3],
          [4.5, 0.2],
          [7.7, 0.2],
          [10.9, 0.2],
        ],
      ],
      "Visitor safety kit rack (vest, cap, ear plugs, mask)": [
        "rack",
        [1.8, 0.54, 1.9],
        [
          [-11, 8.4],
          [-13.6, 8.4],
        ],
      ],
      "Locker for phones and bags": [
        "visitor-locker",
        [0.48, 0.44, 0.43],
        lockers,
      ],
      "Safety induction board": ["board", [1.8, 0.22, 1.8], [[-8.5, -2.2]]],
      "Park model table": ["table", [2.4, 1.1, 0.83], [[-10, 2.9]]],
      "Drinking water dispenser": [
        "water-dispenser",
        [0.36, 0.36, 1.24],
        [
          [13.1, 2.1],
          [-11.8, 2.9],
        ],
      ],
    },
    crew: {
      Receptionist: [
        [-5.4, 7.4],
        [-3.95, 7.4],
      ],
      "Visitor liaison officer": [
        [-4.4, 0.4],
        [-7.35, -0.85],
      ],
      "Visitor guide": [
        [3.9, 5.2],
        [7.5, 5.2],
        [11.7, 4.9],
      ],
    },
  },
  "visitor-amenities": {
    offset: -25,
    fixtures: {
      "Visitor washroom toilet cubicle": [
        "cubicle",
        [1.45, 1.85, 2.15],
        [
          [-15, -8],
          [-13.35, -8],
        ],
      ],
      "Accessible visitor washroom toilet cubicle": [
        "cubicle",
        [2.5, 2.5, 2.15],
        [[-10.9, -8]],
      ],
      "Visitor washroom handwashing basin": [
        "basin",
        [0.7, 0.5, 0.9],
        [
          [-15, -4],
          [-13.5, -4],
        ],
      ],
      "Water purification unit": [
        "water-dispenser",
        [0.49, 0.45, 1.28],
        [[-7.1, 7.45]],
      ],
      "Tea corner counter": ["table", [2.4, 0.72, 0.95], [[-4.6, 8.55]]],
      "Prayer mat": ["floor-mat", [matWidth, matDepth, matHeight], mats],
      "Ablution tap row": ["ablution", [4.6, 0.78, 0.98], [[10.4, -11.55]]],
      "First aid box": ["first-aid", [0.35, 0.19, 0.28], [[-5.52, 8.54, 1.09]]],
    },
    crew: {
      Cleaner: [
        [-9.9, 4.75],
        [5.5, -4.55],
      ],
      "Tea attendant": [[-4.6, 7.25]],
    },
    partitions: [
      {
        id: "prayer-screen-front",
        x: 10.2,
        z: -3.3,
        width: 10.8,
        depth: 0.14,
        height: 2.2,
      },
      {
        id: "prayer-screen-side",
        x: 4.8,
        z: -8.2,
        width: 0.14,
        depth: 4.85,
        height: 2.2,
      },
    ],
  },
};

// The shared fit receives the register sections, including non-standing
// fittings which the standard floor-area packer deliberately omits.
export function visitorFixture(name) {
  for (const room of Object.values(rooms)) {
    const fixture = room.fixtures[name];
    if (fixture) {
      const [kind, [length, width, height]] = fixture;
      return { name, kind, length, width, height };
    }
  }
}

// Visitors come in at the front, so whoever receives, checks, guides or drives
// them faces the entrance, over their counter where they have one. Only these
// roles are turned to their work.
const AT_WORK = new Set(["Cleaner"]);

export function fitVisitorCentre(_packed, bay, sections) {
  const groups = [],
    overhead = [],
    partitions = [],
    rolePosts = {};
  for (const { id, machines, equipment, fittings } of sections) {
    const { fixtures, crew, partitions: walls = [], offset } = rooms[id];
    for (const wall of walls) partitions.push({ ...wall, z: wall.z + offset });
    for (const [role, points] of Object.entries(crew))
      rolePosts[role] = points.map(([x, z]) => ({
        x,
        z: z + offset,
        yaw: AT_WORK.has(role) ? 0 : Math.PI,
      }));
    for (const list of [machines, equipment, fittings]) {
      for (const [name, count] of list) {
        const [kind, [length, width, height], points] = fixtures[name];
        if (points.length !== count)
          throw Error(
            `${id}: ${name} has ${points.length} places for ${count}`,
          );
        const target = kind === "cctv" ? overhead : groups;
        target.push({
          name,
          section: id,
          kind,
          count,
          length,
          width,
          height,
          basis: "design",
          service: 0.6,
          equipment: list !== machines,
          overhead: kind === "cctv",
          items: points.map(([x, z, y, yaw]) => ({
            x,
            z: z + offset + bay.depth / 2,
            along: "x",
            ...(y === undefined ? {} : { y }),
            ...(yaw === undefined ? {} : { yaw }),
          })),
        });
      }
    }
  }
  // Cameras belong to security but have their own codes after the existing
  // entrance, reception, amenities and dispatch inventory.
  groups.push(...overhead);
  let number = 0;
  for (const group of groups) for (const item of group.items) item.n = ++number;
  const depth = 46;
  return {
    width: 2 * bay.halfWidth,
    depth,
    area: 2 * bay.halfWidth * (bay.depth + depth),
    fitsBay: false,
    basis: "design",
    visitor: true,
    partitions,
    rolePosts,
    groups,
  };
}
