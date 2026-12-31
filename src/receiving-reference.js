import {
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import { sign, solid, text } from "./render-kit.js";

// Independent comparison models, in metres. All details outside the cited
// catalogue dimensions are design dimensions, including the attachment fit.
const iron = 0x35434c,
  rubber = 0x23292d,
  steel = 0xa6b1b6,
  amber = 0xf9ad27;
const sides = [-1, 1];
const inch = 0.0254;
const box = (g, ...parts) => solid(g, "box", ...parts);
const curved = (g, ...parts) => solid(g, "rounded", ...parts);
const pin = (g, ...parts) => solid(g, "cyl", ...parts);

function section(root, name, ...explodeDir) {
  const group = new Group();
  group.name = name;
  group.userData.explodeDir = explodeDir;
  root.add(group);
  return group;
}

function rod(group, a, b, diameter, tint) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const middle = start.clone().lerp(end, 0.5);
  const shaft = pin(
    group,
    ...middle,
    diameter,
    start.distanceTo(end),
    diameter,
    tint,
  );
  shaft.quaternion.setFromUnitVectors(
    new Vector3(0, 1, 0),
    end.sub(start).normalize(),
  );
}

function ring(group, x, y, z, radius, tube, tint) {
  const rim = new Mesh(
    new TorusGeometry(radius, tube, 8, 32),
    new MeshStandardMaterial({ color: tint }),
  );
  rim.userData.owned = true;
  rim.position.set(x, y, z);
  group.add(rim);
  return rim;
}

// GATCO Bangladesh FM21e + K series, 900 × 900 mm deck option.
function platform(root) {
  const width = 0.9,
    blue = 0x126085;
  const frame = section(root, "Levelling frame", 0, -0.21, 0);
  const deck = section(root, "Weighing pan", 0, 0.29, 0);
  const scale = section(root, "Single point load cell", 0.23, 0, 0);
  for (const s of sides) {
    box(frame, 0, 0.071, 0.373 * s, 0.812, 0.05, 0.066, blue);
    box(frame, 0.373 * s, 0.071, 0, 0.066, 0.05, 0.68, blue);
    for (const x of [-0.36, 0.36]) {
      pin(frame, x, 0.013, s * 0.36, 0.078, 0.026, 0.078, rubber);
      pin(frame, x, 0.036, s * 0.36, 0.025, 0.023, 0.025, steel);
      pin(frame, x, 0.091, s * 0.36, 0.024, 0.032, 0.024, iron);
    }
    box(deck, 0.21 * s, 0.13, 0, 0.049, 0.04, 0.77, iron);
  }
  box(frame, 0, 0.063, 0, 0.145, 0.036, 0.68, blue);
  box(scale, 0, 0.099, 0, 0.074, 0.036, 0.24, steel);
  box(scale, 0, 0.121, 0.092, 0.074, 0.008, 0.05, iron);
  box(deck, 0, 0.137, 0.092, 0.39, 0.024, 0.05, iron);
  rod(frame, [0, 0.092, -0.12], [0, 0.071, -0.48], 0.009, rubber);
  box(deck, 0, 0.158, 0, width, 0.02, width, 0xcbd3d7).userData.cover = true;
  for (const s of sides) {
    box(deck, 0, 0.133, s * 0.447, width, 0.03, 0.006, steel);
    box(deck, s * 0.447, 0.133, 0, 0.006, 0.03, 0.888, steel);
  }
  const post = section(root, "Indicator column", 0, 0, -0.2);
  box(post, 0, 0.069, -0.464, 0.155, 0.05, 0.134, blue);
  pin(post, 0, 0.54, -0.495, 0.05, 0.9, 0.05, steel);
  for (const y of [0.12, 0.95])
    pin(post, 0, y, -0.495, 0.063, 0.055, 0.063, iron);
  const head = section(root, "Indicator and keypad", 0, 0.22, 0);
  head.position.set(0, 1.028, -0.495);
  head.rotation.x = -0.24;
  curved(head, 0, 0, 0, 0.335, 0.167, 0.095, iron);
  sign(
    head,
    0,
    0,
    0.048,
    0.313,
    0.14,
    (c, w, h) => {
      c.fillStyle = "#0b4261";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#bed6bc";
      c.fillRect(30, 26, 580, 141);
      text(c, "0.0", 326, 141, 125, "#233733");
      text(c, "kg", 547, 139, 40, "#233733");
      ["ZERO", "TARE", "PRINT", "ON/OFF"].forEach((key, i) => {
        const x = 30 + i * 148;
        c.fillStyle = i === 3 ? "#f3aa4d" : "#d6e2e7";
        c.fillRect(x, 190, 135, 67);
        c.textAlign = "center";
        text(c, key, x + 67, 234, 27, "#133047");
      });
    },
    { width: 640 },
  );
}

// Toyota Traigo48 operator manual, 4-wheel 2.0 t dimensions, p. 82.
// https://toyota-forklifts.eu/globalassets/manual-do-operador-traigo-48.pdf/#page=82
const truck = {
  length: 2.122,
  wheelbase: 1.561,
  overhang: 0.317,
  track: 0.925,
  rearTrack: 0.88,
  guard: 2.055,
  mast: 2.12,
};

function wheels(root, chassis, side) {
  for (const front of [true, false]) {
    const radius = front ? 0.295 : 0.2135;
    const x = (side * (front ? truck.track : truck.rearTrack)) / 2;
    const z = -truck.overhang - (front ? 0 : truck.wheelbase);
    rod(chassis, [0, radius, z], [x, radius, z], front ? 0.129 : 0.086, iron);
    const wheel = section(
      root,
      front ? "Drive wheel" : "Steering wheel assembly",
      side * 0.5,
      -0.12,
      0,
    );
    wheel.position.set(x, radius, z);
    const width = front ? 0.184 : 0.15;
    for (const [diameter, depth, color] of [
      [2 * radius, width, rubber],
      [1.31 * radius, width + 0.009, steel],
      [1.06 * radius, width + 0.014, iron],
      [0.58 * radius, width + 0.026, steel],
    ]) {
      pin(wheel, 0, 0, 0, diameter, depth, diameter, color).rotation.z =
        Math.PI / 2;
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      pin(
        wheel,
        side * (width / 2 + 0.01),
        0.405 * radius * Math.sin(angle),
        0.405 * radius * Math.cos(angle),
        0.023,
        0.018,
        0.023,
        steel,
      ).rotation.z = Math.PI / 2;
    }
  }
}

function cab(root) {
  const frame = section(
    root,
    "Battery compartment and chassis",
    0,
    -0.34,
    -0.12,
  );
  curved(frame, 0, 0.253, -1.071, 0.7, 0.282, 1.978, iron);
  box(frame, 0, 0.304, -1.089, 1.07, 0.234, 0.93, iron);
  box(frame, 0, 0.408, -0.497, 0.703, 0.043, 0.299, iron);
  curved(frame, 0, 0.598, -0.328, 0.735, 0.299, 0.219, iron);
  curved(frame, 0.083, 0.77, -0.392, 0.322, 0.118, 0.121, rubber);
  box(frame, 0.083, 0.775, -0.454, 0.234, 0.075, 0.008, 0x748e91);
  for (const s of sides) {
    wheels(root, frame, s);
    box(
      frame,
      0.074 + s * 0.096,
      0.457,
      -0.594,
      0.081,
      0.021,
      0.115,
      rubber,
    ).rotation.x = -0.44;
    box(frame, s * 0.495, 0.427, -0.85, 0.142, 0.027, 0.39, steel);
    for (let i = 0; i < 5; i++)
      box(
        frame,
        s * 0.495,
        0.444,
        -0.71 - i * 0.07,
        0.117,
        0.01,
        0.019,
        rubber,
      );
    curved(frame, s * 0.455, 0.627, -0.318, 0.24, 0.064, 0.565, amber);
    curved(frame, s * 0.536, 0.68, -1.548, 0.006, 0.018, 0.953, iron);
    curved(frame, s * 0.536, 0.748, -1.196, 0.013, 0.049, 0.136, iron);
    for (let i = 0; i < 5; i++)
      box(
        frame,
        s * 0.536,
        0.761,
        -1.71 - i * 0.054,
        0.007,
        0.106,
        0.021,
        iron,
      ).rotation.x = -0.239;
  }
  curved(
    frame,
    0,
    0.69,
    -1.55,
    1.072,
    0.455,
    2 * (truck.length - 1.55),
    amber,
  ).userData.cover = true;
  curved(frame, 0, 0.579, -1.31, 1.04, 0.44, 0.62, amber).userData.cover = true;
  for (const s of sides) {
    box(frame, s * 0.26, 0.636, -1.357, 0.472, 0.387, 0.527, 0x456a7a);
    curved(
      frame,
      s * 0.366,
      0.798,
      -truck.length,
      0.213,
      0.066,
      0.012,
      0xba3632,
    );
  }
  for (let i = 0; i < 5; i++)
    curved(frame, 0, 0.56 + i * 0.044, -truck.length, 0.41, 0.022, 0.008, iron);
  const seat = section(root, "Operator seat", 0, 0.38, -0.27);
  curved(seat, 0, 0.945, -1.316, 0.536, 0.108, 0.5, rubber);
  curved(seat, 0, 1.205, -1.554, 0.501, 0.542, 0.116, rubber).rotation.x =
    -0.135;
  curved(seat, 0, 1.214, -1.495, 0.394, 0.405, 0.055, iron).rotation.x = -0.135;
  const controls = section(
    root,
    "Steering column and clamp controls",
    0.38,
    0.2,
    0,
  );
  rod(controls, [0.13, 0.42, -0.465], [0.13, 1.191, -0.759], 0.071, iron);
  const steering = new Group();
  controls.add(steering);
  steering.position.set(0.13, 1.191, -0.759);
  steering.rotation.x = -1.96;
  ring(steering, 0, 0, 0, 0.158, 0.016, rubber);
  for (const angle of [0, 2.094, 4.189])
    rod(
      steering,
      [0, 0, 0],
      [0.156 * Math.cos(angle), 0.156 * Math.sin(angle), 0],
      0.021,
      iron,
    );
  pin(steering, 0, 0, 0, 0.073, 0.05, 0.073, rubber).rotation.x = Math.PI / 2;
  curved(controls, -0.352, 0.682, -0.74, 0.21, 0.539, 0.223, iron);
  for (let i = 0; i < 3; i++) {
    const x = -0.42 + i * 0.067;
    rod(controls, [x, 0.926, -0.676], [x, 1.129, -0.752], 0.015, steel);
    solid(
      controls,
      "sphere",
      x,
      1.129,
      -0.752,
      0.049,
      0.065,
      0.049,
      i === 0 ? amber : rubber,
    );
  }
  const cage = section(root, "Overhead guard", 0, 0.62, -0.15);
  for (const s of sides) {
    const x = s * 0.46;
    box(cage, x, 1.44, -1.725, 0.069, 1.105, 0.079, iron);
    box(cage, x, 1.31, -0.489, 0.068, 1.418, 0.084, iron).rotation.x = -0.119;
    box(cage, x, truck.guard - 0.04, -1.142, 0.078, 0.08, 1.354, iron);
    curved(cage, x, 1.895, -0.503, 0.129, 0.102, 0.097, rubber);
    box(cage, x, 1.895, -0.452, 0.102, 0.068, 0.009, 0xffefc2);
  }
  for (let i = 0; i < 8; i++)
    box(
      cage,
      0,
      truck.guard - 0.029,
      -0.51 - i * 0.18,
      0.851,
      0.058,
      0.084,
      iron,
    );
}

// Bolzoni LB 22 G2A-X drawing, with the thin gripping bars described by IESL BD.
// https://admin.bolzonigroup.com/uploads/A_Models_LB_G_US_45947.pdf#page=2
function clampTruck(root) {
  cab(root);
  const mast = section(root, "Duplex mast and lift cylinders", 0, 0.28, 0.24);
  const frame = section(
    root,
    "Sliding carriage and hydraulic rams",
    0,
    0,
    0.53,
  );
  const length = 27.5 * inch,
    height = 15.7 * inch,
    span = 43.3 * inch;
  for (const s of sides) {
    box(
      mast,
      s * 0.333,
      truck.mast / 2 + 0.06,
      -0.1,
      0.076,
      truck.mast - 0.12,
      0.1,
      iron,
    );
    box(mast, s * 0.264, 1.126, -0.059, 0.054, 1.92, 0.068, steel);
    pin(mast, s * 0.206, 0.71, -0.115, 0.071, 1.097, 0.071, iron);
    pin(mast, s * 0.206, 1.65, -0.115, 0.042, 0.796, 0.042, steel);
    box(mast, s * 0.246, 0.478, 0.001, 0.084, 0.524, 0.086, iron);
    const y = 0.439 + s * 0.184;
    box(frame, 0, y, 0.05, span, 0.114, 0.105, 0x485d67);
    rod(frame, [-0.4, y, 0.108], [0.4, y, 0.108], 0.036, steel);
    rod(frame, [-0.4 * s, y, 0.108], [0.082 * s, y, 0.108], 0.061, iron);
    const arm = section(root, "Bale clamp jaw", s * 0.41, 0, 0.77);
    const x = s * 0.433;
    box(arm, x, 0.439, 0.144, 0.085, 0.541, 0.097, amber);
    curved(arm, x, 0.439, 0.18 + length / 2, 1.1 * inch, height, length, amber);
    for (let i = 0; i < 5; i++) {
      const y = 0.275 + 0.081 * i;
      rod(arm, [s * 0.419, y, 0.194], [s * 0.419, y, 0.863], 0.018, iron);
    }
  }
  for (const y of [0.225, truck.mast - 0.044])
    box(mast, 0, y, -0.096, 0.598, 0.088, 0.095, iron);
}

// PrintON24 Bangladesh carbonless pad format, https://printon24.com/shop/auto-carbon-cash-memo
function ticketBook(root) {
  const width = 8.5 * inch,
    depth = 5 * inch,
    navy = 0x184359;
  const binding = section(root, "Cloth spine and backing", 0, -0.036, 0);
  box(binding, 0, 0.0009, 0, width, 0.0018, depth, navy);
  curved(binding, -width / 2 + 0.009, 0.0078, 0, 0.018, 0.0156, depth, navy);
  for (const z of [-0.039, 0.039])
    box(binding, -0.099, 0.0158, z, 0.001, 0.0006, 0.013, steel);
  const stack = section(root, "Carbonless duplicate sets", 0, 0.01, 0);
  const pages = width - 0.018;
  for (let i = 0; i < 12; i++)
    box(
      stack,
      0.009,
      0.0023 + 0.001 * i,
      0,
      pages,
      0.001,
      depth,
      i % 2 ? 0xffebbc : 0xfffcf2,
    );
  const page = section(root, "Perforated bale ticket", 0.012, 0.052, 0);
  box(page, 0.009, 0.0141, 0, pages, 0.0006, depth, 0xfdfbf0);
  sign(
    page,
    0.009,
    0.0145,
    0,
    pages,
    depth,
    (c, w, h) => {
      const ink = "#184359";
      c.fillStyle = "#fffef6";
      c.fillRect(0, 0, w, h);
      c.fillStyle = ink;
      c.fillRect(49, 29, w - 77, 112);
      text(c, "BALE TICKET", 81, 104, 56, "#fffef6", 700);
      text(c, "RECEIVING", 756, 100, 36, "#aee1db");
      c.strokeStyle = "#497783";
      c.lineWidth = 2;
      for (const [i, field] of [
        "Bale number",
        "Origin",
        "Weight (kg)",
        "Received by",
        "Supervisor",
      ].entries()) {
        const y = 174 + i * 98;
        text(c, field, 60, y + 51, 35, ink, 600);
        c.beginPath();
        c.moveTo(340, y + 55);
        c.lineTo(w - 32, y + 55);
        c.stroke();
      }
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(17, 0);
      c.lineTo(17, h);
      c.stroke();
    },
    { width: 1024 },
  ).rotation.x = -Math.PI / 2;
}

const models = new Map([
  ["platform", platform],
  ["clamp-truck", clampTruck],
  ["ticket-book", ticketBook],
]);

export function drawReceiving(root, kind) {
  const draw = models.get(kind);
  if (!draw) throw new Error(`Unknown receiving reference: ${kind}`);
  draw(root);
}
