import { bale, paint as c, revolution } from "./equipment-parts.js";

import { ringFrame } from "../core/machine-models/ring-frame.js";
import { buildModel } from "./machine-model.js";

function plucker(p) {
  p.envelope(7.1, 3.25, 2.72, {
    x: -0.9,
    z: -0.42,
    panel: [1.9, 0.96],
    plate: [1.9, 2.18, 1.01],
  });
  for (const z of [-1.57, -0.96]) {
    p.box(-1.11, 0.1, z, 6.85, 0.19, 0.19, c.dark, "metal");
    p.box(-1.11, 0.215, z, 6.85, 0.08, 0.087, c.steel, "metal");
  }
  for (let i = 0; i < 5; i++)
    bale(p, -3.77 + i * 1.09, 0.11, 0.02, 1.04, 0.98, 1.48, true);
  p.box(-1.6, 0.06, 0.15, 5.4, 0.1, 1.71, c.charcoal);
  p.cabinet(1.9, 1.06, 2.74, 1.86, c.mint);
  p.cover(1.9, 0.69, 0.945, 0.87, 1.13, c.green);
  p.vent(1.9, 2.44, 0.956, 0.58, 8);
  p.box(1.9, 2.86, 0, 1.03, 0.08, 1.86, c.cream);
  p.pipe(
    [
      [1.9, 2.9, -0.29],
      [1.9, 3.38, -0.29],
      [1.9, 3.58, -1.22],
      [-3.5, 3.58, -1.22],
    ],
    0.22,
  );
  p.beam([-4.49, 0.52, -1.54], [-4.49, 0.52, 0.69], 0.065, c.yellow);
  for (const z of [-1.54, 0.69])
    p.beam([-4.49, 0.07, z], [-4.49, 0.72, z], 0.081, c.yellow);
  p.moving(
    -1.65,
    0,
    -1.23,
    (g, a) => {
      g.position.x = -1.69 + 2.19 * Math.sin(a);
    },
    (m) => {
      m.box(0, 1.43, 0, 0.82, 2.6, 0.75, c.mint);
      m.cover(0, 1.17, 0.39, 0.63, 1.33, c.green);
      m.box(0, 0.41, 0, 0.96, 0.29, 1.0, c.dark);
      for (const x of [-0.33, 0.33]) m.barrel(x, 0.29, 0.4, 0.21, 0.11, c.dark);
      m.box(0, 1.64, 1.07, 0.66, 0.45, 1.97, c.green);
      m.box(0, 1.38, 1.19, 0.65, 0.15, 1.71, c.dark);
      m.box(0, 1.88, 1.11, 0.61, 0.09, 1.85, c.mint);
      for (let i = 0; i < 13; i++)
        m.box(0, 1.285, 0.47 + i * 0.12, 0.52, 0.08, 0.033, c.steel, "metal");
    },
  );
}

function baleStore(p) {
  const jute = p.floor.template === 7;
  p.envelope(5.2, 1.84, 2.65, { plate: [0, 1.2, 1.39] });
  for (const z of [-0.69, 0.64])
    for (let i = 0; i < 4; i++) {
      const x = -1.94 + i * 1.26;
      p.box(x, 0.075, z, 1.18, 0.14, 1.12, "#8a7459", "textile");
      bale(p, x, 0.15, z, 1.16, 0.75, 1.04, false);
      if (i !== 3)
        bale(
          p,
          x + (i % 2 ? 0.02 : -0.05),
          0.91,
          z,
          1.12,
          jute ? 0.8 : 0.68,
          1.05,
          false,
        );
      for (const dz of [-0.42, 0.42])
        p.box(x, 0.15, z + dz, 1.2, 0.055, 0.1, "#ac9475", "textile");
    }
}

function cleaner(p, [mode]) {
  const mixer = mode === "mixer",
    w = mixer ? 4.95 : 2.75,
    h = mixer ? 3.12 : 2.47;
  p.envelope(w, h, 1.67, { panel: [w / 2 - 0.39, 0.84] });
  p.frame(w, 0.22, 1.62);
  const count = mixer ? 5 : 2;
  for (let i = 0; i < count; i++) {
    const module = (w - 0.15) / count,
      x = -w / 2 + 0.075 + (i + 0.5) * module;
    p.box(
      x,
      h / 2 + 0.04,
      0,
      module - 0.025,
      h - 0.15,
      1.55,
      i % 2 ? c.mint : c.cream,
    );
    p.cover(x, 0.73, 0.791, module - 0.06, 0.93, c.green);
    if (mixer) {
      p.window(x, 2.25, 0.795, 0.14, 0.88, "#576e69");
      p.window(x, 0.74, 0.835, 0.12, 0.55);
    } else {
      p.window(x, 1.6, 0.795, 0.49, 0.32);
      p.vent(x, 2.03, 0.787, 0.56, 5);
    }
    p.pipe(
      [
        [x, h, -0.25],
        [x, h + 0.39, -0.25],
        [x, h + 0.5, -0.68],
      ],
      0.17,
    );
  }
  p.pipe(
    [
      [-w / 2 + 0.1, h + 0.5, -0.68],
      [w / 2 - 0.1, h + 0.5, -0.68],
    ],
    0.22,
  );
  if (!mixer)
    p.moving(
      -0.68,
      1.59,
      0.828,
      (g, a) => {
        g.rotation.z = a * 2;
      },
      (g) => {
        for (let i = 0; i < 6; i++) {
          const t = (i * revolution) / 6;
          g.beam(
            [0, 0, 0],
            [0.129 * Math.cos(t), 0.129 * Math.sin(t), 0],
            0.018,
            c.steel,
          );
        }
      },
    );
  else
    p.moving(
      -1.94,
      2.24,
      0.831,
      (g, a) => {
        g.position.y = 2.24 + 0.29 * Math.sin(a);
      },
      (g) => g.box(0, 0, 0, 0.1, 0.11, 0.018, c.cotton, "textile"),
    );
}

function card(p) {
  const bast = p.floor.template === 8,
    finisher = bast && /finisher/i.test(p.spec.title);
  const width = bast ? 4.72 : 5.3,
    tone = bast ? "#b1a58a" : c.mint;
  p.envelope(width, 2.48, 2.35, { panel: [0.92, 1.13] });
  p.frame(width, 0.25, 2.04);
  p.box(-0.44, 0.93, -0.12, width - 1.43, 1.43, 1.83, tone);
  p.box(-1.88, 2.01, -0.28, 1.05, 0.86, 1.5, c.cream);
  p.window(-1.88, 2.05, 0.489, 0.55, 0.31);
  p.box(
    -0.41,
    1.8,
    -0.15,
    1.91,
    0.65,
    1.89,
    tone,
    "enamel",
    0,
    0,
    finisher ? 0.13 : -0.13,
  );
  p.box(-0.42, 2.18, -0.53, 1.95, 0.12, 0.6, c.dark);
  p.pipe(
    [
      [-1.86, 2.42, -0.28],
      [-1.86, 3.26, -0.28],
      [-1.86, 3.53, -0.98],
    ],
    0.26,
  );
  for (const x of [-1.77, -0.55, 0.64])
    p.cover(x, 0.84, 0.817, 0.94, 1.02, tone);
  p.window(-0.48, 1.69, 0.827, 1.27, 0.24);
  p.box(1.59, 1.24, 0.22, 1.38, 0.17, 1.17, c.cream);
  p.box(1.16, 0.79, 0.28, 0.14, 0.78, 0.78, c.dark);
  p.sliverCan(1.9, 0.08, 0.56, bast ? 0.72 : 0.94, 0.95);
  p.beam([0.96, 1.38, -0.13], [1.91, 1.3, 0.55], 0.052, c.cotton, "textile");
  p.moving(
    1.9,
    1.12,
    0.56,
    (g, a) => {
      g.rotation.y = a;
    },
    (g) => {
      g.cyl(0, 0, 0, 0.57, 0.085, 0.57, c.steel);
      g.barrel(0.12, -0.062, 0.136, 0.054, 0.12, c.cotton, "textile");
    },
  );
}

function drawing(p, [mode]) {
  const lap = mode === "lap",
    comb = mode === "comber",
    coiler = mode === "coiler";
  const wide = comb ? 4.75 : coiler ? 1.95 : 3.84,
    h = comb ? 2 : 1.73;
  p.envelope(wide, h, 2.23, { panel: [wide / 2 - 0.32, 1.015] });
  p.frame(wide, 0, 1.66);
  p.box(0, 1.23, -0.185, wide - 0.14, 0.66, 1.5, c.mint);
  p.box(0, 1.61, -0.54, wide - 0.06, 0.13, 0.65, c.cream);
  p.window(0, 1.45, 0.581, wide * 0.68, 0.2);
  p.cabinet(wide / 2 - 0.4, 0.74, h, 1.87, c.mint);
  p.vent(wide / 2 - 0.39, 0.43, 0.952, 0.41);
  const count = coiler ? 1 : comb ? 6 : lap ? 3 : 4;
  for (let i = 0; i < count; i++) {
    const x = -wide / 2 + 0.43 + (i * (wide - 1.28)) / count;
    const z = comb ? 0.67 : i % 2 ? 0.65 : 0.41;
    if (comb || lap) {
      p.roller(x, 0.85, z, lap ? 0.59 : 0.43, 0.42, c.cotton, "textile");
      p.roller(x, 0.85, z, 0.11, 0.49, c.dark);
    } else p.sliverCan(x, 0.1, z, coiler ? 0.7 : 0.52, coiler ? 0.84 : 0.69);
    p.beam(
      [x, comb || lap ? 1.04 : 0.93, z],
      [x, 1.18, 0.47],
      0.027,
      c.cotton,
      "textile",
    );
  }
  p.moving(
    0,
    1.05,
    0.66,
    (g, a) => {
      if (comb) g.rotation.x = 0.41 * Math.sin(a * 2);
      else g.rotation.x = a;
    },
    (g) => {
      g.roller(0, 0, 0, 0.14, wide - 1.18, c.steel);
      for (let i = 0; i < 6; i++)
        g.box(
          0,
          0.073 * Math.cos(i),
          0.073 * Math.sin(i),
          wide - 1.22,
          0.022,
          0.017,
          c.dark,
        );
    },
  );
}

// The training station has room for one section only. The compact
// attachment is a different head and keeps its own tooling.
function spinningSection(p) {
  if (/compact/i.test(p.spec.title)) return spinning(p, ["compact"]);
  const [, h, d] = ringFrame.size;
  p.envelope(ringFrame.section.length, h, d, {
    panel: [-ringFrame.section.pitch / 2, d / 2],
    panelY: 1.35,
  });
  // The map measures this envelope without constructing a renderer.
  if (!Array.isArray(p.motion)) return;
  const model = buildModel(ringFrame, { x: 0, z: 0, along: "x" });
  // The station's distant LOD reads direct instanced children. Preserve
  // their individual pivots while letting the station own disposal.
  const groups = model.parts.map(({ holder }) => {
    const meshes = [...holder.children];
    for (const mesh of meshes) {
      mesh.userData.ownMaterial = true;
      p.parent.add(mesh);
    }
    return { holder, meshes };
  });
  p.motion.push((cycle) => {
    model.turn = cycle;
    for (const { holder, meshes } of groups)
      for (const mesh of meshes) {
        mesh.position.copy(holder.position);
        mesh.quaternion.copy(holder.quaternion);
      }
  });
}

function spinning(p, [mode]) {
  const ring = mode === "compact",
    flyer = mode === "flyer",
    winding = mode === "winder" || mode === "twister",
    rotor = mode === "rotor",
    jet = mode === "jetframe";
  const width = ring ? 6.5 : flyer ? 5.4 : 4.56,
    d = 1.87;
  const h = ring || flyer || winding ? 2.74 : 2.13;
  p.envelope(width, h, d, { panel: [width / 2 - 0.36, 0.96] });
  p.frame(width, 0.19, d);
  p.cabinet(width / 2 - 0.4, 0.78, h - 0.18, d, winding ? c.cream : c.mint);
  p.cabinet(-width / 2 + 0.29, 0.55, h - 0.35, d, c.cream);
  p.box(-0.055, ring ? 1.98 : 1.64, -0.26, width - 0.88, 0.22, 0.94, c.cream);
  p.box(-0.055, 0.68, 0.49, width - 0.87, 0.29, 0.68, c.dark);
  p.box(-0.055, 0.33, 0.19, width - 0.72, 0.14, 1.47, c.gray);
  p.vent(width / 2 - 0.4, 0.48, 0.956, 0.43, 7);
  const n = ring ? 23 : flyer ? 12 : winding ? 8 : 10;
  const gap = (width - 1.39) / n;
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + 0.57 + (i + 0.5) * gap;
    if (ring || flyer) {
      p.beam([x, 1.89, 0.32], [x, 1.16, 0.61], 0.012, c.cotton, "textile");
      p.roller(x, 1.82, 0.33, 0.112, gap * 0.72, c.dark);
      p.cone(x, 2.09, -0.19, gap * 0.71, flyer ? 0.32 : 0.44);
      p.moving(
        x,
        0.91,
        0.62,
        (g, a) => {
          g.rotation.y = a * (ring ? 9 : 4);
        },
        (g) => {
          g.cone(
            0,
            0,
            0,
            gap * 0.73,
            flyer ? 0.53 : 0.4,
            i % 4 ? c.cotton : c.canvas,
          );
          if (flyer)
            for (const sign of [-1, 1])
              g.pipe(
                [
                  [0, 0.7, 0],
                  [sign * gap * 0.36, 0.6, 0],
                  [sign * gap * 0.36, 0.11, 0],
                ],
                0.023,
              );
          else
            g.beam([0.045, 0.12, 0.022], [0.055, 0.35, 0.03], 0.013, c.canvas);
        },
      );
    } else if (winding) {
      p.cover(x, 1.0, 0.76, gap - 0.027, 1.04, i % 2 ? c.cream : c.gray);
      p.box(x + 0.04, 1.36, 0.801, 0.038, 0.12, 0.015, c.blue);
      p.cone(x, 0.39, 0.65, gap * 0.39, 0.24);
      p.moving(
        x,
        1.82,
        0.46,
        (g, a) => {
          g.rotation.x = -a * 4;
        },
        (g) => {
          g.roller(0, 0, 0, 0.39, gap * 0.76, c.cotton, "textile");
          g.roller(0, 0, 0, 0.102, gap * 0.93, c.steel);
          g.box(0, 0.191, 0.005, gap * 0.76, 0.018, 0.026, c.canvas);
        },
      );
    } else {
      p.cover(x, 1.17, 0.62, gap - 0.025, 0.72, rotor ? c.gray : c.cream);
      p.sliverCan(x, 0.09, 0.53, gap * 0.91, 0.52);
      if (rotor) p.barrel(x, 1.3, 0.675, 0.19, 0.09, c.dark);
      if (jet)
        p.beam([x, 0.63, 0.54], [x, 1.5, 0.69], 0.034, c.cotton, "textile");
      p.moving(
        x,
        1.65,
        0.52,
        (g, a) => {
          g.rotation.x = a * 3;
        },
        (g) => {
          g.roller(0, 0, 0, 0.28, gap * 0.64, c.cotton, "textile");
          g.box(0, 0.136, 0.008, gap * 0.64, 0.012, 0.022, c.canvas);
        },
      );
    }
  }
}

function circular(p) {
  const fleece = /fleece/i.test(p.spec.title),
    double = p.floor.template === 13,
    jacquard = /jacquard/i.test(p.spec.title);
  const r = jacquard ? 1.45 : double ? 1.27 : 1.38;
  p.envelope(2 * r + 0.51, 3.7, 2 * r + 0.45, { panel: [1.21, 1.43] });
  p.cyl(0, 0.2, 0, 2 * r + 0.2, 0.25, 2 * r + 0.2, c.blue);
  for (let i = 0; i < 4; i++) {
    const theta = ((i + 0.5) * revolution) / 4,
      x = r * Math.cos(theta),
      z = r * Math.sin(theta);
    p.box(x, 0.78, z, 0.23, 1.45, 0.28, c.blue);
    p.beam([x, 1.7, z], [x * 1.08, 3.08, z * 1.08], 0.095, c.steel);
    p.beam([x, 0.3, z], [x * 0.82, 0.3, z * 0.82], 0.085, c.dark);
  }
  p.ring(0, 1.55, 0, r, 0.145, c.dark);
  p.ring(0, 3.09, 0, r * 1.11, 0.105, c.steel);
  p.ring(0, 2.63, 0, r * 1.13, 0.12, c.blue);
  p.ring(0, 0.76, 0, r * 0.98, 0.055, c.dark);
  for (let i = 0; i < 22; i++) {
    const a = (i * revolution) / 22,
      x = Math.cos(a),
      z = Math.sin(a);
    p.cone(
      x * r * 1.1,
      2.67,
      z * r * 1.1,
      0.235,
      0.37,
      fleece && i % 3 === 0 ? c.canvas : c.cotton,
    );
    p.box(x * r * 1.12, 2.53, z * r * 1.12, 0.21, 0.115, 0.18, c.dark);
    p.pipe(
      [
        [x * r * 1.1, 3.11, z * r * 1.1],
        [x * r * 1.04, 2.45, z * r * 1.04],
        [x * r * 0.81, 1.77, z * r * 0.81],
      ],
      0.012,
      c.cotton,
    );
  }
  p.moving(
    0,
    1.58,
    0,
    (g, a) => {
      g.rotation.y = a;
    },
    (g) => {
      g.cyl(0, 0, 0, r * 1.56, 0.17, r * 1.56, c.steel, "metal");
      if (double) g.cyl(0, 0.19, 0, r * 1.37, 0.11, r * 1.37, c.dark, "metal");
      for (let i = 0; i < 40; i++) {
        const a = (i * revolution) / 40,
          x = r * 0.78 * Math.cos(a),
          z = r * 0.78 * Math.sin(a);
        g.beam([x, -0.068, z], [x, 0.105, z], 0.025, i % 5 ? c.steel : c.dark);
      }
    },
  );
  p.moving(
    0,
    0.58,
    0,
    (g, a) => {
      g.rotation.x = -a;
    },
    (g) => {
      g.roller(0, 0, 0, 0.58, 1.34, fleece ? c.canvas : c.lightBlue, "textile");
      g.roller(0, 0, 0, 0.13, 1.55, c.steel);
      g.box(0, 0.28, 0, 1.36, 0.023, 0.03, c.cotton, "textile");
    },
  );
  p.box(
    0,
    1.08,
    -0.12,
    1.39,
    0.69,
    0.074,
    fleece ? c.canvas : c.lightBlue,
    "textile",
  );
}

function flat(p, [mode]) {
  const warp = mode === "warpknit",
    rail = mode === "rail",
    overhead = mode === "overhead";
  const width = rail || overhead ? 5.4 : 4.8,
    h = rail || overhead ? 2.82 : 2;
  p.envelope(width, h, rail || overhead ? 1.4 : 1.74);
  if (rail || overhead) {
    for (const x of [-2.45, 2.45])
      p.box(x, h / 2, -0.33, 0.18, h, 0.23, c.dark);
    p.beam([-2.51, h, -0.33], [2.51, h, -0.33], 0.13, c.steel);
    p.beam([-2.51, h - 0.21, -0.33], [2.51, h - 0.21, -0.33], 0.06, c.dark);
    p.moving(
      0,
      h - 0.29,
      -0.33,
      (g, a) => {
        g.position.x = 2 * Math.sin(a);
      },
      (g) => {
        g.box(0, 0, 0, 0.5, 0.28, 0.44, c.mint);
        if (overhead) {
          for (const side of [-1, 1])
            g.pipe(
              [
                [side * 0.14, -0.08, 0],
                [side * 0.56, -0.29, 0.33],
                [side * 0.56, -0.99, 0.33],
              ],
              0.08,
            );
        } else {
          for (const x of [-0.13, 0.13]) g.cone(x, -0.56, 0, 0.2, 0.38);
        }
      },
    );
    return;
  }
  p.frame(width, 0.22, 1.7);
  for (const x of [-2.13, 2.13]) p.cabinet(x, 0.45, 1.87, 1.62, c.mint);
  p.box(0, 0.97, 0, 4.17, 0.94, 1.4, warp ? c.cream : c.blue);
  p.box(0, 1.54, -0.46, 4.08, 0.17, 0.33, c.dark);
  p.box(0, 1.4, 0.19, 4.15, 0.26, 0.41, c.steel, "metal", -0.37);
  p.box(0, 1.4, -0.13, 4.15, 0.26, 0.41, c.steel, "metal", 0.37);
  for (let i = 0; i < 37; i++)
    p.beam(
      [-1.91 + i * 0.107, 1.46, -0.198],
      [-1.91 + i * 0.107, 1.38, 0.1],
      0.013,
      i % 4 ? c.steel : c.dark,
    );
  p.cloth(0, 0.72, 0.72, 3.7, 0.25, c.denim);
  if (warp) {
    p.roller(0, 2, -0.63, 0.53, 3.83, c.cotton, "textile");
    p.moving(
      0,
      1.55,
      0,
      (g, a) => {
        g.rotation.x = 0.43 * Math.sin(a * 2);
      },
      (g) => {
        g.roller(0, 0, 0, 0.095, 3.95, c.dark);
        for (let i = 0; i < 29; i++)
          g.beam(
            [-1.8 + i * 0.129, 0, 0],
            [-1.8 + i * 0.129, -0.21, 0.13],
            0.018,
            c.steel,
          );
      },
    );
  } else {
    p.window(0, 1.83, 0.42, 3.76, 0.15);
    p.moving(
      0,
      1.55,
      0,
      (g, a) => {
        g.position.x = 1.55 * Math.sin(a);
      },
      (g) => {
        g.box(0, 0.09, 0, 0.71, 0.22, 0.74, c.cream);
        g.box(0, 0.23, -0.17, 0.49, 0.09, 0.39, c.blue);
      },
    );
  }
}

function loom(p, [mode]) {
  const warper = mode === "warper",
    hoist = mode === "hoist",
    jacquard = mode === "jacquard";
  const w = warper ? 4.78 : 4.32,
    h = jacquard || hoist ? 3.58 : 2.05;
  p.envelope(w, h, warper ? 2.7 : 2.42, {
    z: warper ? -0.14 : 0,
    panel: [w / 2 - 0.35, 1.18],
  });
  for (const x of [-w / 2 + 0.18, w / 2 - 0.18]) {
    p.box(x, h / 2, -0.54, 0.28, h, 0.44, c.blue);
    p.box(x, 0.13, 0.09, 0.39, 0.22, 2.24, c.dark);
  }
  p.box(0, h - 0.06, -0.54, w, 0.2, 0.37, c.cream);
  if (hoist) {
    p.moving(
      0,
      1.4,
      -0.36,
      (g, a) => {
        g.position.y = 1.4 + 0.3 * Math.sin(a);
      },
      (g) => {
        for (const x of [-1.52, 1.52])
          g.beam([x, 0, 0], [x, 1.18, 0], 0.029, c.steel);
        g.roller(0, 0, 0, 0.69, 3.08, c.cotton, "textile");
        g.roller(0, 0, 0, 0.12, 3.61, c.dark);
      },
    );
    return;
  }
  for (const x of [-w / 2 + 0.39, w / 2 - 0.39])
    p.box(x, 0.99, 0.35, 0.72, 1.48, 1.65, c.mint);
  p.roller(0, 1.48, -0.72, warper ? 0.85 : 0.56, w - 0.71, c.cotton, "textile");
  p.roller(0, 1.11, 0.83, 0.33, w - 0.58, c.steel);
  p.roller(0, 1.08, 0.87, 0.26, w - 0.72, c.denim, "textile");
  p.box(
    0,
    1.19,
    0.5,
    w - 0.73,
    0.03,
    0.67,
    warper ? c.cotton : c.lightBlue,
    "textile",
    -0.13,
  );
  for (let i = 0; i < 28; i++) {
    const x = -w * 0.4 + (i * w * 0.8) / 27;
    p.beam(
      [x, 1.52, -0.63],
      [x, 1.22, 0.44],
      0.015,
      i % 4 ? c.cotton : c.canvas,
      "textile",
    );
    if (jacquard) p.beam([x, 2.97, -0.38], [x, 1.44, -0.01], 0.02, c.steel);
  }
  if (warper) {
    p.moving(
      0,
      1.52,
      -0.73,
      (g, a) => {
        g.rotation.x = a;
      },
      (g) => {
        for (const x of [-(w - 0.82) / 2, (w - 0.82) / 2]) {
          g.roller(x, 0, 0, 0.98, 0.11, c.dark);
          g.box(x - 0.068, 0.32, 0.04, 0.02, 0.23, 0.08, c.yellow);
        }
      },
    );
  } else {
    p.moving(
      0,
      1.37,
      0.27,
      (g, a) => {
        g.position.z = 0.27 + 0.16 * Math.sin(a * 2);
      },
      (g) => {
        g.box(0, 0.12, 0, w - 0.65, 0.08, 0.084, c.dark);
        for (let i = 0; i < 36; i++)
          g.beam(
            [-w * 0.41 + (i * w * 0.82) / 35, -0.14, 0],
            [-w * 0.41 + (i * w * 0.82) / 35, 0.13, 0],
            0.018,
            c.steel,
          );
      },
    );
    if (/rapier|projectile/i.test(p.spec.title))
      p.moving(
        0,
        1.18,
        0.31,
        (g, a) => {
          g.position.x = 1.02 * Math.sin(a * 2 + 0.4);
        },
        (g) => {
          g.beam([-0.84, 0, 0], [0.68, 0, 0], 0.035, c.dark);
          g.box(0.69, 0, 0, 0.13, 0.07, 0.072, c.steel);
        },
      );
    else
      for (const x of [-1.6, -0.8, 0, 0.8, 1.6])
        p.pipe(
          [
            [x, 1.06, 0.16],
            [x, 1.15, 0.16],
            [x + 0.07, 1.22, 0.16],
          ],
          0.028,
        );
  }
}

function creel(p, [mode]) {
  const feeder = mode === "feeder",
    levels = feeder ? 2 : 4;
  const w = feeder ? 2.1 : 4.1,
    h = feeder ? 2.1 : 2.55;
  p.envelope(w, h, 1.48);
  for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1])
    for (const z of [-0.58, 0.58]) p.box(x, h / 2, z, 0.08, h, 0.08, c.dark);
  for (let tier = 0; tier < levels; tier++) {
    const y = 0.27 + tier * 0.58;
    p.beam([-w / 2, y, 0.38], [w / 2, y, 0.38], 0.08, c.steel);
    for (let i = 0; i < (feeder ? 5 : 10); i++) {
      const x = -w / 2 + 0.21 + i * 0.39;
      p.cone(
        x,
        y + 0.05,
        0.41,
        0.29,
        feeder ? 0.24 : 0.36,
        i % 7 ? c.cotton : c.canvas,
      );
      p.beam(
        [x, y + 0.44, 0.42],
        [x, y + 0.49, 0.69],
        0.016,
        c.cotton,
        "textile",
      );
      p.cyl(x, y + 0.49, 0.68, 0.07, 0.055, 0.07, feeder ? c.dark : c.steel);
    }
  }
  if (feeder)
    p.moving(
      0,
      1.66,
      0.48,
      (g, a) => {
        g.rotation.x = a * 3;
      },
      (g) => {
        g.roller(0, 0, 0, 0.17, 1.71, c.dark);
        g.box(0, 0.085, 0, 1.68, 0.022, 0.022, c.yellow);
      },
    );
}

export const fibreForms = {
  plucker,
  bales: baleStore,
  mixer: [cleaner, "mixer"],
  cleaner,
  card,
  coiler: [drawing, "coiler"],
  draw: drawing,
  lap: [drawing, "lap"],
  comber: [drawing, "comber"],
  flyer: [spinning, "flyer"],
  spindles: spinningSection,
  rotor: [spinning, "rotor"],
  jetframe: [spinning, "jetframe"],
  winder: [spinning, "winder"],
  twister: [spinning, "twister"],
  circular,
  flat,
  warpknit: [flat, "warpknit"],
  rail: [flat, "rail"],
  overhead: [flat, "overhead"],
  loom,
  warper: [loom, "warper"],
  hoist: [loom, "hoist"],
  jacquard: [loom, "jacquard"],
  creel,
  feeder: [creel, "feeder"],
};
