import { paint as c } from "./equipment-parts.js";
import { fibreForms } from "./equipment-fibre.js";
import { processForms } from "./equipment-process.js";
import { apparelForms } from "./equipment-apparel.js";

// Related machines share a chassis. The builder still sees the station's own
// title and floor, which determine the tooling, accessories and material.
const base = { ...fibreForms, ...apparelForms, ...processForms };
function chassis(key) {
  return (p) => {
    const view = Object.create(p);
    view.spec = { ...p.spec, key };
    const [build, ...args] = Array.isArray(base[key]) ? base[key] : [base[key]];
    build(view, args);
  };
}
const families = {
  ribbonlap: "lap",
  compactring: "spindles",
  vortex: "jetframe",
  yarnconditioner: "vessel",
  doubler: "twister",
  precisionwinder: "winder",
  copwinder: "winder",
  chipdryer: "silo",
  spinbeam: "extruder",
  airtexture: "jetframe",
  chemicalbinder: "dosing",
  compositepress: "press",
  laminator: "rollers",
  sanforizer: "rollers",
  squeezer: "rollers",
  foamfinisher: "dosing",
  plasma: "tunnel",
  scfluid: "vessel",
  raiser: "rollers",
  flatlock: "sewing",
  coverstitch: "sewing",
  placketsetter: "sewing",
  ribattach: "sewing",
  bartack: "sewing",
  eyeletbuttonhole: "sewing",
  buttonsew: "sewing",
  collarturn: "sewing",
  pocketsetter: "sewing",
  feedoffarm: "sewing",
  buttonhole: "sewing",
  collarpress: "press",
  chainstitch: "sewing",
  waistband: "sewing",
  beltloop: "sewing",
  welter: "sewing",
  jstitch: "sewing",
  seamseal: "sealtape",
  directgarment: "flatprint",
  transferpress: "press",
  hooktiming: "testbench",
  feeddogtiming: "testbench",
  ovencure: "tunnel",
  nebulizer: "vessel",
  ozonedestroy: "filter",
  formfinisher: "mannequin",
  cartonsealer: "bagger",
  trimstamp: "press",
  sliderassembly: "assembly",
  aglet: "press",
  corrugator: "slitter",
  boxprint: "rotaryprint",
  cartonfolder: "erector",
  hvi: "analyzer",
  afis: "analyzer",
  evenness: "analyzer",
  yarnfault: "analyzer",
  hairiness: "analyzer",
  leastrength: "tensile",
  reel: "winder",
  xenon: "cabinet",
  chamber: "cabinet",
  spraydryer: "silo",
  pneumaticrig: "valves",
  cncmill: "mill",
  capacitorbank: "switchgear",
  syncpanel: "switchgear",
  vocunit: "tunnel",
  economizer: "exchanger",
  filterpress: "press",
  equalization: "basin",
  bodincubator: "cabinet",
  garnett: "card",
  cottonbaler: "baler",
  weldbench: "hood",
};

function drivenRoll(p, x, y, z, d, length, tint, rate = 1) {
  p.moving(
    x,
    y,
    z,
    (g, a) => {
      g.rotation.x = -a * rate;
    },
    (m) => {
      m.roller(0, 0, 0, d, length, tint);
      m.box(
        length * 0.505,
        0,
        d * 0.26,
        0.018,
        0.032,
        d * 0.34,
        c.dark,
        "metal",
      );
    },
  );
}

function gill(p) {
  p.envelope(3.8, 1.85, 1.95, { panel: [1.5, 0.64], rate: 0.62 });
  p.frame(3.5, 0.35, 1.39, 0.21, c.green);
  p.cabinet(0.98, 0.69, 1.3, 1.34, c.mint);
  p.cabinet(-1.32, 0.48, 1.15, 1.32, c.mint);
  for (let i = 0; i < 14; i++) {
    p.moving(
      -0.99 + i * 0.12,
      1.03,
      0,
      (g, a) => {
        const phase = a + (i * Math.PI) / 7;
        g.position.x = -0.99 + i * 0.12 + 0.04 * Math.sin(phase);
        g.position.y = 1.04 + 0.037 * Math.cos(phase);
      },
      (m) => {
        m.box(0, 0, 0, 0.043, 0.065, 0.7, c.steel, "metal");
        for (let t = 0; t < 7; t++)
          m.beam(
            [0, 0.012, -0.3 + t * 0.1],
            [0.013, 0.11, -0.3 + t * 0.1],
            0.012,
            c.steel,
          );
      },
    );
  }
  for (const z of [-0.18, 0.17])
    p.beam([-1.36, 1.16, z], [0.94, 1.17, z], 0.075, c.canvas, "textile");
  p.sliverCan(1.34, 0, 0.35, 0.74, 0.68, c.gray);
  p.pipe(
    [
      [0.75, 1.33, 0.08],
      [1.34, 1.24, 0.16],
      [1.34, 0.87, 0.31],
    ],
    0.045,
    c.canvas,
  );
}

function filament(p) {
  const key = p.spec.key,
    bath = key === "wetspinner",
    dry = key === "dryspin",
    interlace = key === "commingler";
  p.envelope(4.0, dry ? 4.05 : 2.95, 2.16, { panel: [1.61, 0.9] });
  p.frame(3.85, 0.12, 1.9, 0.12);
  p.cabinet(-1.34, 0.74, dry ? 3.85 : 2.4, 0.92, c.gray, -0.18);
  const column = dry ? 3.45 : 2.15;
  if (dry || bath) {
    p.box(-0.86, column, 0, 1.34, 0.29, 0.75, c.steel, "metal");
    if (bath) {
      p.box(-0.42, 0.63, -0.05, 1.94, 0.54, 1.24, c.steel, "metal");
      p.box(-0.42, 0.91, -0.05, 1.83, 0.035, 1.12, "#79a69d");
    } else {
      for (const side of [-1, 1])
        p.box(-0.84 + side * 0.43, 2.08, -0.08, 0.1, 2.59, 0.65, c.cream);
      p.pipe(
        [
          [-0.87, 3.72, -0.2],
          [-0.87, 3.94, -0.2],
          [-1.4, 3.94, -0.2],
        ],
        0.23,
      );
    }
    for (let i = 0; i < 12; i++)
      p.beam(
        [-1.1 + i * 0.043, column - 0.15, 0.08],
        [-0.59 + i * 0.018, bath ? 0.93 : 1.03, 0.11],
        0.012,
        c.cotton,
        "textile",
      );
  } else {
    for (let i = 0; i < 3; i++)
      p.cone(-1.55, 0.19, -0.49 + i * 0.41, 0.27, 0.33, c.cotton);
    if (key === "dty") {
      p.box(-1.04, 1.7, -0.17, 0.29, 1.91, 0.37, c.green);
      for (let i = 0; i < 6; i++)
        p.cyl(-0.41, 1.1 + i * 0.09, 0.17, 0.36, 0.066, 0.36, c.charcoal);
    }
    if (interlace)
      p.pipe(
        [
          [-0.83, 0.48, -0.61],
          [-0.83, 1.31, -0.61],
          [-0.34, 1.31, 0.1],
        ],
        0.073,
        "#6b93a0",
      );
  }
  for (const [x, y] of [
    [-0.2, 1.15],
    [0.32, 1.54],
    [0.82, 1.12],
  ]) {
    p.barrel(x, y, -0.19, 0.48, 0.58, c.steel, "metal");
    p.moving(
      x,
      y,
      0.13,
      (g, a) => {
        g.rotation.z = -a * 1.8;
      },
      (m) => {
        m.barrel(0, 0, 0, 0.38, 0.048, c.gray);
        m.box(0, 0.118, 0.03, 0.019, 0.086, 0.015, c.charcoal);
      },
    );
  }
  for (let j = 0; j < 4; j++)
    p.pipe(
      [
        [-0.95, 1.77, j * 0.025],
        [-0.2, 1.29, j * 0.025],
        [0.32, 1.7, j * 0.025],
        [0.84, 1.25, j * 0.025],
        [1.5, 0.86, j * 0.025],
      ],
      0.015,
      c.cotton,
    );
  drivenRoll(p, 1.44, 0.78, 0.11, 0.5, 0.74, c.cotton, 0.72);
}

function webLine(p) {
  const melt = p.spec.key === "meltblown",
    lap = p.spec.key === "crosslapper" || p.spec.key === "lapping";
  p.envelope(5.52, lap ? 2.24 : 3.6, 2.28, { panel: [2.39, 0.97], rate: 0.28 });
  p.frame(5.32, 0.25, 2.1, 0.21);
  p.box(0.02, 0.82, 0, 4.85, 0.17, 1.65, c.dark, "metal");
  for (const x of [-2.3, 2.29]) {
    p.barrel(x, 0.79, 0, 0.4, 1.69, c.dark);
    p.cabinet(x, 0.27, 0.66, 1.7, c.green);
  }
  if (!lap) {
    p.cabinet(-2.11, 0.8, 2.6, 1.55, c.gray);
    p.pipe(
      [
        [-2.12, 2.78, -0.2],
        [-2.12, 3.08, -0.2],
        [-0.68, 3.08, -0.2],
      ],
      0.22,
    );
    p.box(-0.64, 2.83, 0, 0.8, 0.53, 1.67, c.steel, "metal");
    for (let i = 0; i < 26; i++) {
      const z = (i / 25 - 0.5) * 1.49;
      p.beam(
        [-0.61, 2.56, z],
        [
          -0.51 + 0.22 * Math.sin(i * 1.12),
          0.96,
          z + (melt ? 0.06 * Math.sin(i) : 0),
        ],
        melt ? 0.008 : 0.016,
        c.cotton,
        "textile",
      );
    }
    if (melt)
      for (const x of [-0.94, -0.35])
        p.pipe(
          [
            [x, 3.33, -0.7],
            [x, 2.79, -0.7],
            [x, 2.67, 0.65],
          ],
          0.116,
          c.blue,
        );
    else
      for (const z of [-0.88, 0.88])
        p.box(-0.56, 2.06, z, 0.74, 0.96, 0.14, c.lightBlue);
  } else {
    for (const side of [-1, 1])
      p.box(0.14, 1.72, side * 0.84, 3.2, 0.16, 0.1, c.steel);
    p.moving(
      0,
      1.43,
      0,
      (g, a) => {
        g.position.x = Math.sin(a) * 1.16;
      },
      (m) => {
        m.box(0, 0, 0, 0.45, 0.15, 1.76, c.mint);
        m.box(0, -0.19, 0.04, 0.035, 0.31, 1.52, c.cotton, "textile");
      },
    );
  }
  p.box(0.83, 0.925, 0, 2.93, 0.022, 1.48, c.cotton, "textile");
  p.moving(
    0.1,
    0.95,
    0,
    (g, a, t) => {
      g.position.x = -0.45 + (t % 1) * 2.53;
    },
    (m) => m.box(0, 0, 0, 0.015, 0.009, 1.29, "#cfcab6", "textile"),
  );
  drivenRoll(p, 1.98, 1.11, 0.0, 0.42, 1.5, c.canvas);
}

function utilityPair(p) {
  const tower = p.spec.key === "coolingtower";
  p.envelope(tower ? 3.3 : 2.49, tower ? 3.3 : 2.55, tower ? 2.78 : 1.58, {
    panel: [tower ? 1.37 : 0.95, tower ? 1.12 : 0.7],
  });
  if (tower) {
    p.cabinet(0, 3.0, 2.58, 2.48, c.gray);
    for (const z of [-1.26, 1.26])
      for (let i = 0; i < 12; i++)
        p.box(
          0,
          0.65 + i * 0.137,
          z,
          2.78,
          0.055,
          0.14,
          c.green,
          "metal",
          0.18,
        );
    p.cyl(0, 2.77, 0, 1.95, 0.34, 1.95, c.dark);
    p.moving(
      0,
      2.97,
      0,
      (g, a) => {
        g.rotation.y = a;
      },
      (m) => {
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          m.box(
            0.5 * Math.cos(a),
            0,
            0.5 * Math.sin(a),
            0.74,
            0.055,
            0.2,
            c.gray,
            "metal",
            0,
            -a,
            0.17,
          );
        }
      },
    );
    for (let i = 0; i < 7; i++)
      p.beam(
        [-1, 3.06, (i - 3) * 0.22],
        [1, 3.06, (i - 3) * 0.22],
        0.025,
        c.steel,
      );
  } else {
    for (const x of [-0.56, 0.56]) {
      p.cyl(x, 1.2, 0, 0.74, 1.73, 0.74, c.steel, "metal");
      p.add("sphere", x, 2.05, 0, 0.74, 0.34, 0.74, c.steel, "metal");
      p.pipe(
        [
          [x, 2.16, 0],
          [x, 2.38, 0],
          [0, 2.38, 0],
        ],
        0.09,
        c.blue,
      );
      p.cyl(x, 0.26, 0, 0.9, 0.17, 0.9, c.charcoal);
    }
    p.pipe(
      [
        [-0.56, 0.5, 0.25],
        [-0.56, 0.5, 0.59],
        [0.56, 0.5, 0.59],
        [0.56, 0.51, 0.27],
      ],
      0.13,
      c.green,
    );
  }
}

function testFixture(p) {
  const k = p.spec.key;
  p.envelope(2.08, 1.88, 1.19, { panel: [0.74, 0.53], panelY: 1.05 });
  p.bench(2.06, 1.16, c.gray, 0.82);
  if (k === "perspirometer") {
    for (let i = 0; i < 10; i++)
      p.box(
        -0.2,
        0.94 + i * 0.035,
        0,
        0.57,
        0.025,
        0.3,
        i % 2 ? c.gray : c.cotton,
      );
    for (const x of [-0.52, 0.14])
      p.cyl(x, 1.23, 0, 0.06, 0.6, 0.06, c.steel, "metal");
    p.box(-0.19, 1.37, 0, 0.83, 0.12, 0.37, c.charcoal);
  } else if (k === "burst") {
    p.box(-0.18, 0.99, 0, 1.06, 0.24, 0.8, c.cream);
    p.cyl(-0.27, 1.14, 0, 0.37, 0.08, 0.37, c.dark);
    p.cyl(-0.27, 1.185, 0, 0.27, 0.014, 0.27, c.cotton, "textile");
    p.ring(-0.27, 1.22, 0, 0.2, 0.035, c.steel);
    p.pipe(
      [
        [-0.62, 1.11, -0.29],
        [-0.62, 1.68, -0.29],
        [-0.26, 1.68, -0.29],
        [-0.26, 1.61, 0],
      ],
      0.052,
    );
  } else if (k === "pillbox" || k === "elmendorf") {
    p.cabinet(0.65, 0.38, 1.32, 0.67, c.green);
    p.moving(
      -0.31,
      1.33,
      -0.03,
      (g, a, cycle, s) => {
        g.rotation.z =
          k === "pillbox"
            ? a
            : Math.sin((s.sampleProgress || 0) * Math.PI) * 1.2;
      },
      (m) => {
        if (k === "pillbox") {
          m.box(0, 0, 0, 0.55, 0.55, 0.47, c.canvas);
          m.box(0.26, 0.12, 0.24, 0.06, 0.2, 0.024, c.dark);
        } else {
          m.beam([0, 0, 0], [0, -0.29, 0], 0.05, c.steel);
          m.add("crown", 0, -0.32, 0, 0.59, 0.24, 0.12, c.gray, "metal");
        }
      },
    );
  } else if (k === "hplc" || k === "gcms") {
    if (k === "hplc") {
      for (let i = 0; i < 4; i++) {
        p.box(-0.22, 1.0 + i * 0.174, 0, 0.75, 0.168, 0.68, c.cream);
        p.window(-0.33, 1.0 + i * 0.174, 0.35, 0.26, 0.066);
      }
      for (const x of [-0.48, -0.24, 0.03]) {
        p.cyl(x, 1.71, -0.04, 0.15, 0.28, 0.15, c.lightBlue);
        p.cyl(x, 1.87, -0.04, 0.11, 0.05, 0.11, c.blue);
        p.pipe(
          [
            [x, 1.88, -0.04],
            [x, 1.94, 0.04],
            [-0.48, 1.45, 0.28],
          ],
          0.013,
        );
      }
    } else {
      p.box(-0.38, 1.19, 0, 0.89, 0.66, 0.73, c.cream);
      p.cover(-0.43, 1.18, 0.38, 0.65, 0.47);
      p.box(0.39, 1.14, 0, 0.54, 0.56, 0.66, c.gray);
      p.cyl(-0.53, 1.64, -0.08, 0.13, 0.26, 0.13, c.steel);
      p.box(-0.32, 1.83, -0.12, 0.38, 0.08, 0.12, c.blue);
    }
  } else {
    const atr = k === "ftir";
    p.box(-0.2, 1.06, 0, 1.1, 0.38, 0.75, c.cream);
    p.window(0.19, 1.11, 0.39, 0.26, 0.14);
    if (atr) {
      p.cyl(-0.43, 1.29, 0.13, 0.27, 0.05, 0.27, c.steel, "metal");
      p.pipe(
        [
          [-0.68, 1.22, -0.15],
          [-0.68, 1.62, -0.15],
          [-0.43, 1.62, -0.15],
          [-0.43, 1.45, 0.1],
        ],
        0.075,
      );
    } else {
      p.box(-0.39, 1.28, 0.01, 0.46, 0.04, 0.43, c.dark);
      for (let i = 0; i < 3; i++)
        p.box(-0.54 + i * 0.12, 1.36, 0.03, 0.07, 0.14, 0.07, c.lightBlue);
      p.box(-0.39, 1.51, -0.19, 0.49, 0.38, 0.035, c.gray, "enamel", -0.25);
    }
  }
}
function conversion(p) {
  const k = p.spec.key;
  p.envelope(3.45, k === "filmline" ? 4.12 : 2.13, 1.84, {
    panel: [1.39, 0.79],
  });
  p.frame(3.28, 0.18, 1.65);
  if (k === "filmline") {
    p.cyl(-0.48, 0.54, 0, 0.61, 0.3, 0.61, c.steel, "metal");
    p.add("sphere", -0.48, 1.91, 0, 0.94, 2.83, 0.94, "#d1e2d7", "glazing");
    for (const x of [-1.24, 0.28])
      p.box(x, 2.11, -0.45, 0.1, 3.92, 0.1, c.dark);
    for (const z of [-0.085, 0.085])
      drivenRoll(p, -0.49, 3.58, z, 0.16, 1.01, c.steel);
    p.beam([-0.48, 3.65, 0], [1.12, 0.85, 0], 0.045, c.gray);
  } else if (k === "dock") {
    p.box(0, 0.48, -0.24, 3.27, 0.88, 1.28, c.gray, "concrete");
    p.box(0, 0.88, 0.41, 2.18, 0.09, 0.83, c.dark, "metal", 0.1);
    for (const x of [-1.24, 1.24])
      p.box(x, 0.62, 0.43, 0.24, 0.46, 0.19, c.charcoal);
  } else if (k === "plcrack" || k === "motorbench") {
    p.bench(3.16, 1.42, c.gray);
    p.box(0, 1.45, -0.38, 2.85, 1.03, 0.12, c.cream);
    if (k === "plcrack") {
      p.window(-0.8, 1.55, -0.27, 0.62, 0.36);
      for (let i = 0; i < 8; i++) {
        const x = -0.16 + i * 0.14;
        p.box(x, 1.49, -0.24, 0.12, 0.42, 0.19, c.charcoal);
        p.box(x, 1.6, -0.135, 0.028, 0.028, 0.016, c.mint);
      }
    } else {
      p.roller(-0.35, 1.13, 0.12, 0.42, 0.75, c.blue);
      p.roller(0.3, 1.13, 0.12, 0.15, 0.49, c.steel);
      p.box(0.86, 1.22, 0.05, 0.39, 0.61, 0.36, c.charcoal);
      p.window(0.86, 1.36, 0.25, 0.24, 0.12);
    }
  } else {
    const drill = k === "buttondrill";
    p.bench(3.13, 1.4, c.gray);
    if (drill) {
      p.box(-0.4, 1.42, -0.07, 0.28, 0.99, 0.34, c.green);
      p.box(-0.4, 1.83, 0.09, 0.63, 0.23, 0.54, c.green);
      p.moving(
        -0.4,
        1.53,
        0.25,
        (g, a) => {
          g.position.y = 1.53 - 0.09 * (1 - Math.cos(a));
        },
        (m) => m.cyl(0, 0, 0, 0.045, 0.26, 0.045, c.steel),
      );
      for (let i = 0; i < 4; i++)
        p.cyl(-0.66 + i * 0.18, 0.955, 0.23, 0.14, 0.035, 0.14, c.canvas);
    } else {
      drivenRoll(p, -0.55, 1.14, 0, 0.42, 0.83, c.canvas);
      p.box(0.24, 0.97, 0, 1.03, 0.03, 0.77, c.cream, "textile");
      for (const x of [0.23, 0.75])
        p.box(x, 1.22, -0.28, 0.09, 0.5, 0.14, c.dark);
      p.moving(
        0.5,
        1.3,
        0.02,
        (g, a) => {
          g.position.y = 1.24 + 0.12 * Math.cos(a);
        },
        (m) => m.box(0, 0, 0, 0.64, 0.1, 0.77, c.gray),
      );
    }
  }
}
export const specialtyForms = Object.fromEntries(
  Object.entries(families).map(([k, v]) => [k, chassis(v)]),
);
for (const key of ["screwgill"]) specialtyForms[key] = gill;
for (const key of ["dryspin", "wetspinner", "godet", "dty", "commingler"])
  specialtyForms[key] = filament;
for (const key of ["spunbond", "meltblown", "crosslapper", "lapping"])
  specialtyForms[key] = webLine;
for (const key of [
  "ftir",
  "uvvis",
  "hplc",
  "gcms",
  "burst",
  "pillbox",
  "perspirometer",
  "elmendorf",
])
  specialtyForms[key] = testFixture;
for (const key of ["airdryer", "watersoftener", "coolingtower"])
  specialtyForms[key] = utilityPair;
for (const key of [
  "filmline",
  "bagcut",
  "dock",
  "plcrack",
  "motorbench",
  "thermalprint",
  "buttondrill",
])
  specialtyForms[key] = conversion;
specialtyForms.sparkdetector = chassis("duct");
