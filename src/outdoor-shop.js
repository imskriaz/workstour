// A roadside tong facing +z. Design dimensions in metres.
import { machine, pipe } from "./outdoor-kit.js";
import { sign, text } from "./render-kit.js";

const WOOD = "#794d2f",
  DARK = "#4f3325",
  CANE = "#be995f",
  PAINT = "#22736b",
  TIN = "#a5afaa",
  IRON = "#30322e",
  ALUMINIUM = "#d8d8cc",
  GLASS = "#a7c7c3",
  RED = "#b73926",
  CREAM = "#ffedc0",
  COUNTER = 1.04,
  QUARTER = Math.PI / 2;
const PACKS = [
  "#e49a1b",
  "#c03527",
  "#57903b",
  "#e6bd24",
  "#2479a4",
  "#c54429",
];

// A painted fascia hung from the lintel, with a steaming cup at each end.
function teaBoard(c, w, h) {
  c.fillStyle = "#9d2b20";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#ffca57";
  c.fillRect(5, 5, w - 10, h - 10);
  c.fillStyle = "#126053";
  c.fillRect(9, 9, w - 18, h - 18);
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const x of [0.11 * w, 0.89 * w]) {
    c.strokeStyle = CREAM;
    c.lineWidth = h * 0.03;
    c.beginPath();
    c.arc(x + h * 0.18, h * 0.56, h * 0.087, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(x, h * 0.49, h * 0.2, 0, Math.PI);
    c.fill();
    c.fillRect(x - h * 0.23, h * 0.72, 0.46 * h, h * 0.032);
    for (const dx of [-0.065, 0.065]) {
      const u = x + dx * h;
      c.beginPath();
      c.moveTo(u, 0.43 * h);
      c.bezierCurveTo(
        u - h * 0.11,
        0.35 * h,
        u + h * 0.1,
        0.32 * h,
        u,
        0.21 * h,
      );
      c.stroke();
    }
  }
  text(c, "বটতলা চা ঘর", w / 2 + 2, h * 0.55, h * 0.61, "#58281c", 700);
  text(c, "বটতলা চা ঘর", w / 2, h * 0.52, h * 0.61, CREAM, 700);
}

function stall(m) {
  const floor = m.part("Sleepers and raised floor", -0.48),
    frame = m.part("Timber frame", 0),
    skin = m.part("Tin cladding and side door", [0, 0, -1.35], { cover: true }),
    roof = m.part("Sloping tin roof", 1.55, { cover: true }),
    name = m.part("Painted shop board", 0.88),
    slope = 0.115,
    pitch = -Math.atan(slope);
  for (const x of [-1.59, 0, 1.59])
    floor.box(x, 0.089, -0.47, 0.21, 0.178, 1.78, "#a2684d", "masonry");
  floor.box(0, 0.211, -0.47, 3.64, 0.066, 1.83, WOOD, "concrete");
  for (const s of [-1, 1]) {
    for (const z of [-1.31, 0.28]) {
      const top = 2.75 + slope * z;
      frame.box(
        s * 1.74,
        (top + 0.244) / 2,
        z,
        0.103,
        top - 0.244,
        0.103,
        DARK,
      );
    }
    const side = skin.at(s * 1.79, 0, -0.515, s * QUARTER);
    side.box(
      0,
      1.415,
      0,
      1.59,
      2.34,
      0.045,
      s === 1 ? "#8aaca4" : TIN,
      "corrugated",
    );
    side.box(0, 2.587, 0, 1.7, 0.237, 0.075, WOOD, "enamel", 0, 0, s * pitch);
    for (const y of [0.33, 2.48]) side.box(0, y, 0.034, 1.7, 0.08, 0.05, DARK);
    roof.box(
      s * 1.815,
      2.718 + slope * -0.44,
      -0.44,
      0.075,
      0.14,
      2.17,
      WOOD,
      "enamel",
      pitch,
    );
    if (m.specimen) {
      for (const z of [-1.334, 0.304])
        frame.box(s * 1.786, 1.43, z, 0.094, 2.42, 0.083, WOOD);
      for (const x of [0.43, 1.29])
        roof.box(
          s * x,
          2.848 + slope * -0.44,
          -0.44,
          0.021,
          0.013,
          2.215,
          "#808b85",
          "enamel",
          pitch,
        );
    }
  }
  skin.box(0, 1.43, -1.359, 3.56, 2.37, 0.05, "#889794", "corrugated");
  const door = skin.at(1.82, 0, -0.61, QUARTER);
  door.box(0, 1.26, 0, 0.8, 2.03, 0.05, PAINT, "corrugated");
  for (const s of [-1, 1]) {
    door.box(s * 0.424, 1.27, 0.024, 0.06, 2.06, 0.082, WOOD);
    door.box(0, 1.26 + s * 0.91, 0.05, 0.82, 0.078, 0.053, WOOD);
  }
  door.box(-0.29, 1.2, 0.05, 0.19, 0.045, 0.055, IRON);
  if (m.specimen) {
    for (const y of [0.39, 2.12])
      door.box(0.33, y, 0.082, 0.19, 0.05, 0.026, IRON);
    door.beam(
      [-0.34, 0.421, 0.048],
      [0.34, 2.1, 0.048],
      0.055,
      WOOD,
      "enamel",
      "box",
    );
  }
  floor.box(1.909, 0.062, -0.61, 0.315, 0.124, 0.89, "#a77857", "masonry");
  frame.box(0, 2.583, 0.293, 3.48, 0.438, 0.092, PAINT);
  frame.box(0, 2.33, 0.32, 3.65, 0.12, 0.11, DARK);
  for (const z of [-1.3, 0.29])
    frame.box(0, 2.745 + slope * z, z, 3.94, 0.119, 0.087, DARK);
  roof.box(
    0,
    2.82 + slope * -0.44,
    -0.44,
    4.04,
    0.049,
    2.22,
    TIN,
    "corrugated",
    pitch,
  );
  name.box(0, 2.6, 0.38, 2.97, 0.455, 0.077, WOOD);
  sign(name.target.parent, 0, 2.6, 0.422, 2.93, 0.421, teaBoard, {
    width: 1024,
  });
  m.inside("Roof battens and corner braces", 0.58, (b) => {
    for (const x of [-1.26, -0.63, 0, 0.63, 1.26])
      b.box(
        x,
        2.757 + slope * -0.44,
        -0.44,
        0.05,
        0.08,
        2.15,
        WOOD,
        "enamel",
        pitch,
      );
    for (const s of [-1, 1]) {
      b.beam(
        [s * 1.74, 2.04, -1.31],
        [s * 1.24, 2.55, -1.31],
        0.072,
        WOOD,
        "enamel",
        "box",
      );
    }
  });
}

function shutter(m) {
  const wing = m.part("Hinged shutter and bamboo props", [0, 0.54, 0.72], {
      cover: true,
    }),
    pitch = 0.158,
    hinge = 2.343,
    start = 0.4,
    reach = 1.29,
    height = (z) => hinge - (z - start) * Math.tan(pitch);
  wing.box(
    0,
    height(start + reach / 2),
    start + reach / 2,
    3.39,
    0.046,
    reach / Math.cos(pitch),
    "#648e86",
    "corrugated",
    pitch,
  );
  for (const z of [start, start + reach - 0.038])
    wing.box(0, height(z) - 0.052, z, 3.4, 0.079, 0.07, WOOD, "enamel", pitch);
  for (const s of [-1, 1]) {
    const x = s * 1.61;
    wing.box(
      x,
      height(start + reach / 2) - 0.047,
      start + reach / 2,
      0.065,
      0.064,
      reach / Math.cos(pitch),
      WOOD,
      "enamel",
      pitch,
    );
    wing.beam([x, COUNTER, 0.43], [x, height(1.56) - 0.069, 1.56], 0.049, CANE);
    if (m.specimen) {
      wing.cyl(
        x * 0.8,
        hinge,
        start,
        0.055,
        0.21,
        0.055,
        IRON,
        "enamel",
        0,
        0,
        QUARTER,
      );
      for (const z of [0.59, 1.49])
        wing.box(x, height(z) - 0.092, z, 0.087, 0.044, 0.09, DARK);
    }
  }
}

function shopCounter(m) {
  const counter = m.part("Serving counter", [0, 0, 0.55]);
  counter.box(0, 0.6, 0.33, 3.45, 0.738, 0.067, PAINT, "corrugated");
  for (const x of [-1.66, -0.57, 0.57, 1.66])
    counter.box(x, 0.611, 0.38, 0.081, 0.745, 0.062, WOOD);
  counter.box(0, 0.295, 0.38, 3.47, 0.095, 0.075, DARK);
  counter.box(
    0,
    COUNTER - 0.04,
    0.286,
    3.63,
    0.08,
    0.66,
    "#97663b",
    "concrete",
  );
  counter.box(0, COUNTER - 0.042, 0.618, 3.62, 0.04, 0.016, "#c09255");
  if (m.specimen) {
    for (const x of [-1.53, 0, 1.53])
      counter.beam(
        [x, 0.675, 0.382],
        [x, 0.966, 0.592],
        0.055,
        DARK,
        "enamel",
        "box",
      );
    for (const z of [0.17, 0.38])
      counter.box(0, COUNTER, z, 3.6, 0.002, 0.005, DARK);
  }
}

function kettle(m) {
  const b = m
    .part("Clay stove and kettle", [-0.85, 0.24, 0.9])
    .at(-0.89, COUNTER, 0.32);
  b.add("taper", 0, 0.113, 0, 0.427, 0.226, 0.427, "#ad5731", "earth");
  b.add(
    "rounded",
    0,
    0.077,
    0.165,
    0.136,
    0.13,
    0.093,
    "#2e221d",
    "concrete",
    -0.35,
  );
  b.cyl(0, 0.23, 0, 0.312, 0.034, 0.312, IRON);
  b.cyl(0, 0.27, 0, 0.263, 0.066, 0.263, "#59534c");
  b.add("sphere", 0, 0.368, 0, 0.347, 0.275, 0.347, ALUMINIUM);
  b.cyl(0, 0.477, 0, 0.208, 0.038, 0.208, "#a29e8e");
  b.add("dome", 0, 0.495, 0, 0.218, 0.088, 0.218, ALUMINIUM);
  b.cyl(0, 0.55, 0, 0.052, 0.035, 0.052, IRON);
  b.beam(
    [0.111, 0.344, 0],
    [0.246, 0.424, 0],
    0.093,
    ALUMINIUM,
    "enamel",
    "cone",
  );
  b.beam([0.232, 0.415, 0], [0.299, 0.526, 0], 0.045, ALUMINIUM);
  b.add("ring", 0, 0.527, 0, 0.33, 0.345, 0.38, IRON);
  if (m.specimen) {
    b.beam([0.298, 0.525, 0], [0.302, 0.531, 0], 0.033, IRON);
    for (const s of [-1, 1])
      b.cyl(
        s * 0.143,
        0.451,
        0,
        0.045,
        0.043,
        0.045,
        "#938a77",
        "enamel",
        QUARTER,
      );
    b.add("rounded", 0, 0.691, 0, 0.128, 0.035, 0.033, DARK);
    for (const x of [-0.032, 0.02])
      b.beam([x, 0.049, 0.181], [x * 1.6, 0.02, 0.268], 0.036, WOOD);
  }
}

// Glazing is opaque in the yard kit. Show the contents between the glass
// shoulder and foot, with a narrow reflected streak down the front.
function refreshments(m) {
  const b = m
    .part("Tea glasses and biscuit jars", [0.56, 0.28, 0.87])
    .at(0, COUNTER, 0.36);
  b.add("rounded", -0.11, 0.015, 0, 0.6, 0.03, 0.36, ALUMINIUM);
  for (let i = 0; i < 6; i++) {
    const x = -0.28 + (i % 3) * 0.168,
      z = i < 3 ? 0.083 : -0.07;
    b.cyl(
      x,
      0.096,
      z,
      0.083,
      0.132,
      0.083,
      i < 3 ? "#b66a30" : GLASS,
      "glazing",
    );
    b.cyl(x, 0.165, z, 0.093, 0.014, 0.093, "#e3ebdc", "glazing");
    if (m.specimen) {
      b.cyl(x, 0.173, z, 0.076, 0.005, 0.076, i < 3 ? "#975120" : "#627d77");
      b.cyl(x, 0.041, z, 0.087, 0.023, 0.087, GLASS, "glazing");
      b.box(x + 0.021, 0.107, z + 0.037, 0.007, 0.087, 0.005, CREAM);
    }
  }
  for (const [i, h] of [0.31, 0.399, 0.34, 0.29].entries()) {
    const x = 0.42 + i * 0.264,
      z = i % 2 ? -0.063 : 0.029;
    b.cyl(x, h / 2, z, 0.225, h, 0.225, GLASS, "glazing");
    b.cyl(x, h + 0.017, z, 0.209, 0.037, 0.209, i % 2 ? RED : "#ebaf28");
    b.cyl(
      x,
      h * 0.448,
      z,
      0.227,
      h * 0.72,
      0.227,
      i % 2 ? "#b77a3a" : "#d89e52",
      "glazing",
    );
    if (m.specimen) {
      for (let j = 0; j < 7; j++)
        b.cyl(
          x,
          h * (0.141 + 0.1 * j),
          z,
          0.231,
          h * 0.087,
          0.231,
          i % 2 ? "#dea95f" : "#ecc584",
          "glazing",
        );
      b.box(
        x + 0.048,
        h * 0.51,
        z + 0.105,
        0.012,
        h * 0.79,
        0.008,
        "#efe9cb",
        "glazing",
      );
      b.cyl(x, h - 0.03, z, 0.234, 0.022, 0.234, "#e6e5ce", "glazing");
    }
  }
}

function stock(m) {
  const b = m.part("Shelves and groceries", [0, 0, -0.68]).at(0, 0, -1.127);
  for (const x of [-1.54, 0, 1.54])
    b.box(x, 1.246, -0.108, 0.067, 2.004, 0.088, DARK);
  for (const [row, y] of [0.93, 1.39, 1.83].entries()) {
    b.box(0, y - 0.026, 0, 3.18, 0.052, 0.36, WOOD);
    const count = m.specimen ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * 3,
        h = 0.2 + 0.037 * ((i + row) % 4),
        tint = PACKS[(i + row * 2) % PACKS.length];
      if (m.specimen && row === 1) {
        b.cyl(
          x,
          y + 0.121,
          0.066,
          0.116,
          0.242,
          0.116,
          i % 3 ? "#366349" : "#8ea8ad",
          "glazing",
        );
        b.add(
          "cone",
          x,
          y + 0.269,
          0.066,
          0.115,
          0.061,
          0.115,
          "#51765b",
          "glazing",
        );
        b.cyl(x, y + 0.313, 0.066, 0.055, 0.033, 0.055, RED);
        b.cyl(x, y + 0.14, 0.066, 0.12, 0.094, 0.12, tint);
      } else {
        b.box(x, y + h / 2, 0.051, 2.54 / count, h, 0.172, tint);
        if (m.specimen)
          b.box(x, y + h * 0.67, 0.14, 0.126, 0.042, 0.009, CREAM);
      }
    }
  }
  m.inside("Preparation bench and storage", [-0.64, 0, -0.18], (f) => {
    f.box(-1.435, 0.917, -0.517, 0.483, 0.051, 0.83, WOOD);
    for (const z of [-0.86, -0.19])
      f.box(-1.288, 0.573, z, 0.06, 0.66, 0.06, DARK);
    for (const x of [-0.69, 0.63]) {
      f.add(
        "rounded",
        x,
        0.524,
        -0.966,
        0.57,
        0.56,
        0.565,
        "#a98758",
        "textile",
      );
      f.add("taper", x, 0.828, -0.966, 0.32, 0.155, 0.32, "#b5976b", "textile");
      f.cyl(x, 0.867, -0.966, 0.259, 0.037, 0.259, DARK);
    }
  });
}

function hangingGoods(m) {
  const b = m.part("Hanging packets, bananas and lamp", [0, 0.12, 1.24]);
  for (const [i, x] of [-1.398, -1.196, 1.405].entries()) {
    const n = i === 0 ? 4 : 3;
    b.cyl(x, 2.29 - n * 0.1, 0.4, 0.012, n * 0.2, 0.012, DARK);
    for (let j = 0; j < n; j++) {
      const y = 2.173 - j * 0.199,
        tint = PACKS[(i * 2 + j) % PACKS.length];
      b.add(
        "rounded",
        x,
        y,
        0.416,
        0.163,
        0.204,
        0.065,
        tint,
        "enamel",
        0,
        0,
        0.043 * Math.sin(i + j),
      );
      if (m.specimen) {
        b.box(x, y + 0.091, 0.422, 0.177, 0.018, 0.056, "#ebe1b9");
        b.add("sphere", x, y + 0.016, 0.449, 0.105, 0.064, 0.008, CREAM);
        b.box(x, y - 0.048, 0.45, 0.113, 0.009, 0.006, DARK);
      }
    }
  }
  const fruit = b.at(0.91, 2.3, 0.423);
  fruit.cyl(0, -0.242, 0, 0.039, 0.496, 0.039, "#756337");
  for (let tier = 0; tier < 3; tier++) {
    const count = (m.specimen ? 10 : 6) - tier;
    for (let i = 0; i < count; i++) {
      const hand = fruit.at(
          0,
          -0.18 - tier * 0.102,
          0,
          (i * Math.PI * 2) / count + tier,
        ),
        size = 0.15 - tier * 0.019,
        tint = i % 3 ? "#edbe29" : "#cfa625";
      hand.add(
        "sphere",
        0,
        -0.061,
        size / 2,
        0.055,
        0.066,
        size * 1.36,
        tint,
        "enamel",
        0.65,
      );
      if (m.specimen) {
        hand.beam(
          [0, -0.108, size * 0.95],
          [0, -0.084, size + 0.042],
          0.047,
          tint,
          "enamel",
          "cone",
        );
        hand.add("sphere", 0, -0.084, size + 0.042, 0.021, 0.022, 0.02, DARK);
      }
    }
  }
  b.cyl(-0.18, 2.179, 0.34, 0.012, 0.221, 0.012, IRON);
  b.cyl(-0.18, 2.049, 0.34, 0.061, 0.085, 0.061, IRON);
  b.add("sphere", -0.18, 1.974, 0.34, 0.103, 0.126, 0.103, "#fff5cf");
}

function outside(m) {
  const seats = m.part("Worn plank benches", [0, 0, 1.08]),
    drum = m.part("Water drum and tap", [0.88, 0, 0.24]).at(1.713, 0, 0.81);
  for (const s of [-1, 1]) {
    const bench = seats.at(s * 0.855 - 0.17, 0, 1.323 + s * 0.032, s * 0.047);
    bench.add(
      "rounded",
      0,
      0.444,
      0,
      1.446,
      0.066,
      0.316,
      s < 0 ? "#98663c" : "#a9794a",
      "concrete",
    );
    for (const x of [-0.55, 0.55]) {
      for (const edge of [-1, 1]) {
        bench.beam(
          [x, 0.006, edge * 0.136],
          [x, 0.414, edge * 0.082],
          0.067,
          DARK,
          "enamel",
          "box",
        );
        if (m.specimen)
          bench.cyl(x, 0.477, edge * 0.08, 0.018, 0.006, 0.018, IRON);
      }
      if (m.specimen) bench.box(x, 0.33, 0, 0.079, 0.055, 0.293, WOOD);
    }
    for (const x of [-0.55, 0.55])
      bench.box(x, 0.18, 0, 0.057, 0.067, 0.266, WOOD);
    bench.box(0, 0.18, 0, 1.18, 0.064, 0.072, WOOD);
    if (m.specimen)
      for (let i = 0; i < 5; i++)
        bench.add(
          "sphere",
          Math.sin(i * 5) * 0.37,
          0.477,
          0.044 * i - 0.095,
          0.16 + 0.041 * i,
          0.003,
          0.011,
          "#bb9060",
          "concrete",
        );
  }
  drum.cyl(0, 0.384, 0, 0.491, 0.768, 0.491, "#246499");
  for (const h of [0.085, 0.579, 0.737])
    drum.cyl(0, h, 0, 0.515, 0.041, 0.515, "#214c74");
  drum.cyl(0, 0.785, 0, 0.5, 0.048, 0.5, IRON);
  pipe(
    drum,
    [
      [0, 0.19, 0.228],
      [0, 0.19, 0.332],
      [0, 0.134, 0.332],
    ],
    0.038,
    ALUMINIUM,
    { flanged: false, surf: "enamel" },
  );
  drum.box(0, 0.226, 0.289, 0.09, 0.026, 0.026, RED);
}

export function shopForm(batch, options = {}) {
  const m = machine(batch, options);
  stall(m);
  shutter(m);
  shopCounter(m);
  stock(m);
  kettle(m);
  refreshments(m);
  hangingGoods(m);
  outside(m);
  m.finish();
}
