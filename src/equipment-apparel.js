import { paint as c } from "./equipment-parts.js";

function garment(p, x, y, z, color, size = 1) {
  p.box(x, y, z, 0.44 * size, 0.025, 0.62 * size, color, "textile");
  for (const side of [-1, 1])
    p.box(
      x + side * 0.26 * size,
      y,
      z - 0.18 * size,
      0.21 * size,
      0.025,
      0.23 * size,
      color,
      "textile",
      0,
      -side * 0.56,
    );
  p.box(
    x,
    y + 0.015,
    z - 0.29 * size,
    0.15 * size,
    0.02,
    0.06 * size,
    c.canvas,
    "textile",
  );
}

function sewing(p) {
  const title = p.spec.title.toLowerCase();
  const overlock = p.spec.key === "overlock";
  const folders = /waistband|collar|placket|pocket|loop|rib|welter/.test(title);
  const automatic = /auto|setter|bartack|button|indexer|welter|j-stitch/.test(
    title,
  );
  const heads =
    p.spec.key === "embroidery" ? 5 : p.spec.key === "quilting" ? 4 : 1;
  const standard = /(lockstitch|single.needle)/i.test(title) && !automatic;
  const width = heads > 1 ? 4.2 : automatic ? 1.66 : standard ? 1.2 : 1.28;
  const headColor = overlock ? "#c7dbce" : "#e4e3d3";
  p.envelope(width, heads > 1 ? 2.0 : 1.7, 1.1, {
    panel: [width / 2 - 0.19, 0.44],
    panelY: 0.81,
    extraColliders: heads === 1 ? [[-0.27, 0.42, 0.726, 0.4, 0.84, 0.42]] : [],
  });
  p.bench(width, standard ? 0.56 : 0.87, "#d6c7ac", 0.78);
  if (heads > 1) {
    p.box(0, 1.35, -0.27, width - 0.1, 0.18, 0.25, c.mint);
    for (const x of [-width * 0.44, width * 0.44])
      p.box(x, 1.12, -0.23, 0.19, 0.68, 0.35, c.green);
  }
  for (let i = 0; i < heads; i++) {
    const x = (i - (heads - 1) / 2) * 0.73;
    const arm = heads > 1 ? 0.38 : overlock ? 0.32 : 0.49;
    p.box(x, 0.831, -0.02, arm + 0.16, 0.065, 0.25, c.steel, "metal");
    p.box(x + 0.14, 1.016, -0.06, 0.17, 0.36, 0.21, headColor);
    p.add("sphere", x + 0.11, 1.17, -0.06, 0.27, 0.18, 0.24, headColor);
    p.box(x + 0.12 - arm / 2, 1.185, -0.056, arm, 0.145, 0.205, headColor);
    p.add(
      "sphere",
      x + 0.14 - arm,
      1.141,
      -0.055,
      0.15,
      0.23,
      0.215,
      headColor,
    );
    p.box(x + 0.14 - arm, 1.07, -0.055, 0.12, 0.175, 0.17, headColor);
    p.roller(x + 0.25, 1.17, -0.055, 0.174, 0.073, c.dark);
    p.roller(x + 0.291, 1.17, -0.055, 0.11, 0.018, c.steel);
    const threadCount = overlock
      ? 4
      : heads > 1
        ? 5
        : /double|cover|flatlock/.test(title)
          ? 3
          : 1;
    for (let k = 0; k < threadCount; k++) {
      const tx = x - 0.18 + k * 0.079;
      p.cone(
        tx,
        heads > 1 ? 1.43 : 0.95,
        -0.34,
        0.065,
        0.14,
        heads > 1
          ? [c.cotton, c.denim, c.canvas, "#a85651", c.green][k]
          : c.cotton,
      );
      p.beam(
        [tx, heads > 1 ? 1.6 : 1.105, -0.34],
        [tx, 1.66, -0.34],
        0.006,
        c.cotton,
        "textile",
      );
      p.beam(
        [tx, 1.66, -0.34],
        [x - 0.08, 1.25, 0.023],
        0.006,
        c.cotton,
        "textile",
      );
      p.barrel(x + 0.055 - k * 0.042, 1.166, 0.066, 0.045, 0.026, c.steel);
    }
    p.pipe(
      [
        [x + 0.22, 0.83, -0.34],
        [x + 0.22, 1.68, -0.34],
        [x - 0.2, 1.68, -0.34],
      ],
      0.017,
    );
    p.box(x + 0.14 - arm, 0.852, 0.033, 0.079, 0.018, 0.12, c.steel, "metal");
    p.moving(
      x + 0.14 - arm,
      0.943,
      0.026,
      (g, a) => {
        g.position.y = 0.943 + 0.053 * Math.cos(6 * a);
      },
      (g) => {
        g.cyl(0, 0, 0, 0.018, 0.146, 0.018, c.steel, "metal");
        g.cyl(0, -0.089, 0, 0.006, 0.04, 0.006, c.steel, "metal");
      },
    );
    if (heads > 1)
      p.cloth(
        x - 0.17,
        0.852,
        0.19,
        heads > 1 ? 0.48 : 0.32,
        0.31,
        p.floor.template === 37 ? "#425d78" : "#899da2",
      );
    if (folders)
      p.pipe(
        [
          [x - 0.37, 0.867, 0.14],
          [x - 0.23, 0.875, 0.17],
          [x - 0.19, 0.875, 0.055],
        ],
        0.035,
      );
    if (automatic) {
      p.box(x - 0.22, 0.87, 0.16, 0.28, 0.026, 0.25, c.gray, "metal");
      p.box(x - 0.21, 0.888, 0.16, 0.223, 0.018, 0.197, c.denim, "textile");
    }
  }
  if (heads === 1) {
    p.box(0.14, 0.43, -0.22, 0.38, 0.24, 0.24, c.gray);
    p.beam([0.06, 0.14, 0.1], [0.15, 0.41, -0.22], 0.014, c.steel);
    p.box(-0.27, 0.47, 0.72, 0.39, 0.065, 0.35, "#72675a", "textile");
    p.cyl(-0.27, 0.245, 0.72, 0.05, 0.4, 0.05, c.steel, "metal");
    p.cyl(-0.27, 0.056, 0.72, 0.34, 0.053, 0.34, c.dark, "metal");
    p.beam([-0.27, 0.35, 0.81], [-0.27, 0.74, 0.895], 0.027, c.steel);
    p.box(-0.27, 0.745, 0.9, 0.36, 0.185, 0.046, "#72675a", "textile", -0.1);
    if (p.spec.key === "sealtape") {
      p.roller(-0.37, 1.48, -0.29, 0.27, 0.1, c.canvas, "textile");
      p.pipe(
        [
          [-0.37, 1.34, -0.29],
          [-0.28, 1.08, -0.1],
          [-0.29, 0.89, 0.01],
        ],
        0.031,
      );
    }
  }
}

function table(p) {
  const k = p.spec.key,
    long = ["cuttable", "cnc", "spreader", "laser"].includes(k);
  const w = long ? 5.3 : k === "plotter" ? 2.1 : 2.5,
    d = long ? 2.05 : 1.19;
  p.envelope(w, long ? 1.75 : 1.6, d, {
    panel: [w / 2 - 0.25, d / 2],
    panelY: 0.87,
  });
  p.bench(w, d, "#c4ba9d");
  p.box(
    0,
    0.937,
    0,
    w - 0.13,
    0.03,
    d - 0.12,
    long ? "#546463" : "#a6ada0",
    "textile",
  );
  if (
    k === "cuttable" ||
    k === "spreader" ||
    k === "cnc" ||
    k === "laser" ||
    k === "plotter" ||
    k === "flatprint"
  ) {
    p.cloth(
      0,
      0.975,
      0,
      w * 0.77,
      d * 0.7,
      c.denim,
      k === "cnc" && /multi/i.test(p.spec.title) ? 4 : 1,
    );
    for (const z of [-d * 0.48, d * 0.48])
      p.box(0, 1, z, w - 0.08, 0.075, 0.062, c.steel, "metal");
    if (k === "cuttable") {
      for (let i = 0; i < 13; i++)
        p.box(-2.28 + i * 0.37, 0.959, -0.81, 0.008, 0.01, 0.13, c.cream);
      return;
    }
    p.moving(
      0,
      0,
      0,
      (g, a) => {
        g.position.x = w * 0.29 * Math.sin(a);
      },
      (m) => {
        for (const z of [-d * 0.47, d * 0.47])
          m.box(0, 1.18, z, 0.34, 0.38, 0.14, c.blue);
        m.box(0, 1.39, 0, 0.26, 0.16, d, c.gray);
        if (k === "spreader") {
          m.barrel(0, 1.54, 0, 0.54, d * 0.73, c.denim, "textile");
          m.barrel(0, 1.54, 0, 0.11, d * 0.89, c.steel);
        } else {
          m.box(
            0,
            1.29,
            0.14,
            0.31,
            0.36,
            0.32,
            k === "laser" ? c.dark : c.blue,
          );
          m.cyl(0, 1.085, 0.14, 0.05, 0.13, 0.05, c.steel, "metal");
        }
      },
    );
    if (k === "laser") {
      p.box(0, 1.82, 0, w, 0.15, d, c.gray);
      for (const x of [-w * 0.48, w * 0.48])
        p.box(x, 1.36, 0, 0.16, 0.98, d, c.gray);
      p.window(0, 1.42, d / 2, w - 0.3, 0.64, "#4d7069");
    }
  } else if (k === "straightknife" || k === "bandknife") {
    p.cloth(-0.18, 0.975, 0, 0.85, 0.69, c.denim, 5);
    if (k === "bandknife") {
      p.box(0.6, 1.53, -0.13, 0.21, 1.23, 0.47, c.blue);
      p.box(0.28, 2.08, -0.13, 0.86, 0.17, 0.4, c.blue);
      p.beam([-0.09, 2, -0.13], [-0.09, 0.97, -0.13], 0.018, c.steel);
    } else {
      p.box(-0.35, 1.27, 0.18, 0.05, 0.55, 0.095, c.steel, "metal");
      p.barrel(-0.35, 1.62, 0.13, 0.25, 0.25, c.gray);
      p.pipe(
        [
          [-0.25, 1.43, 0.13],
          [-0.11, 1.42, 0.13],
          [-0.11, 1.29, 0.13],
        ],
        0.046,
        c.dark,
      );
    }
  } else if (k === "iron" || k === "trimbench") {
    p.add("sphere", -0.22, 0.987, 0.07, 1.25, 0.1, 0.41, c.gray, "textile");
    p.box(-0.17, 1.065, 0.03, 0.27, 0.09, 0.15, c.steel, "metal");
    p.pipe(
      [
        [-0.26, 1.11, 0.03],
        [-0.23, 1.18, 0.03],
        [-0.08, 1.18, 0.03],
        [-0.055, 1.11, 0.03],
      ],
      0.035,
      c.dark,
    );
    p.pipe(
      [
        [0.98, 0.93, -0.44],
        [0.98, 2.1, -0.44],
        [0.46, 2.1, -0.44],
        [0.08, 1.36, -0.03],
        [-0.08, 1.1, 0.03],
      ],
      0.026,
      c.dark,
    );
  } else {
    garment(p, -0.24, 0.966, 0.02, "#738a98", 1.2);
    for (let i = 0; i < 20; i++)
      p.box(
        -0.95 + i * 0.1,
        0.966,
        0.5,
        0.009,
        0.007,
        i % 5 ? 0.036 : 0.062,
        c.cream,
      );
    p.box(0.77, 0.972, -0.21, 0.37, 0.035, 0.28, "#d3c8ad");
    p.box(0.67, 1, 0.08, 0.11, 0.032, 0.16, c.gray, "metal");
  }
}
function press(p) {
  const hydraulic = [9, 19, 63, 64].includes(p.floor.template),
    bench = [48, 54, 57].includes(p.floor.template);
  const w = hydraulic ? 2.9 : bench ? 1.27 : 2.24,
    d = hydraulic ? 1.72 : 1.1;
  p.envelope(
    w + (p.floor.template === 33 ? 0.35 : 0),
    hydraulic ? 2.73 : 1.84,
    d,
    {
      panel: [w * 0.34, d / 2],
    },
  );
  if (bench) p.bench(w, d);
  else p.frame(w, 0.31, d);
  if (p.floor.template === 33) {
    p.box(0, 1.02, 0, w - 0.46, 0.66, d, c.gray);
    p.box(0, 0.8, 0, w + 0.35, 0.11, d - 0.15, c.charcoal);
    p.cloth(-0.95, 0.869, 0, 0.47, 0.56, c.denim);
    return;
  }
  const y = bench ? 0.94 : 0.48,
    span = hydraulic ? 1.86 : 0.91,
    top = y + span;
  for (const x of [-w * 0.32, w * 0.32])
    p.cyl(x, y + span / 2, -0.12, 0.1, span, 0.1, c.steel, "metal");
  p.box(0, top, -0.11, w * 0.89, 0.17, d * 0.69, c.blue);
  p.cyl(
    0,
    top + 0.05,
    -0.03,
    hydraulic ? 0.44 : 0.19,
    0.36,
    hydraulic ? 0.44 : 0.19,
    c.green,
  );
  p.box(0, y, 0, w * 0.78, 0.11, d * 0.82, c.gray, "metal");
  p.moving(
    0,
    top - 0.33,
    0,
    (g, a) => {
      g.position.y = top - 0.32 - (0.5 + 0.5 * Math.sin(a)) * span * 0.21;
    },
    (m) => {
      m.cyl(
        0,
        0.1,
        0,
        hydraulic ? 0.23 : 0.075,
        0.37,
        hydraulic ? 0.23 : 0.075,
        c.steel,
        "metal",
      );
      m.box(
        0,
        -0.1,
        0,
        hydraulic ? w * 0.66 : 0.18,
        0.105,
        hydraulic ? d * 0.69 : 0.18,
        c.dark,
      );
    },
  );
  if (bench) garment(p, 0.09, y + 0.075, 0.1, c.denim, 0.83);
  else if (p.floor.template === 63)
    for (let i = 0; i < 14; i++)
      p.box(-1 + i * 0.14, 1.08, 0, 0.095, 1.05, 1.24, c.gray);
}
function rolls(p) {
  const k = p.spec.key,
    printing = k === "rotaryprint",
    stenter = k === "stenter",
    small = p.floor.template === 26;
  const w = small ? 1.8 : stenter ? 6 : 4.85,
    h = small ? 1.22 : 2.06,
    d = small ? 0.93 : 1.96;
  const stenterReach = small ? w + 0.6 : w + 1.7;
  p.envelope(stenter ? stenterReach : w, h + 0.32, small && stenter ? 1 : d, {
    panel: [w * 0.34, d * 0.52],
  });
  p.frame(w, 0.23, d);
  const count = stenter
    ? small
      ? 2
      : 8
    : printing
      ? 6
      : k === "slitter"
        ? 3
        : 5;
  for (let i = 0; i < count; i++) {
    const x = -w * 0.43 + (i * w * 0.86) / (count - 1);
    if (stenter) {
      p.cabinet(
        x,
        Math.min((w * 0.82) / count, (w * 0.86) / (count - 1)),
        h,
        d * 0.97,
        i % 2 ? c.gray : c.cream,
      );
      p.window(x, h * 0.58, d * 0.492, (w * 0.55) / count, h * 0.28);
      p.vent(x, h * 0.79, d * 0.494, (w * 0.49) / count, 4);
    } else {
      for (const z of [-d * 0.44, d * 0.44])
        p.box(x, h * 0.38, z, 0.11, h * 0.63, 0.12, c.green);
      p.barrel(
        x,
        h * 0.65,
        0,
        printing ? 0.28 : small ? 0.16 : 0.45,
        d * 0.81,
        printing ? [c.gray, c.blue, c.canvas, c.green][i % 4] : c.steel,
      );
      p.barrel(x, h * 0.65, 0, 0.11, d * 0.96, c.dark);
    }
  }
  if (stenter) {
    const belt = d * 0.67,
      surface = h * 0.53,
      speed = 0.47;
    const chamber = w * 0.46,
      edge = belt / 2;
    const rollerX = stenterReach / 2 - 0.16;
    const exposure = rollerX - chamber;
    p.box(0, surface, 0, rollerX * 2, 0.026, belt, "#8e919d", "textile");
    for (const side of [-1, 1]) {
      const x = side * rollerX;
      const radius = small ? 0.082 : 0.122;
      p.moving(
        x,
        surface - radius,
        0,
        (g, _, cycle) => {
          g.rotation.z = (-cycle * speed) / radius;
        },
        (m) => {
          m.barrel(0, 0, 0, radius * 2, belt + 0.14, c.steel);
          m.barrel(
            0,
            radius * 0.61,
            belt / 2 + 0.076,
            radius * 0.34,
            0.013,
            c.dark,
          );
        },
      );
      for (const z of [-edge, edge]) {
        p.box(
          (side * (rollerX + chamber)) / 2,
          surface - 0.063,
          z,
          exposure + 0.08,
          0.079,
          0.073,
          c.dark,
          "metal",
        );
        p.box(x, surface - 0.2, z * 1.14, 0.14, 0.45, 0.12, c.green, "metal");
      }
      const count = Math.max(3, Math.ceil(exposure / 0.115));
      for (let j = 0; j < count; j++) {
        p.moving(
          0,
          surface + 0.021,
          0,
          (g, _, cycle) => {
            const position =
              (((cycle * speed) / exposure + j / count) % 1) * exposure;
            g.position.x = (side < 0 ? -rollerX : chamber) + position;
          },
          (m) => {
            for (const z of [-edge, edge]) {
              m.box(0, 0, z, 0.04, 0.025, 0.075, "#a99265", "metal");
              m.box(0, 0.013, z * 0.981, 0.021, 0.019, 0.021, c.steel, "metal");
            }
          },
        );
      }
    }
    return;
  }
  p.box(
    0,
    h * 0.53,
    0,
    w * 0.91,
    0.026,
    d * 0.67,
    printing ? "#bed0c3" : c.cotton,
    "textile",
  );
  p.moving(
    0,
    h * 0.548,
    0,
    (g, a, cycle) => {
      g.position.x = ((cycle % 1) - 0.5) * w * 0.81;
    },
    (m) => {
      m.box(
        0,
        0,
        0,
        0.055,
        0.008,
        d * 0.65,
        printing ? "#668e8e" : "#cbbfa3",
        "textile",
      );
    },
  );
}
function conveyor(p) {
  const k = p.spec.key,
    packed = ["bagger", "erector", "strapper", "scale"].includes(k);
  if (k === "detector" && p.floor.template === 1) {
    p.envelope(2.45, 2.5, 1.06);
    for (const x of [-0.8, 0.8]) p.box(x, 1.05, 0, 0.075, 2.1, 0.075, c.dark);
    p.roller(0, 1.98, 0, 0.43, 2.48, c.steel);
    for (const x of [-0.76, 0.64]) {
      p.roller(x, 1.98, 0, 0.48, 0.095, c.dark);
      p.box(x, 2.24, 0, 0.22, 0.21, 0.16, c.green);
    }
    p.cabinet(0.8, 0.58, 1.28, 0.57, c.cream);
    return;
  }
  p.envelope(3.6, 1.96, 1.4);
  p.bench(3.6, 1.24, c.steel, 0.76);
  p.box(0, 0.84, 0, 3.58, 0.09, 1.04, c.charcoal);
  for (const x of [-1.73, 1.73]) p.barrel(x, 0.81, 0, 0.14, 1.12, c.steel);
  if (k === "detector" || k === "strapper") {
    for (const z of [-0.59, 0.59])
      p.box(
        0.42,
        1.26,
        z,
        0.32,
        0.82,
        0.105,
        k === "strapper" ? c.yellow : c.cream,
      );
    p.box(
      0.42,
      1.71,
      0,
      0.32,
      0.12,
      1.28,
      k === "strapper" ? c.yellow : c.cream,
    );
  } else if (k === "bagger" || k === "erector") {
    p.cabinet(0.29, 1.0, 1.72, 1.23, c.gray);
    p.window(0.29, 1.33, 0.633, 0.78, 0.38);
    if (k === "bagger")
      p.barrel(-0.39, 1.52, 0, 0.32, 1.02, "#ccd3cd", "textile");
    else
      for (let i = 0; i < 9; i++)
        p.box(
          -1.33 + i * 0.036,
          1.01,
          -0.2,
          0.021,
          0.57,
          0.64,
          c.canvas,
          "textile",
          0,
          0,
          0.14,
        );
  } else if (k === "scale")
    p.box(0, 0.91, 0, 1.23, 0.06, 0.95, c.steel, "metal");
  p.moving(
    0,
    0.925,
    0,
    (g, a, cycle) => {
      g.position.x = ((cycle % 1) - 0.5) * 3;
    },
    (m) => {
      if (packed && k !== "bagger") {
        m.box(0, 0.23, 0, 0.64, 0.46, 0.46, "#a88962", "textile");
        m.box(0, 0.463, 0, 0.061, 0.013, 0.47, c.canvas);
      } else garment(m, 0, 0.01, 0, c.denim, 0.95);
    },
  );
}
function stock(p) {
  const k = p.spec.key,
    bins = ["trolley", "bin", "cans"].includes(k),
    w = bins ? 2.3 : 4.21;
  p.envelope(w, bins ? 1.24 : 2.65, 1.45);
  if (k === "cans") {
    for (const x of [-0.73, 0, 0.73]) p.sliverCan(x, 0.07, 0, 0.62, 1.02);
    return;
  }
  if (bins) {
    for (const z of [-0.58, 0.58])
      p.box(0, 0.64, z, w, 1, 0.064, k === "trolley" ? c.gray : c.blue);
    for (const x of [-w * 0.48, w * 0.48])
      p.box(x, 0.64, 0, 0.064, 1, 1.2, c.gray);
    p.cloth(
      0,
      1.05,
      0,
      w * 0.8,
      0.97,
      p.floor.template === 7 ? c.canvas : c.denim,
      4,
    );
    if (k === "trolley")
      for (const x of [-0.81, 0.81])
        for (const z of [-0.4, 0.4])
          p.roller(x, 0.114, z, 0.21, 0.072, c.charcoal);
    return;
  }
  for (const x of [-2, 0, 2])
    for (const z of [-0.62, 0.62])
      p.box(x, 1.35, z, 0.079, 2.7, 0.08, c.blue, "metal");
  for (let j = 0; j < 3; j++) {
    const y = 0.24 + j * 0.84;
    p.box(0, y, 0, w, 0.09, 1.4, c.yellow, "metal");
    for (let i = 0; i < 5; i++) {
      const x = -1.62 + i * 0.81;
      if ([19, 27, 30].includes(p.floor.template)) {
        p.barrel(
          x,
          y + 0.32,
          0,
          0.55,
          1.04,
          j % 2 ? c.canvas : c.lightBlue,
          "textile",
        );
        p.barrel(x, y + 0.32, 0.53, 0.1, 0.026, c.charcoal);
      } else if (p.floor.template === 6) {
        p.cone(x, y + 0.05, 0, 0.45, 0.52);
      } else if (p.floor.template === 33)
        p.cloth(x, y + 0.1, 0.02, 0.65, 0.8, c.denim, 8);
      else {
        p.box(x, y + 0.31, 0, 0.72, 0.49, 0.94, "#ad8d68", "textile");
        p.box(x, y + 0.56, 0, 0.07, 0.015, 0.95, c.canvas);
      }
    }
  }
}
function dress(p) {
  const leg = p.spec.key === "legform",
    mannequin = p.spec.key === "mannequin";
  p.envelope(1.45, 1.76, 0.86);
  p.box(0, 0.055, 0, 0.8, 0.09, 0.6, c.dark);
  p.cyl(0, 0.46, 0, 0.046, 0.78, 0.046, c.steel, "metal");
  if (leg) {
    for (const x of [-0.17, 0.17])
      p.add(
        "cone",
        x,
        0.81,
        0,
        0.25,
        1.22,
        0.29,
        c.denim,
        "textile",
        0,
        0,
        x * 0.32,
      );
    p.add("sphere", 0, 1.36, 0, 0.59, 0.39, 0.33, c.denim, "textile");
  } else if (mannequin) {
    for (const [y, w, h, d] of [
      [0.89, 0.48, 0.41, 0.3],
      [1.15, 0.37, 0.37, 0.26],
      [1.36, 0.49, 0.39, 0.34],
      [1.48, 0.51, 0.17, 0.26],
    ])
      p.add("sphere", 0, y, 0, w, h, d, c.canvas, "textile");
    p.cyl(0, 1.6, 0, 0.15, 0.16, 0.16, c.canvas, "textile");
    p.box(0, 1.22, 0.13, 0.008, 0.67, 0.015, c.dark, "textile");
  }
}
// A fabric inspection machine. Cloth unwinds from a roll at the back, climbs
// over the top, runs down a lit, sloping board in front of the inspector,
// passes a measuring wheel and is wound up again at the front. All sizes are
// design values for a 1.8 m working width; the slope and the speeds follow
// the references in docs/evidence/fabric-inspection-machine.md.
const INSPECTION_MACHINE = Object.freeze({
  width: 2.5,
  depth: 2.2,
  height: 2.2,
  cloth: 1.8, // working width
  slope: Math.PI / 3, // the board stands 60 degrees from the floor
  board: 1.3, // length of the lit board, along the slope
  speed: 20 / 60, // m/s: a careful inspection pace, a third of the rated 60 m/min
  cycle: 0.5, // seconds per machine cycle, as the floor advances it
});
function fabricInspection(p) {
  const M = INSPECTION_MACHINE,
    half = M.width / 2,
    travel = (cycle) => cycle * M.cycle * M.speed, // metres of cloth passed
    turn = (radius) => (g, _, cycle) => {
      g.rotation.x = travel(cycle) / radius;
    };
  // The board leans back: its top is further from the inspector than its foot.
  const lean = Math.PI / 2 - M.slope,
    foot = { y: 0.78, z: 0.42 },
    along = (s) => ({
      y: foot.y + s * Math.cos(lean),
      z: foot.z - s * Math.sin(lean),
    }),
    middle = along(M.board / 2);
  p.envelope(M.width, M.height, M.depth, { panel: [half - 0.22, M.depth / 2] });
  p.frame(M.width, 0.16, M.depth);
  for (const x of [-half + 0.07, half - 0.07]) {
    p.box(x, M.height / 2, -0.25, 0.1, M.height, 1.5, c.green, "metal");
    p.box(x, 0.5, 0.72, 0.1, 0.84, 0.5, c.green, "metal");
  }
  p.box(0, M.height - 0.05, -0.25, M.width, 0.1, 1.5, c.green, "metal");
  // Overhead lamp hood, shining down the board.
  p.box(0, M.height - 0.2, 0.2, M.cloth + 0.3, 0.12, 0.5, c.cream);
  p.box(0, M.height - 0.27, 0.2, M.cloth + 0.1, 0.03, 0.4, "#f4efd6", "enamel");
  // The lit board and the cloth lying on it.
  p.moving(
    0,
    middle.y,
    middle.z,
    (g) => {
      g.rotation.x = -lean;
    },
    (m) => {
      m.box(0, 0, -0.035, M.cloth + 0.24, M.board + 0.1, 0.05, c.gray);
      m.box(0, 0, -0.006, M.cloth + 0.12, M.board, 0.012, "#f1ecd2", "enamel");
      m.box(
        0,
        0,
        0.004,
        M.cloth,
        M.board + 0.04,
        0.006,
        c.lightBlue,
        "textile",
      );
    },
  );
  // Seams and chalk marks ride down the board with the cloth, so its travel shows.
  for (const [offset, tone, wide] of [
    [0, "#5f7f88", M.cloth],
    [0.47, "#c9584a", 0.16],
    [0.81, "#5f7f88", M.cloth],
  ])
    p.moving(
      wide === M.cloth ? 0 : 0.42,
      foot.y,
      foot.z,
      (g, _, cycle) => {
        const s = M.board * (1 - ((travel(cycle) / M.board + offset) % 1)),
          at = along(s);
        g.position.y = at.y;
        g.position.z = at.z + 0.012;
        g.rotation.x = -lean;
      },
      (m) => {
        m.box(
          0,
          0,
          0,
          wide,
          wide === M.cloth ? 0.012 : 0.05,
          0.004,
          tone,
          "textile",
        );
      },
    );
  // Let-off roll behind, guide rollers over the top, take-up roll in front.
  p.moving(0, 0.62, -0.72, turn(0.24), (m) => {
    m.roller(0, 0, 0, 0.48, M.cloth, c.lightBlue, "textile");
    m.roller(0, 0, 0, 0.09, M.cloth + 0.3, c.steel);
  });
  for (const [y, z] of [
    [M.height - 0.34, -0.55],
    [along(M.board).y + 0.06, along(M.board).z - 0.05],
    [foot.y - 0.1, foot.z + 0.06],
  ])
    p.moving(0, y, z, turn(0.05), (m) => {
      m.roller(0, 0, 0, 0.1, M.cloth + 0.2, c.steel);
    });
  p.moving(0, 0.46, 0.78, turn(0.16), (m) => {
    m.roller(0, 0, 0, 0.32, M.cloth, c.lightBlue, "textile");
    m.roller(0, 0, 0, 0.09, M.cloth + 0.3, c.steel);
  });
  // Cloth in the air: up the back, and down from the board to the take-up.
  p.box(0, 1.24, -0.62, M.cloth, 1.24, 0.006, c.lightBlue, "textile");
  p.box(0, 0.6, 0.63, M.cloth, 0.3, 0.006, c.lightBlue, "textile");
  // Measuring wheel on the cloth, and its length counter at the inspector's right.
  p.moving(half - 0.42, foot.y + 0.02, foot.z + 0.13, turn(0.05), (m) => {
    m.roller(0, 0, 0, 0.1, 0.03, c.charcoal);
  });
  p.box(half - 0.25, 1.22, 0.86, 0.3, 0.2, 0.12, c.charcoal);
  p.window(half - 0.25, 1.22, 0.925, 0.22, 0.1, "#9fd8b0");
  // Foot switch: the inspector stops the cloth to mark a fault.
  p.box(0.3, 0.05, 1.02, 0.26, 0.06, 0.18, c.dark);
}
function inspection(p) {
  const k = p.spec.key;
  p.envelope(2.4, 1.91, 1.33);
  p.bench(2.35, 1.32, c.gray);
  if (["lighttable", "lightbox", "booth"].includes(k)) {
    for (const x of [-1.1, 1.1])
      p.box(x, 1.35, -0.15, 0.06, 0.93, 0.93, c.gray, "metal");
    p.box(0, 1.82, -0.15, 2.25, 0.095, 1.0, c.cream);
    p.box(0, 1.37, -0.58, 2.16, 0.84, 0.087, c.gray);
    if (k === "lighttable") {
      p.box(0, 1.25, -0.03, 1.91, 0.085, 0.97, "#e9e3ca", "enamel", 0.42);
      p.roller(0, 1.06, 0.51, 0.31, 1.8, c.canvas, "textile");
    } else
      for (let i = 0; i < 5; i++)
        p.cloth(
          -0.68 + i * 0.32,
          0.95,
          0,
          0.26,
          0.38,
          ["#798f96", "#748a94", "#718c96", "#71909a", "#738a98"][i],
        );
  } else if (["cad", "digitizer", "board", "display"].includes(k)) {
    if (k === "display") {
      for (let i = 0; i < 3; i++)
        garment(
          p,
          -0.71 + i * 0.71,
          0.95,
          -0.04,
          i % 2 ? c.lightBlue : c.denim,
          0.85,
        );
    } else {
      p.box(0, 1.23, -0.41, 0.1, 0.52, 0.1, c.dark);
      p.box(0, 1.51, -0.4, k === "board" ? 2.23 : 1.07, 0.65, 0.07, c.charcoal);
      p.window(0, 1.51, -0.353, k === "board" ? 2.15 : 1.02, 0.59, "#5f7e84");
      for (let i = 0; i < 6; i++)
        p.box(
          -0.4 + i * 0.135,
          1.53,
          -0.319,
          0.08,
          0.12 + (i % 3) * 0.095,
          0.009,
          i % 2 ? c.gray : c.canvas,
        );
      p.box(0, 0.95, 0.13, 0.58, 0.035, 0.2, c.dark);
    }
  } else {
    p.cloth(-0.56, 0.95, 0.15, 0.69, 0.55, c.denim, 3);
    p.box(0.52, 1.13, -0.15, 0.53, 0.36, 0.4, c.cream);
    p.window(0.52, 1.19, 0.07, 0.3, 0.14);
    for (let i = 0; i < 5; i++)
      p.barrel(-0.1 + i * 0.13, 1.0, 0.29, 0.08, 0.089, c.steel);
  }
}
function rotary(p) {
  const k = p.spec.key;
  if (k === "carousel" || k === "braider") {
    p.envelope(3.15, 1.95, 2.96);
    p.cyl(0, 0.48, 0, 0.72, 0.88, 0.72, c.blue);
    p.moving(
      0,
      0.94,
      0,
      (g, a) => {
        g.rotation.y = -a;
      },
      (m) => {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4,
            x = Math.cos(a),
            z = Math.sin(a);
          m.beam([0, 0, 0], [1.16 * x, 0.05, 1.16 * z], 0.065, c.steel);
          if (k === "braider")
            m.cone(
              0.9 * x,
              0.09,
              0.9 * z,
              0.16,
              0.34,
              i % 2 ? c.canvas : c.cotton,
            );
          else
            m.box(
              1.09 * x,
              0.02,
              1.09 * z,
              0.55,
              0.055,
              0.34,
              c.gray,
              "metal",
              0,
              -a,
            );
        }
      },
    );
    if (k === "braider")
      for (let i = 0; i < 12; i++)
        p.beam(
          [0.79 * Math.cos(i * 0.524), 1.28, 0.79 * Math.sin(i * 0.524)],
          [0, 1.91, 0],
          0.015,
          c.cotton,
          "textile",
        );
  } else if (k === "shredder" || k === "baler") {
    p.envelope(3.3, 2.17, 1.56);
    p.cabinet(0.21, 2.0, 1.27, 1.42, c.green);
    p.vent(0.57, 0.58, 0.73, 0.62, 7);
    p.add(
      "cone",
      0.07,
      1.65,
      0,
      1.83,
      0.69,
      1.25,
      c.gray,
      "metal",
      0,
      0,
      Math.PI,
    );
    p.box(-1.14, 0.64, 0, 0.86, 0.105, 0.77, c.dark);
    if (k === "baler")
      p.box(-1.08, 0.97, 0, 0.82, 0.62, 0.66, c.canvas, "textile");
  } else if (k === "gate") {
    p.envelope(3.78, 1.52, 0.8);
    p.cabinet(-1.52, 0.46, 1.22, 0.46, c.yellow);
    p.box(0, 1.02, 0, 3.48, 0.11, 0.09, c.cream);
    for (let i = 0; i < 7; i++)
      p.box(-1.37 + i * 0.46, 1.02, 0.052, 0.23, 0.115, 0.013, c.red);
  } else press(p);
}
export const apparelForms = {
  sewing,
  overlock: sewing,
  sealtape: sewing,
  quilting: sewing,
  embroidery: sewing,
  cuttable: table,
  spreader: table,
  straightknife: table,
  bandknife: table,
  cnc: table,
  laser: table,
  table,
  plotter: table,
  iron: table,
  trimbench: table,
  press,
  mould: press,
  needler: press,
  rollers: rolls,
  rotaryprint: rolls,
  stenter: rolls,
  slitter: rolls,
  burner: rolls,
  flatprint: table,
  detector: conveyor,
  bagger: conveyor,
  erector: conveyor,
  strapper: conveyor,
  scale: conveyor,
  assembly: conveyor,
  rack: stock,
  racks: stock,
  rollrack: stock,
  bin: stock,
  cans: stock,
  trolley: stock,
  mannequin: dress,
  legform: dress,
  cad: inspection,
  board: inspection,
  display: inspection,
  bench: inspection,
  lighttable: inspection,
  fabricinspection: fabricInspection,
  lightbox: inspection,
  booth: inspection,
  ticket: inspection,
  testbench: inspection,
  digitizer: inspection,
  grinder: inspection,
  braider: rotary,
  carousel: rotary,
  shredder: rotary,
  baler: rotary,
  gate: rotary,
};
