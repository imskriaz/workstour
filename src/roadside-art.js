// Rural Bangladesh. All measurements are design dimensions in metres.
import { scatter } from "../core/scatter.js";
import { machine, louvre } from "./outdoor-kit.js";
import { gardenForms } from "./outdoor-planting.js";

const HOMES = [
  { wall: "#b57959", surface: "masonry", roof: "#a6b3b4", paint: "#366058" },
  { wall: "#dfcda5", surface: "concrete", roof: "#b0523e", paint: "#26716e" },
  {
    wall: "#b5c1bd",
    surface: "corrugated",
    roof: "#869797",
    paint: "#734632",
    curtain: true,
  },
  { wall: "#d3b37f", surface: "concrete", roof: "#9fadaa", paint: "#365a78" },
];
const TIMBER = "#69452d",
  BAMBOO = "#b3925a",
  IRON = "#353631",
  MUD = "#b29268",
  FLOOR = 0.42,
  EAVES = FLOOR + 2.5,
  RISE = 1.25,
  QUARTER = Math.PI / 2;

function plinth(b, length, depth) {
  b.add(
    "rounded",
    0,
    FLOOR / 2,
    0.5,
    length + 1,
    FLOOR,
    depth + 2.9,
    MUD,
    "earth",
  );
  const edge = depth / 2 + 1.95;
  for (const i of [1, 2]) {
    const h = (FLOOR * i) / 3;
    b.add(
      "rounded",
      0,
      h / 2,
      edge + 0.46 - (i - 1) * 0.32,
      1.62 - i * 0.09,
      h,
      0.39,
      i === 1 ? "#ac895f" : MUD,
      "earth",
    );
  }
}

// Build the walls around the openings so the bars and reveals have real depth.
function wallRun(b, width, style, windows, door = false) {
  const panel = (left, right, bottom, top) =>
    b.box(
      (left + right) / 2,
      (top + bottom) / 2,
      -0.06,
      right - left,
      top - bottom,
      0.12,
      style.wall,
      style.surface,
    );
  let start = -width / 2;
  const openings = windows.map((x) => ({
    x,
    r: 0.55,
    low: FLOOR + 0.86,
    high: FLOOR + 2.02,
  }));
  if (door) {
    openings.push({ x: 0, r: 0.5, low: FLOOR, high: FLOOR + 2.1 });
    openings.sort((a, b) => a.x - b.x);
  }
  for (const { x, r, low, high } of openings) {
    panel(start, x - r, FLOOR, EAVES);
    if (low > FLOOR) panel(x - r, x + r, FLOOR, low);
    panel(x - r, x + r, high, EAVES);
    start = x + r;
  }
  panel(start, width / 2, FLOOR, EAVES);
}

function windowFrame(b, paint, sample) {
  b.box(0, 0.86, 0.015, 1.32, 0.08, 0.26, TIMBER);
  b.box(0, 2.02, 0, 1.22, 0.085, 0.17, paint);
  for (const s of [-1, 1]) {
    b.box(s * 0.55, 1.44, -0.01, 0.075, 1.09, 0.16, paint);
    const shutter = b.at(s * 0.57, 1.44, 0.077, -s * 0.4);
    shutter.box(s * 0.26, 0, 0, 0.52, 1.1, 0.044, paint);
    for (const y of [-0.38, 0.38]) {
      shutter.box(s * 0.26, y, 0.033, 0.51, 0.075, 0.028, TIMBER);
      if (sample) shutter.cyl(0, y, 0, 0.034, 0.15, 0.034, IRON);
    }
    if (sample) {
      for (const x of [0.13, 0.26, 0.39])
        shutter.box(s * x, 0, 0.022, 0.007, 1.09, 0.005, IRON);
      shutter.beam(
        [s * 0.06, -0.34, 0.033],
        [s * 0.46, 0.34, 0.033],
        0.042,
        TIMBER,
        "enamel",
        "box",
      );
    }
  }
  for (let i = -3; i <= 3; i++)
    b.add("cylLow", i * 0.14, 1.44, -0.046, 0.024, 1.1, 0.024, IRON);
  b.box(0, 1.44, -0.03, 1.05, 0.032, 0.024, IRON);
}

function entrance(b, style, sample) {
  for (const s of [-1, 1])
    b.box(s * 0.5, 1.05, -0.01, 0.09, 2.1, 0.19, style.paint);
  b.box(0, 2.11, 0, 1.2, 0.12, 0.2, style.paint);
  b.box(0, 0.027, 0, 1.01, 0.054, 0.22, TIMBER);
  const leaf = b.at(-0.46, 0, -0.06, style.curtain ? 1.41 : 0);
  leaf.box(0.46, 1.045, -0.025, 0.92, 2.01, 0.03, "#422d22");
  for (let i = 0; i < 7; i++)
    leaf.box(
      (i + 0.5) * 0.131,
      1.045,
      0,
      0.126,
      2.01,
      0.037,
      i % 3 ? "#845332" : "#935f3a",
      "concrete",
    );
  for (const y of [0.28, 1.8])
    leaf.box(0.46, y, 0.035, 0.9, 0.105, 0.04, TIMBER);
  leaf.box(0.82, 1, 0.035, 0.2, 0.05, 0.038, IRON);
  if (sample) {
    leaf.add("ring", 0.8, 0.94, 0.065, 0.1, 0.13, 0.14, "#b59a60");
    leaf.beam(
      [0.06, 0.34, -0.065],
      [0.86, 1.75, -0.065],
      0.076,
      TIMBER,
      "enamel",
      "box",
    );
  }
  if (style.curtain) {
    b.beam([-0.61, 2.09, 0.12], [0.61, 2.09, 0.12], 0.03, BAMBOO);
    for (let i = 0; i < 9; i++) {
      const h = 1.94 + 0.035 * Math.sin(i * 2);
      b.box(
        (i - 3) * 0.094,
        2.09 - h / 2,
        0.12,
        0.127,
        h,
        0.015,
        i % 2 ? "#b64439" : "#d9654f",
        "textile",
        0,
        i % 2 ? 0.7 : -0.7,
      );
    }
  }
}

function pitchedRoof(m, length, depth, style) {
  const tin = m.part("Ridge cap and roofing sheets", 1.9, { cover: true }),
    frame = m.part("Rafters, purlins and ties", 0.88),
    peak = EAVES + RISE,
    slope = (2 * RISE) / depth,
    pitch = Math.atan(slope),
    run = depth / 2 + 0.4,
    span = length + 0.88,
    along = 1 / Math.cos(pitch),
    bays = m.specimen ? Math.ceil(length / 1.25) : 2;
  for (const s of [-1, 1]) {
    const sheet = (z, y, w, d, h, tint, surface) =>
      tin.box(
        0,
        peak - z * slope + y,
        s * z,
        w,
        h,
        d * along,
        tint,
        surface,
        s * pitch,
      );
    sheet(run / 2, 0.03, span, run, 0.045, style.roof, "corrugated");
    sheet(0.104, 0.074, span + 0.045, 0.215, 0.023, "#cad0c9", "enamel");
    // The front sheets lap the veranda. Only the exposed rear eave needs fascia.
    if (s < 0)
      frame.box(
        0,
        peak - run * slope - 0.046,
        s * (run - 0.024),
        span,
        0.115,
        0.055,
        style.paint,
      );
    for (const f of m.specimen ? [0.12, 0.39, 0.67, 0.94] : [0.12, 0.94]) {
      const z = run * f;
      frame.box(
        0,
        peak - z * slope - 0.03,
        s * z,
        span - 0.06,
        0.072,
        0.064,
        TIMBER,
        "enamel",
        s * pitch,
      );
    }
    for (let i = 0; i <= bays; i++) {
      const x = (i / bays - 0.5) * (span - 0.16);
      const tail = s < 0 ? run : depth / 2 + 0.12;
      frame.box(
        x,
        peak - (tail * slope) / 2 - 0.118,
        (s * tail) / 2,
        0.072,
        0.095,
        tail * along,
        TIMBER,
        "enamel",
        s * pitch,
      );
      if (m.specimen && s === 1) {
        frame.box(x, EAVES - 0.1, 0, 0.072, 0.1, depth + 0.32, TIMBER);
        frame.box(x, EAVES + RISE / 2 - 0.1, 0, 0.078, RISE, 0.078, TIMBER);
      }
    }
    if (m.specimen) {
      for (let x = -span / 2 + 0.86; x < span / 2 - 0.1; x += 0.86)
        tin.box(
          x,
          peak - (run * slope) / 2 + 0.056,
          (s * run) / 2,
          0.019,
          0.014,
          run * along,
          "#7e7466",
          "enamel",
          s * pitch,
        );
    }
  }
}

function veranda(m, length, front, style) {
  const roof = m.part("Veranda tin", 1.07, { cover: true }).at(0, 0, front),
    posts = m.part("Veranda posts and beam", 0.32).at(0, FLOOR, front),
    fall = 0.14,
    pitch = Math.atan(fall),
    reach = 1.88,
    bearing = 1.57,
    high = 2.295,
    low = high - fall * bearing - 0.11;
  roof.box(
    0,
    FLOOR + high - (reach * fall) / 2,
    reach / 2,
    length + 0.66,
    0.046,
    reach / Math.cos(pitch),
    style.roof,
    "corrugated",
    pitch,
  );
  posts.box(0, low, bearing, length + 0.36, 0.115, 0.095, TIMBER);
  posts.box(0, high - 0.118, 0.046, length + 0.36, 0.095, 0.09, TIMBER);
  posts.box(
    0,
    high - reach * fall - 0.054,
    reach - 0.035,
    length + 0.66,
    0.09,
    0.055,
    style.paint,
  );
  for (const f of [-0.48, -0.16, 0.16, 0.48]) {
    const x = f * length;
    posts.add("cylLow", x, low / 2, bearing, 0.105, low, 0.105, style.paint);
    posts.cyl(x, 0.13, bearing, 0.15, 0.26, 0.15, "#ccc1a6", "concrete");
    posts.box(
      x,
      high - (reach * fall) / 2 - 0.06,
      reach / 2,
      0.065,
      0.078,
      reach / Math.cos(pitch),
      TIMBER,
      "enamel",
      pitch,
    );
    if (m.specimen) {
      posts.beam(
        [x, low - 0.38, bearing],
        [x - Math.sign(x) * 0.4, low, bearing],
        0.061,
        TIMBER,
        "enamel",
        "box",
      );
      for (const y of [0.28, low - 0.085])
        posts.cyl(x, y, bearing, 0.121, 0.047, 0.121, "#d8c192");
    }
  }
}

function doorstep(b, sample) {
  const jar = b.at(-0.93, 0, 0.46),
    stool = b.at(0.99, 0, 0.57, -0.16);
  jar.add("sphere", 0, 0.242, 0, 0.48, 0.5, 0.48, "#b55b38", "concrete");
  jar.cyl(0, 0.47, 0, 0.18, 0.095, 0.18, "#a34f2e", "concrete");
  jar.cyl(0, 0.517, 0, 0.226, 0.035, 0.226, "#c37348", "concrete");
  jar.cyl(0, 0.535, 0, 0.164, 0.005, 0.164, "#39271e");
  if (sample)
    for (const y of [0.29, 0.32])
      jar.add(
        "ring",
        0,
        y,
        0,
        0.492 - (y - 0.29),
        0.492 - (y - 0.29),
        0.15,
        "#e4af77",
        "concrete",
        QUARTER,
      );
  stool.add("rounded", 0, 0.232, 0, 0.46, 0.052, 0.29, "#9d6f41", "concrete");
  for (const s of [-1, 1])
    stool.box(s * 0.16, 0.105, 0, 0.045, 0.21, 0.25, TIMBER);
}

function house(m, length, depth, style) {
  const front = depth / 2,
    walls = m.part("Walls and gable ends", 0.45, { cover: true }),
    fittings = m.part("Door, grilles and shutters", 0.07),
    windows = [-length * 0.32, length * 0.32];
  plinth(m.part("Mud plinth and steps", -0.55), length, depth);
  wallRun(walls.at(0, 0, front), length, style, windows, true);
  wallRun(walls.at(0, 0, -front, Math.PI), length, style, []);
  for (const x of windows)
    windowFrame(fittings.at(x, FLOOR, front), style.paint, m.specimen);
  for (const s of [-1, 1]) {
    const end = walls.at((s * length) / 2, 0, 0, s * QUARTER);
    wallRun(end, depth - 0.24, style, [0]);
    windowFrame(
      fittings.at((s * length) / 2, FLOOR, 0, s * QUARTER),
      style.paint,
      m.specimen,
    );
    end.add(
      "gable",
      0,
      EAVES,
      -0.055,
      depth,
      RISE,
      0.11,
      style.wall,
      style.surface,
    );
    end.box(0, EAVES, 0.015, depth + 0.06, 0.098, 0.06, style.paint);
    if (m.specimen)
      louvre(end, 0, EAVES + 0.48, 0.01, 0.72, 0.42, {
        tint: style.paint,
        frame: TIMBER,
        step: 0.085,
      });
    for (const edge of [-1, 1])
      end.box(
        edge * (front - 0.05),
        FLOOR + 1.25,
        0,
        0.11,
        2.5,
        0.095,
        style.paint,
      );
  }
  entrance(fittings.at(0, FLOOR, front), style, m.specimen);
  pitchedRoof(m, length, depth, style);
  veranda(m, length, front, style);
  doorstep(
    m.part("Clay jar and low stool", -0.14).at(0, FLOOR, front),
    m.specimen,
  );
  m.inside("Wall plates and studs", 0, (b) => {
    for (const s of [-1, 1]) {
      b.box(
        0,
        EAVES - 0.064,
        s * (front - 0.145),
        length - 0.23,
        0.128,
        0.09,
        TIMBER,
      );
      for (const f of [-0.48, -0.16, 0.16, 0.48])
        b.box(
          length * f,
          FLOOR + 1.25,
          s * (front - 0.15),
          0.085,
          2.5,
          0.085,
          TIMBER,
        );
    }
  });
}

function cookShed(m, x, z) {
  const shelter = m
      .part("Cook shed walls and poles", 0.36, { cover: true })
      .at(x, 0, z),
    tin = m.part("Cook shed roof", 1.42, { cover: true }).at(x, 0, z),
    floor = m.part("Hearth and firewood", -0.22).at(x, 0, z),
    pitch = 0.16;
  floor.add("rounded", 0, 0.08, 0, 2.42, 0.16, 2.24, MUD, "earth");
  shelter.box(0, 0.79, -0.97, 2.2, 1.26, 0.06, "#b6a17d", "corrugated");
  shelter.box(0, 1.423, -0.97, 2.24, 0.062, 0.095, TIMBER);
  shelter.box(-1.07, 0.73, 0, 0.06, 1.14, 1.92, "#ad8a59", "earth");
  for (const s of [-1, 1]) {
    const top = 2.3 - s * 0.94 * Math.tan(pitch);
    for (const edge of [-1, 1])
      shelter.add(
        "cylLow",
        edge * 1.04,
        (top + 0.16) / 2,
        s * 0.94,
        0.096,
        top - 0.16,
        0.096,
        BAMBOO,
      );
    shelter.box(0, top, s * 0.94, 2.55, 0.094, 0.08, TIMBER);
    shelter.box(s * 1.04, 2.39, 0, 0.07, 0.09, 2.58, TIMBER, "enamel", pitch);
    shelter.beam(
      [s * 1.04, top - 0.35, s * 0.94],
      [s * 0.7, top, s * 0.94],
      0.053,
      BAMBOO,
    );
  }
  tin.box(0, 2.46, 0, 2.8, 0.05, 2.6, "#998f7d", "corrugated", pitch);
  const stove = floor.at(0.34, 0.16, 0.15, 0.96);
  stove.add("taper", 0, 0.17, 0, 0.72, 0.34, 0.72, "#a55f3b", "earth");
  stove.add(
    "rounded",
    0,
    0.104,
    0.28,
    0.24,
    0.205,
    0.166,
    "#2b211c",
    "concrete",
    -0.38,
  );
  stove.cyl(0, 0.346, 0, 0.39, 0.028, 0.39, "#352922");
  for (const s of [-1, 1])
    stove.beam(
      [s * 0.046, 0.079, 0.31],
      [s * 0.116, 0.047, 0.62],
      0.067,
      TIMBER,
      "enamel",
      "cylLow",
    );
  stove.add("sphere", 0, 0.477, 0, 0.43, 0.34, 0.43, "#48443e");
  stove.cyl(0, 0.6, 0, 0.355, 0.036, 0.355, "#b6b5a9");
  stove.add("dome", 0, 0.616, 0, 0.37, 0.14, 0.37, "#c4c5ba");
  stove.cyl(0, 0.69, 0, 0.062, 0.043, 0.062, IRON);
  const rows = m.specimen ? 6 : 4;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < rows - row; i++) {
      const u = -0.54 + (i - (rows - row - 1) / 2) * 0.124,
        y = 0.223 + 0.109 * row,
        end = 0.36 + 0.06 * Math.sin(row * 5 + i * 3);
      floor.beam(
        [u, y, -0.56],
        [u, y, end],
        0.122,
        i % 2 ? TIMBER : "#805a3b",
        "concrete",
        "cylLow",
      );
      if (m.specimen)
        floor.cyl(
          u,
          y,
          end,
          0.099,
          0.009,
          0.099,
          "#cea673",
          "concrete",
          QUARTER,
        );
    }
  m.inside("Bamboo screen and roof battens", 0.73, (b) => {
    const screen = b.at(x, 0, z);
    for (let i = 0; i < 20; i++)
      screen.add(
        "cylLow",
        -1.032,
        0.78,
        -0.89 + i * 0.093,
        0.075,
        1.24,
        0.075,
        i % 3 ? BAMBOO : "#987749",
      );
    for (const y of [0.38, 1.22])
      screen.box(-0.98, y, 0, 0.04, 0.048, 1.94, TIMBER);
    for (const u of [-0.5, 0, 0.5])
      screen.box(u, 2.39, 0, 0.056, 0.09, 2.58, TIMBER, "enamel", pitch);
  });
}

// Face the road along local -x. Turning the whole frame for the opposite
// verge also reverses its long axis, so keep the seeded offsets in road space.
export function homestead(
  batch,
  x,
  z,
  heading,
  base,
  seed,
  side = 1,
  part,
  sample = false,
) {
  const random = scatter(seed),
    style = HOMES[Math.floor(random() * HOMES.length)],
    length = 7.4 + random() * 2.4,
    depth = 4.2 + random() * 0.8,
    end = random() < 0.5 ? -1 : 1,
    m = machine(batch, { sample }, [x, base, z], heading - side * QUARTER);
  if (!part || part === "home") house(m, length, depth, style);
  if (!part || part === "shed")
    cookShed(m, side * end * (length / 2 - 1.1), -depth / 2 - 2.5);
  if (!part)
    gardenForms.banana(m.part("Banana clump", 0), {
      x: -side * end * (length / 2 - 1.4),
      z: -depth / 2 - 2.4,
      height: 3 + random() * 0.9,
      base: 0,
      seed,
      distant: !sample,
      sample,
    });
  m.finish();
}
