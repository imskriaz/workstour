import { paint as c } from "./equipment-parts.js";

const profiles = {
  air: [2.4, "#789a8f", "#e1ddc2"],
  rapier: [2.65, "#607f98", "#a3b5ae"],
  projectile: [3.14, "#727e91", "#657989"],
  shuttle: [2.08, "#536f61", "#cdbea1"],
  water: [1.82, "#4b8b95", "#c5ced2"],
  jacquard: [2.34, "#647f86", "#738b91", "jacquard"],
  dobby: [2.4, "#487c7a", "#8caeac", "dobby"],
  sacking: [1.95, "#647663", "#9d7549"],
  hessian: [1.5, "#7e866d", "#b59a67"],
  backing: [3.28, "#667667", "#b09f6b"],
  preform: [1.65, "#647387", "#565757", "binder"],
};
const pickY = 1.22;
const pickZ = 0.15;
const fellZ = 0.53;
const pickPitch = 0.044;
const tau = Math.PI * 2;
const phase = (cycle) => cycle % 1;
const ramp = (value, from, to) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));
const ease = (t) => t * t * (3 - 2 * t);
const between = (cycle, from, to) => ramp(phase(cycle), from, to);
const shed = (cycle) =>
  ease(between(cycle, 0.03, 0.19)) - ease(between(cycle, 0.7, 0.88));
const takeUp = (cycle) => ease(between(cycle, 0.9, 0.99));
function sley(cycle) {
  const t = phase(cycle);
  return (
    (t < 0.13 ? 1 : ease(ramp(t, 0.72, 0.9))) -
    ease(ramp(t < 0.13 ? t + 1 : t, 0.94, 1.13))
  );
}
const sleyTravel = (cycle) => (fellZ - pickZ) * sley(cycle);
const lift = (cycle, row) => ((Math.floor(cycle) + row) % 2 ? -1 : 1);
const yarn = (p, start, end, tint, width = 0.012) =>
  p.beam(start, end, width, tint, "textile", "box");

function roll(p, x, y, z, d, w, tone, flanges = false) {
  p.roller(x, y, z, d, w, tone, "textile");
  p.roller(x, y, z, 0.11, w + 0.22, c.dark);
  for (const s of [-1, 1])
    if (flanges) p.roller(x + (s * w) / 2, y, z, d + 0.16, 0.063, c.steel);
  p.moving(
    x,
    y,
    z,
    (g, _a, cycle) => {
      g.rotation.x =
        ((Math.floor(cycle) + takeUp(cycle)) * pickPitch) / (d / 2);
    },
    (m) => {
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        m.box(
          0,
          (Math.cos(a) * d) / 2,
          (Math.sin(a) * d) / 2,
          w * 0.985,
          0.015,
          0.026,
          tone,
          "textile",
          a,
        );
      }
      if (flanges)
        for (const s of [-1, 1])
          m.box(s * (w / 2 + 0.033), d * 0.29, 0, 0.013, 0.16, 0.039, c.yellow);
    },
  );
}

function consoleMount(p, x, y, z, tint, modern = true) {
  p.box(x, (y + 0.72) / 2, z - 0.12, 0.15, y - 0.53, 0.14, c.dark, "metal");
  p.box(x, y + 0.12, z - 0.047, 0.69, 0.6, 0.14, tint);
  if (modern) p.window(x, y + 0.25, z + 0.023, 0.39, 0.12, "#394d4c");
  p.box(x, y + 0.012, z + 0.021, 0.63, 0.12, 0.034, c.charcoal);
}

function weftCreel(p, h, yarnTone, rapier) {
  const x = -h - 0.76;
  const count = rapier ? 3 : 2;
  p.box(x, 0.09, -0.16, 0.63, 0.14, 1.12, c.charcoal);
  p.box(x, 0.81, -0.51, 0.083, 1.48, 0.09, c.steel, "metal");
  p.box(x, 0.51, -0.14, 0.62, 0.076, 0.87, c.dark);
  p.box(x, 1.38, -0.06, 0.6, 0.061, 0.24, c.dark);
  for (let n = 0; n < count; n++) {
    const i = n - (count - 1) / 2;
    const x1 = x + i * 0.22;
    const yarnColor = n === 0 ? yarnTone : n === 1 ? c.cotton : "#777c66";
    p.cone(x1, 0.55, -0.1, 0.19, 0.36, yarnColor);
    p.barrel(x1, 1.23, -0.16, 0.16, 0.27, c.dark);
    p.barrel(x1, 1.23, 0.012, 0.13, 0.15, yarnColor, "textile");
    p.barrel(x1, 1.23, 0.106, 0.06, 0.033, c.steel);
    yarn(p, [x1, 0.93, -0.1], [x1, 1.22, 0.1], yarnColor, 0.01);
    yarn(p, [x1, 1.22, 0.1], [-h - 0.15, pickY, pickZ], yarnColor, 0.012);
    p.moving(
      x1,
      1.23,
      0.083,
      (g, a) => {
        g.rotation.z = -a * (rapier ? 1.5 : 2);
      },
      (m) => m.box(0.055, 0, 0, 0.085, 0.018, 0.026, c.steel, "metal"),
    );
  }
}

function wovenCloth(p, h, fabric, preform) {
  p.box(
    0,
    1.12,
    0.737,
    h * 2,
    preform ? 0.095 : 0.025,
    0.48,
    fabric,
    "textile",
    0.44,
  );
  p.box(
    0,
    0.92,
    0.987,
    h * 2,
    preform ? 0.095 : 0.024,
    0.39,
    fabric,
    "textile",
    1.19,
  );
  p.roller(0, 1.015, 0.947, 0.117, h * 2 + 0.16, c.steel);
  roll(p, 0, 0.56, 0.92, preform ? 0.38 : 0.51, h * 2, fabric);
  for (const side of [-1, 1]) {
    const x = side * h;
    p.box(x, 1.22, fellZ, 0.18, 0.063, 0.23, c.dark, "metal");
    yarn(p, [x * 0.97, 1.235, fellZ], [x * 0.97, 1.023, 0.95], c.canvas, 0.016);
  }
  p.moving(
    0,
    0,
    0,
    (g, _a, cycle) => {
      const step = takeUp(cycle) * pickPitch;
      g.position.set(0, -step * 0.47, step);
    },
    (m) => {
      for (let i = 0; i < 9; i++)
        m.box(
          0,
          1.231 - i * pickPitch * 0.47,
          fellZ + i * pickPitch,
          h * 1.99,
          0.01,
          0.013,
          fabric,
          "textile",
          0.44,
        );
    },
  );
}

function reedAndWarp(p, h, shade, dyedWarp, route) {
  const frameCount = shade === "dobby" ? 6 : 2;
  const rows = shade === "binder" ? 4 : shade === "jacquard" ? 8 : frameCount;
  const backZ = -1.11;
  const backY = 1.48;
  roll(
    p,
    0,
    0.76,
    -1.22,
    shade === "binder" ? 0.81 : 0.84,
    h * 2 + 0.1,
    dyedWarp,
    true,
  );
  p.roller(0, backY - 0.053, backZ, 0.116, h * 2 + 0.31, c.steel);
  p.roller(0, 1.39, -0.77, 0.082, h * 2 + 0.32, c.dark);
  for (let i = 0; i < 5; i++)
    p.box(
      0,
      1.425,
      -0.79 + i * 0.036,
      h * 2 + 0.14,
      0.014,
      0.014,
      c.steel,
      "metal",
    );
  for (const s of [-1, 1]) {
    p.box(s * (h + 0.16), 0.81, -1.22, 0.22, 1.41, 0.26, c.dark);
    p.roller(s * (h + 0.18), 0.76, -1.22, 0.31, 0.19, c.steel);
    p.box(s * (h + 0.12), 0.65, -0.28, 0.11, 0.97, 0.14, c.steel, "metal");
  }

  for (let row = 0; row < rows; row++) {
    const heddleZ = -0.34 - row * (shade ? 0.056 : 0.145);
    const count = shade === "jacquard" ? 56 : 48;
    const height = (cycle) => {
      if (shade === "dobby") {
        const pick = Math.floor(cycle) % 6;
        const raised = (row + pick) % 6 < 2;
        return pickY + (raised ? 0.27 : -0.105) * shed(cycle);
      }
      if (shade === "binder" && row === rows - 1)
        return pickY + 0.29 * lift(cycle, 0) * shed(cycle);
      if (shade === "binder") return pickY + (row - 1) * 0.127;
      return (
        pickY +
        0.246 *
          lift(cycle, row + (shade ? Math.floor(cycle / 3) : 0)) *
          shed(cycle)
      );
    };
    const eachEnd = (action) => {
      for (let i = row; i < count; i += rows)
        action(h * ((2 * i) / (count - 1) - 1), i);
    };
    p.moving(
      0,
      pickY,
      heddleZ,
      (g, _a, cycle) => {
        g.position.y = height(cycle);
      },
      (m) => {
        if (shade !== "jacquard" && (shade !== "binder" || row < rows - 1)) {
          m.box(0, 0.31, 0, h * 2 + 0.21, 0.039, 0.041, c.dark);
          m.box(0, -0.25, 0, h * 2 + 0.21, 0.032, 0.041, c.steel, "metal");
        }
        eachEnd((x) => {
          m.box(x, 0.037, 0, 0.015, 0.53, 0.017, c.steel, "metal");
          m.box(x, 0, 0.005, 0.026, 0.024, 0.015, c.steel, "metal");
        });
      },
    );
    if (shade === "jacquard") {
      p.moving(
        0,
        2.69,
        heddleZ,
        (g, _a, cycle) => {
          g.scale.y = 2.69 - height(cycle) - 0.23;
        },
        (m) => eachEnd((x) => yarn(m, [x, 0, 0], [x, -1, 0], "#d4c49d", 0.017)),
      );
    }
    for (const [endY, endZ] of [
      [backY, backZ],
      [pickY, fellZ],
    ]) {
      p.moving(
        0,
        endY,
        endZ,
        (g, _a, cycle) => {
          const dy = height(cycle) - endY;
          const dz = heddleZ - endZ;
          g.rotation.x = Math.atan2(dz, dy);
          g.scale.y = Math.hypot(dy, dz);
        },
        (m) =>
          eachEnd((x, i) => {
            const tint =
              shade === "binder" && row === rows - 1
                ? "#c29159"
                : i % 7
                  ? dyedWarp
                  : c.canvas;
            yarn(
              m,
              [x, 0, 0],
              [x, 1, 0],
              tint,
              shade === "binder" ? 0.018 : 0.012,
            );
          }),
      );
    }
  }

  p.moving(
    0,
    pickY,
    pickZ,
    (g, _a, cycle) => {
      g.position.z = pickZ + sleyTravel(cycle);
    },
    (m) => {
      m.box(0, -0.16, 0, h * 2 + 0.32, 0.073, 0.104, c.dark, "metal");
      m.box(0, 0.188, -0.027, h * 2 + 0.21, 0.036, 0.052, c.steel, "metal");
      for (let i = 0; i < 50; i++) {
        const x = h * ((2 * i) / 49 - 1);
        m.beam(
          [x, -0.145, -0.021],
          [x, 0.18, -0.021],
          0.011,
          c.steel,
          "metal",
          "box",
        );
        if (route === "projectile" && i % 2 === 0) {
          m.box(x, -0.081, 0.035, 0.022, 0.135, 0.018, c.steel, "metal");
          m.box(x, -0.017, 0.053, 0.022, 0.016, 0.052, c.steel, "metal");
        }
        if (route === "air" && i % 4 === 0) {
          m.beam(
            [x, -0.142, 0.102],
            [x + 0.045, -0.019, 0.035],
            0.027,
            "#bba269",
          );
          m.barrel(x + 0.039, -0.013, 0.024, 0.035, 0.044, c.steel);
        }
      }
      if (route === "shuttle")
        m.box(0, -0.074, 0.079, h * 2 + 0.96, 0.063, 0.17, "#9f7d57");
    },
  );
}

function laidPick(p, h, tint, progress, alternating = false, levels = [0]) {
  p.moving(
    0,
    pickY - 0.004,
    pickZ + 0.035,
    (g, _a, cycle) => {
      // The yarn advances to the cloth fell with the reed after insertion.
      const travel = progress(cycle);
      const direction = alternating ? lift(cycle, 0) : 1;
      g.position.x = -direction * h;
      const beat = ease(between(cycle, 0.72, 0.9));
      const advance = takeUp(cycle) * pickPitch;
      g.position.y =
        pickY -
        0.004 +
        levels[Math.floor(cycle) % levels.length] * (1 - beat) -
        advance * 0.47;
      g.position.z = pickZ + 0.035 + (fellZ - pickZ - 0.035) * beat + advance;
      g.scale.x = Math.max(0.001, 2 * h * travel);
      g.rotation.y = direction > 0 ? 0 : Math.PI;
    },
    (m) => m.box(0.5, 0, 0, 1, 0.022, 0.021, tint, "textile"),
  );
}

function fluidInsertion(p, h, fabric, water) {
  const advance = (cycle) => between(cycle, 0.17, water ? 0.54 : 0.61);
  p.box(-h - 0.15, 1.155, pickZ, 0.24, 0.14, 0.23, water ? c.blue : c.green);
  p.roller(-h - 0.13, pickY + 0.014, pickZ, 0.062, 0.22, "#b9a272");
  p.box(h + 0.07, 1.211, pickZ, 0.1, 0.095, 0.13, c.charcoal);
  p.barrel(h + 0.09, 1.245, pickZ + 0.088, 0.041, 0.04, "#739b72");
  if (water) {
    p.box(0, 0.2, -0.03, 2 * h + 0.62, 0.13, 1.45, c.steel, "metal");
    p.box(0, 0.27, -0.03, 2 * h + 0.48, 0.036, 1.31, "#567a82");
    p.box(0, 0.25, -0.734, 2 * h + 0.62, 0.12, 0.055, c.steel, "metal");
    p.box(-h - 0.33, 0.57, -0.47, 0.31, 0.42, 0.48, c.blue);
    p.pipe(
      [
        [-h - 0.33, 0.64, -0.62],
        [-h - 0.33, 1.04, -0.62],
        [-h - 0.2, 1.16, pickZ],
      ],
      0.066,
      "#658f9d",
    );
    p.pipe(
      [
        [h + 0.35, 0.22, 0.45],
        [h + 0.35, 0.15, 0.75],
        [h + 0.43, 0.15, 1.03],
      ],
      0.086,
      "#628480",
    );
    p.box(h + 0.11, 1.13, pickZ, 0.21, 0.053, 0.22, "#426a7e");
    p.moving(
      0,
      pickY - 0.026,
      pickZ + 0.045,
      (g, _a, cycle) => {
        const f = advance(cycle);
        g.position.x = -h + h * 2 * f;
        const pulse = phase(cycle) > 0.17 && phase(cycle) < 0.55;
        g.scale.setScalar(pulse ? 1 : 0.0001);
      },
      (m) => {
        for (let i = 0; i < 6; i++)
          m.add(
            "sphere",
            -i * 0.035,
            i % 2 ? -0.018 : 0,
            (i % 3) * 0.011,
            0.045 - 0.004 * i,
            0.023,
            0.026,
            "#92b9c9",
            "water",
          );
      },
    );
  } else {
    p.roller(0, 0.369, 0.43, 0.22, h * 2 + 0.15, "#688f94");
    p.roller(0, 0.263, 0.095, 0.15, h * 2 + 0.04, "#87a5a2");
    p.pipe(
      [
        [-h - 0.37, 0.23, 0.43],
        [-h - 0.32, 0.59, 0.43],
        [-h - 0.29, 1.13, pickZ],
      ],
      0.063,
      "#657e8d",
    );
    p.barrel(-h - 0.27, 0.69, 0.47, 0.103, 0.04, c.cream);
    for (let i = 0; i < 10; i++) {
      const x = h * ((2 * i) / 9 - 1);
      p.box(x, 0.64, 0.49, 0.13, 0.13, 0.11, c.dark);
      p.pipe(
        [
          [x, 0.41, 0.43],
          [x, 0.72, 0.49],
          [x + 0.022, 1.035, 0.29],
        ],
        0.022,
        "#7c9da7",
      );
    }
  }
  laidPick(p, h, fabric, advance);
}

function rapierInsertion(p, h, fabric, preform) {
  const meet = (cycle) =>
    ease(between(cycle, 0.14, 0.404)) - ease(between(cycle, 0.425, 0.708));
  const layers = preform ? [-0.127, 0, 0.127] : [0];
  for (const s of [-1, 1]) {
    const x = s * (h + 0.4);
    p.box(x, 0.97, -0.21, 0.64, 0.53, 0.65, c.charcoal);
    p.roller(x + s * 0.055, 0.99, -0.18, 0.61, 0.21, c.steel);
    p.roller(x + s * 0.168, 0.985, -0.18, 0.41, 0.043, "#526976");
    p.box(x, 1.22, 0.15, 0.62, 0.096, 0.21, c.dark);
    p.box(x, 1.3, -0.14, 0.65, 0.09, 0.61, preform ? "#8595a0" : "#4e718b");
    for (const y of layers) {
      p.moving(
        s * (h + 0.12),
        pickY + y,
        pickZ + 0.038,
        (g, _a, cycle) => {
          const active = layers[Math.floor(cycle) % layers.length] === y;
          g.scale.x = Math.max(
            0.001,
            active ? meet(cycle) * (h + 0.089) : 0.008,
          );
          g.rotation.y = s > 0 ? 0 : Math.PI;
        },
        (m) => m.box(-0.5, 0, 0, 1, 0.026, 0.069, "#3d4543", "metal"),
      );
      p.moving(
        s * (h + 0.12),
        pickY + y,
        pickZ + 0.038,
        (g, _a, cycle) => {
          const active = layers[Math.floor(cycle) % layers.length] === y;
          g.position.x =
            s * (h + 0.12 - (active ? meet(cycle) * (h + 0.089) : 0));
          g.rotation.y = s > 0 ? 0 : Math.PI;
        },
        (m) => {
          m.box(0.04, 0, 0, 0.116, 0.052, 0.073, c.steel, "metal");
          m.box(-0.032, 0.013, 0.011, 0.072, 0.023, 0.034, "#a58b61", "metal");
          m.box(-0.045, -0.014, 0.011, 0.054, 0.015, 0.032, c.dark, "metal");
        },
      );
    }
  }
  laidPick(
    p,
    h,
    fabric,
    (cycle) =>
      0.5 * ease(between(cycle, 0.14, 0.404)) +
      0.5 * ease(between(cycle, 0.425, 0.708)),
    false,
    layers,
  );
}

function projectileInsertion(p, h, tone) {
  const advance = (cycle) => between(cycle, 0.22, 0.6);
  for (const s of [-1, 1]) {
    const x = s * (h + 0.31);
    p.box(x, 1.11, pickZ, 0.54, 0.43, 0.53, "#555c63");
    p.box(x, 1.31, pickZ, 0.54, 0.083, 0.47, "#939b97");
    p.box(x, 1.16, pickZ + 0.272, 0.41, 0.148, 0.025, c.charcoal);
  }
  p.roller(-h - 0.33, 0.88, -0.045, 0.12, 0.49, c.steel);
  p.box(0, 0.367, 0.58, h * 2 + 0.67, 0.119, 0.22, c.charcoal);
  p.box(0, 0.42, 0.58, h * 2 + 0.42, 0.029, 0.12, c.steel, "metal");
  p.moving(
    -h - 0.18,
    pickY,
    pickZ + 0.04,
    (g, _a, cycle) => {
      const t = phase(cycle);
      const drop = ease(ramp(t, 0.62, 0.78));
      g.position.set(
        -h - 0.18 + (h * 2 + 0.36) * advance(cycle),
        pickY - 0.765 * drop,
        pickZ + 0.04 + 0.39 * drop,
      );
      g.scale.setScalar(t < 0.78 ? 1 : 0.0001);
    },
    (m) => {
      m.box(0, 0, 0, 0.162, 0.052, 0.069, c.steel, "metal");
      m.box(-0.064, 0.013, 0, 0.068, 0.025, 0.052, c.charcoal);
    },
  );
  for (let carrier = 0; carrier < 6; carrier++) {
    p.moving(
      0,
      0.455,
      0.58,
      (g, _a, cycle) => {
        const indexed = ease(between(cycle, 0.78, 0.97));
        const distance = phase((Math.floor(cycle) + carrier + indexed) / 6);
        g.position.x = h + 0.18 - (h * 2 + 0.36) * distance;
      },
      (m) => m.box(0, 0, 0, 0.162, 0.052, 0.069, c.steel, "metal"),
    );
  }
  laidPick(p, h, tone, advance);
}

function shuttleInsertion(p, h, tone) {
  const travel = (cycle) => between(cycle, 0.21, 0.62);
  for (const s of [-1, 1]) {
    const x = s * (h + 0.31);
    p.moving(
      x,
      pickY,
      pickZ,
      (g, _a, cycle) => {
        g.position.z = pickZ + sleyTravel(cycle);
      },
      (m) => {
        m.box(0, -0.05, 0.042, 0.56, 0.1, 0.22, "#775f48");
        m.box(0, 0.023, 0.16, 0.54, 0.074, 0.038, c.dark, "metal");
        m.box(0, 0.023, -0.092, 0.54, 0.074, 0.038, c.dark, "metal");
      },
    );
    p.moving(
      s * (h + 0.48),
      0.35,
      pickZ + 0.2,
      (g, _a, cycle) => {
        const strike =
          ease(between(cycle, 0.12, 0.22)) - ease(between(cycle, 0.24, 0.4));
        g.rotation.z = lift(cycle, 0) === -s ? s * 0.22 * strike : 0;
      },
      (m) => {
        m.beam([0, 0, 0], [0, 0.8, 0], 0.07, "#9b7856", "textile", "box");
        m.box(-s * 0.039, 0.82, -0.1, 0.16, 0.081, 0.14, c.dark);
      },
    );
  }
  p.moving(
    -h,
    pickY + 0.033,
    pickZ + 0.085,
    (g, _a, cycle) => {
      const s = lift(cycle, 0);
      g.position.x = s * (2 * travel(cycle) - 1) * (h + 0.265);
      g.position.z = pickZ + 0.085 + sleyTravel(cycle);
    },
    (m) => {
      for (const side of [-1, 1]) {
        m.box(0, -0.015, side * 0.065, 0.33, 0.049, 0.044, "#9d7751");
        m.box(side * 0.181, -0.013, 0, 0.11, 0.05, 0.143, "#806249");
      }
      m.roller(0, 0.013, 0, 0.082, 0.274, tone, "textile");
      m.roller(0, 0.014, 0, 0.032, 0.37, c.steel);
    },
  );
  laidPick(p, h, tone, travel, true);
}

function broadLoom(p, [mode]) {
  const [weavingWidth, tone, fabric, shading] = profiles[mode];
  const shuttle = ["shuttle", "sacking", "hessian"].includes(mode);
  const air = mode === "air" || mode === "dobby";
  const projectile = mode === "projectile" || mode === "backing";
  const rapier = mode === "rapier" || mode === "jacquard" || mode === "preform";
  const h = weavingWidth / 2;
  const top = shading === "jacquard" ? 3.85 : rapier ? 2.36 : 1.98;
  const panelX = h + 0.31;
  p.envelope(weavingWidth + (shuttle ? 1.42 : 1.96), top, 3.05, {
    x: shuttle ? 0 : -0.15,
    z: -0.26,
    panel: [panelX, 1.21],
    panelY: 1.31,
    plate: [panelX, 1.653, 1.238],
  });
  p.box(0, 0.16, -0.16, h * 2 + 0.56, 0.215, 1.66, c.charcoal);
  p.box(0, 0.342, -0.44, h * 2 + 0.27, 0.207, 0.53, tone);
  for (const s of [-1, 1]) {
    const x = s * (h + 0.3);
    p.box(x, 0.097, -0.2, shuttle ? 0.65 : 0.59, 0.157, 2.75, c.dark, "metal");
    p.box(x, 0.7, -0.04, 0.54, shuttle ? 1.0 : 1.12, 1.52, tone);
    p.box(x, 0.48, 0.68, 0.55, 0.72, 0.55, tone);
    p.box(x, 1.34, -0.58, 0.49, 0.28, 0.79, tone);
    if (shuttle) {
      p.box(x, 1.53, -0.55, 0.19, 0.49, 0.24, tone);
      p.beam([x, 0.37, -0.98], [x, 1.47, -0.51], 0.13, c.dark, "metal", "box");
    } else {
      p.cover(x, 0.53, 0.965, 0.47, 0.57, s > 0 ? c.cream : c.gray);
      p.box(x, 1.475, -0.56, 0.54, 0.07, 0.86, c.cream);
      p.vent(x, 0.69, 1.027, 0.2, 4);
    }
  }
  consoleMount(p, panelX, 1.31, 1.21, shuttle ? tone : c.cream, !shuttle);
  if (shuttle) {
    const x = -h - 0.46;
    p.roller(x, 0.66, -0.51, 0.91, 0.14, c.dark);
    p.roller(x - 0.069, 0.66, -0.51, 0.74, 0.05, tone);
    p.moving(
      x - 0.065,
      0.66,
      -0.51,
      (g, a) => {
        g.rotation.x = -a;
      },
      (m) => {
        m.roller(-0.026, 0, 0, 0.2, 0.08, c.dark);
        for (let spoke = 0; spoke < 5; spoke++) {
          const an = (tau * spoke) / 5;
          m.beam(
            [-0.053, 0, 0],
            [-0.053, 0.34 * Math.cos(an), 0.34 * Math.sin(an)],
            0.045,
            c.steel,
          );
        }
      },
    );
  } else {
    weftCreel(p, h, fabric, rapier);
  }
  if (air || rapier || projectile)
    p.box(0, 1.676, -0.921, weavingWidth + 0.67, 0.107, 0.13, c.steel, "metal");
  if (shading === "jacquard") jacquardHead(p, h);
  if (shading === "dobby") dobbyHead(p, h);
  if (shading === "binder") binderHead(p, h);
  const warpTone =
    mode === "backing" ||
    mode === "sacking" ||
    mode === "hessian" ||
    mode === "preform"
      ? fabric
      : c.cotton;
  reedAndWarp(
    p,
    h,
    shading,
    warpTone,
    air ? "air" : shuttle ? "shuttle" : projectile ? "projectile" : "rapier",
  );
  wovenCloth(p, h, fabric, shading === "binder");
  if (shuttle) shuttleInsertion(p, h, fabric);
  else if (projectile) projectileInsertion(p, h, fabric);
  else if (rapier) rapierInsertion(p, h, fabric, shading === "binder");
  else fluidInsertion(p, h, fabric, mode === "water");
}

function jacquardHead(p, h) {
  for (const x of [-h - 0.33, h + 0.33]) {
    p.box(x, 1.56, -0.89, 0.172, 3.12, 0.22, c.dark, "metal");
    p.box(x, 2.93, 0.08, 0.156, 0.177, 1.94, c.dark, "metal");
    p.beam([x, 2.93, 0.73], [x, 2.35, -0.89], 0.083, c.steel, "metal", "box");
  }
  p.box(0, 3.08, -0.49, h * 2 + 0.83, 0.17, 0.22, c.dark, "metal");
  p.box(0, 3.47, -0.53, h * 1.53, 0.73, 1.09, "#4e7170");
  p.box(0, 3.48, 0.026, h * 1.47, 0.577, 0.036, c.cream);
  p.box(0, 3.075, -0.53, h * 1.5, 0.118, 0.88, c.dark);
  p.box(0, 2.69, -0.54, h * 1.96, 0.05, 0.48, "#a08a61");
  for (let i = 0; i < 44; i++) {
    const x = h * ((2 * i) / 43 - 1);
    yarn(
      p,
      [0.73 * x, 3.044, -0.62 + (i % 6) * 0.045],
      [x, 2.71, -0.72 + (i % 7) * 0.062],
      "#d4c49d",
      0.018,
    );
  }
  p.vent(-h * 0.47, 3.36, 0.054, 0.42, 7);
  p.window(h * 0.43, 3.47, 0.06, 0.43, 0.17);
}

function dobbyHead(p, h) {
  p.box(h + 0.44, 0.45, -0.61, 0.38, 0.67, 0.92, "#334e54");
  p.box(h + 0.51, 0.53, -0.139, 0.23, 0.32, 0.029, "#718d93");
  for (let i = 0; i < 6; i++) {
    const z = -0.34 - i * 0.056;
    p.moving(
      h + 0.08,
      0.74,
      z,
      (g, _a, cycle) => {
        g.position.y =
          0.74 +
          ((i + Math.floor(cycle)) % 6 < 2 ? 0.27 : -0.105) * shed(cycle);
      },
      (m) => {
        m.beam([0, 0, 0], [0, 0.77, 0], 0.027, c.steel);
        m.box(0, 0.768, 0, 0.17, 0.048, 0.03, c.dark, "metal");
      },
    );
  }
}

function binderHead(p, h) {
  for (const x of [-h - 0.12, h + 0.12])
    p.box(x, 1.6, -0.77, 0.12, 1.35, 0.142, c.dark, "metal");
  p.box(0, 2.2, -0.79, h * 2 + 0.36, 0.2, 0.23, "#7b8b99");
  roll(p, 0, 1.95, -0.84, 0.25, h * 1.95, "#a57e57", 0.012, true);
  for (let i = 0; i < 17; i++) {
    const x = h * ((2 * i) / 16 - 1);
    yarn(p, [x, 1.93, -0.73], [x, 1.58, -0.54], "#bf975f", 0.014);
  }
}

function narrowMachine(p, [mode]) {
  const crochet = mode === "crochet";
  const shuttle = mode === "shuttle";
  const elastic = mode === "elastic";
  const count = shuttle ? 3 : elastic ? 6 : crochet ? 5 : 4;
  const width = elastic ? 3.1 : crochet ? 2.12 : 2.61;
  const panelX = width / 2 - 0.325;
  const caseTone = shuttle
    ? "#6f7f6a"
    : elastic
      ? "#50787b"
      : crochet
        ? "#6f8490"
        : "#6e8797";
  const tapeTone = shuttle
    ? "#766591"
    : elastic
      ? "#777f77"
      : crochet
        ? "#b6a38a"
        : "#7b8c89";
  p.envelope(width + 0.12, shuttle ? 2.59 : 2.32, 2.12, {
    z: -0.18,
    panel: [panelX, 0.81],
    panelY: 1.2,
    plate: [panelX, 1.535, 0.839],
  });
  p.frame(width, 0, 1.55);
  p.cabinet(-panelX, 0.52, 1.27, 1.44, caseTone);
  p.cabinet(panelX, 0.57, 1.27, 1.44, caseTone);
  p.cover(-panelX, 0.64, 0.735, 0.42, 0.77, c.gray);
  p.cover(panelX, 0.66, 0.735, 0.41, 0.76, c.gray);
  consoleMount(p, panelX, 1.2, 0.81, c.cream, !shuttle);
  p.box(0, 0.92, -0.48, width - 0.41, 0.45, 0.64, caseTone);
  p.box(0, 1.36, -0.56, width - 0.21, 0.17, 0.49, c.dark, "metal");
  p.box(0, 2.0, -0.75, width - 0.22, 0.078, 0.58, caseTone);
  for (const s of [-1, 1])
    p.box(
      s * (width / 2 - 0.192),
      1.51,
      -0.79,
      0.086,
      0.98,
      0.087,
      c.steel,
      "metal",
    );
  if (shuttle) {
    p.box(0, 2.38, -0.5, width - 0.38, 0.36, 0.66, caseTone);
    p.box(0, 2.4, -0.163, width - 0.47, 0.22, 0.022, c.cream);
    p.vent(0.17, 2.319, -0.151, 0.32, 4);
  }
  if (crochet) {
    p.box(0, 1.2, 0.123, width - 0.49, 0.16, 0.33, c.steel, "metal");
    for (let i = 0; i < 4; i++) {
      const y = 1.7 + 0.058 * i;
      p.moving(
        0,
        y,
        -0.37 - i * 0.084,
        (g, a) => {
          g.position.x = 0.05 * Math.sin(a + i * 0.91);
          g.rotation.x = 0.11 * Math.sin(a + i * 0.54);
        },
        (m) => {
          m.box(0, 0, 0, width - 0.26, 0.026, 0.07, caseTone);
          for (let j = 0; j < 23; j++) {
            const x = (width - 0.5) * (j / 22 - 0.5);
            m.beam(
              [x, 0, 0.035],
              [x, -0.37, 0.532 + i * 0.084],
              0.014,
              c.steel,
            );
          }
        },
      );
    }
    p.moving(
      0,
      1.27,
      0.21,
      (g, a) => {
        g.position.z = 0.21 + 0.093 * Math.sin(a + 0.7);
      },
      (m) => {
        m.box(0, 0, -0.085, width - 0.47, 0.074, 0.13, c.dark);
        for (let i = 0; i < 35; i++) {
          const x = (width - 0.52) * (i / 34 - 0.5);
          m.box(x, 0.045, 0, 0.012, 0.022, 0.22, c.steel, "metal");
          m.box(x, 0.034, 0.108, 0.012, 0.041, 0.024, c.steel, "metal");
        }
      },
    );
  }
  const outlets = width - (crochet ? 0.58 : 0.81);
  for (let i = 0; i < count; i++) {
    const x = outlets * ((i + 0.5) / count - 0.5);
    const tapeWidth = (outlets / count) * (crochet ? 0.74 : 0.57);
    const stripe = i % 2 ? c.canvas : c.cotton;
    if (!shuttle) p.cone(x, 2.03, -0.75, 0.19, 0.236, stripe);
    if (shuttle) {
      for (let j = 0; j < 6; j++)
        yarn(
          p,
          [x + tapeWidth * (j / 5 - 0.5), 2.19, -0.44],
          [x + tapeWidth * (j / 5 - 0.5), 1.343, -0.303],
          c.canvas,
          0.013,
        );
    } else {
      yarn(p, [x, 2.205, -0.75], [x, 1.93, -0.44], stripe);
      yarn(p, [x, 1.93, -0.44], [x, 1.385, -0.33], stripe);
    }
    if (!crochet) {
      p.box(x, 1.212, 0.071, tapeWidth + 0.12, 0.12, 0.36, c.charcoal);
      p.box(x, 1.285, -0.1, tapeWidth + 0.075, 0.11, 0.07, c.steel, "metal");
      for (let j = 0; j < 8; j++) {
        const dx = tapeWidth * (j / 7 - 0.5);
        yarn(
          p,
          [x + dx, 1.335 + (j % 2 ? 0.052 : 0), -0.235],
          [x + dx, 1.28, 0.26],
          stripe,
          0.01,
        );
        p.box(x + dx, 1.28, 0.03, 0.012, 0.123, 0.019, c.steel, "metal");
      }
      if (shuttle) {
        p.moving(
          x,
          1.301,
          0.15,
          (g, _a, cycle) => {
            g.position.x =
              x + 0.117 * lift(cycle, 0) * (between(cycle, 0.2, 0.64) * 2 - 1);
          },
          (m) => {
            m.box(0, 0, 0, 0.151, 0.038, 0.071, "#8c684d");
            m.roller(0, 0.022, 0, 0.043, 0.104, "#c8b1a0", "textile");
          },
        );
      } else {
        p.moving(
          x - tapeWidth * 0.56,
          1.315,
          -0.019,
          (g, _a, cycle) => {
            g.rotation.y =
              1.12 * Math.sin(Math.PI * between(cycle, 0.13, 0.76));
          },
          (m) => {
            m.beam([0, 0, 0], [0, 0, 0.16], 0.024, c.steel);
            m.beam([0, 0, 0.16], [0.08, 0, 0.19], 0.018, c.steel);
            m.box(0.08, 0, 0.19, 0.029, 0.032, 0.023, "#cda56e", "metal");
          },
        );
        p.moving(
          x + tapeWidth * 0.6,
          1.331,
          0.258,
          (g, a) => {
            g.position.z = 0.258 - 0.055 * Math.sin(a - 0.84);
          },
          (m) => m.box(0, 0, 0, 0.026, 0.023, 0.17, c.steel, "metal"),
        );
      }
    }
    p.box(x, 1.192, 0.371, tapeWidth, 0.024, 0.298, tapeTone, "textile", 0.52);
    p.box(x, 0.951, 0.499, tapeWidth, 0.024, 0.369, tapeTone, "textile", 1.49);
    roll(p, x, 0.616, 0.47, 0.36, tapeWidth, tapeTone, 0.12, true);
    p.moving(
      x,
      1.23,
      0.297,
      (g, _a, cycle) => {
        const step = phase(cycle) * 0.065;
        g.position.set(x, 1.23 - step * 0.52, 0.297 + step);
      },
      (m) => {
        for (let j = 0; j < 3; j++)
          m.box(
            0,
            -j * 0.034,
            j * 0.065,
            tapeWidth * (elastic ? 0.83 : 0.66),
            0.011,
            0.032,
            stripe,
            "textile",
            0.49,
          );
      },
    );
  }
  p.roller(0, 1.122, 0.514, 0.11, width - 0.55, c.steel);
}

function warper(p, [mode]) {
  const sectional = mode === "sectional";
  const jute = mode === "jute";
  const w = sectional ? 4.72 : jute ? 3.93 : 4.34;
  const d = sectional ? 3.21 : 4.22;
  const panelX = w / 2 - 0.52;
  const tone = jute ? "#788169" : sectional ? "#7e94a7" : "#9bada3";
  const yarnTone = jute ? "#ae996e" : c.cotton;
  p.envelope(w, 2.69, d, {
    z: 1.25 - d / 2,
    panel: [panelX, 1.1],
    panelY: 1.3,
    plate: [panelX, 1.638, 1.13],
  });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.48);
    p.box(x, 0.21, 0.09, 0.9, 0.29, 2.02, c.charcoal);
    p.box(x, 0.97, 0.21, 0.82, 1.51, 1.38, tone);
    p.cover(x, 0.71, 0.91, 0.64, 0.9, c.cream);
    p.vent(x, 1.24, 0.94, 0.37, 5);
  }
  consoleMount(p, panelX, 1.3, 1.1, c.cream, !jute);
  const beamW = w - 1.42;
  if (sectional) {
    const drumZ = -0.91;
    p.box(0, 0.16, drumZ, w - 0.19, 0.21, 1.83, c.dark);
    p.roller(0, 1.18, drumZ, 1.55, w - 0.89, "#a7aa9d");
    p.add(
      "cone",
      -w / 2 + 0.56,
      1.18,
      drumZ,
      1.56,
      0.49,
      1.56,
      "#8b9692",
      "metal",
      0,
      0,
      Math.PI / 2,
    );
    for (let i = 0; i < 7; i++)
      roll(
        p,
        -w / 2 + 1.03 + i * 0.415,
        1.18,
        drumZ,
        1.58,
        0.396,
        i % 2 ? c.canvas : "#c8c5ad",
        0.31,
      );
    p.box(0, 1.9, 0.07, w - 0.25, 0.087, 0.153, c.dark, "metal");
    p.moving(
      0,
      1.78,
      0.145,
      (g, _a, cycle) => {
        g.position.x = 1.45 * Math.sin(cycle * 0.33);
      },
      (m) => {
        m.box(0, 0.087, -0.045, 0.56, 0.24, 0.25, tone);
        m.box(0, -0.02, 0, 0.37, 0.13, 0.034, c.steel, "metal");
        for (let i = 0; i < 13; i++) {
          const x = (i - 6) * 0.024;
          yarn(
            m,
            [x, -0.06, 0.022],
            [x, -0.125, -0.504],
            i % 4 ? c.cotton : c.canvas,
          );
        }
      },
    );
    p.roller(0, 1.34, 0.15, 0.13, beamW + 0.13, c.steel);
  } else {
    for (const side of [-1, 1]) {
      const xEnd = side * (w / 2 - 0.15);
      for (const z of [-2.77, -1.52])
        p.box(
          xEnd * (z === -2.77 ? 1 : 0.78),
          1.032,
          z,
          0.105,
          1.96,
          0.13,
          c.dark,
          "metal",
        );
      for (const y of [0.5, 1.06, 1.62]) {
        p.beam(
          [xEnd, y, -2.77],
          [xEnd * 0.78, y, -1.52],
          0.078,
          tone,
          "metal",
          "box",
        );
        for (let i = 0; i < 4; i++) {
          const z = -2.73 + 0.36 * i;
          const x = xEnd * (1 - i * 0.069) - side * 0.14;
          p.cyl(
            x,
            y + 0.056,
            z,
            0.28,
            0.27,
            0.28,
            i % 2 ? yarnTone : c.canvas,
            "textile",
            0,
            0,
            Math.PI / 2,
          );
          p.roller(x - side * 0.05, y + 0.055, z, 0.114, 0.34, c.dark);
          yarn(
            p,
            [x - side * 0.13, y + 0.053, z],
            [side * (0.43 + i * 0.18), 1.52, -0.82],
            yarnTone,
            0.009,
          );
        }
      }
    }
    p.beam(
      [-w * 0.42, 1.52, -0.82],
      [w * 0.42, 1.52, -0.82],
      0.039,
      c.dark,
      "metal",
      "box",
    );
  }
  roll(p, 0, 0.81, 0.56, jute ? 0.78 : 0.96, beamW, yarnTone, -0.23, true);
  p.roller(0, 1.321, 0.38, 0.131, beamW + 0.14, c.steel);
  p.roller(0, 1.39, 0.51, 0.124, beamW + 0.13, "#7b8d90");
  for (let i = 0; i < 52; i++) {
    const x = beamW * (i / 51 - 0.5);
    const start = sectional
      ? [x, 1.65 - 0.15 * (i % 3), -0.32]
      : [x, 1.52, -0.82];
    yarn(p, start, [x, 1.45, 0.45], i % 8 ? yarnTone : c.canvas, 0.013);
    yarn(p, [x, 1.45, 0.45], [x, 1.15, 0.85], yarnTone, 0.012);
  }
}

function sizedBeam(p, x, y, z, d, width, tone, rate) {
  p.barrel(x, y, z, d, width, tone, "textile");
  p.barrel(x, y, z, 0.115, width + 0.26, c.dark);
  for (const s of [-1, 1])
    p.barrel(x, y, z + (s * width) / 2, d + 0.105, 0.065, c.steel);
  p.moving(
    x,
    y,
    z,
    (g, a) => {
      g.rotation.z = a * rate;
    },
    (m) => {
      m.box(0, d * 0.49, 0, 0.024, 0.02, width * 0.99, c.canvas, "textile");
      m.box(0.16, 0.24, width / 2 + 0.035, 0.093, 0.035, 0.018, c.yellow);
    },
  );
}

function sizing(p) {
  p.envelope(10.28, 2.72, 3.02, {
    panel: [3.92, 1.34],
    panelY: 1.29,
    plate: [3.92, 1.63, 1.372],
  });
  p.frame(10.21, 0.06, 2.62);
  for (const s of [-1, 1]) {
    p.box(-3.82, 0.41, s * 1.21, 2.39, 0.68, 0.2, "#566c75");
    p.box(0.34, 1.4, s * 1.19, 4.12, 2.32, 0.22, "#7f9998");
    p.box(3.98, 0.86, s * 1.03, 1.33, 1.53, 0.38, c.mint);
  }
  for (let i = 0; i < 3; i++)
    sizedBeam(
      p,
      -4.58 + i * 0.78,
      0.57,
      0,
      0.57,
      2.11,
      i ? c.canvas : c.cotton,
      0.18,
    );
  p.box(-2.12, 0.61, 0, 1.21, 0.78, 2.32, c.steel, "metal");
  p.box(-2.13, 1.015, 0, 1.13, 0.03, 2.12, "#9caaa2");
  for (const x of [-2.53, -2.28, -1.91])
    p.barrel(x, 1.16, 0, 0.205, 2.12, c.steel);
  p.barrel(-1.91, 1.388, 0, 0.235, 2.12, "#728d88");
  p.box(0.34, 2.6, 0, 4.12, 0.11, 2.61, c.cream);
  p.box(0.34, 1.575, 1.311, 4.03, 0.51, 0.03, "#4a6265");
  for (let i = 0; i < 6; i++) {
    const x = -1.4 + i * 0.68;
    const y = i % 2 ? 2.01 : 1.297;
    p.window(x, 1.56, 1.328, 0.58, 0.43, "#60787c");
    p.barrel(x, y, 0, 0.59, 2.2, c.steel);
    p.moving(
      x,
      y,
      0,
      (g, a) => {
        g.rotation.z = a * (i % 2 ? 0.29 : -0.29);
      },
      (m) => m.box(0, 0.294, 0, 0.054, 0.02, 2.18, "#a8a78f", "metal"),
    );
    p.pipe(
      [
        [x, 0.22, -1.14],
        [x, 0.38, -1.29],
        [x, y - 0.23, -1.29],
      ],
      0.058,
      c.steel,
    );
  }
  p.barrel(2.54, 1.77, 0, 0.131, 2.12, c.steel);
  p.barrel(2.83, 1.52, 0, 0.16, 2.12, c.steel);
  p.barrel(3.13, 1.64, 0, 0.12, 2.12, c.dark);
  sizedBeam(p, 4.02, 0.76, 0, 1.06, 2.15, c.cotton, -0.14);
  consoleMount(p, 3.92, 1.29, 1.34, c.cream);
  const path = [
    [-4.59, 0.856],
    [-3.57, 1.33],
    [-2.53, 1.243],
    [-2.28, 1.04],
    [-1.91, 1.27],
  ];
  for (let i = 0; i < 6; i++) path.push([-1.4 + 0.68 * i, i % 2 ? 2.3 : 1.015]);
  path.push([2.54, 1.83], [2.83, 1.59], [3.13, 1.697], [4.02, 1.289]);
  for (let i = 0; i < 32; i++) {
    const z = (i / 31 - 0.5) * 2.03;
    const tint = i % 5 ? c.cotton : c.canvas;
    for (let j = 1; j < path.length; j++)
      yarn(p, [...path[j - 1], z], [...path[j], z], tint);
  }
}

function drawIn(p) {
  p.envelope(5.24, 2.87, 3.06, {
    panel: [2.04, 1.38],
    panelY: 1.26,
    plate: [2.04, 1.73, 1.39],
    rate: 0.65,
  });
  p.frame(4.97, 0, 2.5);
  for (const x of [-2.15, 1.46]) {
    p.box(x, 1.34, -0.31, 0.32, 2.48, 1.14, c.blue, "metal");
    p.box(x, 0.23, 0.15, 0.59, 0.31, 2.15, c.dark, "metal");
  }
  p.box(-0.35, 2.56, -0.33, 3.94, 0.28, 0.9, c.gray, "metal");
  p.roller(-0.35, 0.65, -0.76, 0.77, 3.29, c.cotton, "textile");
  for (const x of [-2.04, 1.34]) p.roller(x, 0.65, -0.76, 0.87, 0.07, c.steel);
  for (const z of [-0.31, 0.14, 0.51]) {
    for (const y of [1.1, 1.77])
      p.box(-0.35, y, z, 3.46, 0.069, 0.073, c.steel, "metal");
    for (let i = 0; i < 31; i++) {
      const x = -1.88 + i * 0.103;
      p.box(x, 1.43, z, 0.013, 0.62, 0.016, "#83958e", "metal");
      if (z === 0.14)
        p.ring(x, 1.43, z + 0.013, 0.025, 0.007, c.cream, "front", 6);
    }
  }
  for (let i = 0; i < 31; i++) {
    const x = -1.88 + i * 0.103;
    yarn(p, [x, 0.96, -0.96], [x, 1.43, -0.31], i % 5 ? c.cotton : c.canvas);
    p.moving(
      x,
      1.43,
      -0.31,
      (g, _, cycle) => {
        const length =
          0.94 *
          (i < Math.floor(cycle) % 31
            ? 1
            : i === Math.floor(cycle) % 31
              ? between(cycle, 0.36, 0.73)
              : 0);
        g.scale.z = Math.max(0.0001, length / 0.94);
      },
      (m) => yarn(m, [0, 0, 0], [0, 0, 0.94], c.cotton),
    );
  }
  p.moving(
    -1.88,
    1.43,
    0.61,
    (g, _, cycle) => {
      g.position.x =
        -1.88 + ((Math.floor(cycle) % 31) + between(cycle, 0.84, 1)) * 0.103;
    },
    (m) => {
      m.box(0, 0.55, 0.25, 0.37, 1.08, 0.29, c.mint, "metal");
      m.box(0, -0.04, 0.17, 0.23, 0.19, 0.27, c.dark, "metal");
      m.box(0.07, 0.33, 0.405, 0.077, 0.042, 0.025, c.green);
    },
  );
  p.moving(
    -1.88,
    1.43,
    0.62,
    (g, _, cycle) => {
      g.position.x =
        -1.88 + ((Math.floor(cycle) % 31) + between(cycle, 0.84, 1)) * 0.103;
      g.position.z =
        0.62 - 0.92 * (between(cycle, 0.06, 0.35) - between(cycle, 0.37, 0.76));
    },
    (m) => m.roller(0, 0, 0, 0.027, 0.074, c.steel),
  );
  consoleMount(p, 2.04, 1.26, 1.38, c.cream);
}

function warpTie(p) {
  p.envelope(4.73, 2.46, 2.95, {
    panel: [1.88, 1.26],
    panelY: 1.24,
    plate: [1.88, 1.75, 1.3],
    rate: 0.78,
  });
  p.frame(4.43, 0, 2.62);
  for (const z of [-0.91, 0.88]) {
    for (const x of [-1.66, 1.66]) {
      p.box(x, 0.62, z, 0.15, 1.13, 0.18, c.blue, "metal");
      p.roller(x, 0.16, z, 0.21, 0.13, c.charcoal);
    }
    p.box(0, 1.19, z, 3.49, 0.12, 0.11, c.steel, "metal");
    p.box(0, 1.36, z * 0.84, 3.55, 0.089, 0.138, c.dark, "metal");
  }
  p.box(0, 1.76, -0.49, 3.67, 0.1, 0.14, c.steel, "metal");
  for (const x of [-1.72, 1.72])
    p.box(x, 1.52, -0.49, 0.11, 0.58, 0.14, c.blue, "metal");
  for (let i = 0; i < 32; i++) {
    const x = -1.52 + i * 0.097;
    yarn(p, [x, 1.39, -0.84], [x, 1.45, -0.025], c.cotton);
    yarn(p, [x, 1.37, 0.81], [x, 1.397, 0.022], c.canvas);
    p.moving(
      x,
      1.42,
      0,
      (g, _, cycle) => {
        const index = Math.floor(cycle) % 32;
        g.scale.setScalar(
          i < index || (i === index && phase(cycle) >= 0.74) ? 1 : 0.0001,
        );
      },
      (m) => m.add("sphere", 0, 0, 0, 0.036, 0.031, 0.065, c.cotton, "textile"),
    );
  }
  const across = (cycle) =>
    -1.52 + ((Math.floor(cycle) % 32) + between(cycle, 0.84, 1)) * 0.097;
  p.moving(
    -1.52,
    1.82,
    0,
    (g, _, cycle) => {
      g.position.x = across(cycle);
    },
    (m) => {
      m.box(0, 0, -0.07, 0.39, 0.37, 0.66, c.mint, "metal");
      m.box(0, 0.02, 0.281, 0.24, 0.13, 0.046, c.dark, "metal");
      m.box(0.13, 0.09, 0.309, 0.041, 0.042, 0.022, c.green);
      m.box(0, -0.08, -0.42, 0.35, 0.17, 0.17, c.dark, "metal");
    },
  );
  for (const side of [-1, 1]) {
    p.moving(
      -1.52,
      1.52,
      side * 0.17,
      (g, _, cycle) => {
        const capture = between(cycle, 0.1, 0.34) - between(cycle, 0.64, 0.84);
        g.position.set(
          across(cycle),
          1.52 - 0.071 * capture,
          side * (0.17 - 0.135 * capture),
        );
        g.rotation.x = side * capture * 1.08;
      },
      (m) => m.beam([0, 0.11, 0], [0, -0.07, 0], 0.024, c.steel),
    );
  }
  consoleMount(p, 1.88, 1.24, 1.26, c.cream);
}

export const weavingForms = {
  airjetloom: [broadLoom, "air"],
  rapierloom: [broadLoom, "rapier"],
  projectileloom: [broadLoom, "projectile"],
  shuttleloom: [broadLoom, "shuttle"],
  waterjetloom: [broadLoom, "water"],
  jacquardloom: [broadLoom, "jacquard"],
  dobbyloom: [broadLoom, "dobby"],
  sackingloom: [broadLoom, "sacking"],
  hessianloom: [broadLoom, "hessian"],
  backingloom: [broadLoom, "backing"],
  preformloom: [broadLoom, "preform"],
  shuttlelabel: [narrowMachine, "shuttle"],
  needlelabel: [narrowMachine, "labels"],
  needleloom: [narrowMachine, "elastic"],
  crochetframe: [narrowMachine, "crochet"],
  jutebeamer: [warper, "jute"],
  directwarper: [warper, "direct"],
  sectionalwarper: [warper, "sectional"],
  slashersizing: sizing,
  warpdrawin: drawIn,
  warptying: warpTie,
};
