import { box, line, part, round, machineModels } from "./shapes.js";
import {
  names,
  limits,
  sources,
  steps,
  plan,
  pitch,
  positions,
  gauge,
  sectionCount,
} from "./ring-data.js";

const steel = "#abb9be",
  silver = "#e3ebed",
  graphite = "#303b47",
  blue = "#245e78",
  red = "#c11833",
  ivory = "#faf1d7",
  cotton = "#ede0bf",
  green = "#58b826",
  brass = "#e2aa48",
  white = "#dde4e2";
const tau = Math.PI * 2,
  head = 0.6,
  centre = head / 2,
  first = centre - pitch / 2 + gauge / 2,
  hx = -pitch / 2 - 0.03,
  bank = 0.33,
  ring = 0.04,
  tube = 0.21,
  cop = 0.031,
  whorl = 0.025,
  drum = 0.16;
const height = plan.height,
  length = head + pitch + 0.06,
  end = (plan.length - sectionCount * pitch) / 2;
const overview = (...pieces) =>
  pieces.map((piece) => ({
    ...piece,
    overview: true,
    continuous: piece.size[piece.shape === "cyl" ? 1 : 0] === pitch,
  }));
const row = (piece, stride = 1, offset = 0) => ({
  ...piece,
  repeat: {
    count: positions / stride,
    step: stride * gauge,
    start: first + offset,
  },
});
const moving = (sample) => ({ ...sample(0), sample });
const loop = (at, diameter, tint) => ({
  ...round("y", at, diameter, diameter, tint),
  shape: "hoop",
});
const sides = (build) =>
  [-1, 1].flatMap((s) => build(s).map((piece) => ({ ...piece, side: s })));
const lift = (start, finish, y, z = 0, x = 0) => ({
  apart: [x, y, z],
  stage: [start, finish],
});
const textile = (a, b, d = 0.002) => line(a, b, d, ivory, "textile");

// One animation turn is a teaching interval. Set delivery by twist and
// take up the delivered length by the difference in surface revolutions.
const spindle = 12,
  delivery = spindle / 600,
  traveller = spindle - delivery / (Math.PI * cop);
const roller = 0.026,
  front = delivery / (Math.PI * roller),
  draft = 30;
const traverse = {
  kind: "slide",
  axis: "y",
  travel: 0.052,
  phase: Math.PI / 2,
};
const railY = 0.628,
  rotation = (spindle * whorl) / drum;
const nips = [
  [1.155, 0.183, front / draft],
  [1.125, 0.23, (front * 1.2) / draft],
  [1.095, 0.277, front],
];
const feed = (s, i) => [0, 1.448, s * (0.129 + i * 0.161)];
const eye = (s) => [0, 1.005, s * bank];
const orbit = (s, a, r, y) => [Math.sin(a) * r, y, s * bank + Math.cos(a) * r];
function thread(s, a) {
  const angle = a * traveller,
    y = railY + (traverse.travel / 2) * Math.sin(a);
  return [
    eye(s),
    orbit(s, angle - 0.19, 0.021, 0.94),
    orbit(s, angle - 0.13, 0.019, 0.855),
    orbit(s, angle - 0.08, 0.024, 0.79),
    orbit(s, angle, 0.021, y),
    orbit(s, angle + Math.acos(cop / ring), cop / 2, y),
  ];
}
function path(s, i) {
  return [
    feed(s, i),
    [0, 1.226, s * 0.145],
    ...nips.map(([y, z]) => [0, y, s * z]),
    eye(s),
  ];
}
function strand(s) {
  const lines = [];
  for (let i = 0; i < 2; i++) {
    const points = path(s, i);
    for (let j = 1; j < points.length; j++)
      lines.push(
        row(
          textile(points[j - 1], points[j], j < 4 ? 0.004 : 0.002),
          2,
          i * gauge,
        ),
      );
  }
  for (let i = 0; i < 5; i++)
    lines.push(
      row(
        moving((a) => {
          const points = thread(s, a);
          return textile(points[i], points[i + 1]);
        }),
      ),
    );
  // Mark the current operation without suggesting that the whole frame
  // waits while the strand crosses a nip.
  lines.push(
    row(
      moving((a) => {
        const p = [...path(s, 0), ...thread(s, a).slice(1)];
        const times = [
          0,
          0.2,
          steps[1][1],
          0.36,
          steps[2][1],
          steps[3][1],
          0.66,
          0.73,
          0.8,
          steps[4][1],
          1,
        ];
        const t = (a / tau) % 1,
          i = times.findLastIndex((value) => value <= t);
        const at = p[i].map(
          (v, j) =>
            v +
            ((p[i + 1][j] - v) * (t - times[i])) / (times[i + 1] - times[i]),
        );
        return {
          ...round("y", at, 0.017, 0.017, "#ff960c", "enamel"),
          shape: "sphere",
        };
      }),
      4,
    ),
  );
  return lines;
}

function drafting(s) {
  const out = [];
  for (const [y, z, ratio] of nips) {
    const low = [centre, y - 0.011, s * (z - 0.007)],
      high = [0, y + 0.011, s * (z + 0.007)];
    out.push(...overview(round("x", low, roller, pitch, silver)));
    // A witness stripe on each cot makes the counter rotation visible.
    for (const [p, sign] of [
      [low, 1],
      [high, -1],
    ]) {
      const stripe = moving((a) => {
        const angle = a * ratio * s * sign;
        return box(
          [
            p[0],
            p[1] + 0.013 * Math.cos(angle),
            p[2] + 0.013 * Math.sin(angle),
          ],
          [sign > 0 ? pitch : 0.03, 0.001, 0.003],
          brass,
          "metal",
          [angle, 0, 0],
        );
      });
      out.push(sign > 0 ? stripe : row(stripe));
    }
    out.push(
      row(round("x", high, roller, 0.031, graphite)),
      row(round("x", high, 0.009, 0.097, silver), 2, gauge / 2),
    );
  }
  return out;
}

function copRow(s) {
  return [
    row(round("y", [0, 0.485, s * bank], 0.009, 0.225, steel)),
    row(round("y", [0, 0.43, s * bank], whorl, 0.028, graphite)),
    row(round("y", [0, 0.639, s * bank], 0.019, tube, green, "enamel")),
    ...overview(
      row(round("y", [0, 0.616, s * bank], cop, 0.153, cotton, "textile")),
    ),
    row({
      ...round("y", [0, 0.706, s * bank], cop, 0.027, ivory, "textile"),
      shape: "cone",
    }),
    row(round("y", [0, 0.538, s * bank], 0.025, 0.009, silver)),
    row(
      moving((a) =>
        box(
          orbit(s, a * spindle, cop / 2, 0.616),
          [0.003, 0.15, 0.001],
          ivory,
          "textile",
          [0, a * spindle, 0],
        ),
      ),
    ),
  ];
}
function rail(s) {
  return [
    ...overview(
      box([centre, railY - 0.012, s * 0.38], [pitch, 0.028, 0.04], red),
    ),
    row(box([0, railY - 0.006, s * 0.356], [0.015, 0.012, 0.015], steel)),
    row(loop([0, railY, s * bank], ring, silver)),
    row(
      moving((a) =>
        box(
          orbit(s, a * traveller, 0.021, railY + 0.002),
          [0.005, 0.007, 0.004],
          brass,
          "metal",
          [0, a * traveller, 0],
        ),
      ),
    ),
  ];
}

function gearbox() {
  const pieces = [
    round("x", [hx, 0.43, 0], 0.317, 0.41, blue),
    round("x", [hx, 0.43, 0], 0.054, head, steel),
    round("x", [hx, 1.105, 0], 0.202, 0.4, graphite),
  ];
  for (const [y, r, teeth, dir] of [
    [0.43, (0.2 * 2) / 3, 24, 1],
    [0.63, 0.2 / 3, 12, -2],
  ]) {
    pieces.push(
      round("x", [hx - 0.217, y, 0], 2 * r - 0.008, 0.038, steel),
      round("x", [hx - 0.217, y, 0], r * 0.75, 0.055, brass),
    );
    for (let j = 0; j < teeth; j++)
      pieces.push(
        moving((a) => {
          const angle =
            (tau * (j + (dir < 0 ? 0.5 : 0))) / teeth + rotation * a * dir;
          return box(
            [hx - 0.217, y + r * Math.cos(angle), r * Math.sin(angle)],
            [0.032, 0.012, 0.014],
            silver,
            "metal",
            [angle, 0, 0],
          );
        }),
      );
  }
  for (let j = 0; j < 12; j++) {
    const angle = (tau * j) / 12;
    pieces.push(
      box(
        [hx, 0.43 + 0.159 * Math.cos(angle), 0.159 * Math.sin(angle)],
        [0.36, 0.023, 0.012],
        steel,
        "metal",
        [angle, 0, 0],
      ),
    );
  }
  return pieces;
}

function panels() {
  return [
    ...sides((s) => [
      ...overview(
        box([hx, 1.16, s * 0.41], [head, 0.83, 0.015], white),
        box([hx, 0.424, s * 0.41], [head, 0.64, 0.015], blue),
        box([hx, 0.426, s * 0.429], [0.536, 0.54, 0.02], graphite),
        box([hx, 1.16, s * 0.43], [0.535, 0.75, 0.023], white),
        box([hx, 1.34, s * 0.45], [0.364, 0.25, 0.035], graphite),
        box([hx, 1.34, s * 0.47], [0.312, 0.19, 0.008], "#467c90", "glazing"),
      ),
      ...Array.from({ length: 9 }, (_, j) =>
        box([hx, 0.208 + j * 0.05, s * 0.443], [0.45, 0.013, 0.016], steel),
      ),
      ...Array.from({ length: 5 }, (_, j) =>
        box(
          [hx - 0.11 + j * 0.055, 1.29 + j * 0.009, s * 0.475],
          [0.03, 0.05 + j * 0.018, 0.002],
          "#91d8cd",
        ),
      ),
      round(
        "z",
        [hx + 0.132, 1.035, s * 0.465],
        0.084,
        0.035,
        "#f7c330",
        "enamel",
      ),
      round("z", [hx + 0.132, 1.035, s * 0.495], 0.06, 0.036, red, "enamel"),
      round("z", [hx - 0.132, 1.035, s * 0.461], 0.043, 0.032, green, "enamel"),
      box([hx, 0.851, s * 0.449], [0.33, 0.026, 0.02], graphite),
    ]),
  ];
}

function creel(s) {
  return [0, 1].flatMap((i) => {
    const z = feed(s, i)[2],
      bobbin = (piece) => row(piece, 2, i * gauge);
    return [
      ...overview(
        box([centre, 1.832, z], [pitch, 0.033, 0.035], silver, "metal"),
        bobbin(round("y", [0, 1.628, z], 0.119, 0.3, ivory, "textile")),
      ),
      bobbin(round("y", [0, 1.625, z], 0.044, 0.38, "#755893", "enamel")),
      bobbin({
        ...round("y", [0, 1.792, z], 0.12, 0.031, cotton, "textile"),
        shape: "cone",
      }),
      bobbin({
        ...round("y", [0, 1.463, z], 0.12, 0.031, cotton, "textile"),
        shape: "cone",
        turn: [Math.PI, 0, 0],
      }),
      bobbin(round("y", [0, 1.812, z], 0.065, 0.016, graphite)),
    ];
  });
}

function structure(s) {
  return [
    ...overview(
      box([centre, 0.51, s * bank], [pitch, 0.039, 0.075], graphite),
      box([centre, 0.162, s * 0.249], [pitch, 0.178, 0.078], white),
      box([centre, 1.048, s * 0.18], [pitch, 0.047, 0.118], blue),
      box([centre, 0.28, s * 0.448], [pitch, 0.034, 0.092], steel),
      box([centre, 1.871, s * 0.21], [0.025, 0.026, 0.402], steel),
    ),
  ];
}

const parts = [
  part("Bed and standards", [
    ...overview(
      box([centre, 0.044, 0], [0.134, 0.088, 0.854], graphite),
      box([centre, 0.97, 0], [0.038, 1.86, 0.044], steel),
      box([centre, 0.304, 0], [pitch, 0.054, 0.44], graphite),
      box([centre, 0.064, 0], [pitch, 0.056, 0.5], steel),
    ),
    ...sides(structure),
  ]),
  part(
    "Headstock casing",
    [
      ...overview(
        box([hx, 0.052, 0], [head, 0.104, 0.847], graphite),
        box([hx, 1.622, 0], [head, 0.102, 0.847], blue),
      ),
      ...[-1, 1].map((s) =>
        box([hx + s * 0.29, 0.835, 0], [0.016, 1.47, 0.8], white),
      ),
    ],
    { once: true, clear: true },
  ),
  part("Drive guards", panels(), {
    cover: true,
    once: true,
    ...lift(0, 0.22, 0, 0.338),
  }),
  part("Headstock drive", gearbox(), {
    inside: true,
    once: true,
    ...lift(0.35, 0.75, 0, 0.195),
  }),
  part("Creel and roving bobbins", sides(creel), lift(0.13, 0.35, 0.29)),
  part(
    "Roving guides",
    sides((s) => [
      round("x", [centre, 1.225, s * 0.133], 0.014, pitch, steel),
      row(loop([0, 1.226, s * 0.145], 0.014, brass)),
    ]),
    lift(0.36, 0.5, 0.29),
  ),
  part(
    "Top arms and aprons",
    sides((s) => [
      ...overview(
        box([centre, 1.196, s * 0.155], [pitch, 0.032, 0.045], graphite),
      ),
      row(
        box([0, 1.183, s * 0.236], [0.022, 0.032, 0.18], blue, "enamel", [
          s * 0.55,
          0,
          0,
        ]),
        2,
        gauge / 2,
      ),
      row(
        box([0, 1.21, s * 0.2], [0.024, 0.029, 0.055], red, "enamel", [
          -s * 0.55,
          0,
          0,
        ]),
        2,
        gauge / 2,
      ),
      row(
        box([0, 1.127, s * 0.251], [0.03, 0.005, 0.04], graphite, "metal", [
          s * 0.55,
          0,
          0,
        ]),
      ),
      row(
        box([0, 1.103, s * 0.239], [0.03, 0.005, 0.04], graphite, "metal", [
          s * 0.55,
          0,
          0,
        ]),
      ),
    ]),
    lift(0.5, 0.65, 0.24),
  ),
  part("Three roller lines", sides(drafting), lift(0.66, 0.81, 0.122)),
  part(
    "Pneumafil suction",
    [
      ...overview(round("x", [centre, 0.95, 0], 0.145, pitch, blue)),
      ...sides((s) => [
        row(
          line([0, 0.951, s * 0.064], [0, 0.995, s * 0.253], 0.014, graphite),
        ),
        row(line([0, 0.995, s * 0.253], [0, 1.062, s * 0.281], 0.012, steel)),
      ]),
    ],
    lift(0.82, 1, 0.045),
  ),
  part(
    "Lappets and balloon control rings",
    sides((s) => [
      row(
        box(
          [gauge / 2, 0.775, s * 0.33],
          [0.002, 0.305, 0.085],
          steel,
          "metal",
        ),
      ),
      row(
        line(
          [gauge / 2, 0.92, s * 0.295],
          [gauge / 2, 0.97, s * 0.228],
          0.004,
          steel,
        ),
      ),
      round("x", [centre, 1.005, s * 0.235], 0.013, pitch, steel),
      row(line([0, 1.005, s * 0.235], [0, 1.005, s * 0.323], 0.004, silver)),
      row(loop(eye(s), 0.012, brass)),
      row(line([0, 0.855, s * 0.235], [0, 0.855, s * 0.307], 0.004, silver)),
      row(loop([0, 0.855, s * bank], 0.046, steel)),
      round("x", [centre, 0.855, s * 0.235], 0.012, pitch, graphite),
    ]),
    { clear: true, ...lift(0.21, 0.41, 0, 0.465) },
  ),
  part(
    "Doffer and cop transport",
    sides((s) => [
      ...overview(
        box([centre, 0.346, s * 0.505], [pitch, 0.046, 0.052], white),
        box([centre, 0.237, s * 0.46], [pitch, 0.033, 0.09], red),
      ),
      row(loop([0, 0.346, s * 0.462], 0.036, steel)),
      row(round("y", [0, 0.277, s * 0.462], 0.016, 0.05, green)),
      row(
        line([0, 0.32, s * 0.51], [0, 0.14, s * 0.338], 0.022, steel),
        12,
        gauge * 5,
      ),
    ]),
    lift(0, 0.2, 0, 0.292),
  ),
  part("Spindles and cops", sides(copRow), {
    ...lift(0.42, 0.68, 0.345),
    exit: [0.68, 0.81, 0.288],
  }),
  part("Ring rail, rings and travellers", sides(rail), {
    motion: traverse,
    ...lift(0.82, 1, 0, 0.162),
  }),
  part(
    "Tin roller and four-spindle tapes",
    [
      round("x", [centre, 0.43, 0], drum, pitch, steel),
      box([centre, 0.43 + drum / 2, 0], [pitch, 0.002, 0.01], brass, "metal"),
    ],
    {
      inside: true,
      motion: { kind: "turn", axis: "x", ratio: rotation, about: [0, 0.43, 0] },
    },
  ),
  part(
    "Spindle tapes",
    sides((s) => {
      const radius = whorl / 2 + 0.001,
        near = bank + radius;
      // One closed tape passes above and below the tin roller and round
      // two adjacent whorls on each bank. Break the loop at the tangents.
      const run = [
        [-radius, 0.43 + drum / 2, 0],
        [-radius, 0.43, s * bank],
        [0, 0.43, s * near],
        [gauge, 0.43, s * near],
        [gauge + radius, 0.43, s * bank],
        [gauge + radius, 0.43 - drum / 2, 0],
      ];
      const pieces = run
        .slice(1)
        .map((p, i) => row(line(run[i], p, 0.004, graphite), 2));
      pieces.push(
        row(
          moving((a) => {
            const u = ((a * rotation * drum) / (2 * bank)) % 1;
            const t = s === 1 ? u : 1 - u;
            const p = run[0].map((v, i) => v + (run[1][i] - v) * t);
            return box(p, [0.006, 0.006, 0.017], brass);
          }),
          2,
        ),
      );
      return pieces;
    }),
    { inside: true },
  ),
  part("Roving and yarn", sides(strand), { work: true }),
];

// The inspection cuts through the service cabinets next to the first bay.
// The remaining housing and winder link retain their floor footprint.
export const ringFrame = machineModels.define("ring-frame", {
  names,
  size: [plan.length, height, plan.width],
  basis:
    sources
      .map(({ title, url, gives }) => title + " " + url + " " + gives)
      .join(" ") +
    " " +
    limits,
  simplified: limits,
  section: {
    length,
    pitch,
    count: sectionCount,
    offset: (-(sectionCount - 1) * pitch) / 2 - centre,
    ends: [
      box(
        [-(plan.length - end + head + 0.03) / 2, 0.787, 0],
        [end - head - 0.03, 1.574, 0.826],
        white,
      ),
      box([(plan.length - end) / 2, 0.718, 0], [end, 1.436, 0.832], blue),
      box([(plan.length - end) / 2, 1.49, 0], [end, 0.108, 0.832], white),
    ],
  },
  moments: steps.map(([step, from]) => ({ step, from })),
  parts,
});
