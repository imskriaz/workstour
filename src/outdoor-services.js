import { sign, label } from "./render-kit.js";

const steel = "#637b81",
  iron = "#304953",
  zinc = "#a4b2af";
const concrete = "#a9a39a";

const fire = "#b04d3e";
import { louvre, machine, pipe, valve } from "./outdoor-kit.js";
import { siteOf } from "../shared/site.js";
import { SERVICE_PLOT, COMPACT_SERVICE_PLOTS } from "../core/yard-layout.js";
function tools(batch, { addbox = () => {}, near = () => {}, site }) {
  const root = batch.parent;
  const fixture = (x, y, z, w, h, l, color, surface = "metal") => {
    batch.box(x, y, z, w, h, l, color, surface);
    addbox(x, y, z, w, h, l);
  };
  const pipe = (from, to, color = zinc, diameter = 0.23) =>
    batch.beam(from, to, diameter, color);

  function fence(x, z, w, l) {
    const x0 = x - w / 2,
      x1 = x + w / 2;
    const z0 = z - l / 2,
      z1 = z + l / 2;
    for (const zz of [z0, z1]) {
      for (const y of [0.28, 0.98, 1.76])
        batch.box(x, y, zz, w, 0.05, 0.055, iron);
      for (let xx = x0; xx <= x1; xx += 0.58)
        batch.box(xx, 0.96, zz, 0.034, 1.76, 0.04, steel);
      addbox(x, 0.98, zz, w, 1.96, 0.1);
    }
    for (const xx of [x0, x1]) {
      for (const y of [0.28, 0.98, 1.76])
        batch.box(xx, y, z, 0.055, 0.05, l, iron);
      for (let zz = z0; zz <= z1; zz += 0.58)
        batch.box(xx, 0.96, zz, 0.04, 1.76, 0.034, steel);
      addbox(xx, 0.98, z, 0.1, 1.96, l);
    }
    for (const xx of [x0, x1])
      for (const zz of [z0, z1]) batch.box(xx, 1, zz, 0.13, 2, 0.13, iron);
  }
  return {
    root,
    fixture,
    pipe,
    near,
    fence,
    places: () =>
      Object.fromEntries(
        (site ?? siteOf("park")).facilities.map((p) => [p.id, p]),
      ),
  };
}
export const serviceForms = {
  plot(batch, options) {
    const {
      x = 0,
      z = 0,
      width = SERVICE_PLOT.width,
      depth = SERVICE_PLOT.depth,
    } = options;
    const { fixture, fence } = tools(batch, options);
    fixture(x, 0.1, z, width, 0.2, depth, concrete, "concrete");
    fence(x, z, width, depth);
  },
  yard(batch, options) {
    const {
      x,
      z,
      width,
      depth,
      thickness = 0.18,
    } = options.width ? options : COMPACT_SERVICE_PLOTS.power;
    batch.box(x, 0, z, width, thickness, depth, concrete, "concrete");
    tools(batch, options).fence(x, z, width, 11.7);
  },
  // The fire pump room, its shutter raised for the specimen's inside.
  pump(batch, options) {
    const { root, places } = tools(batch, options),
      m = brickHouse(batch, options, {
        at: [107, -20.4],
        size: [7.6, 6.35, 3.03],
        openings: [
          { kind: "shutter", x: 0, w: 2.5, h: 2.5, tint: fire },
          { kind: "louvre", x: -2.55, w: 1.2, h: 0.7, y: 2.1 },
          { kind: "louvre", x: 2.55, w: 1.2, h: 0.7, y: 2.1 },
        ],
      });
    m.inside("Fire pumps", [0, 0, -5], pumpSet);
    m.finish();
    sign(
      root,
      107,
      2.79,
      -23.78,
      4.96,
      0.42,
      label("Fire pump house", places().fire.bn, iron, places().fire.accent),
      { ry: Math.PI, width: 520 },
    );
  },
  welfare(batch, options) {
    const { addbox = () => {} } = options,
      { root, places } = tools(batch, options),
      { x, z, en, bn, accent } = places().welfare,
      m = brickHouse(batch, options, {
        at: [x, z],
        size: [11.1, 5.97, 3.14],
        openings: [
          { kind: "door", x: 0, w: 1.5, h: 2.15, tint: "#3f6f63" },
          { kind: "window", x: -3.66, w: 2.1, h: 1.2, y: 1.63 },
          { kind: "window", x: 3.66, w: 2.1, h: 1.2, y: 1.63 },
        ],
        canopy: 10.3,
      });
    addbox(x, 1.57, z, 11.1, 3.14, 5.97);
    m.inside("Rooms", [0, 0, -5], welfareRooms);
    m.finish();
    sign(root, x, 2.9, z - 3.06, 8.9, 0.4, label(en, bn, iron, accent), {
      ry: Math.PI,
      width: 720,
    });
  },
};

const wallTint = "#a5634c",
  plaster = "#cfc9b9",
  timber = "#6a4b34";
// A single-storey brick building with a concrete frame showing, as the
// utility rooms of Bangladeshi factories are built: plinth, lintels, sills,
// flat roof with its drip edge and spouts. Its front looks to -z.
function brickHouse(batch, options, { at, size: [w, l, h], openings, canopy }) {
  const m = machine(batch, options, [at[0], 0, at[1]]),
    walls = m.part("Walls", 0, { cover: true }),
    roof = m.part("Roof slab", 2.4, { cover: true }),
    fittings = m.part("Doors and windows", [0, 0, -1.8]),
    thick = 0.25,
    front = walls.at(0, 0, -l / 2, Math.PI);
  walls.box(0, 0.06, 0, w + 0.9, 0.12, l + 0.9, concrete, "concrete");
  for (const s of [-1, 1]) {
    walls.box(
      s * (w / 2 - thick / 2),
      h / 2,
      0,
      thick,
      h,
      l,
      wallTint,
      "masonry",
    );
    for (const e of [-1, 1])
      walls.box(
        s * (w / 2 - 0.13),
        h / 2,
        e * (l / 2 - 0.13),
        0.3,
        h,
        0.3,
        plaster,
        "concrete",
      );
    // High vents on the sides, with concrete hoods.
    for (const z of [-l / 4, l / 4]) {
      const side = walls.at((s * w) / 2, 0, z, (s * Math.PI) / 2);
      louvre(side, 0, h - 0.62, 0.01, 0.8, 0.42, { tint: zinc, step: 0.1 });
      side.box(0, h - 0.34, 0.12, 1, 0.06, 0.26, plaster, "concrete");
    }
  }
  walls.box(0, h / 2, l / 2 - thick / 2, w, h, thick, wallTint, "masonry");
  // The front wall, built round its openings.
  const cuts = [...openings].sort((a, b) => a.x - b.x);
  let from = -w / 2;
  const pier = (a, b, y0, y1) =>
    b - a > 0.01 &&
    y1 - y0 > 0.01 &&
    front.box(
      (a + b) / 2,
      (y0 + y1) / 2,
      -thick / 2,
      b - a,
      y1 - y0,
      thick,
      wallTint,
      "masonry",
    );
  for (const { x, w: wide, h: tall, y } of cuts) {
    const low = y === undefined ? 0.12 : y - tall / 2,
      high = low + tall;
    pier(from, x - wide / 2, 0, h);
    pier(x - wide / 2, x + wide / 2, 0, low);
    pier(x - wide / 2, x + wide / 2, high, h);
    front.box(
      x,
      high + 0.09,
      -0.1,
      wide + 0.4,
      0.18,
      0.28,
      plaster,
      "concrete",
    );
    if (y !== undefined)
      front.box(
        x,
        low - 0.03,
        0.03,
        wide + 0.16,
        0.07,
        0.2,
        plaster,
        "concrete",
      );
    from = x + wide / 2;
  }
  pier(from, w / 2, 0, h);
  front.box(0, 0.24, 0.012, w, 0.24, 0.03, plaster, "concrete");

  const face = fittings.at(0, 0, -l / 2, Math.PI);
  for (const { kind, x, w: wide, h: tall, y, tint } of openings) {
    if (kind === "shutter") {
      face.box(x, 0.12 + tall / 2, -0.12, wide, tall, 0.03, tint);
      for (let i = 0; i < tall / 0.1; i++)
        face.box(
          x,
          0.17 + i * 0.1,
          -0.1,
          wide,
          0.06,
          0.03,
          i % 2 ? "#a3483a" : "#b55443",
        );
      for (const s of [-1, 1])
        face.box(
          x + (s * wide) / 2,
          0.12 + tall / 2,
          -0.08,
          0.1,
          tall,
          0.1,
          iron,
        );
      face.box(x, 0.17, -0.07, wide, 0.1, 0.05, iron);
      face.box(x, 0.3, -0.05, 0.16, 0.05, 0.05, zinc);
    } else if (kind === "louvre")
      louvre(face, x, y, -0.1, wide, tall, {
        tint: zinc,
        frame: steel,
        step: 0.1,
      });
    else if (kind === "door") {
      for (const s of [-1, 1]) {
        face.box(
          x + (s * wide) / 4,
          0.12 + tall / 2,
          -0.1,
          wide / 2 - 0.03,
          tall - 0.04,
          0.045,
          tint,
        );
        face.box(
          x + (s * wide) / 4,
          1.62,
          -0.07,
          wide / 2 - 0.22,
          0.7,
          0.02,
          "#2b424c",
          "glazing",
        );
        face.box(x + s * 0.07, 1.12, -0.05, 0.03, 0.24, 0.05, zinc);
        face.box(
          x + (s * wide) / 2,
          0.12 + tall / 2,
          -0.06,
          0.07,
          tall,
          0.12,
          plaster,
        );
      }
      face.box(x, 0.17, 0.3, wide + 0.5, 0.1, 0.7, concrete, "concrete");
    } else {
      face.box(x, y, -0.12, wide, tall, 0.02, "#2f4a55", "glazing");
      for (const s of [-1, 0, 1])
        face.box(x + (s * (wide - 0.05)) / 2, y, -0.09, 0.05, tall, 0.06, zinc);
      for (const s of [-1, 1])
        face.box(x, y + (s * (tall - 0.05)) / 2, -0.09, wide, 0.05, 0.06, zinc);
      // Flat bars keep the window secure.
      for (let i = 1; i < 12; i++)
        face.box(
          x - wide / 2 + (i * wide) / 12,
          y,
          0,
          0.014,
          tall,
          0.014,
          iron,
        );
      for (const t of [-0.25, 0.25])
        face.box(x, y + t * tall, 0.004, wide, 0.03, 0.01, iron);
    }
  }
  roof.box(0, h + 0.1, 0, w + 0.7, 0.2, l + 0.7, "#c5c0b2", "concrete");
  for (const s of [-1, 1]) {
    roof.box(
      (s * (w + 0.6)) / 2,
      h + 0.27,
      0,
      0.12,
      0.16,
      l + 0.7,
      plaster,
      "concrete",
    );
    roof.box(
      0,
      h + 0.27,
      (s * (l + 0.6)) / 2,
      w + 0.7,
      0.16,
      0.12,
      plaster,
      "concrete",
    );
    roof.cyl(
      s * (w / 2 - 0.5),
      h + 0.14,
      l / 2 + 0.46,
      0.09,
      0.34,
      0.09,
      "#d8d8ce",
      "enamel",
      Math.PI / 2,
    );
    roof.cyl(
      s * (w / 2 - 0.5),
      h / 2 + 0.05,
      l / 2 + 0.09,
      0.1,
      h,
      0.1,
      "#d8d8ce",
    );
  }
  roof.box(0, h + 0.21, 0, w + 0.4, 0.03, l + 0.4, "#9d988b", "concrete");
  if (canopy) {
    roof.box(
      0,
      2.58,
      -l / 2 - 0.55,
      canopy,
      0.04,
      1.15,
      "#9fb0ab",
      "corrugated",
      0.1,
    );
    for (let x = -canopy / 2 + 0.4; x <= canopy / 2; x += (canopy - 0.8) / 5)
      roof.beam([x, 2.18, -l / 2], [x, 2.5, -l / 2 - 0.95], 0.045, iron);
  }
  return m;
}
// One electric and one diesel pump on a common header, and the small jockey
// pump that keeps the main full.
function pumpSet(b) {
  for (const [z, engine] of [
    [-1.1, false],
    [0.75, true],
  ]) {
    b.box(0.1, 0.22, z, 3, 0.2, 1, concrete, "concrete");
    b.box(0.1, 0.36, z, 2.8, 0.1, 0.7, iron);
    b.add("sphere", -0.75, 0.82, z, 0.62, 0.66, 0.56, fire);
    b.cyl(-0.75, 0.82, z, 0.3, 0.9, 0.3, fire, "enamel", 0, 0, Math.PI / 2);
    b.cyl(-0.15, 0.82, z, 0.1, 0.5, 0.1, zinc, "enamel", 0, 0, Math.PI / 2);
    b.cyl(
      -0.12,
      0.82,
      z,
      0.3,
      0.2,
      0.3,
      "#e0b133",
      "enamel",
      0,
      0,
      Math.PI / 2,
    );
    if (engine) {
      b.box(0.75, 0.84, z, 1.2, 0.62, 0.56, fire);
      b.box(0.75, 1.24, z, 1.05, 0.2, 0.36, iron);
      b.box(1.48, 0.9, z, 0.14, 0.86, 0.8, iron);
      pipe(
        b,
        [
          [0.7, 1.3, z + 0.2],
          [0.7, 2.6, z + 0.2],
          [0.7, 2.6, 2.9],
        ],
        0.13,
        zinc,
      );
    } else {
      b.cyl(
        0.72,
        0.82,
        z,
        0.6,
        1.1,
        0.6,
        "#2f628c",
        "enamel",
        0,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i < 9; i++)
        b.cyl(
          0.3 + i * 0.1,
          0.82,
          z,
          0.64,
          0.02,
          0.64,
          "#264f72",
          "enamel",
          0,
          0,
          Math.PI / 2,
        );
      b.box(0.72, 1.18, z, 0.3, 0.16, 0.26, iron);
    }
    pipe(
      b,
      [
        [-0.75, 0.82, z + 0.3],
        [-0.75, 0.82, z + 0.5],
        [-0.75, 2.1, z + 0.5],
        [-2.9, 2.1, z + 0.5],
      ],
      0.17,
      fire,
    );
    valve(b, [-0.75, 1.5, z + 0.5], 0.15, fire, "#1f2628", "x");
    pipe(
      b,
      [
        [-0.75, 0.6, z - 0.3],
        [-0.75, 0.6, z - 0.46],
        [-2.5, 0.6, z - 0.46],
      ],
      0.2,
      fire,
    );
  }
  pipe(
    b,
    [
      [-2.9, 2.1, -2.6],
      [-2.9, 2.1, 2.6],
    ],
    0.22,
    fire,
  );
  b.cyl(-2.2, 0.75, 2.2, 0.2, 1, 0.2, zinc);
  b.cyl(-2.2, 1.35, 2.2, 0.22, 0.3, 0.22, "#2f628c");
  // A controller for each pump on the east wall.
  for (const z of [-1.5, -0.2, 1.1]) {
    b.box(3.2, 1.25, z, 0.4, 1.6, 0.8, fire);
    b.box(2.98, 1.6, z, 0.02, 0.34, 0.5, "#22343d", "glazing");
    for (let i = 0; i < 3; i++)
      b.cyl(
        2.98,
        1.28,
        z - 0.16 + i * 0.16,
        0.07,
        0.03,
        0.07,
        ["#57b06b", "#c9cdc9", "#e0b133"][i],
        "enamel",
        0,
        0,
        Math.PI / 2,
      );
  }
}
// The first-aid room, a rest room and the counter between them.
function welfareRooms(b) {
  for (const x of [-1.9, 1.9])
    b.box(x, 1.4, 0.3, 0.1, 2.6, 5, "#e3ddcc", "concrete");
  b.box(-4.2, 0.55, 1.6, 2, 0.12, 0.85, "#e9ece8");
  b.box(-4.2, 0.66, 1.6, 1.9, 0.12, 0.78, "#7fa9b5");
  b.box(-5, 0.78, 1.6, 0.34, 0.12, 0.6, "#f3f3ec");
  for (const x of [-5.1, -3.3])
    for (const z of [1.25, 1.95]) b.cyl(x, 0.3, z, 0.05, 0.5, 0.05, zinc);
  b.box(-4.6, 1.1, 2.55, 1.4, 1.9, 0.4, "#dfe4df");
  b.box(-4.6, 1.5, 2.34, 0.3, 0.1, 0.02, "#b23327");
  b.box(-4.6, 1.5, 2.34, 0.1, 0.3, 0.02, "#b23327");
  b.box(-3, 0.75, -1.4, 1.3, 0.05, 0.7, timber, "concrete");
  for (const x of [-3.55, -2.45])
    b.box(x, 0.42, -1.4, 0.05, 0.64, 0.6, timber, "concrete");
  b.box(0, 0.6, 1.2, 2.6, 1, 0.5, plaster);
  b.box(0, 1.12, 1.2, 2.8, 0.05, 0.65, timber, "concrete");
  b.cyl(0.9, 1.4, 1.2, 0.3, 0.5, 0.3, "#6fa7bb", "glazing");
  for (const z of [-0.9, 0.9]) {
    b.box(4, 0.78, z, 2.6, 0.05, 0.75, "#c6b38d", "concrete");
    for (const s of [-1, 1]) {
      b.box(4, 0.45, z + s * 0.62, 2.5, 0.05, 0.3, timber, "concrete");
      for (const x of [2.95, 5.05])
        b.box(x, 0.28, z + s * 0.62, 0.05, 0.3, 0.26, iron);
    }
    for (const x of [3, 5]) b.box(x, 0.45, z, 0.06, 0.66, 0.5, iron);
  }
}
