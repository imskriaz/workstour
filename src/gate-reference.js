import {
  Group,
  ExtrudeGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  SphereGeometry,
} from "three";
import { solid } from "./render-kit.js";

// Metres, +z towards the visitor. These are design studies. The product
// references constrain individual features, not the campus installations.
const ink = 0x203341,
  rubber = 0x182228,
  steel = 0x9caeb6,
  ivory = 0xe7eae6,
  teal = 0x176078,
  red = 0xc22b2b,
  yellow = 0xf6ac21,
  quarter = Math.PI / 2;
const sides = [-1, 1];

function assembly(root, x, y, z) {
  const part = new Group();
  part.position.set(x, y, z);
  root.add(part);
  return part;
}
const box = (root, ...args) => solid(root, "box", ...args);
const soft = (root, ...args) => solid(root, "rounded", ...args);
const drum = (root, x, y, z, d, length, tint, tilt = 0) => {
  const part = solid(root, "cyl", x, y, z, d, length, d, tint);
  part.rotation.x = tilt;
  return part;
};
function shaped(root, geometry, tint, x, y, z) {
  const part = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: tint, roughness: 0.32, metalness: 0.22 }),
  );
  part.userData.owned = true;
  part.position.set(x, y, z);
  root.add(part);
  return part;
}
function glazing(root, ...args) {
  const pane = box(root, ...args, 0x76b9cd);
  Object.assign(pane.material, {
    opacity: 0.22,
    transparent: true,
    depthWrite: false,
    roughness: 0.15,
  });
  return pane;
}

function barrier(root) {
  // A lowered two-section boom, with a pinned folding joint and a rubber
  // underside. The PB4130 listing describes a 3 m lane.
  const pedestal = assembly(root, 0, 0, 0);
  soft(pedestal, 0, 0.045, 0, 0.51, 0.09, 0.48, ink);
  soft(pedestal, 0, 0.575, 0, 0.395, 1.01, 0.34, yellow);
  soft(pedestal, 0, 1.07, 0, 0.405, 0.105, 0.36, ink);
  soft(pedestal, 0, 0.453, 0.172, 0.31, 0.68, 0.016, ink);
  soft(pedestal, 0, 0.453, 0.182, 0.285, 0.654, 0.012, 0x435966);
  for (let i = 0; i < 6; i++)
    box(pedestal, 0, 0.235 + i * 0.031, 0.19, 0.185, 0.012, 0.009, rubber);
  drum(pedestal, 0, 0.723, 0.193, 0.044, 0.023, steel, quarter);
  box(pedestal, 0, 0.724, 0.206, 0.005, 0.023, 0.004, ink);
  for (const side of sides)
    for (const end of sides)
      drum(pedestal, 0.219 * side, 0.09, 0.193 * end, 0.038, 0.018, steel);
  drum(pedestal, 0, 0.919, 0.202, 0.218, 0.086, ink, quarter);
  drum(pedestal, 0, 0.919, 0.242, 0.17, 0.035, steel, quarter);
  const arm = assembly(root, 0, 0.919, 0.293);
  for (const start of [0, 1.5]) {
    box(arm, start + 0.75, 0, 0, 1.49, 0.102, 0.056, ivory);
    soft(arm, start + 0.75, -0.061, 0, 1.48, 0.021, 0.052, rubber);
    for (let i = 0; i < 4; i++)
      box(arm, start + 0.27 + i * 0.34, 0, 0, 0.166, 0.103, 0.058, red);
  }
  for (const x of [0, 1.5]) {
    soft(arm, x, 0, 0, 0.215, 0.14, 0.08, ink);
    for (const side of sides)
      drum(arm, x, 0, side * 0.045, 0.094, 0.02, steel, quarter);
    drum(arm, x, 0, 0.058, 0.041, 0.009, ink, quarter);
  }
  soft(arm, 2.99, -0.008, 0, 0.04, 0.126, 0.062, red);
  box(arm, 0.75, 0.096, -0.035, 1.5, 0.016, 0.016, steel);
  for (const x of [0, 1.5]) box(arm, x, 0.076, -0.035, 0.035, 0.07, 0.023, ink);
}

function mirror(root) {
  // ZKTeco ZK-M3, 300 mm mirror and 1.2–1.4 m rod.
  // https://www.zkteco.me/public/product-details/zk-m3
  const head = assembly(root, 0, 0.06, 0);
  drum(head, 0, 0, 0, 0.322, 0.026, ink);
  shaped(
    head,
    new TorusGeometry(0.155, 0.009, 8, 48),
    rubber,
    0,
    0.013,
    0,
  ).rotation.x = quarter;
  const lens = shaped(
    head,
    new SphereGeometry(0.15, 48, 12, 0, Math.PI * 2, 0, quarter),
    0xc3e2ee,
    0,
    0.014,
    0,
  );
  lens.scale.y = 0.105;
  lens.material.roughness = 0.09;
  for (let i = 0; i < 3; i++) {
    const wheel = assembly(head, 0, 0, 0);
    wheel.rotation.y = (i * Math.PI * 2) / 3;
    box(wheel, 0, -0.022, 0.115, 0.035, 0.029, 0.027, steel);
    drum(wheel, 0, -0.04, 0.115, 0.04, 0.022, rubber).rotation.z = quarter;
    drum(wheel, 0, -0.04, 0.115, 0.017, 0.025, steel).rotation.z = quarter;
  }
  const staff = assembly(root, -0.155, 0.062, 0);
  staff.rotation.z = 0.97;
  drum(staff, 0, 0, 0, 0.055, 0.048, steel, quarter);
  drum(staff, 0, 0, 0.025, 0.03, 0.012, rubber, quarter);
  drum(staff, 0, 0.32, 0, 0.024, 0.64, steel);
  drum(staff, 0, 0.912, 0, 0.031, 0.55, ink);
  for (const y of [0.06, 0.64, 1.065, 1.2])
    drum(staff, 0, y, 0, 0.044, 0.031, yellow);
  drum(staff, 0, 1.136, 0, 0.046, 0.122, rubber);
  for (let i = 0; i < 7; i++)
    drum(staff, 0, 1.085 + 0.016 * i, 0, 0.049, 0.005, ink);
  box(staff, 0, 0.107, 0.029, 0.045, 0.058, 0.055, ink);
  drum(staff, 0, 0.114, 0.064, 0.043, 0.17, ink);
  drum(staff, 0, 0.041, 0.064, 0.058, 0.044, yellow);
  drum(staff, 0, 0.018, 0.064, 0.044, 0.005, ivory);
}

function cabin(root) {
  // The Jinlite report places a cabin and waiting room in one security
  // building. Its area covers several rooms, so it cannot size this cabin.
  const shell = assembly(root, 0, 0, 0);
  box(shell, 0, 0.07, 0, 2.6, 0.14, 2.16, ink);
  box(shell, 0, 0.146, 0, 2.48, 0.02, 2.04, 0xaca696);
  box(shell, 0, 1.3, -1.04, 2.53, 2.32, 0.07, ivory);
  for (const side of sides) {
    for (const end of sides)
      box(shell, side * 1.255, 1.31, end * 1.034, 0.09, 2.38, 0.09, teal);
    const wall = assembly(shell, side * 1.25, 0, 0);
    wall.rotation.y = side * quarter;
    box(wall, 0, 0.601, 0, 1.985, 0.92, 0.07, ivory);
    box(wall, 0, 0.832, 0.04, 1.985, 0.17, 0.02, teal);
    box(wall, 0, 1.063, 0, 2, 0.058, 0.13, ink);
    glazing(wall, 0, 1.62, 0, 1.98, 1.07, 0.01);
    box(wall, 0, 1.62, 0, 0.049, 1.08, 0.06, ink);
    box(wall, 0, 2.31, 0, 1.985, 0.32, 0.07, ivory);
  }
  const window = assembly(shell, -0.48, 0, 1.038);
  box(window, 0, 0.605, 0, 1.46, 0.928, 0.07, ivory);
  box(window, 0, 0.832, 0.04, 1.46, 0.17, 0.02, teal);
  box(window, 0, 1.065, 0.055, 1.49, 0.055, 0.31, ink);
  glazing(window, -0.36, 1.62, 0, 0.74, 1.08, 0.012);
  glazing(window, 0.075, 1.62, -0.03, 0.74, 1.08, 0.012);
  for (const x of [-0.01, 0.44, 0.74])
    box(window, x, 1.62, 0, 0.045, 1.09, 0.08, ink);
  box(shell, 0.272, 1.15, 1.041, 0.06, 2.03, 0.087, teal);
  box(shell, 0, 2.31, 1.038, 2.44, 0.32, 0.07, ivory);
  const door = assembly(root, 0.75, 0.14, 1.045);
  box(door, 0, 0.47, 0, 0.905, 0.94, 0.07, teal);
  for (const side of sides)
    box(door, side * 0.412, 1.46, 0, 0.081, 1.05, 0.07, teal);
  glazing(door, 0, 1.46, 0, 0.77, 1.03, 0.012);
  box(door, 0, 1.975, 0, 0.91, 0.078, 0.07, teal);
  drum(door, -0.32, 0.89, 0.045, 0.083, 0.041, steel, quarter);
  soft(door, -0.263, 0.89, 0.083, 0.145, 0.027, 0.047, ink);
  for (let i = 0; i < 5; i++)
    box(door, 0, 0.12 + 0.055 * i, 0.04, 0.55, 0.03, 0.03, ink);
  const roof = assembly(root, 0, 2.51, 0.07);
  box(roof, 0, 0, 0, 2.98, 0.17, 2.69, teal);
  box(roof, 0, 0.092, 0, 2.94, 0.032, 2.65, steel);
  for (let i = -7; i <= 7; i++)
    box(roof, i * 0.19, 0.118, 0, 0.026, 0.028, 2.62, ivory);
  const desk = assembly(root, -0.51, 0.156, 0.65);
  box(desk, 0, 0.727, 0, 1.33, 0.05, 0.5, 0xa97c52);
  for (const side of sides)
    box(desk, 0.602 * side, 0.35, 0, 0.05, 0.7, 0.46, ink);
  box(desk, 0, 0.77, 0, 0.4, 0.035, 0.29, 0x792f29);
  for (const side of sides)
    box(desk, side * 0.098, 0.79, 0, 0.191, 0.01, 0.28, ivory);
  soft(desk, 0, 0.46, -0.61, 0.45, 0.09, 0.42, ink);
  soft(desk, 0, 0.704, -0.816, 0.455, 0.492, 0.067, ink);
  for (const side of sides)
    for (const end of sides)
      drum(desk, side * 0.18, 0.213, -0.61 + end * 0.165, 0.034, 0.426, steel);
}

function keys(root) {
  // Securikey KG024 outer envelope and 24 hooks. Hook positions, tags and
  // contents are illustrative. https://www.securikey.co.uk/product/system-viewable-key-cabinet-for-24-keys/
  const frame = assembly(root, 0, 0, 0);
  box(frame, 0, 0, -0.038, 0.3, 0.355, 0.004, ivory);
  for (const side of sides) {
    box(frame, side * 0.147, 0, -0.003, 0.006, 0.355, 0.072, steel);
    box(frame, 0, side * 0.174, -0.003, 0.29, 0.007, 0.072, steel);
  }
  const door = assembly(root, 0, 0, 0.032);
  glazing(door, 0, 0, 0, 0.263, 0.316, 0.002);
  for (const side of sides) {
    box(door, side * 0.138, 0, 0, 0.024, 0.355, 0.01, ink);
    box(door, 0, side * 0.166, 0, 0.254, 0.023, 0.01, ink);
    drum(door, -0.145, side * 0.098, 0, 0.01, 0.052, steel);
  }
  drum(door, 0.136, 0, -0.005, 0.021, 0.023, steel, quarter);
  box(door, 0.136, 0, 0.007, 0.003, 0.011, 0.002, rubber);
  const bars = [teal, red, 0x387645, yellow];
  bars.forEach((color, i) => {
    const bar = assembly(root, 0, 0.138 - 0.075 * i, -0.029);
    box(bar, 0, 0, 0, 0.244, 0.016, 0.012, color);
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.039;
      drum(bar, x, 0, 0.014, 0.004, 0.022, ink, quarter);
      if ((j + i) % 5 === 0) continue;
      const key = assembly(bar, x, -0.007, 0.021);
      shaped(key, new TorusGeometry(0.009, 0.0015, 6, 16), steel, 0, 0, 0);
      soft(key, 0, -0.02, 0, 0.019, 0.026, 0.006, color);
      box(key, 0, -0.02, 0.003, 0.014, 0.013, 0.002, ivory);
      const brass = 0xd7ae56;
      drum(key, 0.007, -0.031, 0.006, 0.016, 0.003, brass, quarter);
      box(key, 0.007, -0.045, 0.006, 0.005, 0.028, 0.003, brass);
      for (const y of [-0.052, -0.057])
        box(key, 0.011, y, 0.006, 0.006, 0.003, 0.003, brass);
    }
  });
}

function vest(root, x, color) {
  const hanger = assembly(root, x, 1.579, 0);
  shaped(
    hanger,
    new TorusGeometry(0.034, 0.005, 6, 24, Math.PI * 1.5),
    steel,
    0,
    0,
    0,
  ).rotation.z = -quarter;
  for (const side of sides) {
    drum(hanger, side * 0.109, -0.079, 0, 0.012, 0.245, steel).rotation.z =
      side * 1.18;
    // Shape each half around the neck and underarm, leaving the front open
    // above the zip and the shoulders resting on the hanger.
    const panel = new Shape();
    panel.moveTo(0.007, -0.693);
    panel.lineTo(0.211, -0.693);
    panel.lineTo(0.211, -0.299);
    panel.quadraticCurveTo(0.143, -0.237, 0.189, -0.12);
    panel.lineTo(0.077, -0.07);
    panel.quadraticCurveTo(0.066, -0.201, 0.007, -0.284);
    panel.closePath();
    const cloth = shaped(
      hanger,
      new ExtrudeGeometry(panel, {
        depth: 0.043,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
        curveSegments: 8,
      }),
      color,
      0,
      0,
      -0.0215,
    );
    cloth.scale.x = side;
    cloth.material.roughness = 0.88;
    cloth.material.metalness = 0;
    box(hanger, side * 0.135, -0.277, 0.028, 0.041, 0.38, 0.009, ivory);
    box(hanger, side * 0.109, -0.601, 0.032, 0.137, 0.125, 0.011, color);
    for (const y of [-0.444, -0.633])
      box(hanger, side * 0.109, y, 0.038, 0.211, 0.038, 0.006, ivory);
  }
  box(hanger, 0, -0.49, 0.026, 0.012, 0.409, 0.009, ink);
}

function kitRack(root) {
  const frame = assembly(root, 0, 0, 0);
  for (const end of sides)
    for (const side of sides) {
      box(frame, side * 0.55, 0.87, end * 0.212, 0.039, 1.74, 0.039, teal);
      soft(frame, side * 0.55, 0.022, end * 0.212, 0.069, 0.044, 0.069, rubber);
    }
  box(frame, 0, 0.927, -0.224, 1.09, 1.566, 0.021, 0xc0cfce);
  for (const y of [0.135, 0.458, 0.826, 1.713])
    box(frame, 0, y, 0, 1.115, 0.046, 0.44, ink);
  drum(frame, 0, 1.6, 0, 0.026, 1.113, steel).rotation.z = quarter;
  for (const side of sides)
    box(frame, 0.55 * side, 1.6, 0, 0.035, 0.055, 0.432, teal);
  vest(root, -0.257, 0xc4da26);
  vest(root, 0.257, 0xff741c);
  for (const side of sides) {
    const cap = assembly(root, side * 0.257, 0.48, 0.019);
    for (let i = 0; i < 3; i++) {
      const y = i * 0.051;
      const cloth = i === 2 ? teal : 0x275170;
      solid(cap, "sphere", 0, y + 0.021, -0.06, 0.252, 0.04, 0.095, cloth);
      soft(cap, 0, y + 0.023, 0.088, 0.208, 0.02, 0.195, cloth);
      shaped(
        cap,
        new SphereGeometry(0.116, 24, 12, 0, Math.PI * 2, 0, quarter),
        cloth,
        0,
        y + 0.022,
        0,
      );
      drum(cap, 0, y + 0.138, 0, 0.018, 0.009, ink);
    }
  }
  const masks = assembly(root, -0.248, 0.158, 0.03);
  soft(masks, 0, 0.085, 0, 0.397, 0.17, 0.312, 0x478aa4);
  soft(masks, 0, 0.169, 0, 0.375, 0.018, 0.29, ivory);
  for (let i = 0; i < 5; i++)
    soft(masks, 0, 0.186 + i * 0.012, 0, 0.193, 0.012, 0.092, 0x80cfe1);
  for (const side of sides)
    shaped(
      masks,
      new TorusGeometry(0.043, 0.003, 6, 24),
      ivory,
      side * 0.092,
      0.236,
      0,
    ).rotation.x = quarter;
  const plugs = assembly(root, 0.232, 0.158, 0);
  box(plugs, 0, 0.019, 0, 0.429, 0.038, 0.381, teal);
  for (const side of sides)
    box(plugs, 0.201 * side, 0.079, 0, 0.027, 0.134, 0.38, teal);
  box(plugs, 0, 0.098, -0.185, 0.39, 0.139, 0.02, teal);
  glazing(plugs, 0, 0.076, 0.184, 0.395, 0.084, 0.012);
  for (let j = -2; j <= 2; j++)
    for (let i = 0; i < 2; i++) {
      const pack = assembly(plugs, j * 0.072, 0.089, i * 0.102 + 0.02);
      soft(pack, 0, 0, 0, 0.066, 0.114, 0.03, ivory);
      for (const side of sides)
        soft(pack, 0.013 * side, 0, 0.016, 0.018, 0.044, 0.015, 0xe77523);
    }
}

const drawings = { barrier, mirror, cabin, keys, "kit-rack": kitRack };
export function drawGate(root, kind) {
  if (!Object.hasOwn(drawings, kind)) return false;
  drawings[kind](root);
  return true;
}
