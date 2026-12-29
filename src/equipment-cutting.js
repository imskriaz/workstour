import { paint as c } from "./equipment-parts.js";

const fabric = "#758da0";
const cutEdge = "#a7c0cd";
const marker = "#e2dcca";
const belt = "#455052";
const clampUnit = (value) => Math.max(0, Math.min(1, value));
const cycleSweep = (phase) => (1 - Math.cos(2 * Math.PI * phase)) / 2;
const bandBladeX = -0.04;
const dieX = -0.14;
const toolTravel = { x: 0.22, z: -0.72 };
const tableLay = { width: 4.76, depth: 1.53, height: 0.058, z: -0.06 };

// A rear sliding panel leaves the service stance clear when it opens.
function rearCover(p, x, y, z, w, h, travel) {
  p.moving(
    x,
    y,
    z,
    (g, _a, _cycle, state) => {
      g.position.x = x + (state.open ? travel : 0);
    },
    (g) => {
      g.box(0, 0, 0, w, h, 0.024, c.gray, "metal");
      g.box(0, h * 0.23, -0.016, w * 0.43, 0.032, 0.021, c.dark);
    },
  );
}

function vector(p) {
  const { width, depth } = p.spec.fit,
    bed = 0.88,
    rear = -depth / 2;
  const feedEnd = 0.24,
    cutEnd = 0.76,
    lip = width / 2 - 0.07,
    layWidth = 1.45,
    layHeight = 0.029,
    layY = bed + 0.018,
    headTravel = 0.8;
  const cutProgress = (phase) =>
    clampUnit((phase - feedEnd) / (cutEnd - feedEnd));
  const exitProgress = (phase) => clampUnit((phase - cutEnd) / (1 - cutEnd));
  const headX = (phase) =>
    headTravel * (2 * (cutProgress(phase) - exitProgress(phase)) - 1);
  const revealStock = (group, proportion) => {
    // Park stock beneath the belt instead of giving the instance a singular
    // matrix when no fabric should be visible.
    group.scale.x = Math.max(0.0001, proportion);
    group.position.y = proportion > 0.001 ? layY : bed - 0.08;
  };
  p.box(0, 0.13, 0, width, 0.17, depth - 0.17, c.charcoal);
  p.box(0, 0.43, 0, width - 0.1, 0.53, depth - 0.37, "#c3cfc9");
  for (const z of [-1.16, 1.16]) {
    p.box(0, 0.8, z, width, 0.14, 0.26, c.cream, "enamel");
    p.box(0, 0.907, z, width, 0.058, 0.059, c.dark, "metal");
    for (const x of [-1.51, -0.79, -0.07, 0.65, 1.37])
      p.box(x, 0.43, z, 0.012, 0.42, 0.015, "#849491", "metal");
  }
  p.box(0, bed - 0.045, 0, width, 0.09, 1.82, belt, "rubber");
  for (const x of [-1.79, 1.79]) {
    p.box(x, bed - 0.035, 0, 0.12, 0.08, 1.82, c.steel, "metal");
    p.box(x, 0.77, 0, 0.04, 0.054, 1.75, c.dark, "metal");
  }
  for (const x of [-1.55, -0.97, 0.97, 1.55])
    p.box(x, bed + 0.001, 0, 0.014, 0.006, 1.73, "#627071", "rubber");
  p.moving(
    -lip,
    layY,
    0,
    (g, _a, _cycle, s) => {
      const feed = clampUnit(s.phase / feedEnd);
      g.position.x = -lip * (1 - feed);
      revealStock(g, s.phase < cutEnd ? feed : 0);
    },
    (g) => {
      g.box(0, 0, 0, layWidth, layHeight, 1.67, fabric, "textile");
      g.box(0, 0.021, 0, 1.36, 0.006, 1.57, marker, "textile");
      for (const x of [-0.48, 0.09, 0.49])
        for (const z of [-0.43, 0.32]) {
          const poly = [
            [x, z],
            [x + 0.17, z - 0.08],
            [x + 0.13, z + 0.29],
            [x - 0.17, z + 0.26],
            [x, z],
          ];
          for (let i = 1; i < poly.length; i++) {
            const [ax, az] = poly[i - 1],
              [bx, bz] = poly[i];
            g.beam([ax, 0.026, az], [bx, 0.026, bz], 0.006, c.dark);
          }
        }
    },
  );
  p.moving(
    0,
    layY,
    0,
    (g, _a, _cycle, s) => {
      const exit = exitProgress(s.phase);
      g.position.x = lip * exit;
      revealStock(g, s.phase < cutEnd ? 0 : 1 - exit);
    },
    (g) => {
      for (const x of [-0.48, 0, 0.48])
        for (const z of [-0.39, 0.39]) {
          g.box(x, 0, z, 0.42, layHeight, 0.69, fabric, "textile");
          g.box(
            x,
            layHeight / 2 + 0.002,
            z,
            0.39,
            0.004,
            0.66,
            cutEdge,
            "textile",
          );
        }
    },
  );
  p.moving(
    -headTravel,
    1.07,
    0,
    (g, _a, _cycle, s) => {
      g.position.x = headX(s.phase);
    },
    (g) => {
      g.box(0, 0.28, 0, 0.24, 0.19, 2.3, "#c4d3cf", "metal");
      for (const z of [-1.16, 1.16])
        g.box(0, 0.11, z, 0.35, 0.43, 0.23, "#4b6265", "enamel");
    },
  );
  p.moving(
    -headTravel,
    1.28,
    0,
    (g, _a, _cycle, s) => {
      const t = cutProgress(s.phase);
      const plunge = Math.min(1, t / 0.08, (1 - t) / 0.08);
      g.position.x = headX(s.phase);
      g.position.y = 1.28 - 0.055 * plunge;
      g.position.z = Math.sin(t * 6 * Math.PI) * 0.7;
    },
    (g) => {
      g.box(0, -0.04, 0, 0.31, 0.37, 0.21, c.cream);
      g.cyl(0, -0.234, 0, 0.155, 0.071, 0.155, c.charcoal, "rubber");
      g.box(0, -0.293, 0, 0.013, 0.06, 0.012, c.steel, "metal");
    },
  );
  p.box(-0.82, 0.54, rear + 0.09, 0.55, 0.33, 0.15, c.green);
  p.cyl(
    -0.79,
    0.55,
    rear + 0.022,
    0.19,
    0.04,
    0.19,
    c.dark,
    "metal",
    Math.PI / 2,
  );
  rearCover(p, -0.82, 0.53, rear + 0.027, 0.64, 0.43, 0.66);
  p.box(0.87, 1.25, 1.1, 0.065, 0.71, 0.063, c.dark, "metal");
  p.box(0.87, 1.703, 1.12, 0.49, 0.28, 0.11, c.dark, "metal", -0.12);
}

function bandKnife(p) {
  p.box(0.25, 0.89, 0, 2, 0.088, 1.8, c.steel, "metal");
  for (const x of [-0.64, 1.12])
    for (const z of [-0.72, 0.72])
      p.box(x, 0.425, z, 0.077, 0.85, 0.077, c.dark, "metal");
  p.box(-0.975, 0.888, -0.54, 0.55, 1.7, 0.32, "#426569");
  p.box(-0.54, 1.812, -0.44, 1.42, 0.376, 0.55, "#53797a", "enamel");
  p.box(bandBladeX, 1.36, 0.18, 0.083, 0.56, 0.095, c.gray, "metal");
  p.box(bandBladeX, 1.055, 0.207, 0.012, 0.245, 0.017, c.dark, "metal");
  p.cyl(-0.87, 1.79, -0.754, 0.31, 0.032, 0.31, c.dark, "metal", Math.PI / 2);
  rearCover(p, -0.84, 1.79, -0.789, 0.64, 0.347, 0.67);
  p.moving(
    bandBladeX + 0.33,
    0.963,
    0.47,
    (g, _a, _cycle, state) => {
      g.position.z = 0.47 - cycleSweep(state.phase) * 0.6;
    },
    (g) => {
      g.box(0, 0, 0, 0.77, 0.055, 0.72, fabric, "textile");
      g.box(0, 0.028, 0, 0.75, 0.009, 0.69, cutEdge, "textile");
      g.box(-0.33, 0.036, 0, 0.013, 0.004, 0.64, marker);
    },
  );
}

function straightKnife(g) {
  g.box(0, 0.016, 0, 0.32, 0.032, 0.25, c.steel, "metal");
  g.box(-0.08, 0.204, 0, 0.04, 0.342, 0.061, c.dark, "metal");
  g.box(-0.12, 0.14, 0.031, 0.017, 0.222, 0.013, c.steel, "metal");
  g.cyl(
    0.005,
    0.37,
    -0.022,
    0.167,
    0.11,
    0.167,
    "#365a5f",
    "metal",
    Math.PI / 2,
  );
  g.box(0.019, 0.323, 0.046, 0.19, 0.082, 0.049, c.gray);
  g.box(0.05, 0.453, 0, 0.154, 0.05, 0.044, c.charcoal, "rubber");
  g.box(0.124, 0.4, 0, 0.041, 0.08, 0.045, c.dark);
}

function straightGuard(g) {
  g.box(-0.124, 0.119, 0.057, 0.037, 0.18, 0.032, c.gray, "metal");
  g.box(-0.124, 0.042, 0.031, 0.067, 0.022, 0.091, c.gray, "metal");
}

function roundKnife(g) {
  g.box(0, 0.013, 0, 0.28, 0.026, 0.22, c.steel, "metal");
  g.roller(-0.057, 0.073, 0.01, 0.119, 0.025, c.steel);
  g.roller(0.034, 0.167, 0.003, 0.095, 0.17, "#38585d");
  g.box(0.067, 0.231, -0.008, 0.137, 0.038, 0.063, c.charcoal, "rubber");
}

function roundGuard(g) {
  g.box(-0.064, 0.124, 0.01, 0.058, 0.089, 0.128, "#6f7f7e", "enamel");
}

function portable(p, shape, guard, lift) {
  const followLay = (g, _a, _cycle, state) => {
    const sweep = cycleSweep(state.phase);
    g.position.set(toolTravel.x * sweep, 0, toolTravel.z * sweep);
  };
  p.moving(0, 0, 0, followLay, shape);
  p.moving(
    0,
    0,
    0,
    (g, a, cycle, state) => {
      followLay(g, a, cycle, state);
      g.position.y = state.open ? lift : 0;
    },
    guard,
  );
}

function press(p) {
  p.box(0, 0.3, 0, 0.77, 0.6, 0.72, "#425f66");
  p.box(0, 0.77, 0.105, 0.9, 0.068, 0.43, c.steel, "metal");
  p.box(0, 0.814, 0.105, 0.81, 0.024, 0.39, "#7e8f82");
  p.box(dieX, 0.837, 0.13, 0.35, 0.021, 0.25, fabric, "textile");
  p.box(dieX, 0.855, 0.128, 0.24, 0.028, 0.19, c.steel, "metal");
  p.cyl(dieX, 1.026, -0.26, 0.18, 0.6, 0.18, c.steel, "metal");
  p.moving(
    dieX,
    1.235,
    -0.26,
    (g, _a, _cycle, state) => {
      const shift = cycleSweep(state.phase);
      g.rotation.y = 0.54 * (1 - shift);
      g.position.y = 1.235 - 0.205 * shift ** 5;
    },
    (g) => {
      g.box(0, 0, 0.27, 0.37, 0.29, 0.721, "#4c7779");
      g.box(0, -0.146, 0.397, 0.34, 0.04, 0.363, c.dark, "metal");
      for (const x of [-0.111, 0.111]) {
        g.barrel(x, -0.035, 0.646, 0.051, 0.017, "#243631");
        g.barrel(x, -0.035, 0.658, 0.032, 0.012, "#679166");
      }
    },
  );
  p.box(0, 0.39, -0.36, 0.41, 0.3, 0.034, c.dark);
  p.cyl(dieX, 0.39, -0.39, 0.084, 0.244, 0.084, c.steel, "metal");
  rearCover(p, -0.13, 0.39, -0.408, 0.27, 0.31, 0.37);
}

function sharpener(p) {
  const top = 0.94;
  p.bench(1.5, 0.7, "#b7a188", top - 0.0475);
  p.box(0, top + 0.044, 0, 0.85, 0.088, 0.65, c.dark, "metal");
  p.box(-0.21, top + 0.232, 0.015, 0.31, 0.31, 0.41, "#4b6965");
  p.box(0.032, top + 0.375, -0.12, 0.55, 0.38, 0.08, "#607772", "metal");
  p.moving(
    0.14,
    top + 0.227,
    0.055,
    (g, a) => {
      g.rotation.x = a * 12;
    },
    (g) => {
      g.roller(0, 0, 0, 0.26, 0.066, "#697472", "metal");
      g.roller(0.04, 0, 0, 0.095, 0.02, c.steel, "metal");
      g.box(0.054, 0.074, 0, 0.008, 0.084, 0.007, marker);
    },
  );
  p.box(0.15, top + 0.45, 0.07, 0.36, 0.14, 0.31, "#788b80", "metal");
  rearCover(p, 0.11, top + 0.239, 0.22, 0.31, 0.305, -0.3);
}

function cuttingTable(p) {
  const { width, height, depth } = p.spec.fit;
  p.bench(width, depth, "#b7a688", height - 0.0475);
  for (const x of [-1.2, 1.2])
    for (const z of [-0.84, 0.84])
      p.box(x, 0.42, z, 0.085, 0.84, 0.072, c.dark, "metal");
  p.moving(
    0,
    height,
    tableLay.z,
    (g, _a, _cycle, state) => {
      g.position.x = state.layReady ? 0 : -1.35;
      g.scale.set(state.layReady ? 1 : 0.42, 1, state.layReady ? 1 : 0.7);
    },
    (g) => {
      g.box(
        0,
        0.021,
        0,
        tableLay.width,
        0.042,
        tableLay.depth,
        fabric,
        "textile",
      );
      g.box(0, 0.047, 0, 4.64, 0.009, 1.48, marker, "textile");
      for (const x of [-1.59, -0.64, 0.7, 1.8])
        g.box(x, 0.055, 0, 0.012, 0.006, 1.34, c.dark);
    },
  );
}

export const cuttingForms = {
  "vector-ix": vector,
  "rexel-r1250": bandKnife,
  "eastman-629x": (p) => portable(p, straightKnife, straightGuard, 0.13),
  "atom-se20c": press,
  "cardinal-534": (p) => portable(p, roundKnife, roundGuard, 0.078),
  "knife-sharpener": sharpener,
  "cutting-table": cuttingTable,
};

export function buildCuttingForm(parts) {
  const { variant, width, depth, height, support } = parts.spec.fit;
  const extraColliders = [];
  if (support) {
    extraColliders.push([
      toolTravel.x / 2,
      height / 2,
      toolTravel.z / 2,
      width + Math.abs(toolTravel.x),
      height,
      depth + Math.abs(toolTravel.z),
    ]);
  }
  if (variant === "cutting-table") {
    extraColliders.push([
      0,
      height + tableLay.height / 2,
      tableLay.z,
      tableLay.width,
      tableLay.height,
      tableLay.depth,
    ]);
  }
  parts.envelope(width, height, depth, { extraColliders });
  cuttingForms[variant](parts);
}
