// The yard's machines, each drawn once for the park and the Library. In the
// Library every machine comes apart into the assemblies named here, and its
// inside is drawn as well. Places are those of shared/service-layout.js; the
// sizes are design dimensions in metres inside those plots, in the
// proportions of the makers' sheets named in core/outdoor-objects.js.
import * as T from "three";
import {
  boltRing,
  bushing,
  flange,
  ladder,
  louvre,
  machine,
  pipe,
  railing,
  valve,
} from "./outdoor-kit.js";

const C = Object.freeze({
  concrete: "#aeaaa0",
  wall: "#b3ada0",
  stain: "#8f8b7e",
  iron: "#2f3a3f",
  steel: "#6d7b7f",
  zinc: "#b6bfbd",
  alu: "#cfd5d3",
  tank: "#7f8f8c",
  copper: "#b4703a",
  brass: "#cda24a",
  safety: "#e0b133",
  red: "#b23327",
  steam: "#c9ced0",
  gas: "#d9b23c",
  water: "#3f7f95",
  black: "#1a1e20",
  cream: "#d3ceb8",
  green: "#3f6b52",
  blue: "#2f628c",
});
const QUARTER = Math.PI / 2;

// A lattice of small feet, chequer plate or gravel is left to the surfaces;
// these are the pieces that several machines repeat.
function plinth(b, w, l, h = 0.22, tint = C.concrete) {
  b.box(0, h / 2, 0, w, h, l, tint, "concrete");
  b.box(0, h - 0.015, 0, w + 0.04, 0.03, l + 0.04, "#c3bfb4", "concrete");
}
// A cabinet door on the face that looks along local +z: leaf, hinges, lock.
function door(b, x, y, z, w, h, tint, { handle = 1, vent = 0 } = {}) {
  b.box(x, y, z + 0.012, w, h, 0.025, tint, "metal");
  b.box(x, y, z + 0.002, w + 0.03, h + 0.03, 0.012, "#3a4446", "metal");
  for (const v of [-0.34, 0.34])
    b.cyl(
      x - handle * (w / 2 - 0.01),
      y + v * h,
      z + 0.035,
      0.03,
      0.1,
      0.03,
      "#dfe3e0",
      "metal",
    );
  b.box(
    x + handle * (w / 2 - 0.08),
    y,
    z + 0.04,
    0.035,
    0.19,
    0.04,
    C.black,
    "metal",
  );
  if (vent)
    louvre(b, x, y - h * 0.3, z + 0.03, w * 0.66, h * 0.2, {
      tint,
      step: 0.05,
    });
}
// A warning triangle, the sign every live enclosure carries.
function danger(b, x, y, z, size = 0.24) {
  b.box(x, y, z + 0.005, size, size, 0.01, "#f2c21c");
  b.beam(
    [x + size * 0.1, y + size * 0.34, z + 0.016],
    [x - size * 0.06, y, z + 0.016],
    size * 0.1,
    C.black,
    "enamel",
    "box",
  );
  b.beam(
    [x + size * 0.07, y + 0.01, z + 0.016],
    [x - size * 0.1, y - size * 0.34, z + 0.016],
    size * 0.1,
    C.black,
    "enamel",
    "box",
  );
}

// ---- Power -----------------------------------------------------------------

// An oil-filled distribution transformer under its line gantry.
function transformer(batch, options) {
  const m = machine(batch, options, [options.x ?? -45, 0, -21]),
    base = m.part("Bund and rails", -0.6);
  // A bund round the gravel bed keeps any spilt oil in.
  base.box(0, 0.08, 0, 5, 0.16, 4.5, C.concrete, "concrete");
  for (const s of [-1, 1]) {
    base.box(0, 0.3, s * 2.17, 5, 0.3, 0.16, C.wall, "concrete");
    base.box(s * 2.42, 0.3, 0, 0.16, 0.3, 4.5, C.wall, "concrete");
    base.box(0, 0.36, s * 0.55, 3.6, 0.14, 0.09, C.steel, "metal");
  }
  base.box(0, 0.2, 0, 4.66, 0.1, 4.16, "#8d8a83", "concrete");
  for (let i = 0; i < 260; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i / 260) * 2.5;
    const px = Math.cos(a) * r * 0.93,
      pz = Math.sin(a) * r * 0.82;
    if (m.specimen)
      base.add(
        "crownLow",
        px,
        0.25,
        pz,
        0.13,
        0.08,
        0.11,
        i % 3 ? "#9c9890" : "#7c7972",
        "concrete",
        i,
        i * 2,
        0,
      );
  }

  const tank = m.part("Oil tank", 0, { cover: true }),
    L = 2.3,
    W = 1.05,
    low = 0.55,
    high = 2.35,
    mid = (low + high) / 2;
  tank.box(0, mid, 0, L, high - low, W, C.tank, "metal");
  for (const x of [-0.9, -0.3, 0.3, 0.9])
    for (const s of [-1, 1])
      tank.box(
        x,
        mid,
        s * (W / 2 + 0.025),
        0.07,
        high - low - 0.08,
        0.05,
        "#71807d",
        "metal",
      );
  tank.box(0, high + 0.03, 0, L + 0.18, 0.06, W + 0.18, "#71807d", "metal");
  for (let x = -L / 2; x <= L / 2 + 0.01; x += L / 12)
    for (const s of [-1, 1])
      tank.cyl(
        x,
        high + 0.07,
        s * (W / 2 + 0.05),
        0.04,
        0.05,
        0.04,
        C.zinc,
        "metal",
      );
  // Skid, wheels, lifting lugs, drain valve and the rating plate.
  for (const s of [-1, 1]) {
    tank.box(0, low - 0.05, s * 0.4, L * 0.92, 0.12, 0.12, C.iron, "metal");
    for (const x of [-0.75, 0.75])
      tank.cyl(x, 0.5, s * 0.55, 0.2, 0.09, 0.2, C.iron, "metal", QUARTER);
    for (const x of [-L / 2 + 0.16, L / 2 - 0.16])
      tank.add(
        "ring",
        x,
        high + 0.13,
        s * 0.38,
        0.17,
        0.17,
        0.3,
        C.iron,
        "metal",
      );
  }
  valve(tank, [L / 2 + 0.12, low + 0.16, 0.3], 0.07, C.steel);
  tank.box(L / 2 + 0.012, 1.75, 0, 0.02, 0.26, 0.38, "#dfe3e0", "metal");
  tank.box(L / 2 + 0.1, 1.15, -0.25, 0.2, 0.6, 0.45, C.zinc, "metal");
  tank.box(L / 2 + 0.21, 1.2, -0.25, 0.02, 0.44, 0.34, "#9aa5a4", "metal");

  // Radiator banks on both long sides, joined to the tank by headers.
  for (const s of [-1, 1]) {
    const fins = m.part(s < 0 ? "Front radiators" : "Rear radiators", [
      0,
      0,
      s * 1.4,
    ]);
    for (const c of [-0.78, 0, 0.78]) {
      for (let i = 0; i < 10; i++)
        fins.box(
          c + (i - 4.5) * 0.064,
          mid,
          s * (W / 2 + 0.42),
          0.018,
          1.36,
          0.46,
          "#8b9a97",
          "metal",
        );
      for (const y of [mid - 0.6, mid + 0.6]) {
        fins.beam(
          [c - 0.33, y, s * (W / 2 + 0.3)],
          [c + 0.33, y, s * (W / 2 + 0.3)],
          0.1,
          C.tank,
        );
        fins.beam([c, y, s * (W / 2)], [c, y, s * (W / 2 + 0.3)], 0.1, C.tank);
        flange(fins, [c, y, s * (W / 2 + 0.07)], [c, y, s * 2], 0.1, C.steel);
      }
    }
  }

  // The conservator, with its breather, and the relay in its pipe.
  const top = m.part("Conservator", [1.2, 1.1, 0]);
  top.cyl(0.98, high + 0.72, 0, 0.5, 1.25, 0.5, C.tank, "metal", QUARTER);
  for (const s of [-1, 1]) {
    top.cyl(
      0.98,
      high + 0.72,
      s * 0.63,
      0.54,
      0.03,
      0.54,
      "#71807d",
      "metal",
      QUARTER,
    );
    top.box(0.98, high + 0.28, s * 0.4, 0.09, 0.5, 0.06, C.iron, "metal");
  }
  top.cyl(
    0.98,
    high + 0.72,
    -0.66,
    0.24,
    0.03,
    0.24,
    "#eef0ea",
    "enamel",
    QUARTER,
  );
  top.box(1.0, high + 0.74, -0.68, 0.02, 0.1, 0.01, C.red);
  pipe(
    top,
    [
      [0.75, high + 0.62, 0],
      [0.4, high + 0.5, 0],
      [0.22, high + 0.06, 0],
    ],
    0.07,
    C.steel,
  );
  top.box(0.5, high + 0.54, 0, 0.18, 0.15, 0.14, "#4c5a5c", "metal");
  pipe(
    top,
    [
      [1.2, high + 0.62, 0.3],
      [1.42, high + 0.5, 0.3],
      [1.42, 1.7, 0.3],
    ],
    0.035,
    C.steel,
    { flanged: false },
  );
  top.cyl(1.42, 1.55, 0.3, 0.13, 0.3, 0.13, "#4a7fb5", "glazing");

  const terminals = m.part("Bushings", 2);
  for (const j of [-1, 0, 1])
    bushing(terminals, j * 0.42 - 0.35, -0.26, high + 0.06, high + 0.62, 0.24);
  for (const j of [-1.5, -0.5, 0.5, 1.5])
    bushing(terminals, j * 0.26 - 0.35, 0.28, high + 0.06, high + 0.3, 0.15, {
      sheds: 4,
      glaze: "#8a5a45",
    });
  // Off-load tap switch and a thermometer pocket.
  terminals.cyl(-1.02, high + 0.13, 0, 0.1, 0.14, 0.1, C.steel, "metal");
  terminals.add(
    "ring",
    -1.02,
    high + 0.22,
    0,
    0.24,
    0.24,
    0.3,
    C.red,
    "metal",
    QUARTER,
  );

  const gantry = m.part("Line gantry", [0, 0.4, 2.6]);
  for (const x of [-2, 2]) {
    for (const [dx, dz] of [
      [-0.11, -0.11],
      [0.11, -0.11],
      [-0.11, 0.11],
      [0.11, 0.11],
    ])
      gantry.box(x + dx, 2.45, 2 + dz, 0.05, 4.9, 0.05, C.zinc, "metal");
    for (let y = 0.4; y < 4.6; y += 0.42)
      for (const s of [-1, 1]) {
        gantry.beam(
          [x - 0.11, y, 2 + s * 0.11],
          [x + 0.11, y + 0.42, 2 + s * 0.11],
          0.025,
          C.zinc,
          "metal",
          "box",
        );
        gantry.beam(
          [x + s * 0.11, y, 1.89],
          [x + s * 0.11, y + 0.42, 2.11],
          0.025,
          C.zinc,
          "metal",
          "box",
        );
      }
  }
  for (const y of [4.22, 4.5])
    gantry.box(0, y, 2, 4.4, 0.06, 0.09, C.zinc, "metal");
  for (const j of [-1, 0, 1]) {
    const x = j * 1.1;
    bushing(gantry, x, 2, 4.55, 4.95, 0.17, { sheds: 5 });
    // Jumpers hang from the line down to the terminals.
    const from = [x, 5.08, 2],
      to = [j * 0.42 - 0.35, high + 0.76, -0.26],
      at = (t) =>
        from.map(
          (v, k) =>
            v + (to[k] - v) * t - (k === 1 ? Math.sin(t * Math.PI) * 0.35 : 0),
        );
    for (let i = 0; i < 6; i++)
      gantry.beam(
        at(i / 6),
        at((i + 1) / 6),
        0.028,
        C.copper,
        "metal",
        "cylLow",
      );
  }
  danger(gantry.at(-2, 1.7, 1.86, Math.PI), 0, 0, 0, 0.3);

  m.inside("Core and windings", [0, 3.4, 0], (b) => {
    b.box(0, low + 0.28, 0, 1.9, 0.3, 0.34, "#59636a", "metal");
    b.box(0, high - 0.32, 0, 1.9, 0.3, 0.34, "#59636a", "metal");
    for (const x of [-0.66, 0, 0.66]) {
      b.box(x, mid, 0, 0.26, 1.2, 0.3, "#59636a", "metal");
      b.cyl(x, mid, 0, 0.6, 1.02, 0.6, C.copper, "metal");
      for (let y = -0.46; y <= 0.47; y += 0.115)
        b.cyl(x, mid + y, 0, 0.625, 0.03, 0.625, "#8a5026", "metal");
      b.cyl(x, high - 0.02, -0.15, 0.04, 0.3, 0.04, C.copper, "metal");
    }
  });
  m.finish();
}

// A standby set in a silenced container, its radiator at the east end.
function generator(batch, options) {
  const m = machine(batch, options, [-23, 0, -20]),
    L = 10.4,
    W = 3.3,
    base = 0.5,
    H = 2.75,
    top = base + H,
    skid = m.part("Base tank", -0.9);
  skid.box(0, 0.1, 0, L + 0.5, 0.2, W + 0.7, C.concrete, "concrete");
  for (const s of [-1, 1])
    skid.box(0, 0.35, s * (W / 2 - 0.1), L, 0.3, 0.16, C.iron, "metal");
  skid.box(-0.6, 0.34, 0, L * 0.72, 0.24, W - 0.4, "#39464a", "metal");
  for (let x = -L / 2 + 0.5; x < L / 2; x += 1.9)
    skid.box(x, 0.35, 0, 0.14, 0.28, W - 0.3, C.iron, "metal");

  const shell = m.part("Silenced enclosure", [0, 3.2, 0], { cover: true }),
    paint = "#c8cabb",
    rib = "#b6b9a9";
  for (const s of [-1, 1]) {
    shell.box(0, base + H / 2, s * (W / 2), L, H, 0.05, paint, "metal");
    for (const y of [base + 0.06, top - 0.06])
      shell.box(0, y, s * (W / 2 + 0.03), L, 0.13, 0.08, rib, "metal");
    for (const x of [-L / 2, L / 2])
      shell.box(x, base + H / 2, s * (W / 2), 0.16, H, 0.16, rib, "metal");
    // Corrugated walls between the doors.
    for (let x = -L / 2 + 0.2; x < L / 2 - 0.1; x += 0.24)
      shell.box(
        x,
        base + H / 2,
        s * (W / 2 + 0.03),
        0.11,
        H - 0.24,
        0.045,
        rib,
        "metal",
      );
    const face = shell.at(0, 0, s * (W / 2 + 0.055), s < 0 ? Math.PI : 0);
    for (const x of [-3.5, -1.2, 1.1]) {
      for (const d of [-0.52, 0.52])
        door(face, x + d, base + 1.28, 0, 1, 2.2, "#d4d6c8", {
          handle: -Math.sign(d),
        });
      louvre(face, x - 0.52, base + 0.75, 0.04, 0.74, 0.7, {
        tint: "#bcbfb0",
        step: 0.07,
      });
      louvre(face, x + 0.52, base + 0.75, 0.04, 0.74, 0.7, {
        tint: "#bcbfb0",
        step: 0.07,
      });
    }
    danger(face, -2.35, base + 2.2, 0.03, 0.26);
  }
  // The control window and its red stop button face the yard road.
  const front = shell.at(0, 0, -W / 2 - 0.06, Math.PI);
  front.box(-3.3, base + 1.5, 0.02, 1, 1.5, 0.05, rib, "metal");
  front.box(-3.3, base + 1.75, 0.05, 0.72, 0.55, 0.03, "#22343c", "glazing");
  front.box(-3.42, base + 1.84, 0.07, 0.3, 0.2, 0.01, "#9fd0b8");
  for (let i = 0; i < 4; i++)
    front.cyl(
      -3.1 + (i % 2) * 0.1,
      base + 1.86 - Math.floor(i / 2) * 0.12,
      0.07,
      0.05,
      0.02,
      0.05,
      ["#4fa868", C.red, "#e0b133", "#4fa868"][i],
      "enamel",
      QUARTER,
    );
  front.box(-3.3, base + 1.2, 0.05, 0.2, 0.2, 0.06, C.safety);
  front.cyl(-3.3, base + 1.2, 0.1, 0.11, 0.07, 0.11, C.red, "enamel", QUARTER);
  shell.box(0, top + 0.04, 0, L + 0.1, 0.08, W + 0.12, rib, "metal");
  for (let x = -L / 2 + 0.3; x < L / 2; x += 0.42)
    shell.box(x, top + 0.095, 0, 0.16, 0.035, W - 0.1, paint, "metal");
  for (const x of [-L / 2, L / 2])
    for (const s of [-1, 1])
      for (const y of [base, top])
        shell.box(x, y, s * (W / 2), 0.2, 0.15, 0.2, C.iron, "metal");
  for (const [x, yaw] of [
    [L / 2 + 0.03, QUARTER],
    [-L / 2 - 0.03, -QUARTER],
  ])
    louvre(shell.at(x, 0, 0, yaw), 0, base + H / 2, 0, W - 0.5, H - 0.5, {
      tint: "#a9ad9e",
      step: 0.14,
      tilt: 0.85,
    });

  const roof = m.part("Exhaust silencer", [0, 5, 0]);
  roof.cyl(
    -1.6,
    top + 0.55,
    0.2,
    0.72,
    2.9,
    0.72,
    C.zinc,
    "metal",
    0,
    0,
    QUARTER,
  );
  for (const x of [-3.05, -0.15])
    roof.cyl(
      x,
      top + 0.55,
      0.2,
      0.76,
      0.06,
      0.76,
      C.steel,
      "metal",
      0,
      0,
      QUARTER,
    );
  for (const x of [-2.5, -0.7])
    roof.box(x, top + 0.17, 0.2, 0.12, 0.3, 0.7, C.iron, "metal");
  pipe(
    roof,
    [
      [0.9, top, 0.2],
      [0.9, top + 0.55, 0.2],
      [-0.15, top + 0.55, 0.2],
    ],
    0.26,
    C.steel,
  );
  pipe(
    roof,
    [
      [-3.05, top + 0.55, 0.2],
      [-3.6, top + 0.55, 0.2],
      [-3.6, top + 1.75, 0.2],
    ],
    0.26,
    C.steel,
  );
  // A hinged flap keeps the rain out of the tail pipe.
  roof.box(
    -3.66,
    top + 1.84,
    0.2,
    0.34,
    0.02,
    0.32,
    C.iron,
    "metal",
    0,
    0,
    0.55,
  );

  m.inside("Engine and alternator", [0, 0, -3.4], (b) => {
    b.box(1, base + 0.72, 0, 2.9, 0.75, 0.95, "#3d6b55", "metal");
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        b.box(
          -0.2 + i * 0.46,
          base + 1.24,
          s * 0.34,
          0.38,
          0.34,
          0.34,
          "#4b7d65",
          "metal",
          s * 0.5,
        );
        b.cyl(
          -0.2 + i * 0.46,
          base + 1.1,
          s * 0.62,
          0.09,
          0.3,
          0.09,
          "#7a3f2c",
          "metal",
          QUARTER,
        );
      }
    b.cyl(
      1,
      base + 1.55,
      0,
      0.22,
      2.5,
      0.22,
      "#8f3a28",
      "metal",
      0,
      0,
      QUARTER,
    );
    for (const s of [-1, 1])
      b.cyl(
        2.1,
        base + 1.68,
        s * 0.3,
        0.42,
        0.28,
        0.42,
        C.zinc,
        "metal",
        0,
        0,
        QUARTER,
      );
    b.box(1, base + 0.25, 0, 2.6, 0.3, 0.7, "#2c4a3c", "metal");
    b.cyl(
      -1.5,
      base + 0.82,
      0,
      1.15,
      1.7,
      1.15,
      C.steel,
      "metal",
      0,
      0,
      QUARTER,
    );
    for (let i = 0; i < 9; i++)
      b.cyl(
        -2.2 + i * 0.17,
        base + 0.82,
        0,
        1.19,
        0.05,
        1.19,
        "#586669",
        "metal",
        0,
        0,
        QUARTER,
      );
    b.box(-1.5, base + 1.55, 0, 0.9, 0.5, 0.8, C.zinc, "metal");
    b.box(3.9, base + 1.3, 0, 0.3, 2.2, 2.4, "#4a5457", "metal");
    for (let z = -1.1; z <= 1.1; z += 0.11)
      b.box(4.06, base + 1.3, z, 0.02, 2, 0.05, C.alu, "metal");
  });
  if (m.specimen)
    m.turning(
      "Radiator fan",
      [2.4, 0, -1.2],
      [3.45, base + 1.25, 0],
      "x",
      9,
      (b) => {
        b.cyl(0, 0, 0, 0.3, 0.16, 0.3, C.iron, "metal", 0, 0, QUARTER);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          b.add(
            "box",
            0,
            Math.cos(a) * 0.5,
            Math.sin(a) * 0.5,
            0.03,
            0.74,
            0.24,
            C.safety,
            "metal",
            a,
            0.45,
          );
        }
      },
    );
  m.finish();
}

// One panel of the indoor switchboard line, three functional units wide.
function switchgear(batch, options) {
  const m = machine(batch, options, [options.x ?? -15.8, 0, -23.4], Math.PI),
    frame = m.part("Cubicles", 0, { cover: true }),
    fronts = m.part("Front panels", [0, 0, 1.6]),
    grey = "#c9cdc8",
    W = 1.56,
    D = 1.05,
    H = 2.1,
    y0 = 0.2;
  frame.box(0, y0 / 2, 0, W + 0.1, y0, D + 0.3, C.concrete, "concrete");
  for (const s of [-1, 1])
    frame.box((s * W) / 2, y0 + H / 2, 0, 0.03, H, D, grey, "metal");
  frame.box(0, y0 + H / 2, -D / 2, W, H, 0.03, grey, "metal");
  frame.box(0, y0 + H, 0, W + 0.04, 0.05, D + 0.04, "#aeb4af", "metal");
  // The busbar chamber and the pressure flaps along the top.
  frame.box(0, y0 + H + 0.22, -0.1, W, 0.4, D * 0.7, "#b8beb8", "metal");
  for (let i = 0; i < 3; i++)
    frame.box(
      (i - 1) * 0.52,
      y0 + H + 0.43,
      -0.1,
      0.4,
      0.03,
      0.5,
      "#8d9691",
      "metal",
    );
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.52,
      z = D / 2;
    door(fronts, x, y0 + 0.5, z, 0.48, 0.92, "#d8dbd5", { vent: 1 });
    fronts.box(x, y0 + 1.23, z + 0.01, 0.48, 0.46, 0.04, "#e6e8e2", "metal");
    door(fronts, x, y0 + 1.78, z, 0.48, 0.56, "#d8dbd5");
    // The mimic line, with the switch symbol and its lever socket.
    fronts.box(x, y0 + 1.23, z + 0.034, 0.018, 0.44, 0.006, C.blue);
    fronts.cyl(
      x,
      y0 + 1.3,
      z + 0.036,
      0.11,
      0.008,
      0.11,
      "#f5f6f2",
      "enamel",
      QUARTER,
    );
    fronts.box(
      x,
      y0 + 1.3,
      z + 0.044,
      0.014,
      0.1,
      0.004,
      i === 1 ? C.green : C.red,
      "enamel",
      0,
      0,
      i === 1 ? 0.7 : 0,
    );
    fronts.cyl(
      x + 0.14,
      y0 + 1.16,
      z + 0.04,
      0.06,
      0.02,
      0.06,
      C.black,
      "metal",
      QUARTER,
    );
    fronts.box(
      x - 0.14,
      y0 + 1.15,
      z + 0.036,
      0.1,
      0.07,
      0.01,
      "#23303a",
      "glazing",
    );
    // Meter, protection relay and lamps in the low-voltage compartment.
    fronts.box(
      x - 0.05,
      y0 + 1.86,
      z + 0.035,
      0.2,
      0.17,
      0.03,
      "#2b3639",
      "glazing",
    );
    fronts.box(x - 0.05, y0 + 1.87, z + 0.053, 0.13, 0.07, 0.004, "#a7d8b9");
    for (let k = 0; k < 3; k++)
      fronts.cyl(
        x - 0.12 + k * 0.08,
        y0 + 1.66,
        z + 0.04,
        0.035,
        0.025,
        0.035,
        [C.red, "#4fa868", "#e0b133"][k],
        "enamel",
        QUARTER,
      );
    danger(fronts, x - 0.12, y0 + 0.78, z + 0.03, 0.13);
  }
  m.inside("Breakers and busbars", [0, 0, 3], (b) => {
    for (const k of [-1, 0, 1])
      b.box(
        0,
        y0 + H + 0.2 + k * 0.1,
        -0.15 + k * 0.12,
        W - 0.1,
        0.05,
        0.02,
        C.copper,
        "metal",
      );
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.52;
      for (const k of [-1, 0, 1]) {
        b.cyl(x + k * 0.13, y0 + 1.2, -0.12, 0.1, 0.5, 0.1, "#a44a36");
        b.box(
          x + k * 0.13,
          y0 + 1.72,
          -0.12,
          0.03,
          0.56,
          0.02,
          C.copper,
          "metal",
        );
        b.cyl(x + k * 0.13, y0 + 0.45, -0.12, 0.055, 0.9, 0.055, C.black);
      }
      b.box(x, y0 + 1.2, 0.18, 0.42, 0.46, 0.26, "#8d9691", "metal");
    }
  });
  m.finish();
}

// ---- Steam -----------------------------------------------------------------

// A three-pass fire-tube boiler: burner to the west, smoke box to the east.
function boiler(batch, options) {
  const m = machine(batch, options, [options.x ?? 18, 0, options.z ?? -20.4]),
    R = 1.14,
    L = 4.9,
    cy = 1.78,
    skid = m.part("Skid and feed pump", -0.9),
    shell = m.part("Lagged shell", 0, { cover: true });
  for (const s of [-1, 1])
    skid.box(0, 0.19, s * 0.92, 6.5, 0.24, 0.16, C.iron, "metal");
  for (const x of [-3.1, -1.7, 0, 1.7, 3.1])
    skid.box(x, 0.17, 0, 0.14, 0.18, 1.9, C.iron, "metal");
  for (const x of [-1.6, 1.6]) {
    skid.box(x, 0.56, 0, 0.24, 0.56, 1.7, C.steel, "metal");
    for (const s of [-1, 1])
      skid.beam(
        [x, 0.34, s * 0.95],
        [x, 1.02, s * 0.84],
        0.2,
        C.steel,
        "metal",
        "box",
      );
  }
  // Two vertical feed pumps, one on duty, with their pipe to the drum.
  for (const x of [0.35, 0.95]) {
    skid.box(x, 0.36, -1.42, 0.36, 0.1, 0.36, C.iron, "metal");
    skid.cyl(x, 0.72, -1.42, 0.17, 0.62, 0.17, C.alu, "metal");
    skid.cyl(x, 1.17, -1.42, 0.24, 0.32, 0.24, C.blue, "metal");
    skid.cyl(x, 1.35, -1.42, 0.2, 0.05, 0.2, C.black, "metal");
    valve(skid, [x, 0.48, -1.72], 0.055, C.steel);
  }
  skid.box(0.65, 0.3, -1.42, 1.3, 0.06, 0.6, C.iron, "metal");
  pipe(
    skid,
    [
      [0.35, 0.46, -1.6],
      [0.95, 0.46, -1.6],
      [1.5, 0.46, -1.6],
      [1.5, 1.4, -1.5],
      [1.5, 1.55, -1.1],
    ],
    0.07,
    C.water,
  );

  const lag = "#c4cac8",
    band = "#8d9796";
  shell.cyl(0, cy, 0, R * 2, L, R * 2, lag, "metal", 0, 0, QUARTER);
  for (const x of [-2.1, -1.05, 0, 1.05, 2.1])
    shell.cyl(
      x,
      cy,
      0,
      R * 2 + 0.03,
      0.06,
      R * 2 + 0.03,
      band,
      "metal",
      0,
      0,
      QUARTER,
    );
  shell.box(0, cy, -R - 0.005, L * 0.96, 0.05, 0.02, band, "metal");
  // End plates: the burner front, and two hinged smoke-box doors.
  for (const s of [-1, 1]) {
    shell.cyl(
      s * (L / 2 + 0.05),
      cy,
      0,
      R * 2 + 0.16,
      0.1,
      R * 2 + 0.16,
      C.iron,
      "metal",
      0,
      0,
      QUARTER,
    );
    boltRing(shell, [s * (L / 2 + 0.115), cy, 0], R + 0.02, 24, 0.055, C.zinc);
  }
  const front = m.part("Burner and gas train", [-2.6, 0, 0]),
    fx = -L / 2 - 0.1;
  front.cyl(
    fx - 0.06,
    cy,
    0,
    R * 1.94,
    0.1,
    R * 1.94,
    "#56666a",
    "metal",
    0,
    0,
    QUARTER,
  );
  front.cyl(
    fx - 0.24,
    cy - 0.2,
    0,
    0.86,
    0.32,
    0.86,
    C.iron,
    "metal",
    0,
    0,
    QUARTER,
  );
  front.cyl(
    fx - 0.62,
    cy - 0.2,
    0,
    0.6,
    0.5,
    0.6,
    C.blue,
    "metal",
    0,
    0,
    QUARTER,
  );
  front.cyl(
    fx - 0.72,
    cy - 0.1,
    -0.42,
    0.78,
    0.3,
    0.78,
    C.blue,
    "metal",
    QUARTER,
  );
  front.cyl(
    fx - 0.72,
    cy - 0.1,
    -0.72,
    0.3,
    0.34,
    0.3,
    C.steel,
    "metal",
    QUARTER,
  );
  for (let i = 0; i < 7; i++)
    front.cyl(
      fx - 0.72,
      cy - 0.1,
      -0.62 - i * 0.035,
      0.34,
      0.012,
      0.34,
      C.iron,
      "metal",
      QUARTER,
    );
  front.box(fx - 0.62, cy + 0.24, 0.1, 0.44, 0.3, 0.34, "#e3e5df", "metal");
  front.cyl(
    fx - 0.02,
    cy + 0.55,
    0.4,
    0.17,
    0.2,
    0.17,
    C.brass,
    "metal",
    0,
    0,
    QUARTER,
  );
  pipe(
    front,
    [
      [fx - 0.62, cy - 0.46, 0],
      [fx - 0.62, 0.62, 0],
      [fx - 0.62, 0.62, 1.5],
      [fx + 1.3, 0.62, 1.5],
    ],
    0.11,
    C.gas,
  );
  valve(front, [fx - 0.62, 0.62, 0.75], 0.11, C.gas, C.red);
  front.box(fx - 0.62, 0.78, 1.2, 0.2, 0.26, 0.2, C.iron, "metal");
  front.cyl(
    fx - 0.62,
    0.98,
    0.45,
    0.16,
    0.05,
    0.16,
    "#eef0ea",
    "enamel",
    0,
    0,
    QUARTER,
  );

  const rear = m.part("Smoke box doors", [2.4, 0, 0]),
    rx = L / 2 + 0.16;
  for (const s of [-1, 1]) {
    rear.box(rx, cy + 0.1, s * 0.5, 0.06, 1.66, 0.96, "#56666a", "metal");
    for (const y of [-0.5, 0.1, 0.7])
      rear.box(rx + 0.05, cy + y, s * 0.72, 0.05, 0.08, 0.5, C.iron, "metal");
    for (const y of [-0.55, 0.75])
      rear.cyl(rx + 0.05, cy + y, s * 1.0, 0.08, 0.2, 0.08, C.zinc, "metal");
    rear.add(
      "ring",
      rx + 0.09,
      cy + 0.1,
      s * 0.13,
      0.18,
      0.18,
      0.4,
      C.zinc,
      "metal",
      0,
      QUARTER,
    );
  }

  // What stands on the drum: main valve, safety valves, manhole, walkway.
  const crown = m.part("Steam fittings", 2.2),
    drum = cy + R;
  pipe(
    crown,
    [
      [0, drum - 0.02, 0],
      [0, drum + 0.34, 0],
    ],
    0.2,
    C.steam,
  );
  valve(crown, [0, drum + 0.5, 0], 0.17, C.iron, C.red, "x");
  for (const x of [-0.95, -0.55]) {
    crown.cyl(x, drum + 0.14, 0, 0.13, 0.3, 0.13, C.brass, "metal");
    crown.cyl(x, drum + 0.42, 0, 0.17, 0.3, 0.17, C.brass, "metal");
    crown.cyl(x, drum + 0.62, 0, 0.09, 0.12, 0.09, C.iron, "metal");
    pipe(
      crown,
      [
        [x, drum + 0.36, 0],
        [x, drum + 0.36, 0.34],
        [x, drum + 1.05, 0.34],
      ],
      0.1,
      C.steam,
      { flanged: false },
    );
  }
  crown.cyl(0.85, drum + 0.1, 0, 0.56, 0.22, 0.56, C.steel, "metal");
  crown.cyl(0.85, drum + 0.23, 0, 0.66, 0.06, 0.66, C.iron, "metal");
  boltRing(crown, [0.85, drum + 0.27, 0], 0.28, 12, 0.045, C.zinc, "y");
  for (const z of [0.52, 0.92])
    crown.box(0, drum + 0.02, z, 4.6, 0.05, 0.36, C.steel, "metal");
  for (const x of [-2.1, -0.7, 0.7, 2.1])
    crown.beam([x, drum, 1.05], [x, cy + 0.55, 1.02], 0.06, C.steel);
  railing(crown, [-2.3, drum + 0.04, 1.1], [2.3, drum + 0.04, 1.1], {
    toe: true,
  });
  ladder(crown.at(-2.55, 0, 0.78, -QUARTER), 0, 0, 0.3, drum + 0.02);

  // Water gauge glasses, pressure gauge and the control cabinet.
  const gauges = m.part("Gauges and control panel", [0, 0, -1.8]);
  for (const x of [-1.75, -1.4]) {
    gauges.cyl(x, cy + 0.35, -R - 0.16, 0.05, 0.72, 0.05, "#bfe0e4", "glazing");
    for (const y of [0.02, 0.68]) {
      gauges.beam(
        [x, cy + y, -R + 0.12],
        [x, cy + y, -R - 0.18],
        0.06,
        C.brass,
      );
      gauges.add(
        "sphere",
        x,
        cy + y,
        -R - 0.16,
        0.1,
        0.1,
        0.1,
        C.brass,
        "metal",
      );
    }
  }
  gauges.cyl(
    -1.02,
    cy + 0.72,
    -R - 0.06,
    0.3,
    0.06,
    0.3,
    C.black,
    "metal",
    QUARTER,
  );
  gauges.cyl(
    -1.02,
    cy + 0.72,
    -R - 0.095,
    0.26,
    0.01,
    0.26,
    "#f5f6f0",
    "enamel",
    QUARTER,
  );
  gauges.box(
    -1.0,
    cy + 0.75,
    -R - 0.103,
    0.014,
    0.1,
    0.004,
    C.red,
    "enamel",
    0,
    0,
    0.6,
  );
  const panel = gauges.at(-2.5, 0, -1.48, Math.PI);
  panel.box(0, 1.12, -0.16, 0.74, 1.66, 0.34, "#d8dbd5", "metal");
  door(panel, 0, 1.12, 0.01, 0.7, 1.6, "#e3e5df");
  panel.box(0, 1.56, 0.03, 0.34, 0.24, 0.02, "#1f3038", "glazing");
  for (let i = 0; i < 4; i++)
    panel.cyl(
      -0.18 + i * 0.12,
      1.3,
      0.035,
      0.045,
      0.03,
      0.045,
      ["#4fa868", C.red, "#e0b133", C.blue][i],
      "enamel",
      QUARTER,
    );
  panel.cyl(0, 1.06, 0.045, 0.09, 0.05, 0.09, C.red, "enamel", QUARTER);

  const pipes = m.part("Steam and flue pipes", 3.4);
  pipe(
    pipes,
    [
      [0, drum + 0.66, 0],
      [0, 4.04, 0],
      [0, 4.04, -2.9],
    ],
    0.22,
    C.steam,
  );
  pipe(
    pipes,
    [
      [2.05, drum - 0.1, 0],
      [2.05, 3.62, 0],
      [2.05, 3.62, 2.25],
    ],
    0.5,
    C.zinc,
  );

  m.inside("Furnace and fire tubes", [0, 0, 3.6], (b) => {
    b.cyl(
      -0.15,
      cy - 0.34,
      0,
      0.94,
      L - 0.5,
      0.94,
      "#8c5140",
      "metal",
      0,
      0,
      QUARTER,
    );
    for (let i = 0; i < 12; i++)
      b.cyl(
        -2.1 + i * 0.36,
        cy - 0.34,
        0,
        0.99,
        0.05,
        0.99,
        "#7a4435",
        "metal",
        0,
        0,
        QUARTER,
      );
    for (const [r, n, from, to] of [
      [0.72, 15, -0.25, 3.4],
      [0.9, 19, -0.2, 3.34],
    ])
      for (let i = 0; i < n; i++) {
        const a = from + ((to - from) * i) / (n - 1);
        b.cyl(
          0,
          cy + Math.sin(a) * r * 0.95,
          Math.cos(a) * r,
          0.07,
          L - 0.3,
          0.07,
          "#a96a50",
          "metal",
          0,
          0,
          QUARTER,
        );
      }
  });
  m.finish();
}

// The economiser and the steel stack behind each boiler.
function chimney(batch, options) {
  const m = machine(batch, options, [(options.x ?? 18) + 2.05, 0, -17.48]),
    eco = m.part("Economiser", -1),
    stack = m.part("Stack", 0),
    access = m.part("Ladder and sampling platform", [0, 0, 2]),
    top = STACK.height;
  for (const x of [-0.6, 0.6])
    for (const z of [-0.6, 0.6]) {
      eco.box(x, 1.25, z, 0.12, 2.5, 0.12, C.steel, "metal");
      eco.box(x, 0.06, z, 0.34, 0.12, 0.34, C.concrete, "concrete");
    }
  for (const s of [-1, 1]) {
    eco.beam([-0.6, 0.4, s * 0.6], [0.6, 2.1, s * 0.6], 0.05, C.steel);
    eco.beam([s * 0.6, 0.4, -0.6], [s * 0.6, 2.1, 0.6], 0.05, C.steel);
  }
  eco.box(0, 3.3, 0, 1.42, 1.66, 1.42, "#9aa5a4", "metal");
  for (const y of [2.5, 3.3, 4.1])
    eco.box(0, y, 0, 1.5, 0.07, 1.5, C.steel, "metal");
  for (const s of [-1, 1])
    for (const x of [-0.36, 0.36])
      eco.box(x, 3.3, s * 0.72, 0.06, 1.6, 0.05, C.steel, "metal");
  pipe(
    eco,
    [
      [-0.72, 2.85, -0.3],
      [-1.05, 2.85, -0.3],
      [-1.05, 1.2, -0.3],
    ],
    0.08,
    C.water,
  );
  pipe(
    eco,
    [
      [-0.72, 3.8, 0.3],
      [-1.05, 3.8, 0.3],
      [-1.05, 4.4, 0.3],
    ],
    0.08,
    C.water,
  );
  stack.add("cone", 0, 4.75, 0, 1.28, 1.3, 1.28, C.zinc, "metal");
  stack.cyl(0, (5.2 + top) / 2, 0, 0.62, top - 5.2, 0.62, C.zinc, "metal");
  // Flanged joints every three metres, and the red and white top.
  for (let y = 6; y < top - 1; y += 3) {
    stack.cyl(0, y, 0, 0.78, 0.08, 0.78, C.steel, "metal");
    boltRing(stack, [0, y + 0.06, 0], 0.35, 12, 0.04, C.iron, "y");
  }
  for (let i = 0; i < 4; i++)
    stack.cyl(
      0,
      top - 2.6 + i * 0.65,
      0,
      0.635,
      0.65,
      0.635,
      i % 2 ? "#e8e6df" : C.red,
    );
  stack.cyl(0, top - 0.28, 0, 0.72, 0.1, 0.72, C.steel, "metal");
  // A cowl on four legs, and the lightning rod above it.
  for (const [x, z] of [
    [0.24, 0],
    [-0.24, 0],
    [0, 0.24],
    [0, -0.24],
  ])
    stack.beam(
      [x, top - 0.3, z],
      [x * 1.3, top + 0.24, z * 1.3],
      0.035,
      C.steel,
    );
  stack.add("cone", 0, top + 0.36, 0, 1.0, 0.26, 1.0, C.steel, "metal");
  stack.beam([0, top + 0.4, 0], [0, top + 1.5, 0], 0.03, C.copper);
  // Stays to the roof steel.
  for (const a of [0.7, 2.8, 4.9])
    stack.beam(
      [Math.cos(a) * 0.32, 11.4, Math.sin(a) * 0.32],
      [Math.cos(a) * 3.1, 5.75, Math.sin(a) * 3.1],
      0.022,
      C.zinc,
      "metal",
      "cylLow",
    );
  ladder(access.at(0, 0, 0.56), 0, 0, 5.8, 11.2, { caged: 2.1 });
  const deck = 11.25,
    n = 12,
    ring = (i, d) => [
      Math.cos((i / n) * Math.PI * 2) * d,
      deck,
      Math.sin((i / n) * Math.PI * 2) * d,
    ];
  access.add("disc", 0, deck - 0.03, 0, 2, 0.05, 2, C.steel, "metal");
  for (let i = 0; i < n; i++) {
    if (i === 2 || i === 3) continue;
    railing(access, ring(i, 0.97), ring(i + 1, 0.97));
  }
  for (let i = 0; i < 6; i++)
    access.beam(
      [ring(i * 2, 0.9)[0], deck - 0.05, ring(i * 2, 0.9)[2]],
      [ring(i * 2, 0.31)[0], deck - 0.75, ring(i * 2, 0.31)[2]],
      0.05,
      C.steel,
    );
  for (const [x, z] of [
    [0.4, 0],
    [0, -0.4],
  ])
    access.beam(
      [x * 0.7, deck + 1.1, z * 0.7],
      [x * 1.25, deck + 1.1, z * 1.25],
      0.11,
      C.brass,
    );
  m.finish();
}
// Above the eleven metres that Bangladesh asks of a boiler stack.
const STACK = Object.freeze({ height: 15 });

// Treated feed water: an insulated upright tank with its level glass.
function feed(batch, options) {
  const m = machine(batch, options, [options.x ?? 36.8, 0, -23.05]),
    tank = m.part("Insulated tank", 0, { cover: true }),
    fit = m.part("Pipes and gauges", [0, 0, -1.5]),
    top = m.part("Ladder and vent", 1.6),
    d = 1.86;
  for (let i = 0; i < 4; i++) {
    const a = QUARTER * (i + 0.5);
    tank.box(
      Math.cos(a) * 0.68,
      0.32,
      Math.sin(a) * 0.68,
      0.14,
      0.4,
      0.14,
      C.iron,
      "metal",
    );
  }
  tank.box(0, 0.07, 0, 2.2, 0.14, 2.2, C.concrete, "concrete");
  tank.add("dome", 0, 0.56, 0, d, 0.34, d, C.alu, "metal", Math.PI);
  tank.cyl(0, 1.5, 0, d, 1.9, d, C.alu, "metal");
  tank.add("dome", 0, 2.44, 0, d, 0.42, d, C.alu, "metal");
  for (const y of [0.62, 1.24, 1.86, 2.4])
    tank.cyl(0, y, 0, d + 0.02, 0.045, d + 0.02, "#98a3a2", "metal");
  fit.cyl(-0.3, 1.5, -d / 2 - 0.1, 0.045, 1.5, 0.045, "#9fd3dc", "glazing");
  for (const y of [0.78, 2.22])
    fit.beam([-0.3, y, -d / 2 + 0.08], [-0.3, y, -d / 2 - 0.12], 0.05, C.brass);
  fit.cyl(
    0.24,
    1.85,
    -d / 2 - 0.04,
    0.2,
    0.05,
    0.2,
    "#f3f4ee",
    "enamel",
    QUARTER,
  );
  pipe(
    fit,
    [
      [0.2, 0.44, -0.3],
      [0.2, 0.44, -1.2],
    ],
    0.1,
    C.water,
  );
  valve(fit, [0.2, 0.44, -0.98], 0.1, C.steel);
  pipe(
    top,
    [
      [0, 2.62, 0],
      [0, 3.48, 0],
    ],
    0.13,
    C.steam,
  );
  top.cyl(0.45, 2.66, 0.2, 0.42, 0.1, 0.42, C.steel, "metal");
  ladder(top.at(d / 2 + 0.22, 0, 0, QUARTER), 0, 0, 0.15, 2.4);
  m.inside("Water and heating coil", [0, 0, 2.6], (b) => {
    b.cyl(0, 1.25, 0, d - 0.16, 1.36, d - 0.16, "#5aa3b5", "water");
    for (let i = 0; i < 6; i++)
      b.add(
        "ring",
        0,
        2.1 + i * 0.09,
        0,
        1.3,
        1.3,
        1.4,
        C.copper,
        "metal",
        QUARTER,
      );
  });
  m.finish();
}

// The steel shed over the boilers, its header pipe under the eaves.
function boilerhouse(batch, options) {
  const m = machine(batch, options, [23, 0, -20.7]),
    frame = m.part("Steel frame", 0),
    roof = m.part("Roof sheets", 3, { cover: true }),
    lines = m.part("Steam header", 1.4),
    W = 20.9,
    half = 4.25,
    eaves = 4.95,
    ridge = 5.95;
  for (const x of [-10, -3.35, 3.35, 10]) {
    for (const s of [-1, 1]) {
      const z = s * half;
      // I-section columns: two flanges and a web.
      for (const f of [-0.1, 0.1])
        frame.box(x, eaves / 2, z + f, 0.2, eaves, 0.018, C.steel, "metal");
      frame.box(x, eaves / 2, z, 0.014, eaves, 0.2, C.steel, "metal");
      frame.box(x, 0.06, z, 0.42, 0.12, 0.42, C.concrete, "concrete");
      frame.beam([x, eaves, z], [x, ridge, 0], 0.17, C.steel, "metal", "box");
      frame.beam(
        [x, eaves - 0.75, z],
        [x, eaves + 0.14, z - s * 0.85],
        0.07,
        C.steel,
      );
    }
    frame.beam([x, eaves, -half], [x, eaves, half], 0.06, C.steel);
    frame.beam([x, eaves, 0], [x, ridge, 0], 0.05, C.steel);
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [
      [-10, -3.35],
      [3.35, 10],
    ]) {
      frame.beam([a, 0.6, s * half], [b, eaves - 0.4, s * half], 0.05, C.steel);
      frame.beam([b, 0.6, s * half], [a, eaves - 0.4, s * half], 0.05, C.steel);
    }
    const slope = Math.atan2(ridge - eaves, half),
      run = Math.hypot(half + 0.5, ((half + 0.5) * (ridge - eaves)) / half);
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.4) / 5;
      frame.box(
        0,
        eaves + (ridge - eaves) * t + 0.1,
        s * half * (1 - t),
        W,
        0.12,
        0.05,
        C.zinc,
        "metal",
      );
    }
    const mid = [
      0,
      ridge - ((half + 0.5) / 2) * ((ridge - eaves) / half) + 0.2,
      s * ((half + 0.5) / 2),
    ];
    roof.box(...mid, W, 0.025, run, "#8fa29c", "metal", s * slope);
    for (let x = -W / 2 + 0.1; x < W / 2; x += 0.3)
      roof.box(
        x,
        mid[1] + 0.022,
        mid[2],
        0.06,
        0.035,
        run,
        "#a3b5af",
        "metal",
        s * slope,
      );
    roof.box(
      0,
      eaves - 0.08,
      s * (half + 0.56),
      W,
      0.16,
      0.18,
      C.steel,
      "metal",
    );
    roof.cyl(
      s * (W / 2 - 0.1),
      2.45,
      half + 0.58,
      0.11,
      4.9,
      0.11,
      C.zinc,
      "metal",
    );
  }
  // A raised ridge lets the heat out.
  roof.box(0, ridge + 0.4, 0, W - 1.4, 0.03, 1.5, "#8fa29c", "metal");
  for (const s of [-1, 1])
    for (let x = -9; x <= 9; x += 1.8)
      roof.box(x, ridge + 0.26, s * 0.5, 0.05, 0.28, 0.05, C.steel, "metal");
  pipe(
    lines,
    [
      [-10, 4.04, -2.6],
      [12.6, 4.04, -2.6],
    ],
    0.3,
    C.steam,
  );
  for (const x of [-7.5, -2.5, 2.5, 7.5, 11.5]) {
    lines.cyl(
      x,
      4.04,
      -2.6,
      0.38,
      0.06,
      0.38,
      "#9aa3a3",
      "metal",
      0,
      0,
      QUARTER,
    );
    lines.beam([x, 4.2, -2.6], [x, 5.1, -2.6], 0.03, C.steel);
  }
  for (const x of [-5, 4.7]) valve(lines, [x, 4.04, -2.6], 0.24, C.iron);
  if (!m.specimen)
    pipe(
      lines,
      [
        [13.8, 3.46, -2.35],
        [20, 3.46, -2.35],
      ],
      0.23,
      C.steel,
    );
  m.finish();
}

// ---- Cooling ---------------------------------------------------------------

// Two crossflow cells side by side over one basin.
function cooling(batch, options) {
  const m = machine(batch, options, [45.6, 0, -20.36]),
    W = 7.6,
    D = 5.6,
    H = 3.2,
    floor = 0.55,
    basin = m.part("Cold water basin", -1),
    shell = m.part("Casing", 0, { cover: true }),
    deck = m.part("Fan deck", 2.2),
    lines = m.part("Hot water pipes", [0, 0.6, -2]);
  for (const x of [-3, 0, 3])
    basin.box(x, 0.08, 0, 0.5, 0.16, D, C.concrete, "concrete");
  basin.box(0, 0.34, 0, W + 0.1, 0.36, D + 0.1, "#6f8288", "metal");
  basin.box(0, 0.53, 0, W - 0.1, 0.02, D - 0.1, "#4d8795", "water");
  pipe(
    basin,
    [
      [2.6, 0.34, -D / 2],
      [2.6, 0.34, -D / 2 - 0.7],
    ],
    0.3,
    C.water,
  );
  basin.cyl(
    -3.4,
    0.4,
    -D / 2 - 0.16,
    0.14,
    0.24,
    0.14,
    C.brass,
    "metal",
    QUARTER,
  );

  const skinTint = "#c3c9be",
    rib = "#adb4a8";
  for (const s of [-1, 1]) {
    shell.box(
      (s * W) / 2,
      floor + (H - floor) / 2,
      0,
      0.06,
      H - floor,
      D,
      skinTint,
      "metal",
    );
    for (let z = -D / 2 + 0.3; z < D / 2; z += 0.38)
      shell.box(
        s * (W / 2 + 0.04),
        floor + (H - floor) / 2,
        z,
        0.05,
        H - floor - 0.1,
        0.12,
        rib,
        "metal",
      );
    shell.box(
      0,
      floor + (H - floor) / 2,
      s * (D / 2),
      0.16,
      H - floor,
      0.1,
      rib,
      "metal",
    );
    // Air comes in between deep slanted blades on both long faces.
    const face = shell.at(0, 0, (s * D) / 2, s < 0 ? Math.PI : 0);
    for (const c of [-1, 1])
      louvre(face, (c * W) / 4, 1.72, 0, W / 2 - 0.2, 2.2, {
        tint: "#cdd3c8",
        frame: rib,
        step: 0.2,
        tilt: 0.95,
        back: "#33474b",
      });
    face.box(0, 2.98, 0.02, W, 0.36, 0.08, skinTint, "metal");
  }
  shell.box(0, H + 0.03, 0, W + 0.14, 0.08, D + 0.14, rib, "metal");

  for (const x of [-1.8, 1.8]) {
    deck.add("wall", x, H + 0.42, 0, 2.86, 0.72, 2.86, skinTint, "metal");
    deck.add("wallIn", x, H + 0.42, 0, 2.8, 0.72, 2.8, "#98a19a", "metal");
    for (const y of [0.1, 0.77])
      deck.add("ring", x, H + y, 0, 3.02, 3.02, 1.4, rib, "metal", QUARTER);
    // The wire guard over each fan.
    for (let i = 1; i < 6; i++)
      deck.add(
        "ring",
        x,
        H + 0.8,
        0,
        i * 0.5,
        i * 0.5,
        0.3,
        C.zinc,
        "metal",
        QUARTER,
      );
    for (let i = 0; i < 6; i++)
      deck.box(
        x,
        H + 0.8,
        0,
        2.86,
        0.02,
        0.025,
        C.zinc,
        "metal",
        0,
        (i / 6) * Math.PI,
      );
    deck.box(x, H + 0.3, 0, 2.8, 0.1, 0.16, C.steel, "metal");
    deck.cyl(x, H + 0.37, 0, 0.3, 0.2, 0.3, C.iron, "metal");
    deck.cyl(x, H + 0.3, 1.72, 0.36, 0.5, 0.36, C.blue, "metal", QUARTER);
    deck.beam([x, H + 0.34, 0.1], [x, H + 0.34, 1.5], 0.06, C.zinc);
    m.turning(
      x < 0 ? "West fan" : "East fan",
      3.6,
      [x, H + 0.52, 0],
      "y",
      6,
      (b) => {
        b.cyl(0, 0, 0, 0.42, 0.14, 0.42, C.zinc, "metal");
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          b.box(
            Math.cos(a) * 0.79,
            0,
            Math.sin(a) * 0.79,
            1.14,
            0.035,
            0.27,
            "#e8ebe6",
            "metal",
            0.3 * Math.cos(a),
            -a,
            0.3 * Math.sin(a),
          );
        }
      },
    );
  }
  // Rails round the deck, and the caged ladder up to it.
  const e = [W / 2 - 0.05, D / 2 - 0.05],
    y = H + 0.07;
  for (const s of [-1, 1]) {
    railing(deck, [-e[0], y, s * e[1]], [e[0], y, s * e[1]], { toe: true });
    if (s < 0)
      railing(deck, [-e[0], y, -e[1]], [-e[0], y, e[1]], { toe: true });
    else railing(deck, [e[0], y, -e[1]], [e[0], y, 0.9], { toe: true });
  }
  ladder(deck.at(W / 2 + 0.3, 0, 1.5, QUARTER), 0, 0, 0.1, H, { caged: 2.1 });
  for (const x of [-1.8, 1.8]) {
    pipe(
      lines,
      [
        [x, 0.5, -D / 2 - 0.55],
        [x, H + 0.28, -D / 2 - 0.55],
        [x, H + 0.28, -D / 2 + 0.5],
      ],
      0.24,
      C.water,
    );
    valve(lines, [x, 1.3, -D / 2 - 0.55], 0.2, C.steel, C.red, "x");
  }
  m.inside("Fill packs and spray basin", [0, 0, 4.4], (b) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 34; i++)
        b.box(
          -W / 2 + 0.25 + i * 0.216,
          1.75,
          s * 1.75,
          0.05,
          2.1,
          1.5,
          i % 2 ? "#3c5f63" : "#52787b",
          "metal",
        );
    for (const s of [-1, 1]) {
      b.box(0, 2.94, s * 1.75, W - 0.4, 0.14, 1.5, "#5aa3b5", "water");
      for (let i = 0; i < 12; i++)
        b.cyl(
          -W / 2 + 0.5 + i * 0.6,
          2.84,
          s * 1.75,
          0.09,
          0.1,
          0.09,
          C.safety,
        );
    }
  });
  m.finish();
}

// ---- Effluent --------------------------------------------------------------

// An open concrete basin with buttresses, a coping and a walkway rail.
function basin(m, w, l, { tint, name = "Concrete basin" }) {
  const wall = m.part(name, 0),
    H = 1.3,
    level = 0.97;
  wall.box(0, 0.08, 0, w + 0.5, 0.16, l + 0.5, C.stain, "concrete");
  for (const s of [-1, 1]) {
    wall.box((s * w) / 2, H / 2, 0, 0.28, H, l + 0.28, C.wall, "concrete");
    wall.box(0, H / 2, (s * l) / 2, w, H, 0.28, C.wall, "concrete");
    wall.box(
      (s * w) / 2,
      H + 0.03,
      0,
      0.4,
      0.07,
      l + 0.4,
      "#c5c0b3",
      "concrete",
    );
    wall.box(
      0,
      H + 0.03,
      (s * l) / 2,
      w + 0.4,
      0.07,
      0.4,
      "#c5c0b3",
      "concrete",
    );
    for (let x = -w / 2 + 1.1; x < w / 2 - 0.4; x += 1.7)
      wall.box(x, 0.52, s * (l / 2 + 0.2), 0.24, 1, 0.16, C.wall, "concrete");
    for (let z = -l / 2 + 1.1; z < l / 2 - 0.4; z += 1.7)
      wall.box(s * (w / 2 + 0.2), 0.52, z, 0.16, 1, 0.24, C.wall, "concrete");
    // The tide mark of the liquid on the walls.
    wall.box(
      s * (w / 2 - 0.145),
      level + 0.1,
      0,
      0.012,
      0.2,
      l - 0.28,
      "#6d6a58",
      "concrete",
    );
    wall.box(
      0,
      level + 0.1,
      s * (l / 2 - 0.145),
      w - 0.28,
      0.2,
      0.012,
      "#6d6a58",
      "concrete",
    );
  }
  m.part("Water", -0.9).box(
    0,
    level - 0.03,
    0,
    w - 0.28,
    0.06,
    l - 0.28,
    tint,
    "water",
  );
  return { wall, H, level };
}
function equalisation(batch, options) {
  const m = machine(batch, options, [73.6, 0, -21.5]),
    w = 7,
    l = 7.9,
    { H } = basin(m, w, l, { tint: "#55605f" }),
    bridge = m.part("Mixer bridge", 2),
    inlet = m.part("Inlet and bar screen", [-1.8, 1, 0]);
  for (const s of [-1, 1]) {
    bridge.box(0, H + 0.13, s * 0.45, w + 0.3, 0.14, 0.08, C.steel, "metal");
    railing(bridge, [-w / 2, H + 0.2, s * 0.5], [w / 2, H + 0.2, s * 0.5]);
  }
  for (let x = -w / 2; x < w / 2; x += 0.12)
    bridge.box(x, H + 0.2, 0, 0.03, 0.03, 0.9, C.zinc, "metal");
  bridge.box(0, H + 0.45, 0, 0.5, 0.4, 0.5, C.steel, "metal");
  bridge.cyl(0, H + 0.95, 0, 0.4, 0.62, 0.4, C.blue, "metal");
  for (let i = 0; i < 6; i++)
    bridge.cyl(0, H + 0.75 + i * 0.08, 0, 0.43, 0.02, 0.43, "#264f72", "metal");
  bridge.cyl(0, H - 0.2, 0, 0.1, 1.1, 0.1, C.zinc, "metal");
  pipe(
    inlet,
    [
      [-w / 2 - 0.9, 0.5, 2.6],
      [-w / 2 - 0.9, H + 0.35, 2.6],
      [-w / 2 + 0.7, H + 0.35, 2.6],
    ],
    0.3,
    C.steel,
  );
  for (let i = 0; i < 12; i++)
    inlet.box(
      -w / 2 + 0.75,
      H - 0.15,
      2.2 + i * 0.075,
      0.03,
      0.85,
      0.018,
      C.zinc,
      "metal",
      0,
      0,
      -0.35,
    );
  m.turning("Mixer", 1.2, [0, 0.9, 0], "y", 2.4, (b) => {
    b.cyl(0, 0, 0, 0.18, 0.2, 0.18, C.zinc, "metal");
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      b.box(
        Math.cos(a) * 0.5,
        0,
        Math.sin(a) * 0.5,
        0.9,
        0.05,
        0.22,
        C.zinc,
        "metal",
        0,
        -a,
      );
    }
  });
  m.finish();
}
function aeration(batch, options) {
  const origin = [82.8, 0, -21.5],
    m = machine(batch, options, origin),
    w = 9.15,
    l = 7.9,
    { H, level } = basin(m, w, l, { tint: "#6c5b43" }),
    bridge = m.part("Walkway", 2),
    air = m.part("Air main and droppers", [0, 1, -2.4]);
  for (const s of [-1, 1]) {
    bridge.box(
      0.3 + s * 0.45,
      H + 0.13,
      0,
      0.08,
      0.14,
      l + 0.3,
      C.steel,
      "metal",
    );
    railing(
      bridge,
      [0.3 + s * 0.48, H + 0.2, -l / 2],
      [0.3 + s * 0.48, H + 0.2, l / 2],
      { toe: true },
    );
  }
  for (let z = -l / 2; z < l / 2; z += 0.12)
    bridge.box(0.3, H + 0.2, z, 0.88, 0.03, 0.03, C.zinc, "metal");
  // One main along the wall, and a dropper with its valve to each grid.
  pipe(
    air,
    [
      [-w / 2 - 0.2, H + 0.35, -l / 2 - 0.1],
      [w / 2, H + 0.35, -l / 2 - 0.1],
    ],
    0.22,
    C.alu,
  );
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 0.95 + i * 1.45;
    pipe(
      air,
      [
        [x, H + 0.35, -l / 2 - 0.1],
        [x, H + 0.35, -l / 2 + 0.55],
        [x, level - 0.25, -l / 2 + 0.55],
      ],
      0.1,
      C.alu,
      { flanged: false },
    );
    valve(air, [x, H + 0.35, -l / 2 + 0.3], 0.085, C.steel, C.blue);
  }
  if (!m.specimen) {
    pipe(
      air,
      [
        [-11.8, 1.43, -4.06],
        [9.3, 1.43, -4.06],
      ],
      0.2,
      C.steel,
    );
    for (const x of [-11.8, 9.3])
      pipe(
        air,
        [
          [x, 1.43, -4.06],
          [x, 1.43, -2.36],
        ],
        0.2,
        C.steel,
      );
  }
  m.inside("Diffuser grid", [0, -2, 0], (b) => {
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + 0.95 + i * 1.45;
      b.beam([x, 0.3, -l / 2 + 0.4], [x, 0.3, l / 2 - 0.4], 0.08, C.alu);
      for (let z = -l / 2 + 0.6; z < l / 2 - 0.3; z += 0.62)
        b.cyl(x, 0.37, z, 0.27, 0.05, 0.27, C.black);
    }
  });
  froth(batch.parent, options, origin, w, l, level);
  m.finish();
}
// Bubbles break the surface in rows over the diffusers, in a pale froth.
function froth(root, { near, sample }, [ox, , oz], w, l, level) {
  const count = 520,
    geometry = new T.SphereGeometry(1, 7, 4),
    foam = new T.InstancedMesh(
      geometry,
      new T.MeshStandardMaterial({ color: "#b7a88a", roughness: 0.9 }),
      count,
    );
  foam.userData.owned = true;
  foam.boundingSphere = new T.Sphere(new T.Vector3(ox, level, oz), w * 0.7);
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(foam);
  // Kept with the water when the specimen is taken apart.
  if (sample) foam.userData.explodeDir = [0, -0.9, 0];
  const at = new T.Object3D();
  const boil = (time) => {
    for (let i = 0; i < count; i++) {
      const row = i % 6,
        f = (time * (0.6 + (i % 5) * 0.13) + i * 0.417) % 1,
        r = 0.03 + (0.05 + (i % 7) * 0.012) * Math.sin(f * Math.PI);
      at.position.set(
        ox -
          w / 2 +
          0.95 +
          row * 1.45 +
          Math.sin(i * 7.3) * (0.18 + (i % 11) * 0.045),
        level + f * 0.03,
        oz - l / 2 + 0.6 + ((i * 0.618) % 1) * (l - 1.2),
      );
      at.scale.set(r, r * 0.22, r);
      at.updateMatrix();
      foam.setMatrixAt(i, at.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
  };
  boil(0.4);
  near?.(ox, oz, boil);
}

// A round settling tank with its scraper bridge turning on the rim.
function clarifier(batch, options) {
  const origin = [94.15, 0, -21.05],
    m = machine(batch, options, origin),
    wall = m.part("Tank wall", 0),
    D = 8.4,
    H = 1.35,
    level = 1.08;
  wall.add("disc", 0, 0.08, 0, D + 0.7, 0.16, D + 0.7, C.stain, "concrete");
  wall.add("wall", 0, H / 2, 0, D, H, D, C.wall, "concrete");
  wall.add("wallIn", 0, H / 2, 0, D - 0.5, H, D - 0.5, "#8d8878", "concrete");
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) / 48) * Math.PI * 2;
    wall.box(
      Math.cos(a) * (D / 2 - 0.125),
      H,
      Math.sin(a) * (D / 2 - 0.125),
      0.34,
      0.07,
      (D * Math.PI) / 48 + 0.02,
      "#c5c0b3",
      "concrete",
      0,
      -a,
    );
  }
  const launder = m.part("Overflow launder", 1.2),
    inner = D / 2 - 0.62;
  launder.add(
    "wallIn",
    0,
    level,
    0,
    inner * 2,
    0.34,
    inner * 2,
    C.zinc,
    "metal",
  );
  launder.add("wall", 0, level, 0, inner * 2, 0.34, inner * 2, C.zinc, "metal");
  // The notched weir plate that evens the flow.
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    launder.box(
      Math.cos(a) * inner,
      level + 0.2,
      Math.sin(a) * inner,
      0.02,
      0.09,
      0.15,
      C.zinc,
      "metal",
      QUARTER / 2,
      -a,
    );
  }
  const pool = m.part("Water", -0.9);
  pool.add(
    "disc",
    0,
    level,
    0,
    inner * 2 - 0.02,
    0.05,
    inner * 2 - 0.02,
    "#4c7a7c",
    "water",
  );
  pool.add(
    "disc",
    0,
    level - 0.2,
    0,
    D - 0.52,
    0.03,
    D - 0.52,
    "#5b8a8a",
    "water",
  );
  const centre = m.part("Feed well", 2);
  centre.cyl(0, 0.9, 0, 0.5, 1.8, 0.5, C.steel, "metal");
  centre.add("wall", 0, level + 0.1, 0, 1.7, 0.6, 1.7, C.steel, "metal");
  centre.add("wallIn", 0, level + 0.1, 0, 1.66, 0.6, 1.66, C.iron, "metal");
  // A flight of steps up to the rim.
  const steps = m.part("Access steps", [0, 0, 1.6]);
  for (let i = 0; i < 6; i++)
    steps.box(
      0,
      0.2 + i * 0.22,
      D / 2 + 1.55 - i * 0.26,
      0.9,
      0.04,
      0.27,
      C.zinc,
      "metal",
    );
  for (const s of [-0.45, 0.45]) {
    steps.beam(
      [s, 0.1, D / 2 + 1.7],
      [s, H, D / 2 + 0.15],
      0.1,
      C.steel,
      "metal",
      "box",
    );
    railing(steps, [s, 0.12, D / 2 + 1.7], [s, H, D / 2 + 0.15]);
  }
  m.turning("Scraper bridge", 3.4, [0, H + 0.12, 0], "y", 0.09, (b) => {
    const reach = D / 2 - 0.05;
    for (const s of [-0.42, 0.42]) {
      b.box(reach / 2, 0.07, s, reach, 0.16, 0.07, C.steel, "metal");
      railing(b, [0.1, 0.16, s], [reach - 0.1, 0.16, s]);
    }
    for (let x = 0; x < reach; x += 0.13)
      b.box(x, 0.16, 0, 0.03, 0.03, 0.84, C.zinc, "metal");
    b.cyl(0, 0.3, 0, 0.62, 0.4, 0.62, C.blue, "metal");
    // The driven wheel on the rim, its motor, and the blade below.
    b.cyl(
      reach - 0.06,
      -0.02,
      0,
      0.3,
      0.14,
      0.3,
      C.black,
      "enamel",
      0,
      0,
      QUARTER,
    );
    b.box(reach - 0.34, 0.3, 0, 0.42, 0.28, 0.3, C.blue, "metal");
    b.box(
      reach / 2,
      -0.28,
      0.3,
      reach - 1,
      0.14,
      0.03,
      C.safety,
      "metal",
      0,
      0.05,
    );
    for (const x of [1.1, 2.4, 3.3])
      b.beam([x, 0.05, 0.3], [x, -0.9, 0.3], 0.05, C.steel);
    b.box(
      reach / 2,
      -0.95,
      0.3,
      reach - 0.9,
      0.2,
      0.03,
      C.steel,
      "metal",
      0,
      0.1,
    );
  });
  m.finish();
}

// ---- Fire water ------------------------------------------------------------

// A bolted steel tank with a shallow roof and its level board.
function reserve(batch, options) {
  const m = machine(batch, options, [101.5, 0, options.z ?? -18.3]),
    tank = m.part("Tank", 0, { cover: true }),
    fit = m.part("Ladder and level board", [-1.5, 0, 0]),
    pipes = m.part("Suction pipe", [1.8, 0, 0]),
    d = 2.7,
    h = 3.4;
  tank.add("disc", 0, 0.1, 0, d + 0.5, 0.2, d + 0.5, C.concrete, "concrete");
  tank.add("disc", 0, 0.2 + h / 2, 0, d, h, d, "#a33a2c", "metal");
  for (let i = 0; i <= 4; i++) {
    const y = 0.22 + (i * h) / 4;
    tank.add("disc", 0, y, 0, d + 0.05, 0.05, d + 0.05, "#85301f", "metal");
    if (m.specimen)
      boltRing(tank, [0, y + 0.04, 0], d / 2 + 0.01, 40, 0.035, C.zinc, "y");
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    tank.box(
      Math.cos(a) * (d / 2),
      0.2 + h / 2,
      Math.sin(a) * (d / 2),
      0.03,
      h,
      0.07,
      "#85301f",
      "metal",
      0,
      -a,
    );
  }
  tank.add("cone", 0, 0.36 + h, 0, d + 0.1, 0.32, d + 0.1, "#b6bfbd", "metal");
  tank.cyl(0, 0.6 + h, 0, 0.34, 0.2, 0.34, C.steel, "metal");
  ladder(fit.at(-d / 2 - 0.24, 0, 0, -QUARTER), 0, 0, 0.1, h + 0.2, {
    caged: 2.1,
  });
  fit.box(-0.6, 1.9, -d / 2 + 0.06, 0.18, 2.8, 0.03, "#f3f4ee");
  for (let i = 0; i < 14; i++)
    fit.box(-0.65, 0.62 + i * 0.2, -d / 2 + 0.04, 0.07, 0.03, 0.02, C.black);
  fit.box(-0.5, 2.5, -d / 2 + 0.03, 0.1, 0.1, 0.03, C.red);
  pipe(
    pipes,
    [
      [d / 2 - 0.1, 0.68, 0],
      [2.5, 0.68, 0],
    ],
    0.25,
    C.red,
  );
  valve(pipes, [d / 2 + 0.5, 0.68, 0], 0.22, C.red);
  m.inside("Water", [0, 0, 3], (b) =>
    b.add("disc", 0, 1.75, 0, d - 0.12, 2.9, d - 0.12, "#4d8fa5", "water"),
  );
  m.finish();
}

// ---- On the roof -----------------------------------------------------------

// One framed module of half-cut cells on its tilted rails.
const MODULE = Object.freeze({ width: 1.39, length: 2.31, tilt: 0.15 });
function solar(batch, options) {
  const { xx = 0, z = 0, roof = 0, col = 0 } = options,
    m = machine(batch, options, [xx, roof, z]),
    { width: w, length: l, tilt } = MODULE,
    frame = m.part("Module", 0.9),
    rack = m.part("Rails and feet", 0),
    y = 0.56,
    lay = (v) => y - Math.sin(tilt) * v;
  frame.box(0, y, 0, w - 0.02, 0.03, l - 0.02, "#e7ebee", "photovoltaic", tilt);
  for (const s of [-1, 1]) {
    frame.box(
      (s * (w - 0.03)) / 2,
      y + 0.004,
      0,
      0.03,
      0.044,
      l,
      C.alu,
      "metal",
      tilt,
    );
    frame.box(
      0,
      lay((s * (l - 0.03)) / 2) + 0.004,
      (s * (l - 0.03)) / 2,
      w,
      0.044,
      0.03,
      C.alu,
      "metal",
      tilt,
    );
    rack.box(
      0,
      lay(s * 0.62) - 0.055,
      s * 0.62,
      w + 0.09,
      0.055,
      0.045,
      C.zinc,
      "metal",
      tilt,
    );
  }
  if (m.specimen) {
    // The junction box and its leads are on the back.
    frame.box(0, y - 0.03, -0.1, 0.3, 0.03, 0.1, C.black);
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        frame.box(
          s * (w / 2 + 0.01),
          lay(e * 0.62) + 0.01,
          e * 0.62,
          0.05,
          0.05,
          0.06,
          C.zinc,
          "metal",
        );
  }
  if (col % 3 === 0)
    for (const s of [-1, 1]) {
      const high = lay(s * 0.62) - 0.08;
      rack.box(0, high / 2, s * 0.62, 0.05, high, 0.05, C.zinc, "metal");
      rack.box(0, 0.05, s * 0.62, 0.3, 0.1, 0.3, C.concrete, "concrete");
    }
  m.finish();
}
// String inverters on a frame, each with its fins, isolator and glands.
function inverter(batch, options) {
  const { d = { x: 0, z: 0 }, roof = 0 } = options,
    m = machine(batch, options, [d.x, roof, d.z]),
    stand = m.part("Frame", 0),
    boxes = m.part("Inverters", [0, 0, 1.2]);
  // The racking spans the full array, beyond the cabinet sample.
  if (!m.specimen)
    for (const x of [-7.9, 7.8])
      for (let row = 0; row < 5; row++)
        stand.box(
          x,
          0.41,
          1.75 + row * 2.97,
          12.9,
          0.1,
          0.09,
          C.steel,
          "metal",
        );
  for (const x of [17.2, 18.46, 19.72]) {
    stand.box(x, 0.72, 2.62, 0.06, 1.44, 0.06, C.zinc, "metal");
    stand.beam([x, 0.05, 2.05], [x, 1.1, 2.62], 0.045, C.zinc);
    stand.box(x, 0.05, 2.36, 0.26, 0.1, 0.8, C.concrete, "concrete");
  }
  for (const y of [0.62, 1.2])
    stand.box(18.46, y, 2.66, 2.62, 0.05, 0.04, C.zinc, "metal");
  stand.box(18.46, 0.3, 2.74, 2.7, 0.06, 0.16, C.zinc, "metal");
  for (const x of [17.52, 18.46, 19.4]) {
    const W = 0.86,
      H = 0.55,
      y = 0.92;
    boxes.box(x, y, 2.86, W, H, 0.2, "#eceeea", "metal");
    boxes.box(x, y - 0.02, 2.968, W - 0.08, H - 0.14, 0.02, "#dfe2dd", "metal");
    boxes.box(x, y + 0.2, 2.97, 0.2, 0.03, 0.02, "#2d3a40");
    boxes.box(x + 0.05, y + 0.2, 2.984, 0.02, 0.016, 0.006, "#54d27e");
    for (let i = 0; i < 15; i++)
      boxes.box(
        x - W / 2 + 0.06 + i * 0.053,
        y,
        2.73,
        0.012,
        H - 0.04,
        0.09,
        C.alu,
        "metal",
      );
    boxes.cyl(x - 0.32, y - H / 2 - 0.02, 2.88, 0.07, 0.05, 0.07, C.black);
    for (let i = 0; i < 8; i++) {
      boxes.cyl(
        x - 0.18 + i * 0.07,
        y - H / 2 - 0.03,
        2.86,
        0.03,
        0.07,
        0.03,
        C.black,
      );
      boxes.beam(
        [x - 0.18 + i * 0.07, y - H / 2 - 0.05, 2.86],
        [x - 0.18 + i * 0.07, 0.33, 2.76],
        0.014,
        i % 2 ? C.red : C.black,
        "enamel",
        "cylLow",
      );
    }
    danger(boxes, x + 0.3, y - 0.13, 2.98, 0.09);
  }
  m.finish();
}

// A ribbed polythene tank on its plinth, as on most Dhaka roofs.
function tank(
  batch,
  { x = 0, z = 0, y = 0, width: w = 2.36, height: h = 2.9, ...options },
) {
  // On the 3D map a tank is a few pixels high.
  if (options.overview)
    return batch.cyl(x, y + h / 2, z, w, h, w, "#23282a", "enamel");
  const m = machine(batch, options, [x, y, z]),
    body = m.part("Tank", 0, { cover: true }),
    pipes = m.part("Pipes", [1.2, 0, 0]),
    black = "#23282a",
    wall = h * 0.76,
    foot = 0.38;
  plinth(body, w + 0.24, w + 0.24, foot);
  body.cyl(0, foot + wall / 2, 0, w * 0.965, wall, w * 0.965, black, "enamel");
  // Rounded ribs stiffen the wall.
  for (let i = 0; i < 9; i++)
    body.add(
      "sphere",
      0,
      foot + 0.14 + (i * (wall - 0.28)) / 8,
      0,
      w,
      0.17,
      w,
      "#2c3234",
      "enamel",
    );
  body.add(
    "dome",
    0,
    foot + wall,
    0,
    w * 0.965,
    h * 0.34,
    w * 0.965,
    black,
    "enamel",
  );
  body.cyl(
    0,
    foot + h * 0.935,
    0,
    w * 0.29,
    0.14,
    w * 0.29,
    "#2c3234",
    "enamel",
  );
  body.cyl(0, foot + h * 0.965, 0, w * 0.33, 0.08, w * 0.33, black, "enamel");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    body.box(
      Math.cos(a) * w * 0.165,
      foot + h * 0.965,
      Math.sin(a) * w * 0.165,
      0.03,
      0.08,
      0.05,
      "#2c3234",
      "enamel",
      0,
      -a,
    );
  }
  const white = "#e9ebe6",
    e = w / 2;
  pipe(
    pipes,
    [
      [e - 0.06, foot + wall * 0.93, 0.2],
      [e + 0.14, foot + wall * 0.93, 0.2],
      [e + 0.14, 0.12, 0.2],
      [e + 0.7, 0.12, 0.2],
    ],
    0.05,
    white,
    { flanged: false, surf: "enamel" },
  );
  pipe(
    pipes,
    [
      [e - 0.06, foot + 0.14, -0.2],
      [e + 0.3, foot + 0.14, -0.2],
      [e + 0.3, 0.12, -0.2],
      [e + 0.7, 0.12, -0.2],
    ],
    0.06,
    white,
    { flanged: false, surf: "enamel" },
  );
  valve(pipes, [e + 0.18, foot + 0.14, -0.2], 0.05, C.brass);
  m.inside("Water", [0, 0, 2.4], (b) =>
    b.cyl(
      0,
      foot + wall * 0.44,
      0,
      w * 0.9,
      wall * 0.86,
      w * 0.9,
      "#4d8fa5",
      "water",
    ),
  );
  m.finish();
}

// A rooftop condensing unit with finned coils and two guarded fans.
function fan(
  batch,
  {
    x = 0,
    z = 0,
    y = 0,
    width: w = 3.3,
    depth: l = 2.7,
    height: h = 1.55,
    ...options
  },
) {
  if (options.overview)
    return batch.box(x, y + h / 2, z, w, h, l, "#d5d8d0", "enamel");
  const m = machine(batch, options, [x, y, z]),
    base = m.part("Curb and dampers", -0.5),
    body = m.part("Casing", 0, { cover: true }),
    coil = m.part("Condenser coils", [0, 0, 1.4]),
    top = m.part("Fan guards", 1.1),
    foot = 0.34,
    paint = "#d5d8d0";
  for (const s of [-1, 1]) {
    base.box(
      (s * w) / 2 - s * 0.2,
      0.1,
      0,
      0.3,
      0.2,
      l + 0.1,
      C.concrete,
      "concrete",
    );
    for (const e of [-1, 1])
      base.cyl(
        (s * w) / 2 - s * 0.2,
        0.27,
        (e * l) / 2 - e * 0.3,
        0.16,
        0.14,
        0.16,
        C.black,
      );
    base.box(
      (s * w) / 2 - s * 0.2,
      foot + 0.03,
      0,
      0.1,
      0.1,
      l,
      C.steel,
      "metal",
    );
    for (const e of [-1, 1])
      body.box(
        (s * (w - 0.1)) / 2,
        foot + h / 2,
        (e * (l - 0.1)) / 2,
        0.1,
        h,
        0.1,
        paint,
        "metal",
      );
    body.box(
      (s * w) / 2,
      foot + h / 2,
      0,
      0.04,
      h - 0.1,
      l - 0.2,
      paint,
      "metal",
    );
    const side = body.at((s * (w + 0.04)) / 2, 0, 0, (s * Math.PI) / 2);
    for (const c of [-0.62, 0.62])
      door(side, c, foot + h / 2, 0, 1.1, h - 0.3, "#dfe2da");
    // Fine fins with the copper return bends behind them.
    const face = (s * l) / 2;
    coil.box(
      0,
      foot + h / 2,
      face - s * 0.06,
      w - 0.22,
      h - 0.2,
      0.05,
      "#3a474a",
      "metal",
    );
    for (let i = 0; i < 46; i++)
      coil.box(
        -w / 2 + 0.16 + (i * (w - 0.32)) / 45,
        foot + h / 2,
        face,
        0.012,
        h - 0.22,
        0.05,
        "#8c9997",
        "metal",
      );
    for (const q of [0.25, 0.5, 0.75])
      coil.box(
        0,
        foot + h * q,
        face + s * 0.02,
        w - 0.2,
        0.02,
        0.03,
        paint,
        "metal",
      );
  }
  body.box(0, foot + h, 0, w + 0.06, 0.06, l + 0.06, paint, "metal");
  body.box(0, foot + 0.05, 0, w, 0.06, l, paint, "metal");
  danger(body.at(w / 2 + 0.05, 0, 0, QUARTER), 0, foot + h * 0.72, 0.03, 0.16);
  for (const s of [-1, 1]) {
    const cx = s * 0.8;
    top.add("wall", cx, foot + h + 0.14, 0, 1.4, 0.26, 1.4, paint, "metal");
    top.add(
      "wallIn",
      cx,
      foot + h + 0.14,
      0,
      1.36,
      0.26,
      1.36,
      "#4d585a",
      "metal",
    );
    top.add("disc", cx, foot + h + 0.035, 0, 1.36, 0.02, 1.36, "#1c2426");
    for (let i = 1; i < 6; i++)
      top.add(
        "ring",
        cx,
        foot + h + 0.28,
        0,
        i * 0.285,
        i * 0.285,
        0.25,
        C.iron,
        "metal",
        QUARTER,
      );
    for (let i = 0; i < 4; i++)
      top.box(
        cx,
        foot + h + 0.28,
        0,
        1.42,
        0.014,
        0.014,
        C.iron,
        "metal",
        0,
        (i / 4) * Math.PI,
      );
    m.turning(
      s < 0 ? "West fan" : "East fan",
      2.2,
      [cx, foot + h + 0.16, 0],
      "y",
      8,
      (b) => {
        b.cyl(0, 0, 0, 0.26, 0.14, 0.26, C.iron, "metal");
        for (let i = 0; i < 4; i++) {
          const a = i * QUARTER;
          b.box(
            Math.cos(a) * 0.38,
            0,
            Math.sin(a) * 0.38,
            0.52,
            0.02,
            0.3,
            C.zinc,
            "metal",
            0.4 * Math.cos(a),
            -a,
            0.4 * Math.sin(a),
          );
        }
      },
    );
  }
  m.inside("Compressors", [0, 0, -2], (b) => {
    for (const cx of [-0.8, 0, 0.8]) {
      b.cyl(cx, foot + 0.42, 0, 0.36, 0.66, 0.36, C.black, "metal");
      b.add("dome", cx, foot + 0.75, 0, 0.36, 0.2, 0.36, C.black, "metal");
      pipe(
        b,
        [
          [cx, foot + 0.84, 0],
          [cx, foot + 1.1, 0],
          [cx, foot + 1.1, 0.7],
        ],
        0.05,
        C.copper,
        { flanged: false },
      );
    }
  });
  m.finish();
}

export const machineForms = {
  transformer,
  generator,
  switchgear,
  boiler,
  chimney,
  feed,
  boilerhouse,
  cooling,
  equalisation,
  aeration,
  clarifier,
  reserve,
  solar,
  inverter,
  tank,
  fan,
};
