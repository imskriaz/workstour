import { paint as c, revolution } from "./equipment-parts.js";

const water = "#48726f";
const stainless = "#bdc8c3";
const glass = "#465d61";

function dial(p, x, y, z, diameter = 0.22) {
  p.barrel(x, y, z, diameter + 0.043, 0.069, c.dark);
  p.barrel(x, y, z + 0.041, diameter, 0.019, c.cream);
  for (let i = 0; i < 7; i++) {
    const a = -1.17 + i * 0.39;
    p.box(
      x + Math.sin(a) * diameter * 0.39,
      y + Math.cos(a) * diameter * 0.39,
      z + 0.053,
      0.012,
      0.019,
      0.01,
      c.dark,
      "enamel",
      0,
      0,
      -a,
    );
  }
  p.barrel(x, y, z + 0.058, 0.028, 0.021, c.dark);
}

function port(p, x, y, z, diameter) {
  p.barrel(x, y, z, diameter + 0.11, 0.105, c.dark);
  p.barrel(x, y, z + 0.06, diameter + 0.055, 0.056, stainless);
  p.barrel(x, y, z + 0.093, diameter - 0.132, 0.028, glass);
  p.fasteners(x, y, z + 0.104, diameter * 0.479, Math.ceil(diameter * 15));
  p.barrel(x, y, z + 0.111, diameter * 0.53, 0.016, "#4f6465");
}

function pumpBody(p, x, y, z, length = 0.85, diameter = 0.51) {
  p.box(x, y - diameter * 0.5, z, length + 0.54, 0.1, diameter * 1.38, c.dark);
  p.roller(x - 0.13, y, z, diameter, length, c.blue);
  for (let i = 0; i < 9; i++)
    p.roller(
      x - length * 0.53 + i * length * 0.09,
      y,
      z,
      diameter * 1.08,
      0.032,
      c.blue,
    );
  p.roller(x + length * 0.48, y, z, diameter * 0.84, 0.46, c.green);
  p.roller(x + length * 0.69, y, z, diameter * 1.13, 0.15, c.steel);
  p.pipe(
    [
      [x + length * 0.56, y, z],
      [x + length * 0.56, y + diameter * 0.82, z],
      [x + length * 1.1, y + diameter * 0.82, z],
    ],
    diameter * 0.3,
  );
}

function vessel(p, [mode]) {
  const lab = mode === "labvessel";
  const dryer = mode === "dryer";
  const laundry =
    mode === "drum" ||
    mode === "extractor" ||
    (dryer && p.floor.template === 44);
  const extractor = mode === "extractor";
  const packageDye = /Package|beam dyeing/i.test(p.spec.title);
  const nebula = /Nebulization|supercritical/i.test(p.spec.title);
  const winch = mode === "winch",
    jigger = mode === "jigger";
  const tone = laundry && !extractor ? c.gray : stainless;
  if (lab) {
    const laundrometer = /laundrometer/i.test(p.spec.title);
    p.envelope(2.78, 1.67, 1.23, { panel: [0.92, 0.67] });
    p.bench(2.69, 1.14, c.gray);
    p.box(0.06, 1.18, -0.06, 2.38, 0.55, 0.97, c.cream);
    p.vent(0.91, 1.02, 0.43, 0.37, 4);
    if (laundrometer) {
      p.window(-0.22, 1.22, 0.438, 1.44, 0.32);
      p.moving(
        -0.22,
        1.22,
        0.477,
        (g, a) => {
          g.rotation.z = a;
        },
        (g) => {
          for (let i = 0; i < 8; i++) {
            const phase = (i * revolution) / 8;
            g.barrel(
              0.126 * Math.sin(phase),
              0.126 * Math.cos(phase),
              0,
              0.085,
              0.036,
              c.steel,
            );
          }
        },
      );
    } else {
      for (let i = 0; i < 6; i++) {
        const x = -0.95 + i * 0.36;
        p.cyl(x, 1.45, -0.045, 0.23, 0.35, 0.23, c.steel, "metal");
        p.cyl(x, 1.64, -0.045, 0.255, 0.046, 0.255, c.dark);
      }
      p.window(0.95, 1.31, 0.447, 0.31, 0.11);
    }
    return;
  }
  if (extractor || packageDye) {
    p.envelope(2.96, packageDye ? 3.04 : 1.83, 2.26, { panel: [1.04, 1.1] });
    p.frame(2.71, 0.14, 1.95);
    p.cyl(
      -0.22,
      packageDye ? 1.24 : 0.76,
      -0.13,
      1.68,
      packageDye ? 1.95 : 0.92,
      1.68,
      tone,
      "metal",
    );
    p.cyl(-0.22, packageDye ? 2.24 : 1.25, -0.13, 1.76, 0.16, 1.76, c.dark);
    p.cyl(
      -0.22,
      packageDye ? 2.36 : 1.35,
      -0.13,
      1.65,
      0.1,
      1.65,
      stainless,
      "metal",
    );
    p.cabinet(1.04, 0.45, 1.65, 1.23, c.gray);
    const lidY = packageDye ? 2.47 : 1.42;
    for (let i = 0; i < 11; i++) {
      const a = (i * revolution) / 11;
      p.cyl(
        -0.22 + 0.78 * Math.cos(a),
        lidY,
        -0.13 + 0.78 * Math.sin(a),
        0.076,
        0.11,
        0.076,
        c.dark,
      );
    }
    p.pipe(
      [
        [-0.23, lidY, -0.24],
        [-0.23, lidY + 0.32, -0.24],
        [1.01, lidY + 0.32, -0.24],
      ],
      0.094,
    );
    dial(p, 1.04, 1.56, 0.66, 0.17);
    return;
  }
  if (winch || jigger) {
    p.envelope(4.39, 2.65, 2.23, { panel: [1.87, 1.2] });
    p.frame(4.38, 0.19, 2.13);
    p.box(0, 0.72, -0.01, 4.12, 0.83, 1.93, tone, "metal");
    p.box(0, 1.1, 0.04, 3.97, 0.09, 1.61, c.lightBlue);
    for (const x of [-1.9, 1.9]) {
      p.box(x, 1.53, 0, 0.32, 1.03, 1.76, c.gray);
      p.cover(x, 1.5, 0.894, 0.25, 0.72);
    }
    for (const z of jigger ? [-0.45, 0.43] : [-0.22]) {
      p.moving(
        0,
        1.68,
        z,
        (g, a) => {
          g.rotation.x = a * (jigger ? 1 : 2);
        },
        (g) => {
          g.roller(
            0,
            0,
            0,
            jigger ? 0.48 : 0.69,
            3.59,
            winch ? c.steel : c.denim,
            winch ? "metal" : "textile",
          );
          for (let i = 0; i < 7; i++)
            g.roller(
              0,
              (jigger ? 0.23 : 0.328) * Math.sin(i),
              (jigger ? 0.23 : 0.328) * Math.cos(i),
              0.033,
              3.53,
              c.lightBlue,
            );
        },
      );
    }
    p.box(0, 1.35, 0.5, 3.57, 0.48, 0.035, c.denim, "textile", 0.29);
    p.pipe(
      [
        [-1.76, 1.96, -0.54],
        [-1.76, 2.52, -0.54],
        [1.76, 2.52, -0.54],
      ],
      0.15,
    );
    return;
  }
  if (laundry && /belly/i.test(p.spec.title)) {
    // Disari's side-loading washer has a stationary stainless jacket and a
    // guarded drive at one end. Only the basket and its drive rotate.
    p.envelope(4.5, 2.95, 2.1, { panel: [1.83, 0.927], panelY: 1.44 });
    p.frame(4.38, 0, 1.9);
    p.roller(-0.28, 1.19, 0, 1.57, 3.15, stainless);
    for (const x of [-1.68, -0.7, 0.33, 1.19])
      p.roller(x, 1.19, 0, 1.6, 0.048, c.steel);
    for (const x of [-1.46, 0.93]) {
      for (const z of [-0.54, 0.54])
        p.box(x, 0.39, z, 0.17, 0.63, 0.15, c.dark, "metal");
      p.box(x, 0.18, 0, 0.27, 0.11, 1.5, c.dark, "metal");
    }
    for (const x of [-1.07, -0.15, 0.73]) {
      p.box(x, 1.55, 0.672, 0.83, 0.54, 0.038, c.gray, "metal", -0.43);
      p.box(x, 1.55, 0.71, 0.77, 0.49, 0.027, stainless, "metal", -0.43);
      for (const xx of [x - 0.25, x + 0.25])
        p.barrel(xx, 1.36, 0.819, 0.073, 0.06, c.dark);
      p.roller(x, 1.74, 0.54, 0.043, 0.55, c.steel);
    }
    p.cabinet(1.83, 0.62, 1.62, 1.53, c.gray, 0.13);
    p.pipe(
      [
        [-1.04, 1.96, 0],
        [-1.04, 2.71, 0],
        [-1.04, 2.79, -0.81],
        [1.78, 2.79, -0.81],
      ],
      0.12,
      c.blue,
    );
    p.roller(-1.98, 1.19, 0, 0.28, 0.38, c.steel);
    p.moving(
      -1.994,
      1.19,
      0,
      (g, a) => {
        g.rotation.x = a;
      },
      (g) => {
        g.roller(0, 0, 0, 1.22, 0.055, c.dark);
        for (let i = 0; i < 4; i++)
          g.box(
            -0.038,
            0,
            0,
            0.034,
            0.048,
            1.1,
            c.gray,
            "metal",
            (i * Math.PI) / 4,
          );
      },
    );
    for (let i = 0; i < 13; i++) {
      const u = -0.72 + i * 0.12;
      p.beam([-2.09, 0.44, u], [-2.09, 1.97, u], 0.015, c.blue);
      p.beam([-2.09, 1.2 + u, -0.74], [-2.09, 1.2 + u, 0.74], 0.015, c.blue);
    }
    return;
  }
  if (laundry || nebula) {
    const oz = /ozone/i.test(p.spec.title);
    const width = 2.69,
      dia = 1.53;
    const h = dryer ? 2.81 : 2.37;
    p.envelope(width, h, 2.24, { panel: [width / 2 - 0.3, 1.1] });
    p.frame(width, 0.17, 1.99);
    p.cabinet(0, width - 0.07, h - 0.2, 1.99, oz ? c.mint : tone);
    if (dryer) {
      p.pipe(
        [
          [0.18, h - 0.1, -0.62],
          [0.18, h + 0.52, -0.62],
          [0.18, h + 0.74, -1.01],
        ],
        0.29,
      );
      p.vent(0.07, 2.24, 1.014, 1.34, 6);
    }
    const x = -0.19;
    port(p, x, 1.29, 1.03, dia);
    p.box(x + dia * 0.47, 1.21, 1.16, 0.08, 0.26, 0.12, c.dark);
    p.moving(
      x,
      1.29,
      1.16,
      (g, a) => {
        g.rotation.z = a;
      },
      (g) => {
        for (let i = 0; i < 3; i++) {
          const phase = (i * revolution) / 3,
            r = dia * 0.2;
          g.box(
            r * Math.sin(phase),
            r * Math.cos(phase),
            0,
            dia * 0.29,
            0.085,
            0.017,
            "#647971",
            "enamel",
            0,
            0,
            -phase,
          );
        }
        if (!dryer) {
          g.box(
            -0.19,
            -0.18,
            0.014,
            0.27,
            0.12,
            0.019,
            "#427084",
            "textile",
            0,
            0,
            0.37,
          );
          g.box(
            0.19,
            -0.12,
            0.019,
            0.22,
            0.17,
            0.02,
            "#a18c79",
            "textile",
            0,
            0,
            -0.36,
          );
        }
      },
    );
    p.vent(width / 2 - 0.36, 0.36, 1.015, 0.37, 7);
    return;
  }
  if (dryer) {
    const polymer = p.floor.template === 10;
    p.envelope(polymer ? 3.35 : 4.62, 3.38, 2.19, {
      panel: [polymer ? 1.17 : 1.87, 1.13],
    });
    p.frame(polymer ? 3.23 : 4.57, 0.21, 2.09);
    if (polymer) {
      for (const x of [-0.68, 0.67]) {
        p.cyl(x, 2.13, -0.22, 0.98, 1.69, 0.98, stainless, "metal");
        p.add(
          "cone",
          x,
          1.03,
          -0.22,
          0.92,
          0.54,
          0.92,
          c.gray,
          "metal",
          0,
          0,
          Math.PI,
        );
        p.pipe(
          [
            [x, 2.99, -0.22],
            [x, 3.36, -0.22],
            [1.28, 3.36, -0.22],
          ],
          0.14,
        );
        p.pipe(
          [
            [x + 0.46, 2.29, -0.22],
            [x + 0.58, 2.29, 0.43],
            [x + 0.58, 0.54, 0.43],
          ],
          0.12,
        );
      }
      pumpBody(p, -0.32, 0.55, 0.7, 0.8, 0.48);
      p.cabinet(1.24, 0.49, 1.7, 1.93, c.gray);
    } else {
      p.box(0, 1.3, -0.09, 4.35, 1.72, 1.96, c.cream);
      for (const x of [-1.34, 0, 1.34]) {
        p.cover(x, 1.46, 0.915, 1.18, 1.32);
        p.vent(x, 1.76, 0.96, 0.65, 6);
      }
      p.pipe(
        [
          [-1.54, 2.18, -0.43],
          [-1.54, 2.84, -0.43],
          [1.58, 2.84, -0.43],
        ],
        0.29,
      );
      p.moving(
        0,
        0.49,
        0.89,
        (g, a) => {
          g.position.x = 1.54 * Math.sin(a);
        },
        (g) => g.cloth(0, 0, 0, 0.62, 0.28, c.canvas, 3),
      );
    }
    return;
  }
  const jet = /jet|soft-flow/i.test(p.spec.title);
  const w = jet ? 4.64 : 3.82,
    d = 2.47;
  p.envelope(w, 2.9, d, { panel: [w / 2 - 0.36, 1.22] });
  p.frame(w - 0.07, 0.15, d);
  p.roller(-0.16, 1.37, -0.15, 1.75, w - 0.55, tone);
  for (const x of [-w / 2 + 0.23, w / 2 - 0.36]) {
    p.roller(x, 1.37, -0.15, 1.82, 0.12, c.gray);
    p.box(x, 0.6, -0.15, 0.25, 0.8, 1.12, c.dark);
  }
  const ports = jet ? [-1.21, -0.08, 1.07] : [-0.92, 0.53];
  for (const x of ports) {
    p.barrel(x, 1.48, 0.68, 0.84, 0.48, stainless);
    port(p, x, 1.48, 0.952, 0.75);
    p.box(x + 0.39, 1.45, 1.079, 0.067, 0.19, 0.07, c.dark);
    p.pipe(
      [
        [x, 1.96, 0.61],
        [x, 2.4, 0.61],
        [x, 2.66, 0.06],
        [x, 2.66, -0.72],
        [x, 1.95, -0.72],
      ],
      0.15,
    );
    p.moving(
      x,
      1.49,
      1.083,
      (g, a) => {
        g.position.y = 1.49 + 0.14 * Math.sin(a);
      },
      (g) => {
        g.box(0, 0, 0, 0.35, 0.11, 0.025, "#7a8a7b", "textile", 0, 0, 0.25);
        g.box(0, 0.08, 0, 0.24, 0.07, 0.028, "#637b77", "textile", 0, 0, -0.14);
      },
    );
  }
  p.pipe(
    [
      [-1.7, 2.53, -0.57],
      [1.53, 2.53, -0.57],
      [1.53, 1.95, -0.57],
      [w / 2 - 0.34, 1.95, 0.99],
    ],
    0.13,
  );
  dial(p, w / 2 - 0.34, 1.95, 1.0, 0.18);
  pumpBody(p, -0.54, 0.49, 0.79, 0.99, 0.49);
  p.cabinet(w / 2 - 0.36, 0.45, 1.66, 2.15, c.gray);
}

function tank(p, [mode]) {
  const silo = mode === "silo",
    basin = mode === "basin",
    clarifier = mode === "clarifier";
  const dosing = mode === "dosing",
    exchanger = mode === "exchanger";
  const w = basin ? 4.82 : clarifier ? 4.6 : silo ? 3.51 : 3.75;
  if (basin || clarifier) {
    p.envelope(w, 1.63, basin ? 2.76 : 3.82);
    const h = 0.99;
    if (basin) {
      const d = 2.74;
      p.box(0, 0.15, 0, w, 0.29, d, c.gray, "concrete");
      for (const side of [-1, 1]) {
        p.box(0, h / 2, side * (d / 2 - 0.085), w, h, 0.17, c.gray, "concrete");
        p.box(side * (w / 2 - 0.085), h / 2, 0, 0.17, h, d, c.gray, "concrete");
      }
      p.box(0, h - 0.16, 0, w - 0.33, 0.04, d - 0.33, water);
      for (let i = 0; i < 14; i++) {
        const x = -1.89 + i * 0.287,
          z = 0.3 * Math.sin(i * 1.7);
        const offset = i * 0.38;
        p.moving(
          x,
          h - 0.11,
          z,
          (g, a) => {
            const ripple = 0.48 + 0.45 * Math.sin(a * 3 + offset);
            g.scale.x = ripple;
            g.scale.z = ripple;
            g.position.y = h - 0.12 + 0.041 * Math.sin(a * 3 + offset);
          },
          (g) => g.ring(0, 0, 0, 0.14, 0.022, "#a4c0b0", "horizontal", 7),
        );
      }
      p.pipe(
        [
          [-2.25, 0.36, -1.21],
          [-2.25, 1.43, -1.21],
          [1.94, 1.43, -1.21],
          [1.94, 0.91, -1.21],
        ],
        0.095,
        c.blue,
      );
    } else {
      p.cyl(0, 0.48, 0, 3.78, 0.94, 3.78, c.gray, "concrete");
      p.cyl(0, 0.952, 0, 3.51, 0.038, 3.51, water);
      p.ring(0, 1.0, 0, 1.84, 0.14, c.gray, "horizontal", 24);
      p.cyl(0, 1.12, 0, 0.47, 0.35, 0.47, c.green);
      p.moving(
        0,
        1.2,
        0,
        (g, a) => {
          g.rotation.y = a * 0.16;
        },
        (g) => {
          g.box(0.88, 0, 0, 1.77, 0.09, 0.26, c.steel, "metal");
          g.beam([0.03, 0.32, 0.16], [1.78, 0.32, 0.16], 0.029, c.yellow);
          for (const x of [0.16, 0.63, 1.09, 1.71])
            g.beam([x, 0.03, 0.16], [x, 0.35, 0.16], 0.029, c.yellow);
        },
      );
    }
    return;
  }
  p.envelope(w, silo ? 3.8 : 2.66, 2.32, { panel: [w / 2 - 0.38, 1.16] });
  p.frame(w, 0.16, 2.04);
  if (exchanger) {
    p.roller(-0.14, 1.3, -0.26, 1.02, 2.86, c.steel);
    for (const x of [-1.64, 1.42]) {
      p.roller(x, 1.3, -0.26, 1.15, 0.17, c.dark);
      p.box(x, 0.61, -0.26, 0.24, 0.95, 0.94, c.green);
    }
    p.pipe(
      [
        [-1.68, 1.3, -0.26],
        [-1.8, 1.3, 0.61],
        [-1.8, 2.11, 0.61],
        [1.24, 2.11, 0.61],
      ],
      0.14,
      c.red,
    );
    p.pipe(
      [
        [1.62, 1.3, -0.25],
        [1.62, 1.3, 0.86],
        [-1.32, 1.3, 0.86],
        [-1.32, 0.52, 0.86],
      ],
      0.14,
      c.blue,
    );
    dial(p, 1.24, 2.15, 0.69, 0.19);
    return;
  }
  const n = /kettle|emulsion|dissolving/i.test(p.spec.title)
    ? 1
    : dosing
      ? 3
      : 2;
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? -0.37 : -1.08 + i * (n === 3 ? 0.86 : 1.43);
    const radius = n === 1 ? 0.96 : n === 3 ? 0.38 : 0.64;
    const h = silo ? 2.59 : dosing ? 1.13 : 1.67;
    const bottom = silo ? 0.86 : 0.32,
      z = -0.2;
    p.cyl(
      x,
      bottom + h / 2,
      z,
      radius * 2,
      h,
      radius * 2,
      silo ? c.cream : stainless,
      "metal",
    );
    p.cyl(
      x,
      bottom + h + 0.037,
      z,
      radius * 2.08,
      0.09,
      radius * 2.08,
      c.steel,
      "metal",
    );
    if (silo)
      p.add(
        "cone",
        x,
        0.55,
        z,
        radius * 1.93,
        0.68,
        radius * 1.93,
        c.cream,
        "metal",
        0,
        0,
        Math.PI,
      );
    else
      p.cyl(
        x,
        bottom - 0.03,
        z,
        radius * 2.07,
        0.09,
        radius * 2.07,
        c.steel,
        "metal",
      );
    for (const side of [-1, 1])
      p.box(
        x + side * radius * 0.72,
        bottom / 2 + 0.06,
        z + radius * 0.54,
        0.08,
        bottom + 0.2,
        0.096,
        c.dark,
        "metal",
      );
    p.pipe(
      [
        [x, bottom + h, z],
        [x, bottom + h + 0.24, z],
        [x + 0.32, bottom + h + 0.24, z],
      ],
      0.08,
    );
    p.pipe(
      [
        [x + radius * 0.48, bottom + 0.24, z + radius * 0.74],
        [x + radius * 0.48, 0.52, 0.79],
        [x + 0.51, 0.52, 0.79],
      ],
      0.083,
      dosing ? c.blue : c.steel,
    );
    if (!silo) {
      p.box(
        x - radius * 0.42,
        bottom + h * 0.55,
        z + radius * 0.92,
        0.062,
        h * 0.57,
        0.037,
        c.dark,
      );
      p.box(
        x - radius * 0.42,
        bottom + h * 0.47,
        z + radius * 0.95,
        0.037,
        h * 0.31,
        0.019,
        "#71a188",
      );
    }
  }
  if (!silo) pumpBody(p, 0.57, 0.42, 0.62, 0.62, 0.37);
  if (dosing) {
    p.pipe(
      [
        [-1.44, 0.54, 0.79],
        [1.41, 0.54, 0.79],
        [1.41, 1.29, 0.79],
      ],
      0.1,
      c.blue,
    );
    p.moving(
      1.43,
      1.31,
      0.85,
      (g, a) => {
        g.rotation.z = 0.52 * Math.sin(a);
      },
      (g) => g.box(0, 0.07, 0, 0.031, 0.18, 0.041, c.yellow),
    );
  }
}

function utility(p, [mode]) {
  if (mode === "boiler") {
    p.envelope(4.78, 3.52, 2.58, { panel: [1.86, 1.27] });
    p.frame(4.58, 0.14, 2.32);
    p.roller(-0.39, 1.45, 0, 2.18, 3.34, "#a16048");
    p.roller(1.29, 1.45, 0, 2.23, 0.16, c.dark);
    p.roller(-2.06, 1.45, 0, 2.22, 0.19, c.dark);
    for (const x of [-1.74, 0.94])
      p.box(x, 0.43, 0.07, 0.32, 0.67, 1.76, c.dark);
    p.box(-0.38, 1.36, 1.08, 2.48, 1.42, 0.083, "#ac6b51");
    for (const x of [-0.95, 0.24])
      p.cover(x, 1.33, 1.13, 1.13, 1.21, "#a2604d");
    p.cabinet(1.86, 0.57, 1.9, 1.56, c.gray, 0.4);
    p.cyl(-1.33, 2.86, -0.28, 0.38, 1.26, 0.38, c.dark, "metal");
    p.pipe(
      [
        [0.65, 2.32, 0.26],
        [0.65, 2.87, 0.26],
        [0.65, 2.87, 0.97],
        [0.27, 2.87, 0.97],
      ],
      0.13,
      c.red,
    );
    dial(p, 0.45, 2.68, 1.03, 0.22);
    p.pipe(
      [
        [1.59, 0.61, 0.84],
        [-1.7, 0.61, 0.84],
        [-1.7, 2.28, 0.84],
      ],
      0.12,
      c.blue,
    );
    return;
  }
  if (mode === "scrubber" || mode === "filter") {
    const scrub = mode === "scrubber",
      w = scrub ? 3.53 : 4.64,
      h = scrub ? 3.86 : 3.55;
    p.envelope(w, h, 2.29);
    p.frame(w, 0.135, 2.12);
    if (scrub) {
      p.cyl(-0.49, 1.77, -0.24, 1.62, 2.98, 1.62, stainless, "metal");
      for (const y of [0.44, 1.29, 2.36, 3.19])
        p.cyl(-0.49, y, -0.24, 1.73, 0.089, 1.73, c.steel);
      p.cyl(-0.49, 3.56, -0.24, 0.42, 0.65, 0.42, c.steel, "metal");
      p.pipe(
        [
          [-0.48, 0.51, 0.58],
          [1.15, 0.51, 0.58],
          [1.15, 2.76, 0.58],
          [0.11, 2.76, 0.09],
        ],
        0.18,
        c.blue,
      );
      pumpBody(p, 0.42, 0.57, 0.79, 0.73, 0.45);
    } else {
      p.box(0, 2.17, -0.1, w - 0.45, 1.71, 1.92, c.gray, "metal");
      for (const x of [-1.47, 0, 1.47]) {
        p.cover(x, 2.08, 0.869, 1.29, 0.97);
        p.add(
          "cone",
          x,
          1.04,
          -0.1,
          0.93,
          0.65,
          1.34,
          c.steel,
          "metal",
          0,
          0,
          Math.PI,
        );
        p.box(x, 0.51, -0.1, 0.61, 0.41, 0.74, c.blue);
      }
      for (const x of [-2.08, 2.08])
        for (const z of [-0.91, 0.79])
          p.box(x, 1.0, z, 0.12, 2, 0.12, c.dark, "metal");
      p.pipe(
        [
          [-2.11, 2.94, -0.2],
          [-2.11, 3.39, -0.2],
          [1.74, 3.39, -0.2],
          [1.74, 2.98, -0.2],
        ],
        0.31,
      );
    }
    return;
  }
  if (mode === "pump" || mode === "valves" || mode === "compressor") {
    const pump = mode === "pump",
      valves = mode === "valves",
      w = valves ? 3.83 : pump ? 3.47 : 4.1;
    p.envelope(w, valves ? 2.67 : 2.2, 2.0, { panel: [w / 2 - 0.35, 0.96] });
    p.frame(w, 0.15, 1.95);
    if (valves || pump) {
      for (const x of [-1.44, 1.38])
        p.box(x, 1.13, -0.56, 0.11, 2.13, 0.11, c.dark, "metal");
      p.pipe(
        [
          [-1.43, 1.54, 0.1],
          [1.42, 1.54, 0.1],
          [1.42, 0.65, 0.1],
        ],
        0.18,
        c.blue,
      );
      p.pipe(
        [
          [-1.43, 2.0, -0.42],
          [1.42, 2.0, -0.42],
          [1.42, 1.22, -0.42],
        ],
        0.16,
        pump ? c.red : c.steel,
      );
      for (const x of [-0.99, -0.05, 0.87]) {
        p.pipe(
          [
            [x, 0.34, 0.3],
            [x, 1.54, 0.1],
            [x, 2.01, -0.42],
          ],
          0.12,
          c.steel,
        );
        p.barrel(x, 1.45, 0.31, 0.24, 0.19, c.dark);
        p.ring(x, 1.45, 0.48, 0.124, 0.031, c.red, "vertical", 12);
        p.beam([x - 0.111, 1.45, 0.48], [x + 0.111, 1.45, 0.48], 0.026, c.red);
        if (valves) dial(p, x, 2.16, -0.16, 0.17);
      }
      if (pump) pumpBody(p, -0.33, 0.55, 0.56, 1.04, 0.61);
    } else {
      p.cabinet(-0.63, 2.68, 1.87, 1.8, c.mint);
      p.cover(-1.19, 1.06, 0.925, 1.22, 1.43, c.gray);
      p.cover(0.05, 1.06, 0.925, 1.22, 1.43, c.gray);
      p.vent(-1.21, 0.49, 0.97, 0.79, 9);
      p.vent(0.06, 0.49, 0.97, 0.79, 9);
      p.cyl(1.37, 0.79, -0.22, 0.76, 1.31, 0.76, c.gray, "metal");
      p.pipe(
        [
          [1.37, 1.47, -0.22],
          [1.37, 1.65, -0.22],
          [0.68, 1.65, -0.22],
        ],
        0.14,
        c.blue,
      );
      p.window(0.08, 1.52, 0.973, 0.49, 0.18);
    }
    return;
  }
  if (mode === "ro") {
    p.envelope(4.52, 2.55, 2.02);
    p.frame(4.39, 0.13, 1.94);
    for (const x of [-2.12, 1.91])
      for (const z of [-0.87, 0.77])
        p.box(x, 1.19, z, 0.09, 2.35, 0.09, c.dark, "metal");
    for (let i = 0; i < 5; i++) {
      const y = 0.83 + i * 0.31;
      p.roller(-0.22, y, 0.58, 0.22, 3.17, c.cream);
      for (const x of [-1.83, 1.39]) p.roller(x, y, 0.58, 0.25, 0.1, c.blue);
      p.pipe(
        [
          [-1.96, y, 0.58],
          [-2.05, y, 0.58],
          [-2.05, y + 0.28, 0.58],
        ],
        0.059,
        c.blue,
      );
    }
    p.beam([-2.12, 2.35, -0.88], [1.91, 2.35, -0.88], 0.1, c.dark);
    p.beam([-2.12, 2.35, 0.77], [1.91, 2.35, 0.77], 0.1, c.dark);
    for (const x of [-1.29, -0.41, 0.56])
      p.cyl(x, 1.19, -0.46, 0.59, 1.59, 0.59, "#879caa", "metal");
    p.cabinet(1.86, 0.43, 1.99, 1.53, c.gray);
    dial(p, 1.88, 1.78, 0.81, 0.18);
    pumpBody(p, -0.15, 0.46, -0.12, 1.14, 0.48);
    return;
  }
  const chiller = mode === "chiller",
    generator = mode === "generator",
    transformer = mode === "transformer";
  if (transformer) {
    p.envelope(3.48, 2.85, 2.32);
    p.frame(3.46, 0.15, 2.2);
    p.box(0, 1.04, -0.16, 2.69, 1.71, 1.59, "#6d8281", "metal");
    p.box(0, 1.93, -0.16, 2.89, 0.121, 1.72, c.gray, "metal");
    for (let i = 0; i < 15; i++) {
      const x = -1.22 + i * 0.174;
      p.box(x, 1.04, 0.72, 0.075, 1.48, 0.36, "#6d8281", "metal");
    }
    for (const x of [-0.69, 0, 0.69]) {
      p.cyl(x, 2.23, 0.12, 0.12, 0.64, 0.12, c.dark, "metal");
      for (let i = 0; i < 6; i++)
        p.cyl(x, 2.01 + i * 0.092, 0.12, 0.225, 0.045, 0.225, "#764e43");
    }
    p.roller(0, 2.67, -0.55, 0.37, 2.21, c.green);
    p.pipe(
      [
        [-0.87, 2.66, -0.55],
        [-0.87, 2.26, -0.55],
        [-0.72, 1.9, -0.55],
      ],
      0.078,
    );
    return;
  }
  if (generator) {
    p.envelope(4.43, 2.75, 2.21);
    p.frame(4.39, 0.15, 2.12);
    p.box(0.05, 0.52, -0.09, 3.91, 0.35, 1.73, c.green);
    p.roller(0.89, 0.98, -0.14, 1.03, 1.71, c.green);
    p.box(-0.75, 1.07, -0.17, 1.9, 0.83, 1.03, c.mint);
    for (let i = 0; i < 6; i++)
      p.barrel(-1.51 + i * 0.29, 1.35, 0.42, 0.215, 0.18, c.gray);
    p.box(-1.84, 1.11, -0.16, 0.29, 1.53, 1.39, c.dark);
    p.vent(-1.84, 0.64, 0.551, 0.28, 20, c.gray);
    p.pipe(
      [
        [-0.67, 1.5, -0.19],
        [-0.67, 2.16, -0.19],
        [1.42, 2.16, -0.19],
        [1.42, 2.67, -0.19],
      ],
      0.14,
    );
    p.roller(0.33, 2.16, -0.19, 0.27, 1.17, c.dark);
    p.cabinet(1.7, 0.47, 1.19, 0.58, c.gray, 0.68);
    return;
  }
  const w = chiller ? 4.53 : 4.41,
    h = chiller ? 2.39 : 2.84;
  p.envelope(w, h, 1.99);
  p.frame(w, 0.19, 1.88);
  for (let i = 0; i < 4; i++) {
    const x = -1.59 + i * 1.06;
    p.cabinet(x, 1.01, h - 0.22, 1.79, i % 2 ? c.gray : c.cream);
    p.cover(x, 0.72, 0.929, 0.94, 0.85, i % 2 ? c.gray : c.cream);
    p.cover(x, 1.52, 0.929, 0.94, 0.68, i % 2 ? c.gray : c.cream);
    if (chiller) {
      p.vent(x, 0.46, 0.97, 0.79, 13);
      p.vent(x, 1.3, 0.97, 0.79, 12);
      p.barrel(x, 2.07, 0.942, 0.41, 0.067, c.dark);
    } else {
      p.window(x, 1.68, 0.971, 0.25, 0.12);
      p.barrel(x - 0.12, 1.43, 0.967, 0.033, 0.031, c.green);
      p.barrel(x + 0.01, 1.43, 0.967, 0.033, 0.031, c.red);
    }
  }
  if (chiller)
    p.pipe(
      [
        [-1.68, 2.23, 0.17],
        [-1.68, 2.42, 0.17],
        [1.68, 2.42, 0.17],
      ],
      0.14,
      c.blue,
    );
}

function range(p, [mode]) {
  const extruder = mode === "extruder",
    quencher = mode === "quench";
  const jets = mode === "jets",
    tunnel = mode === "tunnel";
  const spinneret = /spinneret/i.test(p.spec.title);
  const w = extruder ? 4.85 : quencher ? 3.12 : tunnel ? 5.47 : 4.91;
  const h = quencher || spinneret ? 3.67 : tunnel ? 2.44 : 2.82;
  p.envelope(w, h, 2.19, { panel: [w / 2 - 0.35, 1.1] });
  p.frame(w, 0.19, 2.12);
  if (extruder || quencher) {
    if (quencher || spinneret) {
      for (const x of [-w * 0.41, w * 0.41])
        p.box(x, 1.9, -0.04, 0.2, 3.48, 1.99, c.gray);
      p.box(0, 3.43, -0.03, w - 0.38, 0.38, 1.42, c.steel, "metal");
      p.box(0, 0.95, 0.12, w - 0.58, 0.4, 1.31, c.dark);
      for (let i = 0; i < 28; i++) {
        const x = -w * 0.36 + (i * w * 0.72) / 27;
        p.beam(
          [x, 3.24, 0.17],
          [0.55 * x, 1.09, 0.64],
          0.013,
          i % 4 ? c.cotton : c.gray,
          "textile",
        );
        if (i % 3 === 0) p.barrel(x, 3.26, 0.28, 0.052, 0.065, c.dark);
      }
      p.pipe(
        [
          [-w * 0.41, 3.44, -0.58],
          [-w * 0.41, 3.84, -0.58],
          [w * 0.31, 3.84, -0.58],
        ],
        0.18,
        c.steel,
      );
      p.roller(0, 1.09, 0.68, 0.21, w * 0.68, c.steel);
    } else {
      p.cabinet(-1.66, 1.24, 1.8, 1.95, c.mint);
      p.roller(0.38, 1.3, 0, 0.6, 3.13, c.steel);
      for (let i = 0; i < 8; i++)
        p.roller(-0.98 + i * 0.385, 1.3, 0, 0.683, 0.083, c.dark);
      p.cyl(-0.89, 2.32, 0, 0.65, 0.74, 0.65, stainless, "metal");
      p.add(
        "cone",
        -0.89,
        1.87,
        0,
        0.62,
        0.43,
        0.62,
        c.steel,
        "metal",
        0,
        0,
        Math.PI,
      );
      p.box(0.46, 0.82, 0, 2.8, 0.33, 1.42, c.mint);
      p.vent(-1.66, 0.74, 1.0, 0.71, 13);
      p.moving(
        1.95,
        1.32,
        0,
        (g, a) => {
          g.rotation.x = a * 3;
        },
        (g) => {
          g.roller(0, 0, 0, 0.37, 0.24, c.steel);
          g.box(0.14, 0.13, 0.05, 0.029, 0.093, 0.059, c.red);
        },
      );
    }
    return;
  }
  p.box(0, 0.99, 0.06, w, 0.15, 1.86, c.dark);
  p.cloth(0, 1.088, 0.04, w - 0.31, 1.39, jets ? c.lightBlue : c.canvas);
  const chambers = tunnel ? 3 : 2;
  for (let i = 0; i < chambers; i++) {
    const x = (i - (chambers - 1) * 0.5) * (tunnel ? 1.13 : 1.4);
    if (jets) {
      p.pipe(
        [
          [x, 2.79, -0.73],
          [x, 2.13, -0.73],
          [x, 2.13, 0.67],
          [x, 1.9, 0.67],
        ],
        0.11,
      );
      p.window(x, 1.64, 0.92, 1.11, 0.72);
    } else {
      p.box(x, 1.89, 0.03, 1.095, 1.07, 1.88, c.cream);
      p.cover(x, 1.78, 0.988, 1.02, 0.79, c.gray);
      p.vent(x, 1.76, 1.041, 0.65, 6);
    }
  }
  p.pipe(
    [
      [-1.5, 2.43, -0.59],
      [-1.5, 2.82, -0.59],
      [1.53, 2.82, -0.59],
    ],
    0.18,
    c.steel,
  );
  for (const x of [-w / 2 + 0.25, w / 2 - 0.25])
    p.moving(
      x,
      1.036,
      0,
      (g, a) => {
        g.rotation.z = a * 2;
      },
      (g) => {
        g.barrel(0, 0, 0, 0.21, 1.87, c.steel);
        g.box(0, 0.105, 0, 0.025, 0.023, 1.87, c.dark);
      },
    );
}

function lab(p, [mode]) {
  const tensile = mode === "tensile",
    abrasion = mode === "abrasion",
    crock = mode === "crockmeter",
    twist = mode === "twisttest";
  const meter = mode === "meter",
    spectro = mode === "spectro",
    cutter = mode === "cutter";
  const w = meter ? 1.39 : tensile ? 2.11 : 2.76;
  p.envelope(w, tensile ? 2.45 : 1.66, 1.34);
  p.bench(w - 0.08, 1.25, c.gray);
  if (tensile) {
    p.box(0, 1.0, 0, 1.51, 0.17, 1.08, c.dark);
    for (const x of [-0.54, 0.54]) {
      p.box(x, 1.68, -0.03, 0.14, 1.34, 0.49, c.gray);
      p.beam([x * 0.83, 1.14, 0.32], [x * 0.83, 2.26, 0.32], 0.048, c.steel);
    }
    p.box(0, 2.35, -0.03, 1.27, 0.19, 0.51, c.gray);
    p.box(0, 1.12, 0.35, 0.28, 0.08, 0.15, c.dark);
    p.box(0, 1.4, 0.35, 0.12, 0.52, 0.024, c.cotton, "textile");
    p.moving(
      0,
      1.81,
      0.35,
      (g, a, cycle, s) => {
        g.position.y = 1.81 + (s?.sample ? 0.09 : 0) + 0.035 * Math.sin(a);
      },
      (g) => {
        g.box(0, 0, -0.09, 0.94, 0.1, 0.25, c.dark);
        g.box(0, -0.13, 0, 0.28, 0.15, 0.14, c.dark);
        g.box(0, -0.194, 0.081, 0.19, 0.035, 0.019, c.steel);
      },
    );
    p.window(0.73, 1.05, 0.37, 0.3, 0.105);
    return;
  }
  if (abrasion || crock || twist || cutter) {
    const pilling = /pilling/i.test(p.spec.title);
    p.box(0, 0.99, 0, 2.35, 0.17, 0.99, c.mint);
    if (pilling) {
      for (const x of [-0.58, 0.51]) {
        p.box(x, 1.22, 0, 0.83, 0.43, 0.6, c.dark);
        p.moving(
          x,
          1.29,
          0.15,
          (g, a) => {
            g.rotation.x = a;
          },
          (g) => {
            g.box(0, 0, 0, 0.68, 0.48, 0.41, c.cream);
            g.window(0, 0, 0.211, 0.38, 0.25, glass);
          },
        );
      }
    } else if (abrasion) {
      for (const x of [-0.68, 0, 0.68]) {
        p.cyl(x, 1.1, 0.04, 0.48, 0.11, 0.48, c.steel);
        p.cyl(x, 1.165, 0.04, 0.445, 0.027, 0.445, c.canvas, "textile");
        p.moving(
          x,
          1.24,
          0.04,
          (g, a) => {
            g.position.z = 0.04 + 0.08 * Math.sin(a * 2);
            g.position.x = x + 0.08 * Math.sin(a * 3);
          },
          (g) => {
            g.cyl(0, 0.07, 0, 0.22, 0.132, 0.22, c.dark);
            g.cyl(0, 0.2, 0, 0.067, 0.19, 0.067, c.steel);
            g.cyl(0, 0.32, 0, 0.11, 0.043, 0.11, c.dark);
          },
        );
      }
    } else if (cutter) {
      p.cyl(0, 1.1, 0.14, 0.64, 0.065, 0.64, c.dark);
      p.cloth(0, 1.14, 0.11, 0.53, 0.44, c.denim);
      p.cyl(0, 1.31, 0.14, 0.41, 0.22, 0.41, c.steel);
      p.cyl(0, 1.47, 0.14, 0.085, 0.16, 0.085, c.steel);
      p.cyl(0, 1.54, 0.14, 0.29, 0.06, 0.29, c.dark);
    } else {
      p.roller(0, 1.24, -0.18, 0.09, 1.93, c.steel);
      p.box(-0.72, 1.25, -0.12, 0.48, 0.34, 0.63, c.cream);
      p.box(0.72, 1.25, -0.12, 0.48, 0.34, 0.63, c.cream);
      if (crock) {
        p.cloth(0, 1.08, 0.16, 1.1, 0.39, c.denim);
        p.moving(
          0,
          1.25,
          0.19,
          (g, a) => {
            g.position.x = 0.43 * Math.sin(a);
          },
          (g) => {
            g.beam([0, -0.13, 0], [0, 0.18, 0], 0.062, c.steel);
            g.cyl(0, -0.15, 0, 0.1, 0.07, 0.1, c.cotton, "textile");
          },
        );
      } else {
        p.beam(
          [-0.71, 1.28, 0.27],
          [0.73, 1.28, 0.27],
          0.017,
          c.cotton,
          "textile",
        );
        p.moving(
          0.64,
          1.28,
          0.27,
          (g, a) => {
            g.rotation.x = a;
          },
          (g) => {
            g.roller(0, 0, 0, 0.14, 0.2, c.dark);
            g.beam([0, 0, 0], [0, 0.17, 0], 0.025, c.steel);
            g.roller(0, 0.17, 0, 0.066, 0.12, c.steel);
          },
        );
      }
    }
    return;
  }
  const chromato = /HPLC|GC-MS/i.test(p.spec.title),
    fiber = /fiber|length|hairiness|fault/i.test(p.spec.title);
  if (chromato) {
    for (let i = 0; i < 4; i++) {
      const y = 0.98 + i * 0.138;
      p.box(-0.49, y, 0, 1.27, 0.127, 0.81, i % 2 ? c.gray : c.cream);
      p.window(-0.17, y, 0.42, 0.35, 0.055);
    }
    p.cover(0.68, 1.2, 0.424, 0.86, 0.51, c.gray);
    for (const x of [-0.92, -0.65, -0.38, -0.11]) {
      p.cyl(x, 1.59, 0.07, 0.18, 0.22, 0.18, "#c6cdbc", "metal");
      p.cyl(x, 1.72, 0.07, 0.094, 0.052, 0.094, c.blue);
      p.pipe(
        [
          [x, 1.72, 0.07],
          [x, 1.83, 0.07],
          [x + 0.12, 1.83, -0.23],
        ],
        0.026,
      );
    }
    return;
  }
  p.box(
    0,
    1.17,
    -0.01,
    meter ? 0.66 : 1.36,
    0.49,
    meter ? 0.46 : 0.87,
    c.cream,
  );
  p.box(0, 1.44, -0.11, meter ? 0.63 : 1.29, 0.09, meter ? 0.39 : 0.62, c.gray);
  p.window(0, 1.29, meter ? 0.236 : 0.437, meter ? 0.47 : 0.87, 0.114);
  if (fiber) {
    p.barrel(-0.33, 1.1, 0.45, 0.12, 0.12, c.dark);
    p.cone(0.96, 0.93, -0.06, 0.27, 0.38);
    p.beam([0.96, 1.34, -0.04], [0.48, 1.3, 0.35], 0.016, c.cotton, "textile");
  } else if (spectro) {
    p.cloth(-0.89, 0.95, 0.29, 0.46, 0.31, c.denim, 2);
    p.cloth(0.91, 0.95, 0.29, 0.38, 0.31, "#936752", 2);
    p.box(0, 1.12, 0.474, 0.36, 0.14, 0.07, c.dark);
  } else dial(p, 0.05, 1.05, 0.258, 0.12);
}

function shop(p, [mode]) {
  const hood = mode === "hood",
    mill = mode === "mill";
  const w = hood ? 3.46 : mill ? 3.6 : 4.13,
    h = hood ? 2.68 : mill ? 2.21 : 1.92;
  p.envelope(w, h, 1.82, { panel: [w / 2 - 0.38, 0.93] });
  p.bench(w - 0.06, 1.73, c.gray);
  if (hood) {
    p.box(0, 1.82, -0.73, w - 0.18, 1.72, 0.21, c.cream);
    for (const x of [-(w / 2 - 0.17), w / 2 - 0.17])
      p.box(x, 1.81, 0, 0.19, 1.69, 1.61, c.cream);
    p.box(0, 2.48, 0, w - 0.14, 0.51, 1.63, c.gray);
    p.vent(0, 2.28, 0.824, w - 0.68, 7);
    p.pipe(
      [
        [0, 2.73, -0.44],
        [0, 3.33, -0.44],
        [0, 3.51, -0.94],
      ],
      0.26,
    );
    p.beam([-1.53, 1.78, 0.75], [1.53, 1.78, 0.75], 0.058, c.steel);
    for (let i = 0; i < 5; i++)
      p.cyl(
        -0.66 + i * 0.33,
        1.03 + (i % 2) * 0.03,
        0.17,
        0.19,
        0.22,
        0.19,
        i % 2 ? c.lightBlue : c.gray,
        "metal",
      );
  } else {
    const drill = /cnc mill/i.test(p.spec.title),
      workshop = /welding/i.test(p.spec.title);
    p.box(0, 1.04, -0.1, w - 0.31, 0.22, 1.12, c.dark);
    p.box(-w * 0.33, 1.48, -0.06, 0.79, 0.78, 1.19, c.mint);
    p.cover(-w * 0.33, 1.48, 0.548, 0.54, 0.53, c.mint);
    p.vent(-w * 0.34, 1.32, 0.6, 0.32, 7);
    if (drill) {
      p.box(0.1, 1.73, -0.55, 1.58, 1.05, 0.45, c.mint);
      p.moving(
        0.08,
        1.75,
        0,
        (g, a) => {
          g.position.y = 1.75 + 0.135 * Math.sin(a);
        },
        (g) => {
          g.box(0, 0.236, -0.13, 0.61, 0.45, 0.7, c.gray);
          g.cyl(0, -0.002, 0.12, 0.112, 0.58, 0.112, c.steel, "metal");
          g.cyl(0, -0.31, 0.12, 0.048, 0.13, 0.048, c.dark, "metal");
        },
      );
      p.box(0.08, 1.17, 0.14, 1.5, 0.11, 0.81, c.steel, "metal");
    } else {
      p.box(w * 0.32, 1.26, -0.08, 0.57, 0.41, 0.7, c.mint);
      p.roller(0.36, 1.38, -0.04, mill ? 0.46 : 0.14, 1.61, c.steel);
      p.moving(
        -0.47,
        1.38,
        -0.04,
        (g, a) => {
          g.rotation.x = a * 4;
        },
        (g) => {
          g.roller(0, 0, 0, mill ? 0.43 : 0.41, 0.28, c.dark);
          for (let i = 0; i < 3; i++) {
            const angle = (i * revolution) / 3;
            g.box(
              0.146,
              0.156 * Math.cos(angle),
              0.156 * Math.sin(angle),
              0.07,
              0.14,
              0.065,
              c.steel,
              "metal",
              angle,
            );
          }
        },
      );
      p.box(0.39, 1.12, 0.37, 0.56, 0.19, 0.26, c.mint);
      if (workshop) p.box(1.41, 0.88, -0.59, 0.71, 1.74, 0.12, c.red);
    }
  }
}

function services(p, [mode]) {
  if (mode === "cabinet") {
    const ozone = p.floor.template === 45;
    const width = ozone ? 2.61 : 1.79;
    p.envelope(width, 2.34, 1.58, { plate: [width * 0.31, 1.62, 0.814] });
    p.frame(width, 0.13, 1.49);
    p.cabinet(0, width - 0.09, 2.02, 1.42, ozone ? c.gray : c.cream);
    for (const side of [-1, 1]) {
      const x = side * width * 0.24;
      p.cover(x, 1.09, 0.734, width * 0.46, 1.73, ozone ? c.gray : c.cream);
      p.vent(x, 0.49, 0.787, width * 0.31, 5);
      p.window(x, side < 0 ? 1.61 : 1.31, 0.785, width * 0.28, 0.16);
      if (ozone)
        p.pipe(
          [
            [x, 2.05, -0.38],
            [x, 2.32, -0.38],
            [x, 2.32, -0.72],
          ],
          0.11,
        );
    }
    return;
  }
  if (mode === "busbar") {
    const width = 5.68;
    p.envelope(width, 3.48, 1.72, { plate: [2.46, 1.37, 0.86] });
    for (const x of [-2.53, 2.46]) {
      p.box(x, 1.69, -0.53, 0.143, 3.34, 0.145, c.dark, "metal");
      p.box(x, 0.08, -0.53, 0.35, 0.135, 0.35, c.dark);
    }
    p.box(0, 3.35, -0.48, width, 0.18, 0.24, c.gray, "metal");
    p.box(0, 3.23, -0.48, width, 0.07, 0.19, c.yellow);
    for (const x of [-1.86, -0.7, 0.49, 1.68]) {
      p.box(x, 3.16, -0.48, 0.29, 0.18, 0.31, c.dark);
      p.pipe(
        [
          [x, 3.11, -0.48],
          [x, 2.94, -0.48],
          [x, 1.88, 0.39],
        ],
        0.031,
        c.dark,
      );
      p.box(x, 1.84, 0.4, 0.15, 0.22, 0.15, c.cream);
      p.box(x, 1.82, 0.483, 0.073, 0.065, 0.026, c.dark);
    }
    p.box(2.46, 1.34, 0.06, 0.32, 0.41, 1.48, c.gray);
    return;
  }
  const drain = mode === "drain",
    mist = mode === "mist";
  const w = drain ? 4.5 : 5.72,
    h = drain ? 0.14 : 3.87,
    depth = drain ? 0.89 : 1.98;
  p.envelope(w, h, depth, {
    plate: [
      drain ? 1.7 : w / 2 - 0.42,
      drain ? 0.73 : 1.55,
      drain ? 0.5 : 1.04,
    ],
  });
  if (drain) {
    p.box(0, 0.052, 0, w, 0.096, 0.79, c.gray, "concrete");
    p.box(0, 0.103, 0, w - 0.16, 0.022, 0.56, c.dark);
    for (let i = 0; i < 27; i++)
      p.box(-2.08 + i * 0.16, 0.12, 0, 0.028, 0.03, 0.57, c.steel, "metal");
    p.box(1.69, 0.37, 0.35, 0.055, 0.68, 0.055, c.dark);
    return;
  }
  for (const x of [-2.57, 2.57]) {
    p.box(x, h / 2, -0.45, 0.14, h, 0.14, c.dark);
    p.box(x, 0.12, -0.45, 0.38, 0.2, 0.42, c.gray);
  }
  p.box(0, h - 0.13, -0.45, w - 0.34, 0.14, 0.15, c.dark);
  p.box(2.44, 1.49, 0.51, 0.41, 0.72, 0.93, c.mint);
  p.pipe(
    [
      [-2.53, 1.65, -0.59],
      [-2.53, 3.28, -0.59],
      [2.52, 3.28, -0.59],
      [2.52, 1.35, -0.59],
    ],
    mist ? 0.083 : 0.26,
  );
  for (const x of [-1.63, -0.54, 0.55, 1.69]) {
    p.pipe(
      [
        [x, 3.3, -0.59],
        [x, 3.3, 0.69],
        [x, mist ? 3.14 : 2.61, 0.69],
      ],
      mist ? 0.062 : 0.17,
    );
    p.cyl(
      x,
      mist ? 3.11 : 2.59,
      0.69,
      mist ? 0.11 : 0.25,
      0.048,
      mist ? 0.11 : 0.25,
      c.dark,
    );
  }
}

export const processForms = {
  vessel,
  tank,
  silo: [tank, "silo"],
  exchanger: [tank, "exchanger"],
  dosing: [tank, "dosing"],
  drum: [vessel, "drum"],
  winch: [vessel, "winch"],
  jigger: [vessel, "jigger"],
  extractor: [vessel, "extractor"],
  dryer: [vessel, "dryer"],
  labvessel: [vessel, "labvessel"],
  boiler: [utility, "boiler"],
  scrubber: [utility, "scrubber"],
  filter: [utility, "filter"],
  compressor: [utility, "compressor"],
  chiller: [utility, "chiller"],
  ro: [utility, "ro"],
  basin: [tank, "basin"],
  clarifier: [tank, "clarifier"],
  switchgear: [utility, "switchgear"],
  transformer: [utility, "transformer"],
  generator: [utility, "generator"],
  pump: [utility, "pump"],
  valves: [utility, "valves"],
  extruder: [range, "extruder"],
  quench: [range, "quench"],
  jets: [range, "jets"],
  tunnel: [range, "tunnel"],
  spectro: [lab, "spectro"],
  analyzer: [lab, "analyzer"],
  meter: [lab, "meter"],
  tensile: [lab, "tensile"],
  abrasion: [lab, "abrasion"],
  crockmeter: [lab, "crockmeter"],
  twisttest: [lab, "twisttest"],
  cutter: [lab, "cutter"],
  hood: [shop, "hood"],
  lathe: [shop, "lathe"],
  mill: [shop, "mill"],
  duct: [services, "duct"],
  mist: [services, "mist"],
  drain: [services, "drain"],
  busbar: [services, "busbar"],
  cabinet: [services, "cabinet"],
};
