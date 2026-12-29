import { scatter } from "../core/scatter.js";

// Trees and homesteads of the Bangladesh countryside, as seen beside a road
// and beyond a campus's fence. Forms are design values: a spreading
// broadleaf such as a rain tree, a tall narrow one such as mahogany, a
// coconut palm, and a tin-roofed homestead on a raised earth plinth.
const LEAVES = ["#3a5840", "#4f6b3d", "#54784a", "#617e46", "#77884c"];
const BARK = "#74664f";

function broadleaf(batch, x, z, h, base, random) {
  const shade = Math.floor(random() * LEAVES.length),
    lean = (random() - 0.5) * h * 0.14,
    top = [x + lean, base + h * 0.62, z + lean * 0.4];
  batch.beam([x, base, z], top, h * 0.045, BARK, "concrete", "cylLow");
  const limbs = 5,
    turn = random() * 6;
  for (let i = 0; i < limbs; i++) {
    const a = turn + (i * Math.PI * 2) / limbs + random() * 0.5,
      out = h * (0.18 + random() * 0.1),
      at = [
        x + lean * 0.7 + Math.cos(a) * out,
        base + h * (0.6 + random() * 0.17),
        z + lean * 0.3 + Math.sin(a) * out,
      ];
    if (i % 2 === 0)
      batch.beam(
        [x + lean * 0.6, base + h * 0.4, z + lean * 0.2],
        at,
        h * 0.02,
        BARK,
        "concrete",
        "cylLow",
      );
    batch.add(
      "crown",
      ...at,
      h * (0.34 + random() * 0.1),
      h * (0.22 + random() * 0.08),
      h * (0.32 + random() * 0.1),
      LEAVES[(shade + (i % 2)) % LEAVES.length],
      "foliage",
      random() * 0.3,
      random() * 6,
    );
  }
  batch.add(
    "crown",
    x + lean,
    base + h * 0.83,
    z + lean * 0.4,
    h * 0.5,
    h * 0.32,
    h * 0.46,
    LEAVES[(shade + 1) % LEAVES.length],
    "foliage",
    0.1,
    random() * 6,
  );
}

function narrow(batch, x, z, h, base, random) {
  const shade = Math.floor(random() * 3);
  batch.beam(
    [x, base, z],
    [x, base + h * 0.66, z],
    h * 0.03,
    BARK,
    "concrete",
    "cylLow",
  );
  // Overlapping tiers, widest a little below the middle of the crown.
  for (const [at, w, tall] of [
    [0.42, 0.34, 0.26],
    [0.58, 0.44, 0.3],
    [0.75, 0.36, 0.3],
    [0.9, 0.2, 0.2],
  ])
    batch.add(
      "crown",
      x + (random() - 0.5) * h * 0.06,
      base + h * at,
      z + (random() - 0.5) * h * 0.06,
      h * w,
      h * tall,
      h * w * 0.94,
      LEAVES[(shade + (at > 0.6 ? 1 : 0)) % LEAVES.length],
      "foliage",
      0,
      random() * 6,
    );
}

function palm(batch, x, z, h, base, random) {
  const a = random() * 6,
    bend = h * 0.05,
    middle = [
      x + Math.cos(a) * bend * 0.3,
      base + h * 0.5,
      z + Math.sin(a) * bend * 0.3,
    ],
    head = [x + Math.cos(a) * bend, base + h * 0.92, z + Math.sin(a) * bend];
  batch.beam([x, base, z], middle, 0.34, "#7d7160", "concrete", "cylLow");
  batch.beam(middle, head, 0.26, "#7d7160", "concrete", "cylLow");
  const fronds = 11,
    reach = h * 0.2;
  for (let i = 0; i < fronds; i++) {
    const dir = a + (i * Math.PI * 2) / fronds + random() * 0.2,
      droop = 0.35 + (i % 3) * 0.25,
      dx = Math.cos(dir),
      dz = Math.sin(dir);
    let from = head;
    // Each frond rises, levels out and hangs at its tip.
    for (const [f, y] of [
      [0.5, 0.16],
      [1, 0.1 - droop * 0.55],
    ]) {
      const to = [
        head[0] + dx * reach * f,
        head[1] + reach * y,
        head[2] + dz * reach * f,
      ];
      batch.add(
        "crown",
        (from[0] + to[0]) / 2,
        (from[1] + to[1]) / 2,
        (from[2] + to[2]) / 2,
        reach * 0.62,
        0.09,
        reach * 0.2,
        i % 2 ? "#5b7a3c" : "#4c6b39",
        "foliage",
        0,
        -dir,
        Math.atan2(to[1] - from[1], reach * 0.5),
      );
      from = to;
    }
  }
  for (let i = 0; i < 4; i++)
    batch.add(
      "sphere",
      head[0] + Math.cos(i * 1.6) * 0.24,
      head[1] - 0.2,
      head[2] + Math.sin(i * 1.6) * 0.24,
      0.26,
      0.3,
      0.26,
      "#7f8a3f",
      "foliage",
    );
}

const FORMS = { broadleaf, narrow, palm };
// A tree standing on ground `base` metres high.
export function plantTree(batch, form, x, z, h, base, seed) {
  FORMS[form](batch, x, z, h, base, scatter(seed));
}

// Walls and roofs as families build and paint them.
const HOMES = [
  { wall: "#a86f55", surface: "brick", roof: "#8b9a9c" },
  { wall: "#c9bfa4", surface: "concrete", roof: "#a0674f" },
  { wall: "#8fa9a6", surface: "metal", roof: "#7d8c8f" },
  { wall: "#b9a27c", surface: "concrete", roof: "#93a09f" },
];

// A homestead `radius` metres round, its front to local -x at `heading`:
// the house on its plinth with a veranda, a cook shed and a clump of
// bananas at the side.
export function homestead(batch, x, z, heading, base, seed, side = 1) {
  const random = scatter(seed),
    { wall, surface, roof } = HOMES[Math.floor(random() * HOMES.length)],
    long = 7.4 + random() * 2.4,
    deep = 4.2 + random() * 0.8,
    tall = 2.5,
    plinth = 0.42,
    c = Math.cos(heading),
    s = Math.sin(heading),
    // u runs away from the road, v along it.
    put = (type, u, y, v, w, h, l, tint, surf, rz = 0) => {
      const out = u * side;
      batch.add(
        type,
        x + out * c + v * s,
        base + y,
        z - out * s + v * c,
        w,
        h,
        l,
        tint,
        surf,
        0,
        heading,
        rz * side,
      );
    },
    gable = (u, v, w, l, eaves, rise, tint) => {
      const slope = Math.atan2(rise, w / 2),
        run = Math.hypot(rise, w / 2) + 0.35;
      for (const way of [-1, 1])
        put(
          "box",
          u + way * (w / 4 + 0.1),
          eaves + rise / 2 - 0.05,
          v,
          run,
          0.07,
          l + 0.9,
          tint,
          "metal",
          -way * slope,
        );
      // The gable ends, closed in steps under the slope.
      for (let i = 0; i < 4; i++)
        put(
          "box",
          u,
          eaves + (rise * (i + 0.42)) / 4 - 0.06,
          v,
          (w * (3.4 - i)) / 4,
          rise / 4,
          l - 0.1,
          wall,
          surface,
        );
    };
  put(
    "box",
    -0.5,
    plinth / 2,
    0,
    deep + 2.9,
    plinth,
    long + 1,
    "#97856a",
    "concrete",
  );
  put("box", 0, plinth + tall / 2, 0, deep, tall, long, wall, surface);
  gable(0, 0, deep, long, plinth + tall, 1.25, roof);
  const front = -deep / 2;
  put("box", front - 0.03, plinth + 1, 0, 0.08, 2, 0.95, "#5d4a39", "concrete");
  for (const v of [-long * 0.32, long * 0.32]) {
    put(
      "box",
      front - 0.03,
      plinth + 1.35,
      v,
      0.07,
      1,
      0.95,
      "#3d5657",
      "glazing",
    );
    for (const edge of [-0.62, 0.62])
      put(
        "box",
        front - 0.06,
        plinth + 1.35,
        v + edge,
        0.06,
        1.05,
        0.32,
        "#51705e",
        "enamel",
      );
  }
  // The veranda: a lean-to of tin on slim posts.
  put(
    "box",
    front - 0.75,
    plinth + 2.26,
    0,
    1.75,
    0.06,
    long + 0.5,
    roof,
    "metal",
    0.2,
  );
  for (const v of [-0.48, -0.17, 0.17, 0.48])
    put(
      "cylLow",
      front - 1.42,
      plinth + 1.04,
      v * long,
      0.11,
      2.08,
      0.11,
      "#d0c4a4",
      "concrete",
    );
  put("box", front - 1.9, 0.12, 0, 0.55, 0.24, 1.4, "#97856a", "concrete");
  // The cook shed stands apart at the back, for fear of fire.
  const kv = (long / 2 - 1.1) * (random() < 0.5 ? -1 : 1);
  put("box", deep / 2 + 2.5, 0.95, kv, 2, 1.9, 2.2, "#a08a68", "concrete");
  put(
    "box",
    deep / 2 + 2.5,
    2.03,
    kv,
    2.6,
    0.08,
    2.8,
    "#8b7a58",
    "metal",
    0.12,
  );
  // Bananas: a clump of soft stems with broad torn leaves.
  for (let i = 0; i < 4; i++) {
    const u = deep / 2 + 1.7 + random() * 1.6,
      v = -Math.sign(kv) * (long / 2 - 0.6 - random() * 1.8),
      h = 2.2 + random() * 1.1;
    put("cylLow", u, h / 2, v, 0.2, h, 0.2, "#8a9a58", "foliage");
    for (let leaf = 0; leaf < 5; leaf++) {
      const a = leaf * 1.26 + random();
      put(
        "crown",
        u + Math.cos(a) * 0.62,
        h + 0.2 - (leaf % 2) * 0.24,
        v + Math.sin(a) * 0.62,
        1.15,
        0.07,
        1.15,
        leaf % 2 ? "#6f9447" : "#82a552",
        "foliage",
        0.2,
      );
    }
  }
}
