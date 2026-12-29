import { paint as c } from "./equipment-parts.js";

const stainless = "#b9c5c4";
const seal = "#303c3f";
const frame = "#4e6166";
const blue = "#4d7786";
const raw = "#d5cfbc";
const dyed = "#557f84";
const wet = "#455d62";
const clear = "#6d9090";
const tau = Math.PI * 2;
const fraction = (value) => value - Math.floor(value);
const linearTravel = (cycle) => cycle;
const ramp = (t, from, to) =>
  Math.max(0, Math.min(1, (t - from) / (to - from)));
const ease = (t) => t * t * (3 - 2 * t);

function equipment(p, width, height, depth, x, z, rate = 0.32) {
  p.envelope(width, height, depth, {
    panel: [x, z],
    panelY: 1.16,
    plate: [x, 1.72, z],
    rate,
  });
  p.box(x, 0.55, z - 0.15, 0.24, 1.1, 0.27, frame, "metal");
  p.box(x, 0.085, z - 0.15, 0.47, 0.17, 0.39, seal, "metal");
  p.box(x, 1.66, z - 0.02, 0.67, 0.2, 0.1, frame, "metal");
}

function pipe(p, points, size = 0.1, tint = stainless) {
  p.pipe(points, size, tint);
}

function gauge(p, x, y, z) {
  p.barrel(x, y, z, 0.16, 0.07, seal);
  p.barrel(x, y, z + 0.038, 0.125, 0.018, c.cream);
  p.beam([x, y, z + 0.049], [x + 0.043, y + 0.03, z + 0.049], 0.014, c.red);
}

function centrifugal(p, x, y, z, tint = blue) {
  p.box(x, y - 0.23, z, 0.86, 0.12, 0.46, frame, "metal");
  p.roller(x - 0.16, y, z, 0.38, 0.43, tint);
  p.roller(x + 0.27, y, z, 0.45, 0.17, stainless);
  p.roller(x + 0.39, y, z, 0.23, 0.09, seal);
  for (const delta of [-0.26, -0.18, -0.1, -0.02])
    p.roller(x + delta, y, z, 0.407, 0.026, frame);
  p.box(x - 0.2, y + 0.2, z, 0.15, 0.09, 0.18, tint, "metal");
}

function additionTank(p, x, z, y = 0.67) {
  for (const dx of [-0.19, 0.19])
    p.box(x + dx, 0.22, z, 0.06, 0.44, 0.57, frame, "metal");
  p.cyl(x, y, z, 0.6, 0.75, 0.6, stainless, "metal");
  p.cyl(x, y + 0.39, z, 0.63, 0.06, 0.63, seal, "metal");
  p.cyl(x, y + 0.49, z, 0.19, 0.13, 0.19, blue, "metal");
  p.box(x + 0.1, y, z + 0.3, 0.037, 0.35, 0.033, clear, "glazing");
}

function webStrip(p, a, b, width, tint, z = 0, thickness = 0.014) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  p.box(
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    z,
    Math.hypot(dx, dy) + 0.017,
    thickness,
    width,
    tint,
    "textile",
    0,
    0,
    Math.atan2(dy, dx),
  );
}

function webPath(
  p,
  points,
  width,
  tint,
  { z = 0, travel = linearTravel } = {},
) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      segment = Math.hypot(dx, dy),
      offset = length;
    length += segment;
    webStrip(p, a, b, width, tint, z);
    if (segment <= 0.21) continue;
    const angle = Math.atan2(dy, dx);
    for (let shift = 0; shift < segment / 0.55; shift++) {
      p.moving(
        a[0],
        a[1],
        z + width * 0.26,
        (group, _, cycle) => {
          const position =
            fraction((travel(cycle) - offset) / 0.55) * 0.55 + shift * 0.55;
          group.position.set(
            a[0] + (dx * position) / segment,
            a[1] + (dy * position) / segment + 0.012,
            z + width * 0.26,
          );
          group.rotation.z = angle;
          group.scale.setScalar(
            position > 0.026 && position < segment - 0.026 ? 1 : 0.0001,
          );
        },
        (m) =>
          m.box(
            0,
            0,
            0,
            0.024,
            0.017,
            width * 0.42,
            tint === raw ? "#c3bdac" : clear,
            "textile",
          ),
      );
    }
  }
}

function roll(
  p,
  x,
  y,
  diameter,
  width,
  tint = stainless,
  travel = linearTravel,
  z = 0,
) {
  p.moving(
    x,
    y,
    z,
    (group, _, cycle, state) => {
      group.rotation.z = -travel(cycle, state) / (diameter / 2);
    },
    (m) => {
      m.barrel(
        0,
        0,
        0,
        diameter,
        width,
        tint,
        tint === stainless ? "metal" : "textile",
      );
      m.barrel(0, 0, width / 2 + 0.025, diameter * 0.72, 0.055, frame);
      m.barrel(
        0,
        diameter * 0.24,
        width / 2 + 0.056,
        diameter * 0.13,
        0.014,
        c.gray,
      );
    },
  );
}

function saddle(p, x, y, width) {
  for (const z of [-width / 2 - 0.12, width / 2 + 0.12]) {
    p.box(x, 0.085, z, 0.79, 0.17, 0.28, frame, "metal");
    p.beam([x - 0.31, 0.16, z], [x, y, z], 0.1, frame, "metal", "box");
    p.beam([x + 0.31, 0.16, z], [x, y, z], 0.1, frame, "metal", "box");
    p.barrel(x, y, z, 0.23, 0.14, seal);
  }
}

function trough(p, x, y, w, h, d, tint = clear) {
  p.box(x, y - h / 2, 0, w, 0.09, d, seal, "metal");
  p.box(x, y, 0, w - 0.045, 0.018, d - 0.05, tint, "water");
  for (const z of [-d / 2, d / 2])
    p.box(x, y - h * 0.37, z, w, h * 0.93, 0.06, stainless, "metal");
  for (const dx of [-w / 2, w / 2])
    p.box(x + dx, y - h * 0.37, 0, 0.07, h * 0.93, d, stainless, "metal");
}

function padder(p, x, width, tint) {
  trough(p, x - 0.16, 0.76, 0.76, 0.42, width + 0.17, tint);
  roll(p, x - 0.31, 0.72, 0.21, width, stainless, (cycle) => -cycle);
  roll(p, x + 0.18, 1.12, 0.27, width, seal);
  roll(p, x + 0.18, 1.42, 0.31, width, c.gray, (cycle) => -cycle);
  for (const z of [-width / 2 - 0.1, width / 2 + 0.1]) {
    p.box(x + 0.18, 0.98, z, 0.27, 1.85, 0.16, frame, "metal");
    p.cyl(x + 0.18, 1.88, z, 0.12, 0.25, 0.12, stainless, "metal");
  }
}

function chamber(p, x, w, h, depth, tone, window = true) {
  p.box(x, h / 2 + 0.12, -depth / 2 + 0.065, w, h, 0.13, tone, "metal");
  p.box(x, h + 0.12, 0, w, 0.13, depth, tone, "metal");
  p.box(x, 0.16, 0, w, 0.23, depth, frame, "metal");
  for (const dx of [-w / 2 + 0.07, w / 2 - 0.07]) {
    p.box(x + dx, h - 0.16, 0, 0.14, 0.58, depth, tone, "metal");
    p.box(x + dx, h / 2, depth / 2, 0.13, h, 0.12, frame, "metal");
  }
  if (window) {
    p.box(x, h - 0.53, depth / 2, w, 0.13, 0.13, tone, "metal");
    p.box(x, 0.62, depth / 2, w, 0.15, 0.13, tone, "metal");
  }
}

function rope(p, points, tint, speed = 1, closed = true) {
  const path = closed ? [...points, points[0]] : points;
  let total = 0;
  const segments = path.slice(1).map((b, i) => {
    const a = path[i],
      length = Math.hypot(...a.map((value, axis) => b[axis] - value));
    const start = total;
    total += length;
    p.beam(a, b, closed ? 0.129 : 0.083, tint, "textile");
    p.add(
      "sphere",
      ...a,
      closed ? 0.137 : 0.09,
      closed ? 0.137 : 0.09,
      closed ? 0.137 : 0.09,
      tint,
      "textile",
    );
    return { a, b, length, start };
  });
  const marks = Math.ceil(total / 0.46);
  for (let k = 0; k < marks; k++) {
    p.moving(
      0,
      0,
      0,
      (group, _, cycle) => {
        const distance = fraction((cycle * speed) / total + k / marks) * total;
        const segment =
          segments.find(({ start, length }) => distance < start + length) ??
          segments.at(-1);
        const along = (distance - segment.start) / segment.length;
        group.position.set(
          ...segment.a.map(
            (value, axis) => value + (segment.b[axis] - value) * along,
          ),
        );
        if (!closed)
          group.scale.setScalar(
            Math.max(
              0.0001,
              Math.min(1, distance / 0.06, (total - distance) / 0.06),
            ),
          );
      },
      (m) =>
        m.add(
          "sphere",
          0,
          0,
          0,
          closed ? 0.132 : 0.089,
          closed ? 0.137 : 0.094,
          closed ? 0.145 : 0.103,
          "#729496",
          "textile",
        ),
    );
  }
}

function pressureFace(p, x, y, z, diameter, viewing = true) {
  p.barrel(x, y, z, diameter, 0.14, frame);
  p.barrel(x, y, z + 0.077, diameter * 0.88, 0.13, stainless);
  p.fasteners(x, y, z + 0.107, diameter * 0.46, 12);
  if (viewing) {
    p.barrel(x, y, z + 0.149, diameter * 0.54, 0.055, seal);
    p.barrel(x, y, z + 0.184, diameter * 0.43, 0.02, "#405756", "glazing");
    p.box(
      x,
      y + diameter * 0.128,
      z + 0.199,
      diameter * 0.3,
      0.015,
      0.01,
      "#83a5a3",
    );
  }
  p.box(x - diameter * 0.51, y, z + 0.075, 0.13, 0.24, 0.12, seal, "metal");
  p.box(x + diameter * 0.44, y, z + 0.139, 0.09, 0.225, 0.072, frame, "metal");
}

function softFlow(p) {
  equipment(p, 5.9, 3.25, 3.05, 2.36, 1.21);
  p.frame(5.35, 0, 2.29);
  for (const x of [-1.6, 0.18]) {
    p.barrel(x, 1.22, -0.25, 1.87, 1.98, stainless);
    p.barrel(x, 1.22, 0.75, 1.75, 0.11, c.gray);
    p.box(x, 0.4, 0, 1.52, 0.48, 1.68, frame, "metal");
    pressureFace(p, x, 1.67, 0.97, 0.81);
    p.barrel(x, 1.67, 0.94, 0.78, 0.24, stainless);
    pipe(
      p,
      [
        [x, 2.03, 0.5],
        [x, 2.42, 0.45],
        [x, 2.61, 0.17],
        [x, 2.58, -0.57],
        [x, 2.28, -0.97],
        [x, 1.96, -1.02],
      ],
      0.3,
    );
    for (const z of [-0.72, 0.1])
      p.cyl(x, 2.57, z, 0.41, 0.11, 0.41, frame, "metal", Math.PI / 2);
    pipe(
      p,
      [
        [x + 0.47, 2.39, -0.49],
        [x + 0.47, 2.19, -0.32],
        [x + 0.47, 1.68, -0.32],
      ],
      0.115,
      blue,
    );
    gauge(p, x + 0.55, 2.29, 0.43);
    rope(
      p,
      [
        [x - 0.123, 1.63, 1.166],
        [x - 0.071, 1.722, 1.167],
        [x + 0.055, 1.732, 1.167],
        [x + 0.125, 1.68, 1.166],
      ],
      dyed,
      0.48,
      false,
    );
  }
  additionTank(p, 1.5, -0.6);
  centrifugal(p, 1.26, 0.38, 0.67);
  pipe(
    p,
    [
      [-2.0, 0.38, 0.96],
      [1.62, 0.38, 0.96],
      [1.63, 0.38, 0.67],
    ],
    0.14,
  );
  pipe(
    p,
    [
      [1.53, 0.55, 0.67],
      [1.53, 0.55, -0.88],
      [1.06, 0.55, -0.88],
      [1.06, 2.4, -0.88],
      [-1.6, 2.4, -0.88],
    ],
    0.12,
    blue,
  );
  p.barrel(2.0, 0.89, -0.34, 0.27, 1.33, c.gray);
}

function jetDye(p, airflow = false) {
  equipment(p, 6.6, 3.63, 3.02, 2.53, 1.26, airflow ? 0.29 : 0.41);
  p.frame(6.08, 0, 2.69);
  for (const x of [-2.21, 0.84])
    p.box(x, 0.43, -0.28, 0.39, 0.59, 1.9, frame, "metal");
  p.roller(-0.7, 1.49, -0.29, 1.84, 3.98, stainless);
  p.add("sphere", -2.66, 1.49, -0.29, 0.64, 1.78, 1.78, stainless, "metal");
  p.roller(1.27, 1.49, -0.29, 1.93, 0.18, frame);
  p.roller(1.42, 1.49, -0.29, 1.71, 0.17, c.gray);
  for (const x of [-1.96, -0.27]) {
    p.barrel(x, 1.91, 0.6, 0.88, 0.54, stainless);
    pressureFace(p, x, 1.91, 0.91, 0.92);
    rope(
      p,
      [
        [x - 0.13, 1.91, 1.111],
        [x - 0.07, 1.863, 1.111],
        [x + 0.085, 1.897, 1.111],
        [x + 0.128, 1.948, 1.111],
      ],
      wet,
      0.65,
      false,
    );
    pipe(
      p,
      [
        [x, 2.15, 0.55],
        [x, 2.66, 0.53],
        [x + 0.09, 2.79, 0.45],
        [x + 0.38, 2.79, -0.45],
        [x + 0.55, 2.53, -0.88],
        [x + 0.57, 2.32, -0.88],
      ],
      airflow ? 0.32 : 0.25,
    );
    p.barrel(x + 0.09, 2.71, 0.67, airflow ? 0.38 : 0.31, 0.36, blue);
  }
  if (airflow) {
    p.barrel(1.83, 2.2, -0.43, 0.95, 0.53, blue);
    p.barrel(1.83, 2.2, -0.144, 0.49, 0.07, seal);
    p.roller(2.38, 2.2, -0.41, 0.55, 0.61, frame);
    pipe(
      p,
      [
        [1.94, 2.45, -0.58],
        [1.94, 3.16, -0.58],
        [-2.37, 3.16, -0.58],
        [-2.37, 2.72, -0.58],
      ],
      0.32,
      blue,
    );
    pipe(
      p,
      [
        [-0.66, 3.16, -0.58],
        [-0.66, 2.74, -0.58],
      ],
      0.27,
      blue,
    );
  } else {
    centrifugal(p, 1.54, 0.42, 0.67);
    p.cyl(1.98, 1.33, 0.31, 0.37, 1.51, 0.37, stainless, "metal");
    pipe(
      p,
      [
        [1.98, 2.07, 0.31],
        [1.98, 2.64, 0.31],
        [-1.96, 2.64, 0.31],
      ],
      0.127,
      blue,
    );
    pipe(
      p,
      [
        [-2.51, 0.47, 0.78],
        [1.94, 0.47, 0.78],
      ],
      0.15,
    );
  }
  additionTank(p, 2.48, -0.75);
  gauge(p, 1.51, 1.65, 0.81);
}

function overflow(p) {
  equipment(p, 4.9, 2.77, 3.05, 1.91, 1.24, 0.24);
  p.frame(4.6, 0, 2.76);
  trough(p, -0.35, 0.98, 2.91, 0.84, 1.98, wet);
  const x = -0.36;
  p.roller(x, 2.06, -0.23, 0.58, 2.83, frame);
  const ropeSpeed = 0.66;
  p.moving(
    x,
    2.06,
    -0.23,
    (group, _, cycle) => {
      group.rotation.x = (cycle * ropeSpeed) / 0.296;
    },
    (m) => {
      for (let n = 0; n < 8; n++) {
        const a = (n * tau) / 8;
        m.roller(
          0,
          0.296 * Math.sin(a),
          0.296 * Math.cos(a),
          0.054,
          2.52,
          stainless,
        );
      }
    },
  );
  for (const dx of [-1.4, 1.4])
    p.box(x + dx, 1.53, -0.23, 0.15, 1.53, 0.44, frame, "metal");
  for (const dx of [-0.95, -0.25, 0.45]) {
    rope(
      p,
      [
        [dx, 2.21, 0.04],
        [dx, 1.79, 0.24],
        [dx, 1.14, 0.64],
        [dx, 1.01, 0.27],
        [dx, 1.02, -0.43],
        [dx, 1.26, -0.69],
        [dx, 2.05, -0.54],
        [dx, 2.34, -0.3],
      ],
      dyed,
      ropeSpeed,
    );
    p.box(dx, 1.44, 0.51, 0.22, 0.15, 0.24, stainless, "metal");
  }
  p.box(-0.38, 1.28, 0.98, 2.81, 0.075, 0.14, c.gray, "metal");
  p.box(0.99, 1.63, 0.86, 0.103, 0.62, 0.13, frame, "metal");
  p.box(-1.76, 1.63, 0.86, 0.103, 0.62, 0.13, frame, "metal");
  p.box(-0.38, 1.94, 0.86, 2.83, 0.07, 0.1, frame, "metal");
  centrifugal(p, 1.36, 0.39, 0.43);
  pipe(
    p,
    [
      [0.26, 0.47, 0.47],
      [1.71, 0.47, 0.47],
      [1.71, 1.48, 0.47],
      [-1.3, 1.48, 0.47],
    ],
    0.091,
    blue,
  );
}

function singe(p) {
  equipment(p, 5.6, 3.18, 2.96, 2.27, 1.16);
  p.frame(5.25, 0, 2.18);
  saddle(p, -2.16, 0.72, 1.54);
  roll(p, -2.16, 0.72, 0.65, 1.54, raw);
  saddle(p, 2.14, 0.79, 1.54);
  roll(p, 2.14, 0.79, 0.6, 1.54, raw);
  chamber(p, 0, 2.65, 2.36, 1.97, c.gray);
  p.box(0, 2.66, -0.2, 1.28, 0.3, 0.96, frame, "metal");
  p.box(0, 2.94, -0.54, 0.6, 0.46, 0.44, stainless, "metal");
  const route = [
    [-2.16, 1.04],
    [-1.55, 1.54],
    [-0.98, 1.68],
    [-0.5, 1.32],
    [0.1, 1.66],
    [0.68, 1.31],
    [1.29, 1.47],
    [2.14, 1.09],
  ];
  for (const [x, y] of route.slice(1, -1)) roll(p, x, y - 0.073, 0.14, 1.64);
  webPath(p, route, 1.5, raw);
  for (const [x, y, x2, y2] of [
    [-0.45, 1.68, -0.49, 1.46],
    [0.24, 1.28, 0.28, 1.5],
  ]) {
    p.box(x, y, 0, 0.11, 0.25, 1.7, frame, "metal");
    p.moving(
      x2,
      y2,
      0,
      (group, angle, _, state) => {
        group.scale.setScalar(
          state.running ? 0.96 + 0.04 * Math.cos(angle * 7) : 0.0001,
        );
      },
      (m) => m.box(0, 0, 0, 0.033, 0.057, 1.55, "#dca366"),
    );
  }
  pipe(
    p,
    [
      [-1.38, 0.65, -1.04],
      [0.69, 0.65, -1.04],
      [0.69, 1.7, -1.04],
    ],
    0.123,
    c.yellow,
  );
  p.box(0, 0.9, 1.021, 2.47, 0.33, 0.084, frame, "metal");
}

function washBox(p, x, depth, tint = clear, panel = c.gray) {
  trough(p, x, 0.94, 1.21, 0.56, depth + 0.32, tint);
  p.box(x, 1.09, -(depth + 0.24) / 2, 1.32, 1.06, 0.12, panel, "metal");
  p.box(x, 0.57, (depth + 0.31) / 2 + 0.03, 1.14, 0.35, 0.07, panel, "metal");
  p.box(x, 1.54, -(depth + 0.22) / 2, 1.27, 0.082, 0.17, stainless, "metal");
  roll(p, x - 0.49, 1.38, 0.17, depth + 0.1);
  roll(p, x, 0.73, 0.31, depth + 0.1, stainless, (cycle) => -cycle);
  roll(p, x + 0.45, 1.35, 0.19, depth + 0.1);
  p.barrel(x - 0.46, 1.39, depth / 2 + 0.17, 0.24, 0.16, frame);
  p.barrel(x + 0.45, 1.37, depth / 2 + 0.17, 0.24, 0.11, frame);
  pipe(
    p,
    [
      [x - 0.34, 0.42, depth / 2 + 0.33],
      [x - 0.34, 0.62, depth / 2 + 0.33],
      [x - 0.34, 0.62, depth / 2 + 0.13],
    ],
    0.075,
    blue,
  );
  return [
    [x - 0.49, 1.46],
    [x, 0.58],
    [x + 0.45, 1.445],
  ];
}

function washRange(p, mode) {
  const prep = mode === "preparation",
    mercer = mode === "mercer";
  const width = 1.58,
    stock = prep || mercer ? raw : dyed;
  equipment(p, 7.7, prep ? 3.15 : 2.85, 3.17, 3.15, 1.28);
  p.frame(7.4, 0, 2.46);
  saddle(p, -3.26, 0.72, width);
  roll(p, -3.26, 0.72, 0.61, width, stock);
  const route = [[-3.26, 1.025]];
  if (mercer) {
    padder(p, -2.41, width, "#7d9484");
    route.push([-2.97, 1.54], [-2.74, 0.615], [-2.23, 1.26]);
    chamber(p, -0.78, 2.46, 2.07, 2.11, "#a6b9ab");
    for (let i = 0; i < 8; i++) {
      const x = -1.92 + i * 0.3,
        y = 1.19 + (i % 2) * 0.27;
      roll(p, x, y, 0.268, width);
      route.push([x, y + (i % 2 ? 0.132 : -0.132)]);
    }
    route.push(
      ...washBox(p, 1.13, width, clear),
      ...washBox(p, 2.48, width, "#86a19d"),
    );
  } else if (prep) {
    padder(p, -2.49, width, "#7c8e83");
    route.push([-2.94, 1.52], [-2.81, 0.615], [-2.31, 1.26]);
    chamber(p, -0.79, 2.26, 2.54, 2.15, c.gray);
    p.box(-0.77, 2.88, -0.61, 0.37, 0.53, 0.41, stainless, "metal");
    for (const x of [-1.47, -0.94, -0.4, 0.11]) {
      roll(p, x, 0.84, 0.19, width);
      roll(p, x, 1.87, 0.19, width);
    }
    route.push(
      [-1.47, 1.97],
      [-1.47, 0.74],
      [-0.94, 0.74],
      [-0.94, 1.97],
      [-0.4, 1.97],
      [-0.4, 0.74],
      [0.11, 0.74],
      [0.11, 1.96],
    );
    route.push(
      ...washBox(p, 1.14, width),
      ...washBox(p, 2.49, width, "#7e9994"),
    );
  } else {
    for (const [i, x] of [-2.21, -0.81, 0.59, 1.99].entries())
      route.push(
        ...washBox(p, x, width, [wet, "#607c80", clear, "#87a39d"][i]),
      );
    pipe(
      p,
      [
        [-2.55, 1.79, -1.04],
        [2.47, 1.79, -1.04],
        [2.47, 1.39, -1.04],
      ],
      0.096,
      blue,
    );
    for (const x of [-2.21, -0.81, 0.59, 1.99])
      pipe(
        p,
        [
          [x, 1.79, -1.04],
          [x, 1.39, -1.04],
        ],
        0.072,
        stainless,
      );
  }
  saddle(p, 3.32, 0.76, width);
  roll(p, 3.32, 0.76, 0.54, width, stock);
  route.push([3.32, 1.03]);
  webPath(p, route, width - 0.08, stock);
}

function continuousDye(p, mode) {
  const hot = mode === "thermosol",
    batch = mode === "coldbatch";
  const width = 1.67;
  equipment(
    p,
    batch ? 5.65 : 7.55,
    batch ? 2.46 : 3.18,
    3.13,
    batch ? 2.25 : 3.13,
    1.24,
  );
  p.frame(batch ? 5.36 : 7.22, 0, 2.4);
  const entry = batch ? -2.26 : -3.26,
    pad = batch ? -0.85 : -2.19,
    exit = batch ? 1.51 : 3.31;
  saddle(p, entry, 0.74, width);
  roll(p, entry, 0.74, 0.71, width, raw);
  roll(p, pad - 0.63, 1.59, 0.16, width);
  padder(p, pad, width, "#586a79");
  webPath(
    p,
    [
      [entry, 1.09],
      [pad - 0.63, 1.67],
      [pad - 0.31, 0.619],
      [pad + 0.18, 1.26],
    ],
    width - 0.04,
    raw,
  );
  const route = [[pad + 0.18, 1.26]];
  if (batch) {
    roll(p, 0.38, 1.51, 0.21, width);
    route.push([0.38, 1.61], [exit, 1.18]);
    p.box(exit, 0.24, 0, 1.28, 0.085, 2.02, blue, "metal");
    roll(p, exit, 0.76, 0.89, width + 0.06, "#58797d");
    for (const z of [-width / 2 - 0.06, width / 2 + 0.06])
      p.barrel(exit, 0.76, z, 0.93, 0.068, frame);
  } else if (hot) {
    chamber(p, -1.21, 0.6, 2.04, 2.03, "#a4a9a4");
    for (const y of [1.45, 1.63, 1.81])
      p.box(-1.25, y, 0.02, 0.12, 0.04, 1.68, "#ba865b", "metal");
    chamber(p, 0.83, 3.23, 2.57, 2.22, "#c4bba7");
    p.box(0.81, 2.98, -0.46, 2.77, 0.32, 0.59, frame, "metal");
    for (const x of [-0.46, 0.11, 0.69, 1.26, 1.84]) {
      roll(p, x, 0.88, 0.18, width);
      roll(p, x, 2.03, 0.18, width);
      p.box(x, 1.4, -0.12, 0.135, 0.42, 1.82, frame, "metal");
    }
    route.push(
      [-1.21, 1.21],
      [-0.46, 2.12],
      [-0.46, 0.79],
      [0.11, 0.79],
      [0.11, 2.12],
      [0.69, 2.12],
      [0.69, 0.79],
      [1.26, 0.79],
      [1.26, 2.12],
      [1.84, 2.12],
      [1.84, 0.79],
      [2.63, 1.3],
    );
    roll(p, 2.63, 1.13, 0.34, width);
    pipe(
      p,
      [
        [2.58, 1.22, -1.06],
        [2.69, 0.57, -1.06],
        [1.66, 0.57, -1.06],
      ],
      0.075,
      blue,
    );
    p.box(0.8, 1.87, 1.14, 3.03, 0.16, 0.09, "#6d7771", "metal");
  } else {
    chamber(p, -0.32, 2.49, 2.56, 2.13, "#a4b5b4");
    for (const x of [-1.31, -0.7, -0.08, 0.52]) {
      roll(p, x, 0.79, 0.19, width);
      roll(p, x, 1.94, 0.19, width);
    }
    p.box(-0.75, 2.87, -0.54, 0.51, 0.44, 0.55, stainless, "metal");
    pipe(
      p,
      [
        [-1.42, 0.55, -0.95],
        [0.78, 0.55, -0.95],
        [0.78, 2.16, -0.95],
      ],
      0.094,
      c.yellow,
    );
    route.push(
      [-1.31, 2.035],
      [-1.31, 0.695],
      [-0.7, 0.695],
      [-0.7, 2.035],
      [-0.08, 2.035],
      [-0.08, 0.695],
      [0.52, 0.695],
      [0.52, 2.035],
      ...washBox(p, 1.65, width),
      [2.6, 1.45],
    );
    roll(p, 2.6, 1.21, 0.48, width, stainless);
  }
  saddle(p, exit, 0.76, width);
  if (!batch) {
    roll(p, exit, 0.76, 0.72, width, dyed);
    route.push([exit, 1.12]);
  }
  webPath(p, route, width - 0.04, dyed);
  additionTank(p, batch ? -0.93 : -2.08, -1.15);
}

const jiggerTravel = (cycle) => 2 - 2 * Math.cos((cycle * tau) / 8);

function jigger(p) {
  equipment(p, 5.85, 2.96, 3.26, 2.36, 1.26, 0.48);
  p.frame(5.46, 0, 2.65);
  const width = 1.72;
  trough(p, -0.43, 0.85, 2.9, 0.65, 2.12, wet);
  p.box(-0.43, 1.52, -1.16, 3.36, 1.81, 0.19, stainless, "metal");
  for (let x = -2.0; x <= 1.4; x += 0.26)
    p.barrel(x, 2.47 - (x + 0.43) ** 2 * 0.18, 0.02, 0.28, 2.18, stainless);
  p.box(-0.43, 2.05, 1.08, 3.45, 0.14, 0.16, frame, "metal");
  for (const x of [-1.46, 0.61]) {
    saddle(p, x, 1.53, width);
    const winding = x > 0 ? 1 : -1;
    p.moving(
      x,
      1.53,
      0,
      (g, _, cycle) => {
        const transfer = jiggerTravel(cycle);
        const radius = 0.26 + winding * (transfer - 2) * 0.041;
        g.scale.x = g.scale.y = radius / 0.26;
        g.rotation.z =
          (winding * Math.log(radius / (0.26 - winding * 0.082))) / 0.041;
      },
      (m) => {
        m.barrel(0, 0, 0, 0.52, width, dyed, "textile");
        m.barrel(0, 0.15, width / 2 + 0.006, 0.037, 0.028, c.gray);
      },
    );
    p.barrel(x, 1.53, -1.15, 0.35, 0.33, blue);
  }
  roll(p, -0.99, 0.65, 0.28, width, stainless, (cycle) => -jiggerTravel(cycle));
  roll(p, 0.17, 0.65, 0.28, width, stainless, (cycle) => -jiggerTravel(cycle));
  webPath(
    p,
    [
      [-1.28, 1.49],
      [-1.06, 0.65],
      [-0.99, 0.507],
      [0.17, 0.507],
      [0.23, 0.65],
      [0.43, 1.49],
    ],
    width - 0.06,
    dyed,
    { travel: jiggerTravel },
  );
  centrifugal(p, 1.78, 0.41, -0.36);
  p.barrel(1.59, 0.87, 0.38, 0.31, 1.23, stainless);
  pipe(
    p,
    [
      [0.68, 0.39, 0.84],
      [1.52, 0.39, 0.84],
      [1.52, 0.39, 0.38],
      [1.52, 0.76, 0.38],
    ],
    0.1,
    blue,
  );
}

function packageDye(p) {
  equipment(p, 5.5, 3.91, 3.05, 2.16, 1.24);
  p.frame(5.06, 0, 2.53);
  for (const x of [-1.39, -0.17])
    p.box(x, 0.42, -0.24, 0.19, 0.63, 1.21, frame, "metal");
  p.cyl(-0.79, 1.48, -0.26, 1.87, 1.7, 1.87, stainless, "metal");
  p.add("sphere", -0.79, 0.69, -0.26, 1.83, 0.51, 1.83, stainless, "metal");
  p.cyl(-0.79, 2.26, -0.26, 2.01, 0.14, 2.01, frame, "metal");
  p.add("sphere", -0.79, 2.36, -0.26, 1.83, 0.39, 1.83, stainless, "metal");
  for (let i = 0; i < 10; i++) {
    const angle = (i * tau) / 10;
    p.box(
      -0.79 + Math.cos(angle) * 0.93,
      2.28,
      -0.26 + Math.sin(angle) * 0.93,
      0.15,
      0.22,
      0.16,
      seal,
      "metal",
      0,
      -angle,
      0,
    );
  }
  p.cyl(-0.79, 2.59, -0.26, 0.19, 0.22, 0.19, seal, "metal");
  p.box(0.4, 1.51, -0.97, 0.17, 2.98, 0.22, frame, "metal");
  p.beam([0.4, 3.18, -0.97], [-0.79, 3.18, -0.26], 0.16, frame, "metal", "box");
  p.cyl(-0.79, 2.93, -0.26, 0.052, 0.5, 0.052, seal, "metal");
  gauge(p, -0.36, 2.51, 0.55);
  additionTank(p, 1.45, -0.7);
  centrifugal(p, 0.8, 0.42, 0.62);
  pipe(
    p,
    [
      [-0.79, 0.51, -0.26],
      [-0.79, 0.39, 0.62],
      [1.12, 0.39, 0.62],
    ],
    0.14,
  );
  pipe(
    p,
    [
      [1.0, 0.63, 0.62],
      [1.33, 0.76, 0.43],
      [1.33, 1.77, 0.43],
      [0.13, 1.77, 0.43],
    ],
    0.115,
    blue,
  );
  p.cyl(-1.94, 0.42, 0.53, 1.0, 0.1, 1.0, frame, "metal");
  for (const dx of [-0.22, 0.22])
    for (const dz of [-0.21, 0.21]) {
      p.cyl(-1.94 + dx, 1.02, 0.53 + dz, 0.047, 1.17, 0.047, seal, "metal");
      for (let row = 0; row < 3; row++) {
        const y = 0.61 + row * 0.29;
        p.cyl(-1.94 + dx, y, 0.53 + dz, 0.315, 0.24, 0.315, dyed, "textile");
        p.cyl(
          -1.94 + dx,
          y + 0.126,
          0.53 + dz,
          0.115,
          0.023,
          0.115,
          c.gray,
          "metal",
        );
      }
    }
}

function beamDye(p) {
  equipment(p, 6.01, 3.35, 3.56, 2.35, 1.48);
  p.frame(5.58, 0, 3.28);
  for (const z of [-1.02, 0.48])
    p.box(-0.52, 0.38, z, 1.63, 0.56, 0.26, frame, "metal");
  p.barrel(-0.52, 1.48, -0.35, 2.14, 2.36, stainless);
  p.add("sphere", -0.52, 1.48, -1.46, 2.04, 2.04, 0.34, stainless, "metal");
  pressureFace(p, -0.52, 1.48, 0.89, 2.22, false);
  p.ring(-0.52, 1.48, 1.064, 0.91, 0.11, frame, "front", 24);
  p.beam(
    [-1.38, 1.48, 1.127],
    [0.36, 1.48, 1.127],
    0.13,
    frame,
    "metal",
    "box",
  );
  p.barrel(-0.52, 1.48, 1.155, 0.31, 0.13, seal);
  for (const x of [-1.38, 0.35])
    p.box(x, 1.65, 1.16, 0.11, 0.24, 0.11, c.gray, "metal");
  gauge(p, 0.22, 2.57, 0.5);
  centrifugal(p, 1.05, 0.38, 0.86);
  p.barrel(1.29, 0.87, -0.08, 0.38, 1.94, stainless);
  pipe(
    p,
    [
      [-0.52, 0.44, 0.75],
      [-0.52, 0.34, 0.86],
      [1.39, 0.34, 0.86],
    ],
    0.139,
  );
  pipe(
    p,
    [
      [1.29, 1.0, 0.82],
      [1.29, 1.83, 0.82],
      [0.51, 1.83, 0.82],
    ],
    0.127,
    blue,
  );
  pipe(
    p,
    [
      [1.29, 0.87, -1.02],
      [1.29, 1.91, -1.02],
      [0.51, 1.91, -1.02],
    ],
    0.12,
  );
  additionTank(p, 2.21, -0.81);
  p.box(-2.15, 0.23, 0, 1.12, 0.13, 1.95, blue, "metal");
  for (const z of [-0.78, 0.78]) {
    p.box(-2.15, 0.43, z, 0.65, 0.45, 0.13, frame, "metal");
    p.barrel(-2.15, 0.72, z, 0.85, 0.08, stainless);
    p.barrel(-2.15, 0.72, z + 0.06, 0.32, 0.056, seal);
  }
  p.barrel(-2.15, 0.72, 0, 0.7, 1.48, dyed, "textile");
  p.barrel(-2.15, 0.72, 0.89, 0.155, 0.21, stainless);
  for (const x of [-2.52, -1.78])
    for (const z of [-0.72, 0.72]) p.roller(x, 0.12, z, 0.2, 0.075, seal);
}

function rfdryer(p) {
  equipment(p, 6.92, 2.99, 3.1, 2.91, 1.22, 0.3);
  p.frame(6.48, 0, 2.45);
  p.box(0, 0.85, 0, 6.62, 0.13, 1.77, frame, "metal");
  p.box(0, 0.926, 0, 6.62, 0.033, 1.7, "#627d75");
  for (const x of [-3.2, -2.55, -1.52, 1.52, 2.55, 3.2]) {
    p.box(x, 0.43, -0.71, 0.088, 0.75, 0.09, frame, "metal");
    p.box(x, 0.43, 0.71, 0.088, 0.75, 0.09, frame, "metal");
    p.barrel(x, 0.774, 0, 0.153, 1.8, stainless);
  }
  p.box(0, 1.87, 0, 3.36, 1.68, 2.09, "#d0d5c9", "metal");
  p.box(0, 1.55, 1.069, 3.36, 0.15, 0.06, blue, "metal");
  for (const x of [-0.83, 0.83]) {
    p.cover(x, 2.08, 1.055, 1.46, 0.84, "#cfD7cd");
    p.window(x, 1.92, 1.117, 0.59, 0.27, "#495e60");
    for (let i = 0; i < 11; i++)
      p.box(
        x - 0.285 + i * 0.057,
        1.92,
        1.146,
        0.015,
        0.267,
        0.008,
        "#617375",
        "metal",
      );
    p.box(x, 1.26, 0, 1.56, 0.24, 1.84, seal, "metal");
  }
  for (const x of [-1.7, 1.7]) {
    p.box(x, 1.44, 0, 0.19, 0.25, 2.03, c.gray, "metal");
    p.vent(x, 1.71, 1.091, 0.18, 6);
  }
  p.box(-0.68, 2.82, -0.18, 1.55, 0.24, 0.7, stainless, "metal");
  for (let i = 0; i < 10; i++) {
    p.moving(
      0,
      0.947,
      0,
      (group, _, cycle) => {
        const x = -3.16 + fraction(i / 10 + cycle * 0.13) * 6.32;
        group.position.x = x;
        group.scale.setScalar(Math.abs(x) > 2.98 ? 0.0001 : 1);
      },
      (m) => {
        for (const z of [-0.52, 0, 0.52])
          m.cone(
            0,
            0,
            z,
            0.315,
            0.27,
            ["#5f7f89", "#54747c", "#739696"][i % 3],
          );
        m.box(0, -0.014, 0, 0.029, 0.018, 1.67, "#87a390");
      },
    );
  }
}

function garmentDye(p) {
  equipment(p, 4.89, 3.62, 3.23, 1.98, 1.32, 0.42);
  p.frame(4.44, 0, 2.64);
  const x = -0.74,
    y = 1.5;
  p.box(x, 1.39, -0.23, 2.76, 2.57, 2.05, c.gray, "metal");
  p.barrel(x, y, 0.835, 2.13, 0.19, frame);
  p.barrel(x, y, 0.935, 1.84, 0.1, seal);
  p.barrel(x, y, 0.99, 1.44, 0.063, "#496465", "glazing");
  p.ring(x, y, 1.066, 0.782, 0.13, stainless, "front", 22);
  p.box(x - 0.91, y, 1.035, 0.164, 0.39, 0.214, frame, "metal");
  p.box(x + 0.86, y, 1.102, 0.104, 0.312, 0.136, c.gray, "metal");
  p.box(x, 0.104, 0.89, 2.56, 0.17, 0.72, frame, "metal");
  const tumble = (cycle) => {
    const turn = fraction(cycle / 2);
    return (turn < 0.5 ? turn : 1 - turn) * tau;
  };
  p.moving(
    x,
    y,
    1.049,
    (group, _, cycle) => {
      group.rotation.z = tumble(cycle);
    },
    (m) => {
      for (let i = 0; i < 23; i++) {
        const angle = (i * tau) / 23;
        m.barrel(
          0.66 * Math.cos(angle),
          0.66 * Math.sin(angle),
          0.006,
          0.026,
          0.028,
          "#a6b3aa",
        );
      }
      for (const angle of [0, tau / 3, (2 * tau) / 3])
        m.box(
          0.579 * Math.cos(angle),
          0.579 * Math.sin(angle),
          0.021,
          0.18,
          0.09,
          0.048,
          "#7b8e8a",
          "metal",
          0,
          0,
          angle,
        );
    },
  );
  for (let i = 0; i < 6; i++) {
    p.moving(
      x,
      y,
      1.083,
      (group, _, cycle) => {
        const phase = fraction(cycle / 0.88 + i / 6),
          lift = Math.min(phase / 0.7, 1),
          fall = Math.max((phase - 0.7) / 0.3, 0),
          angle = Math.PI * (lift * 0.9 - 0.5),
          direction = fraction(cycle / 2) < 0.5 ? 1 : -1;
        group.position.x =
          x + direction * 0.5 * Math.cos(angle) * (1 - fall * 0.73);
        group.position.y =
          y + 0.49 * Math.sin(angle) * (1 - fall) - 0.52 * fall;
        group.rotation.z = direction * (angle + fall * tau * 0.28) + i;
      },
      (m) => {
        const tint = ["#7c8fa0", "#9a9d94", "#63818c"][i % 3];
        m.add("crown", 0, 0, 0, 0.28, 0.16, 0.063, tint, "textile");
        m.add(
          "crown",
          0.047,
          -0.065,
          0.02,
          0.2,
          0.13,
          0.061,
          tint,
          "textile",
          0,
          0,
          -0.27,
        );
      },
    );
  }
  additionTank(p, 1.23, -0.24, 0.87);
  centrifugal(p, 1.18, 0.38, 0.62);
  pipe(
    p,
    [
      [1.23, 1.14, -0.24],
      [1.03, 1.14, -0.83],
      [1.03, 2.66, -0.83],
      [-0.44, 2.66, -0.83],
    ],
    0.089,
    blue,
  );
  pipe(
    p,
    [
      [-0.36, 0.52, 0.93],
      [0.01, 0.34, 0.93],
      [1.5, 0.34, 0.62],
    ],
    0.12,
  );
  p.box(-0.98, 2.86, -0.44, 1.48, 0.13, 0.74, frame, "metal");
  p.cyl(-1.22, 3.13, -0.46, 0.2, 0.47, 0.2, stainless, "metal");
  gauge(p, 0.62, 2.48, 0.88);
}

// Printing beds share an open-width transport but use different applicators.
function printingBed(p, kind) {
  const engrave = kind === "engrave",
    rotary = kind === "rotary",
    inkjet = kind === "inkjet";
  const printTravel = rotary
    ? (cycle) => cycle * 0.49
    : (cycle) =>
        (Math.floor(cycle) + ease(ramp(fraction(cycle), 0.78, 0.99))) *
        (inkjet ? 0.19 : 0.72);
  equipment(p, 6.03, 2.55, 2.63, 2.5, 1.08, 0.31);
  p.frame(5.84, 0.36, 2.31, 0.22, frame);
  if (engrave) {
    roll(p, 0, 1.34, 0.66, 1.87, stainless);
    for (const z of [-1, 1]) p.box(0, 1.3, z, 0.96, 1.25, 0.19, c.gray);
    p.beam([-0.51, 1.72, -1], [-0.51, 1.72, 1], 0.071, stainless);
    p.moving(
      -0.48,
      1.71,
      0,
      (g, a) => {
        g.position.z = 0.73 * Math.sin(a * 0.36);
      },
      (m) => m.box(0, 0, 0, 0.31, 0.26, 0.37, frame),
    );
    chamber(p, -1.79, 0.83, 1.78, 2.0, c.gray, false);
    return;
  }
  for (const x of [-2.44, 2.42]) roll(p, x, 0.85, 0.53, 1.65, raw, printTravel);
  p.box(0.01, 0.99, 0, 4.92, 0.16, 1.88, seal);
  webPath(
    p,
    [
      [-2.43, 1.11],
      [-2.18, 1.09],
      [2.16, 1.09],
      [2.42, 1.11],
    ],
    1.53,
    raw,
    { travel: printTravel },
  );
  if (rotary) {
    for (let j = 0; j < 4; j++) {
      const x = -1.26 + j * 0.77;
      roll(
        p,
        x,
        1.275,
        0.36,
        1.65,
        ["#9a927d", "#858d9b", "#7b948d", "#a78f89"][j],
        (cycle) => -printTravel(cycle),
      );
      for (const z of [-0.91, 0.91]) p.box(x, 1.24, z, 0.4, 0.42, 0.16, frame);
    }
  } else {
    p.box(-0.22, 1.82, 0, 0.32, 0.21, 2.1, c.cream);
    for (const z of [-0.98, 0.98])
      p.box(-0.22, 1.39, z, 0.2, 0.86, 0.21, c.gray);
    if (inkjet) {
      p.moving(
        -0.22,
        1.31,
        0,
        (g, _, cycle) => {
          const t = fraction(cycle);
          const across = -0.72 + 1.44 * ease(ramp(t, 0.03, 0.74));
          g.position.z = Math.floor(cycle) % 2 ? -across : across;
        },
        (m) => {
          m.box(0, 0, 0, 0.42, 0.3, 0.17, frame);
          m.box(0, -0.164, 0, 0.38, 0.03, 0.127, c.dark);
        },
      );
    } else {
      const screenHeight = (t) =>
        0.17 * (1 - ease(ramp(t, 0.05, 0.19)) + ease(ramp(t, 0.56, 0.69)));
      p.moving(
        -0.22,
        1.115,
        0,
        (g, _, cycle) => {
          g.position.y = 1.115 + screenHeight(fraction(cycle));
        },
        (m) => {
          m.box(0, 0, 0, 1.46, 0.022, 1.65, "#a3a59a", "textile");
          for (const z of [-0.85, 0.85])
            m.box(0, 0.022, z, 1.55, 0.05, 0.072, c.steel, "metal");
          for (const x of [-0.742, 0.742])
            m.box(x, 0.022, 0, 0.072, 0.05, 1.64, c.steel, "metal");
        },
      );
      p.moving(
        -0.22,
        1.215,
        0,
        (g, _, cycle) => {
          const t = fraction(cycle);
          g.position.y = 1.215 + screenHeight(t);
          g.position.z =
            -0.69 +
            1.38 * (ease(ramp(t, 0.2, 0.55)) - ease(ramp(t, 0.63, 0.96)));
        },
        (m) => {
          m.box(0, 0, 0, 1.43, 0.074, 0.12, c.green, "metal");
          m.box(0, -0.061, 0, 1.35, 0.069, 0.035, c.dark);
        },
      );
    }
    if (inkjet)
      for (let j = 0; j < 4; j++)
        p.cyl(
          -1.47 + j * 0.25,
          1.36,
          -0.89,
          0.19,
          0.46,
          0.19,
          ["#557d92", "#997481", "#c2a069", seal][j],
        );
  }
}
function steaming(p) {
  equipment(p, 5.8, 3.29, 2.8, 2.31, 1.11);
  chamber(p, 0, 3.74, 2.87, 2.1, c.cream);
  for (const x of [-2.36, 2.38]) roll(p, x, 0.86, 0.55, 1.57, dyed);
  pipe(
    p,
    [
      [-1.6, 2.93, -0.7],
      [-1.6, 3.14, -0.7],
      [1.81, 3.14, -0.7],
    ],
    0.12,
    blue,
  );
  webPath(
    p,
    [
      [-2.38, 1.05],
      [-1.86, 1.79],
    ],
    1.53,
    dyed,
  );
  webPath(
    p,
    [
      [1.86, 1.79],
      [2.38, 1.04],
    ],
    1.53,
    dyed,
  );
}
function compacting(p, tube) {
  equipment(p, 5.28, 2.65, 2.66, 2.11, 1.08, 0.31);
  p.frame(5.08, 0.3, 2.01, 0.18, frame);
  const width = tube ? 0.78 : 1.65;
  for (const [x, y, d] of [
    [-1.89, 0.74, 0.57],
    [-0.96, 1.48, 0.26],
    [0.03, 1.13, 0.77],
    [0.66, 1.1, 0.6],
    [1.78, 0.69, 0.6],
  ])
    roll(p, x, y, d, width + 0.09, x < 0 ? raw : dyed);
  if (tube)
    for (const s of [-1, 1])
      p.pipe(
        [
          [-1.89, 0.99, 0],
          [-1.07, 1.47, s * 0.36],
          [-0.63, 1.36, s * 0.36],
        ],
        0.039,
        stainless,
      );
  for (const z of [-width / 2 - 0.2, width / 2 + 0.2])
    p.box(0.28, 1.03, z, 1.72, 1.12, 0.15, c.gray);
  webPath(
    p,
    [
      [-1.88, 1.02],
      [-0.96, 1.63],
      [0.19, 1.51],
      [0.65, 1.39],
      [1.82, 0.99],
    ],
    width,
    dyed,
  );
}
export const dyeForms = {
  singe,
  prepwet: (p) => washRange(p, "preparation"),
  mercer: (p) => washRange(p, "mercer"),
  softflow: softFlow,
  jetdye: (p) => jetDye(p, false),
  overflow,
  airflow: (p) => jetDye(p, true),
  padsteam: (p) => continuousDye(p, "steam"),
  thermosol: (p) => continuousDye(p, "thermosol"),
  dyejigger: jigger,
  packagedye: packageDye,
  rfdryer,
  beamdye: beamDye,
  coldbatch: (p) => continuousDye(p, "coldbatch"),
  screenengraver: (p) => printingBed(p, "engrave"),
  textileinkjet: (p) => printingBed(p, "inkjet"),
  rotaryscreen: (p) => printingBed(p, "rotary"),
  flatbedscreen: (p) => printingBed(p, "flat"),
  loopsteam: steaming,
  printwash: (p) => washRange(p, "wash"),
  opencompactor: (p) => compacting(p, false),
  tubecompactor: (p) => compacting(p, true),
  garmentdye: garmentDye,
};
