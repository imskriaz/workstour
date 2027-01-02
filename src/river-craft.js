// The river's craft: a two-deck passenger launch and a country boat under
// sail, each drawn from named photographs (see core/outdoor-objects.js).
// Lengths come from core/river-landing.js; every other size here is a design
// dimension in metres, read off the proportions of those photographs.
// Local axes: +z is the bow, y = 0 is the landscape's ground, and the water
// stands at RIVER_ART.waterY.
import * as T from "three";
import { assembly } from "./outdoor-kit.js";
import { paint, sign, text } from "./render-kit.js";

const TAU = Math.PI * 2;
const PAINT = Object.freeze({
  white: "#eef0ea",
  band: "#1e5b93",
  boot: "#8c2f25",
  deck: "#70807c",
  rail: "#dfe6e4",
  cabin: "#e3e6dc",
  door: "#3f7597",
  glass: "#243b47",
  rubber: "#17191a",
  steel: "#48565a",
  soot: "#22262a",
  buoy: "#e2622b",
});

// One material per surface and colour, shared by every boat.
const skins = new Map();
function skin(tint, surface = "enamel") {
  const key = tint + surface;
  if (!skins.has(key)) {
    const m = paint(surface).clone();
    m.color.set(tint);
    m.side = T.DoubleSide;
    skins.set(key, m);
  }
  return skins.get(key);
}
const shapes = new Map();
const once = (key, make) => {
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key);
};
function mesh(parent, geometry, material, cover = false) {
  const m = new T.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  if (cover) m.userData.cover = true;
  parent.add(m);
  return m;
}
function instances(parent, geometry, material, matrices) {
  const m = new T.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
  m.computeBoundingSphere();
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Fittings that the craft share with the pontoon. Places are [x, y, z, yaw].
export const tyres = (parent, places) =>
  instances(
    parent,
    once("tyre", () => new T.TorusGeometry(0.36, 0.13, 6, 14)),
    skin(PAINT.rubber, "concrete"),
    places.map((at) => placed(...at)),
  );
export const lifebuoys = (parent, places) =>
  instances(
    parent,
    once("buoy", () => new T.TorusGeometry(0.31, 0.085, 7, 16)),
    skin(PAINT.buoy),
    places.map((at) => placed(...at)),
  );
// A pair of posts that a mooring rope is turned round.
export function bitts(batch, x, y, z, along = "z") {
  for (const d of [-0.22, 0.22]) {
    const px = x + (along === "x" ? d : 0),
      pz = z + (along === "z" ? d : 0);
    batch.cyl(px, y + 0.26, pz, 0.2, 0.52, 0.2, PAINT.steel, "metal");
    batch.cyl(px, y + 0.52, pz, 0.3, 0.07, 0.3, PAINT.steel, "metal");
  }
}

// The skin of a hull between two lines along it. `line(v, side)` gives a
// point at `v`, from 0 at the stern to 1 at the bow. Texture runs in metres.
function strake(upper, lower, { from = 0, to = 1, rows = 40, span = 4 } = {}) {
  const position = [],
    uv = [],
    index = [];
  for (const side of [-1, 1]) {
    const start = position.length / 3;
    for (let i = 0; i <= rows; i++) {
      const v = from + ((to - from) * i) / rows;
      for (const [x, y, z] of [upper(v, side), lower(v, side)]) {
        position.push(x, y, z);
        uv.push(z / span, (y + Math.abs(x) * 0.4) / span);
      }
    }
    for (let i = 0; i < rows; i++) {
      const a = start + i * 2;
      if (side > 0) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return surface(position, uv, index);
}
// A floor laid between the two sides of a line along the hull.
function planking(line, { from = 0, to = 1, rows = 40, span = 4 } = {}) {
  const position = [],
    uv = [],
    index = [];
  for (let i = 0; i <= rows; i++) {
    const v = from + ((to - from) * i) / rows;
    for (const side of [-1, 1]) {
      const [x, y, z] = line(v, side);
      position.push(x, y, z);
      uv.push(z / span, x / span);
    }
    if (i) {
      const a = (i - 1) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return surface(position, uv, index);
}
function surface(position, uv, index) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const ramp = (v, from, to) => T.MathUtils.clamp((v - from) / (to - from), 0, 1);

// ---- The launch -----------------------------------------------------------

// Lines of the steel hull: full amidships, a raked and flared bow with its
// sheer, and a broad transom.
function launchLines({ length, beam }) {
  const half = beam / 2;
  const at = (fine, rake, height) => (v, side) => {
    const bow = ramp(v, fine, 1);
    const stern = 1 - 0.2 * (1 - ramp(v, 0, 0.14)) ** 2;
    return [
      side * half * stern * Math.max(0.012, 1 - bow ** 2.1),
      height(v),
      -length / 2 + length * v + rake * ramp(v, 0.55, 1) ** 2,
    ];
  };
  const sheer = (v) =>
    1.5 + 1.35 * ramp(v, 0.62, 1) ** 2 + 0.2 * (1 - ramp(v, 0, 0.18));
  return {
    sheer,
    rail: at(0.6, length * 0.055, (v) => sheer(v) + 0.95 * ramp(v, 0.66, 0.78)),
    deck: at(0.6, length * 0.05, sheer),
    strake: at(0.58, length * 0.036, (v) => sheer(v) - 0.42),
    water: at(0.5, -length * 0.012, () => 0.3),
    keel: at(0.44, -length * 0.04, () => -0.75),
  };
}

// The edge of a deck from the stern round the bow end and back, cut into
// equal bays. The forward end is half an ellipse, as the galleries are.
function gallery(half, z0, z1, depth, bay) {
  const points = [];
  const line = (a, b) => {
    const n = Math.max(
      1,
      Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / bay),
    );
    for (let i = 0; i < n; i++)
      points.push([
        a[0] + ((b[0] - a[0]) * i) / n,
        a[1] + ((b[1] - a[1]) * i) / n,
      ]);
  };
  line([-half, z0], [-half, z1]);
  const around = Math.max(6, Math.round((Math.PI * (half + depth)) / 2 / bay));
  for (let i = 0; i < around; i++) {
    const a = Math.PI - (Math.PI * i) / around;
    points.push([half * Math.cos(a), z1 + depth * Math.sin(a)]);
  }
  line([half, z1], [half, z0]);
  line([half, z0], [-half, z0]);
  return points;
}
const bays = (points) =>
  points.map(([x, z], i) => {
    const [x2, z2] = points[(i + 1) % points.length];
    return {
      x: (x + x2) / 2,
      z: (z + z2) / 2,
      length: Math.hypot(x2 - x, z2 - z),
      yaw: Math.atan2(-(z2 - z), x2 - x),
      corner: [x, z],
      next: [x2, z2],
    };
  });
function slab(points, thick) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)));
  return new T.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);
}
// One bay of plating, 2 m wide, with its rounded opening.
function bayPanel(height, sill, head, radius = 0.3) {
  const shape = new T.Shape([
      new T.Vector2(-1.005, 0),
      new T.Vector2(1.005, 0),
      new T.Vector2(1.005, height),
      new T.Vector2(-1.005, height),
    ]),
    hole = new T.Path(),
    w = 0.84;
  hole.moveTo(-w + radius, sill);
  hole.lineTo(w - radius, sill);
  hole.quadraticCurveTo(w, sill, w, sill + radius);
  hole.lineTo(w, head - radius);
  hole.quadraticCurveTo(w, head, w - radius, head);
  hole.lineTo(-w + radius, head);
  hole.quadraticCurveTo(-w, head, -w, head - radius);
  hole.lineTo(-w, sill + radius);
  hole.quadraticCurveTo(-w, sill, -w + radius, sill);
  shape.holes.push(hole);
  return new T.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: false,
    curveSegments: 4,
  }).translate(0, 0, -0.03);
}
const pose = new T.Object3D();
function placed(x, y, z, yaw, sx = 1, sy = 1, sz = 1) {
  pose.position.set(x, y, z);
  pose.rotation.set(0, yaw, 0);
  pose.scale.set(sx, sy, sz);
  pose.updateMatrix();
  return pose.matrix.clone();
}
// Rails between the ends of a bay, at the given heights.
function rails(batch, run, y, heights, tint = PAINT.rail, r = 0.045) {
  for (const { corner, next } of run)
    for (const h of heights)
      batch.beam(
        [corner[0], y + h, corner[1]],
        [next[0], y + h, next[1]],
        r,
        tint,
        "metal",
        "cylLow",
      );
}

const board = (bn, en) => (c, w, h) => {
  c.fillStyle = PAINT.band;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#f3c64e";
  c.fillRect(0, 0, w, h * 0.07);
  c.fillRect(0, h * 0.93, w, h * 0.07);
  text(c, bn, w * 0.035, h * 0.68, h * 0.5, "#ffffff", 700);
  text(c, en, w * 0.6, h * 0.64, h * 0.34, "#f3e6bd", 700);
};
// Green with a red disc set a little towards the hoist, in the legal 10:6.
const flag = (c, w, h) => {
  c.fillStyle = "#006a4e";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#f42a41";
  c.beginPath();
  c.arc(w * 0.45, h / 2, h / 3, 0, TAU);
  c.fill();
};

export function drawLaunch(parent, plan) {
  const { length, beam, decks, deck } = plan,
    lines = launchLines(plan),
    key = `launch/${length}/${beam}/`;
  hull(parent, plan, lines, key);
  const half = beam / 2 - 0.12,
    z0 = -length * 0.47;
  let y = 1.52;
  for (let d = 0; d < decks; d++) {
    galleryDeck(parent, {
      name: d ? "Upper deck" : "Main deck",
      up: 2.4 + d * 2.4,
      key: key + d,
      y,
      height: deck,
      half,
      z0,
      z1: length * (0.2 - d * 0.035),
      depth: beam * 0.52,
    });
    y += deck;
  }
  roof(parent, { key, y, half, z0, z1: length * (0.2 - decks * 0.035), beam });
}

function hull(parent, { length, beam }, lines, key) {
  const { group, batch } = assembly(parent, "Hull", -1.6);
  const plate = (name, make, tint, surf, cover = true) =>
    mesh(group, once(key + name, make), skin(tint, surf), cover);
  plate("band", () => strake(lines.deck, lines.strake), PAINT.band);
  plate("side", () => strake(lines.strake, lines.water), PAINT.white);
  plate("boot", () => strake(lines.water, lines.keel), PAINT.boot);
  plate(
    "bulwark",
    () => strake(lines.rail, lines.deck, { from: 0.66, rows: 18 }),
    PAINT.white,
  );
  plate("deck", () => planking(lines.deck), PAINT.deck, "metal");
  plate(
    "transom",
    () => {
      const [a, b, c] = [lines.deck, lines.water, lines.keel].map((line) => [
        line(0, -1),
        line(0, 1),
      ]);
      const points = [...a, ...b, ...c];
      return surface(
        points.flat(),
        points.flatMap(([x, py]) => [x / 4, py / 4]),
        [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5],
      );
    },
    PAINT.white,
  );
  // Below the deck: two marine engines with their shafts, seen by X-ray.
  for (const x of [-beam * 0.2, beam * 0.2]) {
    const z = -length * 0.2;
    batch.box(x, 0.42, z, 0.95, 0.9, 2.5, "#3f6a58", "metal");
    for (let i = 0; i < 6; i++)
      batch.box(
        x,
        0.98,
        z - 0.95 + i * 0.38,
        0.5,
        0.24,
        0.28,
        "#c9ccc4",
        "metal",
      );
    batch.beam(
      [x, 0.1, z - 1.2],
      [x, -0.35, -length / 2 + 0.4],
      0.14,
      "#b9bdb9",
    );
  }
  // Tyres hung as fenders, a rubbing strake, mooring bitts and the windlass.
  const hung = [];
  for (let v = 0.07; v < 0.66; v += 0.062)
    for (const side of [-1, 1]) {
      const [x, , z] = lines.strake(v, side);
      hung.push([x + side * 0.12, 0.78, z, Math.PI / 2]);
    }
  tyres(group, hung);
  for (const [v, side] of [
    [0.05, -1],
    [0.05, 1],
    [0.8, -1],
    [0.8, 1],
  ]) {
    const [x, by, z] = lines.deck(v, side);
    bitts(batch, x * 0.72, by, z);
  }
  const [, fy, fz] = lines.deck(0.87, 1);
  batch.cyl(
    0,
    fy + 0.34,
    fz,
    0.42,
    1.25,
    0.42,
    "#3b6d55",
    "metal",
    0,
    0,
    Math.PI / 2,
  );
  batch.box(-0.75, fy + 0.3, fz, 0.16, 0.6, 0.6, PAINT.steel, "metal");
  batch.box(0.75, fy + 0.3, fz, 0.16, 0.6, 0.6, PAINT.steel, "metal");
  // The stock anchor hangs at the bow.
  const [ax, ay, az] = lines.strake(0.93, 1);
  for (const side of [-1, 1]) {
    const x = side * (Math.abs(ax) + 0.16);
    batch.beam(
      [x, ay + 0.35, az],
      [x, ay - 0.85, az - 0.12],
      0.09,
      PAINT.steel,
    );
    batch.beam(
      [x, ay - 0.8, az - 0.5],
      [x, ay - 0.8, az + 0.28],
      0.11,
      PAINT.steel,
    );
  }
  batch.flush();
}

// A deck behind its plated gallery, with the cabins set back inside it.
function galleryDeck(
  parent,
  { name, up, key, y, height, half, z0, z1, depth },
) {
  const { group, batch } = assembly(parent, name, up),
    points = gallery(half, z0, z1, depth, 2),
    run = bays(points);
  if (name !== "Main deck")
    mesh(
      group,
      once(key + "floor", () => slab(points, 0.1)),
      skin(PAINT.deck, "metal"),
    ).position.y = y - 0.05;
  const plating = instances(
    group,
    once("bay/" + height, () => bayPanel(height, 0.42, height - 0.46)),
    skin(PAINT.white),
    run.map((b) => placed(b.x, y, b.z, b.yaw, b.length / 2)),
  );
  plating.userData.cover = true;
  // The painted band at the deck's edge, and the rails in every opening.
  for (const b of run) {
    batch.box(
      b.x,
      y + 0.1,
      b.z,
      b.length + 0.03,
      0.2,
      0.14,
      PAINT.band,
      "enamel",
      0,
      b.yaw,
    );
    batch.box(
      b.x,
      y + height - 0.05,
      b.z,
      b.length + 0.03,
      0.1,
      0.16,
      PAINT.rail,
      "enamel",
      0,
      b.yaw,
    );
  }
  rails(batch, run, y, [0.72, 0.98]);
  // Cabins: doors and windows in turn along both sides.
  const inner = half - 1.25,
    back = z0 + 1.5,
    front = z1 - 0.4,
    long = front - back;
  batch.box(
    0,
    y + height / 2,
    (front + back) / 2,
    inner * 2,
    height - 0.08,
    long,
    PAINT.cabin,
  );
  const n = Math.floor(long / 1.35);
  for (let i = 0; i < n; i++) {
    const z = back + ((i + 0.5) * long) / n;
    for (const side of [-1, 1])
      if (i % 2)
        batch.box(side * inner, y + 1.0, z, 0.06, 1.88, 0.74, PAINT.door);
      else {
        batch.box(side * inner, y + 1.4, z, 0.05, 0.84, 0.94, PAINT.rail);
        batch.box(
          side * inner,
          y + 1.4,
          z,
          0.08,
          0.7,
          0.8,
          PAINT.glass,
          "glazing",
        );
      }
  }
  for (const x of [-inner * 0.5, inner * 0.5])
    batch.box(x, y + 1.02, front, 0.95, 1.9, 0.06, PAINT.glass, "glazing");
  batch.flush();
}

function roof(parent, { key, y, half, z0, z1, beam }) {
  const { group, batch } = assembly(parent, "Roof", 7.6),
    points = gallery(half + 0.16, z0, z1, beam * 0.5, 2),
    run = bays(points);
  mesh(
    group,
    once(key + "roof", () => slab(points, 0.14)),
    skin("#9aa7a2", "metal"),
  ).position.y = y;
  y += 0.14;
  for (const b of run) {
    batch.box(
      b.x,
      y - 0.1,
      b.z,
      b.length + 0.03,
      0.26,
      0.1,
      PAINT.band,
      "enamel",
      0,
      b.yaw,
    );
    batch.cyl(
      b.corner[0],
      y + 0.5,
      b.corner[1],
      0.06,
      1,
      0.06,
      PAINT.rail,
      "metal",
    );
  }
  rails(batch, run, y, [0.36, 0.68, 1]);
  // Lifebuoys on the rails.
  lifebuoys(
    group,
    run
      .filter((b, i) => i % 4 === 1 && Math.abs(b.x) > half)
      .map((b) => [b.x + Math.sign(b.x) * 0.09, y + 0.66, b.z, Math.PI / 2]),
  );
  // Raft canisters, water tanks and a hatch down to the cabins.
  for (const z of [z0 + 3, z0 + 5.1])
    for (const side of [-1, 1]) {
      batch.cyl(
        side * (half - 1.1),
        y + 0.46,
        z,
        0.62,
        1.35,
        0.62,
        PAINT.white,
        "enamel",
        Math.PI / 2,
      );
      for (const dz of [-0.36, 0.36])
        batch.cyl(
          side * (half - 1.1),
          y + 0.46,
          z + dz,
          0.65,
          0.07,
          0.65,
          PAINT.steel,
          "metal",
          Math.PI / 2,
        );
      batch.box(
        side * (half - 1.1),
        y + 0.1,
        z,
        0.7,
        0.2,
        1,
        PAINT.steel,
        "metal",
      );
    }
  for (const x of [-0.75, 0.75])
    batch.cyl(x, y + 0.62, z0 + 2.2, 1.15, 1.24, 1.15, "#20282c");
  batch.box(0, y + 1, z0 + 7.2, 1.5, 2, 2.1, PAINT.cabin);
  batch.box(0, y + 0.95, z0 + 6.13, 0.8, 1.8, 0.06, PAINT.door);
  // Name boards on both sides, over the rail.
  const length = Math.min(8.4, (z1 - z0) * 0.34);
  for (const side of [-1, 1]) {
    const z = z1 - length * 0.9,
      x = side * (half + 0.24);
    batch.box(x, y + 0.72, z, 0.05, 0.84, length + 0.08, PAINT.steel, "metal");
    sign(
      group,
      x + side * 0.03,
      y + 0.72,
      z,
      length,
      0.78,
      board("এম ভি শীতলক্ষ্যা", "M.V. SHITALAKSHYA"),
      { ry: (side * Math.PI) / 2, width: 1024 },
    );
  }
  // The stern flag.
  batch.beam([0, y, z0 + 0.1], [0, y + 2.7, z0 - 0.45], 0.06, PAINT.rail);
  sign(group, 0, y + 2.25, z0 - 0.95, 1.1, 0.66, flag, {
    two: true,
    ry: Math.PI / 2,
    width: 160,
  });
  batch.flush();
  funnels(parent, y, z0 + (z1 - z0) * 0.34);
  wheelhouse(parent, key, y, z1 - 1.2);
}

function funnels(parent, y, z) {
  const { group, batch } = assembly(parent, "Funnels", 9.4);
  const stack = once(
    "funnel",
    () => new T.CylinderGeometry(0.43, 0.56, 1, 20, 1, true),
  );
  for (const x of [-1.15, 1.15]) {
    const part = (from, to, tint) => {
      const m = mesh(group, stack, skin(tint));
      m.position.set(x, y + (from + to) / 2, z);
      m.scale.set(1, to - from, 1.5);
    };
    part(0, 1.72, PAINT.band);
    part(1.5, 2.0, "#e9b93c");
    part(1.95, 2.55, PAINT.soot);
    batch.cyl(x, y + 2.45, z, 0.82, 0.05, 1.2, "#0b0d0e", "concrete");
    batch.cyl(x, y + 2.75, z, 0.26, 0.9, 0.26, PAINT.soot, "metal");
    batch.box(x, y + 0.08, z, 1.5, 0.16, 2, PAINT.steel, "metal");
  }
  batch.flush();
}

function wheelhouse(parent, key, y, z) {
  const { group, batch } = assembly(parent, "Wheelhouse", 11.4),
    half = 1.95,
    height = 2.35,
    points = gallery(half, z - 2.6, z, 1.25, 1.3),
    run = bays(points);
  instances(
    group,
    once("wheelhouse/bay", () => bayPanel(height, 0.98, height - 0.34, 0.14)),
    skin(PAINT.white),
    run.map((b) => placed(b.x, y, b.z, b.yaw, b.length / 2)),
  ).userData.cover = true;
  for (const b of run)
    batch.box(
      b.x,
      y + 1.5,
      b.z,
      b.length * 0.86,
      1.06,
      0.02,
      "#5d8797",
      "glazing",
      0,
      b.yaw,
    );
  // The wheel and its stand, seen through the glass.
  batch.box(0, y + 0.5, z + 0.35, 0.5, 1, 0.3, "#6d4a2e", "concrete");
  const wheel = mesh(
    group,
    once("wheel", () => new T.TorusGeometry(0.42, 0.035, 6, 20)),
    skin("#6d4a2e", "concrete"),
  );
  wheel.position.set(0, y + 1.15, z + 0.12);
  const over = gallery(half + 0.42, z - 3, z, 1.75, 1.3);
  mesh(
    group,
    once(key + "wheelhouse/roof", () => slab(over, 0.13)),
    skin(PAINT.white),
  ).position.y = y + height;
  for (const b of bays(over))
    batch.box(
      b.x,
      y + height + 0.06,
      b.z,
      b.length + 0.03,
      0.17,
      0.05,
      PAINT.band,
      "enamel",
      0,
      b.yaw,
    );
  // Mast with its yard, lights and radar, and a pair of searchlights.
  const top = y + height + 0.13,
    mz = z - 1.1;
  batch.cyl(0, top + 1.6, mz, 0.13, 3.2, 0.13, PAINT.rail, "metal");
  batch.cyl(
    0,
    top + 2.35,
    mz,
    0.06,
    2.1,
    0.06,
    PAINT.rail,
    "metal",
    0,
    0,
    Math.PI / 2,
  );
  for (const h of [1.55, 2.05, 3.2])
    batch.cyl(
      0,
      top + h,
      mz + 0.13,
      0.15,
      0.2,
      0.15,
      h > 3 ? "#f6f1d2" : "#f0c95a",
    );
  batch.box(0, top + 1.05, mz + 0.28, 0.34, 0.24, 0.34, PAINT.rail);
  batch.box(0, top + 1.25, mz + 0.28, 1.5, 0.13, 0.16, PAINT.white);
  for (const x of [-0.95, 0.95]) {
    batch.cyl(x, top + 0.2, z + 0.5, 0.06, 0.4, 0.06, PAINT.steel, "metal");
    batch.cyl(
      x,
      top + 0.48,
      z + 0.55,
      0.36,
      0.3,
      0.36,
      PAINT.steel,
      "metal",
      Math.PI / 2,
    );
    batch.cyl(
      x,
      top + 0.48,
      z + 0.71,
      0.31,
      0.02,
      0.31,
      "#f8f3d9",
      "glazing",
      Math.PI / 2,
    );
  }
  // Steps up from the roof at the back.
  for (let i = 0; i < 4; i++)
    batch.box(
      0,
      y + 0.1 + i * 0.2,
      z - 3.55 + i * 0.24,
      0.9,
      0.05,
      0.26,
      PAINT.steel,
      "metal",
    );
  batch.flush();
}

// ---- The country boat ------------------------------------------------------

// Split-bamboo matting: flat strips over and under each other.
function matting() {
  return once("matting", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8d7448";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const over = (x + y) % 2,
          shade = 176 + ((x * 37 + y * 61) % 42);
        ctx.fillStyle = `rgb(${shade},${shade * 0.87},${shade * 0.62})`;
        if (over) ctx.fillRect(x * 16, y * 16 + 1, 16, 14);
        else ctx.fillRect(x * 16 + 1, y * 16, 14, 16);
      }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({
      map,
      roughness: 0.94,
      side: T.DoubleSide,
    });
  });
}
// Old sailcloth: seams between its strips and patches of other cloth.
function sailcloth() {
  return once("sailcloth", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#b9ab92";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(${i % 2 ? "92,80,66" : "226,214,190"},0.16)`;
      ctx.fillRect(i * 32, 0, 32, 256);
      ctx.fillStyle = "rgba(70,58,46,0.55)";
      ctx.fillRect(i * 32, 0, 1.5, 256);
    }
    for (const [x, y, w, h, tint] of [
      [40, 52, 44, 36, "#94866f"],
      [150, 120, 58, 42, "#cfc2a6"],
      [84, 176, 38, 50, "#8a7c68"],
      [196, 34, 36, 30, "#a2937a"],
    ]) {
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, w, h);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#5d4f3f";
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map,
      roughness: 0.96,
      side: T.DoubleSide,
    });
  });
}

// Both ends sweep up to a point, the stern higher than the bow.
function boatLines(length) {
  const half = length * 0.105;
  const lift = (v) =>
    0.36 + (v < 0.5 ? 1.05 : 0.72) * Math.abs(2 * v - 1) ** 2.7;
  const at = (full, height) => (v, side) => [
    side * half * full * Math.max(0.03, Math.sin(Math.PI * v) ** 0.72),
    height(v),
    -length / 2 + length * v,
  ];
  return {
    gunwale: at(1, lift),
    strake: at(0.97, (v) => lift(v) - 0.13),
    bilge: at(0.72, (v) => lift(v) - 0.5 + 0.3 * Math.abs(2 * v - 1) ** 3),
    keel: at(0.18, (v) => lift(v) - 0.72 + 0.56 * Math.abs(2 * v - 1) ** 3),
    floor: at(0.86, (v) => lift(v) - 0.24),
  };
}

export function drawNouka(parent, { length, sail }) {
  const lines = boatLines(length),
    key = `nouka/${length}/`,
    tar = skin("#4a3a2b", "decking"),
    timber = skin("#8a6c48", "decking"),
    bamboo = "#b3965c";
  const { group, batch } = assembly(parent, "Hull", -0.8);
  for (const [name, upper, lower, material] of [
    ["gunwale", lines.gunwale, lines.strake, timber],
    ["side", lines.strake, lines.bilge, tar],
    ["bottom", lines.bilge, lines.keel, tar],
  ])
    mesh(
      group,
      once(key + name, () => strake(upper, lower, { rows: 30 })),
      material,
    );
  mesh(
    group,
    once(key + "floor", () =>
      planking(lines.floor, { from: 0.05, to: 0.95, rows: 24 }),
    ),
    timber,
  );
  // Cross-beams from gunwale to gunwale.
  for (const v of [0.14, 0.24, 0.66, 0.76, 0.86]) {
    const [x, y, z] = lines.gunwale(v, 1);
    batch.box(0, y - 0.04, z, x * 2.06, 0.08, 0.15, "#7a5d3c", "concrete");
  }
  // The long steering oar over the stern, and two punting poles.
  const [, sy, sz] = lines.gunwale(0.03, 1);
  batch.beam(
    [0.1, sy + 0.55, sz + 1.3],
    [-0.55, -0.45, sz - 1.25],
    0.075,
    bamboo,
    "concrete",
  );
  batch.box(
    -0.47,
    -0.22,
    sz - 1.05,
    0.05,
    0.62,
    0.34,
    "#7a5d3c",
    "concrete",
    0.5,
  );
  for (const side of [-1, 1]) {
    const [x, y, z] = lines.gunwale(0.7, side);
    batch.beam(
      [x * 1.04, y + 0.05, z],
      [x * 0.9, y + 0.12, z - length * 0.46],
      0.055,
      bamboo,
      "concrete",
    );
  }
  batch.flush();

  const cabin = assembly(parent, "Mat cabin", 1.5),
    from = 0.2,
    to = 0.6;
  mesh(
    cabin.group,
    once(key + "cabin", () => matCabin(lines, from, to)),
    matting(),
  );
  for (const v of [from, (from + to) / 2, to]) {
    const [x, y, z] = lines.gunwale(v, 1),
      n = 9;
    for (let i = 0; i < n; i++) {
      const point = (j) => {
        const a = (Math.PI * j) / n;
        return [x * 1.01 * Math.cos(a), y + 0.94 * Math.sin(a), z];
      };
      cabin.batch.beam(
        point(i),
        point(i + 1),
        0.055,
        "#8f7443",
        "concrete",
        "cylLow",
      );
    }
  }
  cabin.batch.flush();

  const rig = assembly(parent, "Mast and sail", 3.4),
    [, my, mz] = lines.floor(0.67, 1),
    top = my + sail,
    wide = sail * 0.78;
  rig.batch.beam(
    [0, my - 0.1, mz],
    [0, top + 0.35, mz + 0.1],
    0.13,
    bamboo,
    "concrete",
  );
  rig.batch.beam(
    [-wide / 2, top - 0.35, mz + 0.05],
    [wide / 2, top + 0.02, mz + 0.05],
    0.08,
    bamboo,
    "concrete",
  );
  mesh(
    rig.group,
    once(key + "sail", () => billow(wide, sail * 0.66)),
    sailcloth(),
  ).position.set(0, top - 0.17, mz + 0.1);
  for (const [x, v] of [
    [-wide / 2, 0.1],
    [wide / 2, 0.1],
    [0, 0.97],
  ]) {
    const [, gy, gz] = lines.gunwale(v, 1);
    rig.batch.beam(
      [x, top - (x ? 0.17 : 0), mz + 0.05],
      [0, gy, gz],
      0.018,
      "#6b5a41",
      "concrete",
      "cylLow",
    );
  }
  const foot = top - 0.17 - sail * 0.66;
  for (const side of [-1, 1]) {
    const [x, gy, gz] = lines.gunwale(0.6, side);
    rig.batch.beam(
      [side * wide * 0.44, foot, mz + 0.35],
      [x, gy, gz],
      0.018,
      "#6b5a41",
      "concrete",
      "cylLow",
    );
  }
  rig.batch.flush();
}
// A low barrel of matting between the gunwales.
function matCabin(lines, from, to) {
  const position = [],
    uv = [],
    index = [],
    rows = 10,
    arcs = 12;
  for (let i = 0; i <= rows; i++) {
    const [x, y, z] = lines.gunwale(from + ((to - from) * i) / rows, 1);
    for (let j = 0; j <= arcs; j++) {
      const a = (Math.PI * j) / arcs;
      position.push(x * Math.cos(a), y + 0.92 * Math.sin(a), z);
      uv.push(z / 0.9, (j / arcs) * 3.4);
      if (i && j) {
        const p = i * (arcs + 1) + j;
        index.push(p, p - 1, p - arcs - 1, p - 1, p - arcs - 2, p - arcs - 1);
      }
    }
  }
  return surface(position, uv, index);
}
// A square sail hung from its yard and filled from behind.
function billow(wide, drop) {
  const g = new T.PlaneGeometry(wide, drop, 12, 10),
    at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / wide + 0.5,
      v = 0.5 - at.getY(i) / drop,
      hollow = 0.1 * drop * Math.sin(Math.PI * u) * v * v;
    at.setXYZ(
      i,
      (u - 0.5) * wide * (1 - 0.12 * v) + 0,
      -v * drop + hollow + (u - 0.5) * 0.37 * (1 - v),
      wide * 0.2 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + 0.7 * v)),
    );
  }
  g.computeVertexNormals();
  return g;
}
