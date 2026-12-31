import * as T from "three";
import { solid } from "./render-kit.js";
import { cardReader, READER } from "./card-reader.js";
import { WALL } from "../core/line-rooms.js";
import { DOOR } from "./room-doors.js";

// Illustrative dimensions in metres. These examples do not define a floor
// installation, certify emergency equipment or supply a simulation target.
const steel = "#98aab1",
  graphite = "#243b44",
  blue = "#245b95",
  green = "#178066",
  yellow = "#f1bf23",
  red = "#b5392b",
  glass = "#73bdcf",
  white = "#eef5f2";
const sides = [-1, 1];

function shape(root, geometry, color, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color,
      side: T.DoubleSide,
      metalness: color === steel ? 0.55 : 0.08,
      roughness: color === glass ? 0.12 : 0.43,
      transparent: color === glass,
      opacity: color === glass ? 0.42 : 1,
      depthWrite: color !== glass,
    }),
  );
  mesh.position.set(x, y, z);
  mesh.userData.owned = true;
  root.add(mesh);
  return mesh;
}

function profile(root, color, x, y, z, points) {
  return shape(
    root,
    new T.LatheGeometry(
      points.map(([radius, height]) => new T.Vector2(radius, height)),
      48,
    ),
    color,
    x,
    y,
    z,
  );
}

function tube(root, color, radius, points) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return shape(
    root,
    new T.TubeGeometry(path, points.length * 6, radius, 10),
    color,
  );
}

function ring(root, color, x, y, z, radius, thickness) {
  const hoop = shape(
    root,
    new T.TorusGeometry(radius, thickness, 10, 48),
    color,
    x,
    y,
    z,
  );
  hoop.rotation.x = Math.PI / 2;
  return hoop;
}

function glassware(root) {
  // Open rims and hollow necks distinguish a volumetric flask, conical
  // receiving flask and graduated beaker even when viewed from above.
  const vessels = [
    {
      x: -0.078,
      z: 0.014,
      neck: 0.009,
      height: 0.16,
      outline: [
        [0.024, 0],
        [0.034, 0.009],
        [0.038, 0.028],
        [0.033, 0.05],
        [0.012, 0.077],
        [0.009, 0.086],
      ],
    },
    {
      x: 0,
      z: -0.025,
      neck: 0.016,
      height: 0.132,
      outline: [
        [0.038, 0],
        [0.042, 0.005],
        [0.042, 0.011],
        [0.017, 0.092],
        [0.016, 0.099],
      ],
    },
    {
      x: 0.08,
      z: 0.017,
      neck: 0.03,
      height: 0.083,
      outline: [
        [0.028, 0],
        [0.03, 0.004],
      ],
    },
  ];
  for (const { x, z, neck, height, outline } of vessels) {
    profile(root, glass, x, 0, z, [[0, 0], ...outline, [neck, height]]);
    ring(root, steel, x, height, z, neck, 0.0015);
    ring(root, steel, x, 0.001, z, outline[0][0], 0.001);
  }
  ring(root, blue, -0.078, 0.13, 0.014, 0.009, 0.0008);
  solid(root, "cyl", -0.078, 0.166, 0.014, 0.019, 0.009, 0.019, white);
  solid(root, "rounded", -0.078, 0.174, 0.014, 0.026, 0.01, 0.009, blue);
  for (let i = 0; i < 7; i++) {
    const y = 0.012 + i * 0.009;
    solid(
      root,
      "box",
      0.08,
      y,
      0.047,
      i % 2 ? 0.007 : 0.014,
      0.001,
      0.001,
      blue,
    );
    solid(
      root,
      "box",
      0,
      y,
      -0.025 + 0.042 - (y - 0.011) * 0.31,
      i % 2 ? 0.008 : 0.016,
      0.001,
      0.001,
      blue,
    );
  }
}

function burette(root) {
  solid(root, "rounded", 0, 0.012, 0, 0.22, 0.024, 0.155, graphite);
  solid(root, "cyl", -0.078, 0.368, 0, 0.014, 0.69, 0.014, steel);
  solid(root, "cyl", -0.078, 0.037, 0, 0.034, 0.027, 0.034, blue);
  const x = 0.038;
  for (const y of [0.35, 0.54]) {
    solid(root, "cyl", -0.078, y, 0, 0.032, 0.031, 0.032, blue);
    solid(root, "box", -0.022, y, 0, 0.112, 0.009, 0.009, steel);
    solid(
      root,
      "cyl",
      -0.078,
      y,
      0.019,
      0.018,
      0.025,
      0.018,
      graphite,
    ).rotation.x = Math.PI / 2;
    for (const side of sides)
      solid(root, "rounded", x, y, side * 0.011, 0.037, 0.017, 0.007, blue);
  }
  const top = 0.74;
  profile(root, glass, x, 0, 0, [
    [0.001, 0.16],
    [0.003, 0.179],
    [0.004, 0.223],
    [0.009, 0.247],
    [0.009, top - 0.012],
    [0.013, top],
  ]);
  ring(root, steel, x, top, 0, 0.013, 0.0016);
  solid(root, "cyl", x, 0.21, 0, 0.021, 0.045, 0.021, white).rotation.z =
    Math.PI / 2;
  solid(root, "rounded", x + 0.026, 0.21, 0, 0.01, 0.054, 0.015, red);
  for (let i = 0; i <= 50; i++) {
    solid(
      root,
      "box",
      x,
      0.259 + i * 0.009,
      0.009,
      i % 5 ? 0.006 : 0.014,
      0.0013,
      0.001,
      graphite,
    );
  }
}

function pedestal(root, height) {
  solid(root, "cyl", 0, 0.012, 0, 0.245, 0.024, 0.245, green);
  solid(root, "cyl", 0, height / 2, 0, 0.052, height, 0.052, yellow);
  for (const y of [0.052, height - 0.04])
    solid(root, "cyl", 0, y, 0, 0.078, 0.058, 0.078, green);
  for (const x of sides)
    for (const z of sides)
      solid(
        root,
        "cyl",
        x * 0.071,
        0.03,
        z * 0.071,
        0.019,
        0.012,
        0.019,
        steel,
      );
}

function eyewash(root) {
  pedestal(root, 0.89);
  profile(root, steel, 0, 0.88, 0, [
    [0.018, 0],
    [0.057, 0.005],
    [0.128, 0.035],
    [0.154, 0.06],
    [0.16, 0.086],
    [0.16, 0.098],
  ]);
  ring(root, green, 0, 0.978, 0, 0.16, 0.006);
  solid(root, "cyl", 0, 0.887, 0, 0.036, 0.008, 0.036, graphite);
  for (const side of sides) {
    const x = side * 0.088;
    tube(root, steel, 0.009, [
      [0, 0.82, -0.022],
      [0, 0.83, -0.17],
      [0, 0.99, -0.18],
      [x, 1, -0.114],
      [x, 1, 0],
      [x * 0.9, 1.038, 0],
    ]);
    for (const [offset, y, diameter, color] of [
      [0.94, 1.032, 0.043, green],
      [0.86, 1.053, 0.05, yellow],
    ]) {
      solid(
        root,
        "cyl",
        x * offset,
        y,
        0,
        diameter,
        0.021,
        diameter,
        color,
      ).rotation.z = side * 0.3;
    }
  }
  solid(root, "cyl", 0.112, 0.802, 0, 0.029, 0.224, 0.029, steel).rotation.z =
    Math.PI / 2;
  solid(
    root,
    "rounded",
    0.209,
    0.85,
    0.022,
    0.094,
    0.136,
    0.016,
    green,
  ).rotation.x = 0.34;
  for (const [w, h] of [
    [0.06, 0.016],
    [0.016, 0.06],
  ])
    solid(root, "box", 0.209, 0.855, 0.035, w, h, 0.004, white).rotation.x =
      0.34;
}

function shower(root) {
  pedestal(root, 2.3);
  tube(root, yellow, 0.026, [
    [0, 2.29, 0],
    [0, 2.34, 0],
    [0, 2.38, 0.045],
    [0, 2.38, 0.46],
    [0, 2.34, 0.5],
    [0, 2.26, 0.5],
  ]);
  solid(root, "cyl", 0, 2.38, 0.206, 0.094, 0.12, 0.094, green).rotation.x =
    Math.PI / 2;
  profile(root, green, 0, 2.12, 0.5, [
    [0.15, 0],
    [0.15, 0.026],
    [0.064, 0.116],
    [0.032, 0.12],
    [0.032, 0.16],
  ]);
  solid(root, "cyl", 0, 2.126, 0.5, 0.298, 0.009, 0.298, steel);
  ring(root, yellow, 0, 2.12, 0.5, 0.15, 0.006);
  for (const r of [0.04, 0.084, 0.124])
    ring(root, graphite, 0, 2.121, 0.5, r, 0.002);
  solid(root, "box", 0.118, 2.38, 0.206, 0.24, 0.018, 0.03, steel);
  tube(root, steel, 0.007, [
    [0.23, 2.38, 0.206],
    [0.23, 1.87, 0.206],
    [0.23, 1.62, 0.206],
  ]);
  tube(root, red, 0.012, [
    [0.23, 1.62, 0.206],
    [0.135, 1.5, 0.206],
    [0.23, 1.488, 0.206],
    [0.325, 1.5, 0.206],
    [0.23, 1.62, 0.206],
  ]);
}

function tray(root) {
  const width = 0.48,
    depth = 0.34,
    height = 0.067;
  solid(root, "rounded", 0, 0.006, 0, width, 0.012, depth, yellow);
  for (const side of sides) {
    const x = side * (width / 2 - 0.006),
      z = side * (depth / 2 - 0.006);
    solid(root, "rounded", x, height / 2, 0, 0.012, height, depth, yellow);
    solid(
      root,
      "rounded",
      0,
      height / 2,
      z,
      width - 0.024,
      height,
      0.012,
      yellow,
    );
    solid(root, "rounded", x, height, 0, 0.021, 0.01, depth + 0.01, yellow);
    solid(root, "rounded", 0, height, z, width - 0.034, 0.01, 0.021, yellow);
    solid(
      root,
      "rounded",
      x + side * 0.021,
      height - 0.004,
      0,
      0.04,
      0.014,
      0.114,
      graphite,
    );
  }
  for (let i = -5; i <= 5; i++)
    solid(
      root,
      "rounded",
      i * 0.04,
      0.016,
      0,
      0.014,
      0.01,
      depth - 0.058,
      "#d29716",
    );
}

function apron(root) {
  // A shaped bib narrows above the waist. Both seams follow the same folds
  // as the coated fabric, including when inspected from behind.
  const cloth = new T.PlaneGeometry(1, 1, 40, 44);
  const positions = cloth.getAttribute("position");
  function drape(u, v) {
    const halfWidth =
      0.335 - 0.205 * Math.pow(Math.max(0, (v - 0.68) / 0.32), 0.46);
    return [
      u * halfWidth,
      v * 0.98,
      0.023 * Math.sin(3 * Math.PI * u) * (1 - 0.8 * v) - u * u * 0.052,
    ];
  }
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(
      i,
      ...drape(positions.getX(i) * 2, positions.getY(i) + 0.5),
    );
  }
  cloth.computeVertexNormals();
  shape(root, cloth, "#175376");
  for (const side of sides) {
    tube(
      root,
      graphite,
      0.005,
      Array.from({ length: 45 }, (_, i) => drape(side, i / 44)),
    );
    tube(root, graphite, 0.007, [
      drape(side, 0.68),
      [side * 0.415, 0.584, -0.14],
      [side * 0.43, 0.448, -0.13],
      [side * 0.402, 0.296, -0.19],
    ]);
    const [x, y, z] = drape(side * 0.79, 0.97);
    shape(
      root,
      new T.TorusGeometry(0.014, 0.004, 8, 24),
      steel,
      x,
      y,
      z + 0.003,
    );
  }
  for (const v of [0, 1])
    tube(
      root,
      graphite,
      0.005,
      Array.from({ length: 41 }, (_, i) => drape(i / 20 - 1, v)),
    );
  tube(root, graphite, 0.012, [
    drape(-0.79, 0.97),
    [-0.104, 1.13, -0.088],
    [0, 1.181, -0.135],
    [0.104, 1.13, -0.088],
    drape(0.79, 0.97),
  ]);
}

function slidingDoor(root) {
  const half = WALL.entry / 2,
    frame = DOOR.readerOffset * 2,
    height = DOOR.head;
  solid(
    root,
    "box",
    0,
    height + 0.075,
    0,
    WALL.entry + frame * 2,
    0.15,
    WALL.depth + 0.05,
    steel,
  );
  solid(root, "box", 0, height, 0, WALL.entry, 0.026, WALL.depth, graphite);
  solid(
    root,
    "rounded",
    0,
    height + 0.057,
    0.116,
    0.21,
    0.072,
    0.064,
    graphite,
  );
  for (const side of sides) {
    const x = (side * half) / 2;
    solid(
      root,
      "box",
      side * (half + frame / 2),
      height / 2,
      0,
      frame,
      height,
      WALL.depth,
      white,
    );
    solid(
      root,
      "box",
      side * (half + 0.023),
      height / 2,
      0,
      0.046,
      height,
      WALL.depth + 0.012,
      steel,
    );
    solid(
      root,
      "box",
      x,
      height / 2,
      0,
      half - 0.018,
      height - 0.06,
      0.066,
      "#738e92",
    );
    solid(
      root,
      "box",
      side * 0.014,
      height / 2,
      0,
      0.028,
      height - 0.06,
      0.078,
      graphite,
    );
    solid(root, "box", x, 0.137, 0, half - 0.044, 0.206, 0.07, steel);
    for (const z of sides) {
      solid(
        root,
        "box",
        x,
        DOOR.cueHeight,
        0.036 * z,
        half * 0.63,
        0.09,
        0.004,
        white,
      );
      solid(
        root,
        "box",
        x,
        DOOR.cueHeight - 0.075,
        0.036 * z,
        half * 0.63,
        0.025,
        0.004,
        blue,
      );
    }
  }
  const reader = cardReader(
    root,
    half + DOOR.readerOffset,
    DOOR.readerHeight - READER.mount,
    (WALL.depth + READER.depth) / 2,
  );
  // Only the reader light has a per-instance material.
  root.addEventListener("removed", reader.userData.dispose);
}

// Reference envelope for a dye-liquor circulation pump.  Sellco Bangladesh's
// TD241E listing describes a balanced circulation pump, reversible liquor
// flow, stainless wetted parts and inverter control.  It gives no installed
// pump dimensions, so these proportions are deliberately a reference model
// and must never be treated as C5F3 acceptance evidence.
// https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e
function dyeLiquorPump(root) {
  const base = 0x344a54,
    steel = 0xb7c7ca,
    dark = 0x172b33,
    blue = 0x2d9cc2,
    red = 0xc84c3c;
  // Sellco's photograph is a complete TD241E package, while this registry
  // entry names the circulation pump. Show the pump in its real machine
  // context, with the vessel, auxiliary tank and control cabinet subdued so
  // the pump remains the selected subject.
  solid(root, "rounded", 0.08, 0.035, 0, 1.92, 0.07, 0.68, base);
  for (const x of [-0.72, 0.72])
    for (const z of [-0.24, 0.24])
      solid(root, "cyl", x, 0.08, z, 0.045, 0.05, 0.045, dark);

  // Main pressure vessel and its rounded lid, matching the tall stainless
  // vessel in the Bangladesh supplier image.
  solid(root, "cyl", 0.36, 1.05, 0, 0.36, 1.34, 0.36, steel);
  solid(root, "cyl", 0.36, 1.76, 0, 0.32, 0.08, 0.32, steel);
  solid(root, "rounded", 0.36, 1.84, 0, 0.48, 0.08, 0.48, dark);
  solid(root, "cyl", 0.36, 1.94, 0, 0.08, 0.14, 0.08, dark);
  solid(root, "cyl", 0.36, 1.98, 0, 0.035, 0.1, 0.035, steel);

  // Auxiliary dosing tank on a four-leg frame.
  solid(root, "cyl", -0.61, 1.42, 0, 0.25, 0.62, 0.25, steel);
  solid(root, "cyl", -0.61, 1.76, 0, 0.22, 0.08, 0.22, steel);
  for (const x of [-0.78, -0.44])
    for (const z of [-0.15, 0.15])
      solid(root, "cyl", x, 0.78, z, 0.025, 1.22, 0.025, dark);

  // Horizontal pump, motor and coupling below the vessel. This is the
  // selected component and follows the lower assembly in the source image.
  const motor = solid(root, "cyl", 0.28, 0.34, 0, 0.18, 0.38, 0.18, blue);
  motor.rotation.z = Math.PI / 2;
  solid(root, "cyl", 0.04, 0.34, 0, 0.12, 0.16, 0.12, dark).rotation.z =
    Math.PI / 2;
  solid(root, "cyl", -0.24, 0.34, 0, 0.2, 0.52, 0.2, steel).rotation.z =
    Math.PI / 2;

  // Pump casing, inspection cover and inlet/outlet flanges.
  solid(root, "rounded", -0.24, 0.34, 0, 0.34, 0.4, 0.34, blue);
  solid(root, "cyl", -0.24, 0.34, 0.18, 0.13, 0.07, 0.13, steel).rotation.x =
    Math.PI / 2;
  solid(root, "cyl", -0.24, 0.34, -0.18, 0.13, 0.07, 0.13, steel).rotation.x =
    Math.PI / 2;
  solid(root, "cyl", -0.48, 0.34, 0, 0.1, 0.14, 0.1, steel).rotation.z =
    Math.PI / 2;
  solid(root, "cyl", -0.24, 0.58, 0, 0.09, 0.08, 0.09, red);
  solid(root, "box", -0.24, 0.64, 0, 0.12, 0.025, 0.12, dark);

  // Separate control cabinet shown at the right of the source photograph.
  solid(root, "rounded", 0.98, 0.55, 0, 0.28, 0.86, 0.18, steel);
  solid(root, "box", 0.98, 0.77, 0.095, 0.19, 0.2, 0.012, dark);
  for (const x of [0.92, 0.98, 1.04])
    solid(root, "cyl", x, 0.98, 0.1, 0.018, 0.018, 0.018, red);

  // Short piping conveys the circulation path without implying a measured
  // C5F3 installation route.
  tube(root, steel, 0.035, [
    [-0.48, 0.34, 0],
    [-0.58, 0.34, 0],
    [-0.58, 0.68, 0],
    [0.36, 0.68, 0],
  ]);
  tube(root, steel, 0.035, [
    [0.36, 0.34, 0],
    [0.36, 0.48, 0],
    [0.36, 0.62, 0],
    [0.36, 0.68, 0],
  ]);
}

// Bangladesh auto-dosing reference envelope. The source describes colour,
// chemical, salt and soda distribution through a controlled dosing system.
// Tanks, manifold, pumps and cabinet are reference geometry only.
function dyeDosingUnit(root) {
  const steel = 0xb7c7ca,
    dark = 0x172b33,
    blue = 0x2d9cc2,
    amber = 0xd49a35;
  solid(root, "rounded", 0, 0.035, 0, 1.65, 0.07, 0.62, dark);
  for (const x of [-0.55, 0, 0.55]) {
    solid(root, "cyl", x, 0.72, 0, 0.24, 1.1, 0.24, steel);
    solid(root, "cyl", x, 1.29, 0, 0.2, 0.08, 0.2, steel);
    solid(root, "cyl", x, 1.37, 0, 0.06, 0.12, 0.06, dark);
    solid(root, "cyl", x, 0.16, 0, 0.12, 0.12, 0.12, blue);
    tube(root, steel, 0.025, [
      [x, 0.12, 0],
      [x, 0.12, 0.23],
      [0.55, 0.12, 0.23],
    ]);
  }
  solid(root, "rounded", 0.92, 0.55, 0, 0.3, 0.92, 0.22, steel);
  solid(root, "box", 0.92, 0.78, 0.12, 0.2, 0.2, 0.012, dark);
  for (const x of [0.85, 0.92, 0.99])
    solid(root, "cyl", x, 1.02, 0.12, 0.018, 0.018, 0.018, amber);
  tube(root, blue, 0.035, [
    [0.55, 0.23, 0],
    [0.78, 0.23, 0],
    [0.78, 0.5, 0],
  ]);
}

const examples = new Map([
  ["glassware", glassware],
  ["burette", burette],
  ["eyewash", eyewash],
  ["tray", tray],
  ["apron", apron],
  ["shower", shower],
  ["sliding-door", slidingDoor],
  ["dye-liquor-pump", dyeLiquorPump],
  ["package-dyeing-machine", dyeLiquorPump],
  ["dye-dosing-unit", dyeDosingUnit],
]);

export function drawLab(root, kind) {
  const build = examples.get(kind);
  if (!build) return false;
  build(root);
  return true;
}
