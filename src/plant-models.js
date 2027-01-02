// The plants' own geometry and leaf pictures, one source for the park, the
// atlas and the Library. Every plant is built once per variant and level and
// drawn as instances by render-kit's Batch, which asks here for any shape
// named "plant-…" and any surface listed in `plantSurfaces`.
//
// Shapes are normalised: a tree, palm stem or banana clump is 1 high with its
// foot at the origin, a palm's head has fronds 1 long, a bush fills a 1 m box.
import * as T from "three";
import { scatter } from "../core/scatter.js";

const TAU = Math.PI * 2;
const V = (x, y, z) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0);
const lerp = T.MathUtils.lerp;

// ---- Geometry kit ----------------------------------------------------------

class Shape {
  position = [];
  normal = [];
  uv = [];
  color = [];
  index = [];
  vertex(p, n, u, v, shade) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    if (typeof shade === "number") this.color.push(shade, shade, shade);
    else this.color.push(shade.r, shade.g, shade.b);
    return this.position.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
  }
  // A tapering round stem through `points`, `radius(t)` thick.
  tube(points, radius, sides, shade = 1, grain = 1) {
    const dir = V(),
      side = V(),
      out = V(),
      rows = points.length - 1;
    let along = 0,
      before = null;
    points.forEach((p, i) => {
      dir
        .copy(points[Math.min(rows, i + 1)])
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      // Carry the ring's direction along, so that the stem never twists.
      if (i === 0) side.set(1, 0, 0);
      side.addScaledVector(dir, -side.dot(dir));
      if (side.lengthSq() < 1e-4) side.set(0, 0, 1);
      side.normalize();
      const other = V().crossVectors(dir, side),
        r = radius(i / rows);
      if (i) along += p.distanceTo(points[i - 1]);
      let first;
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * TAU;
        out
          .copy(side)
          .multiplyScalar(Math.cos(a))
          .addScaledVector(other, Math.sin(a));
        const at = this.vertex(
          V().copy(p).addScaledVector(out, r),
          out,
          (k / sides) * grain,
          along * 9 * grain,
          shade,
        );
        first ??= at;
      }
      if (before !== null)
        for (let k = 0; k < sides; k++)
          this.quad(before + k, before + k + 1, first + k + 1, first + k);
      before = first;
    });
  }
  // A leaf spray: a flat card lit as part of the rounded crown it sits on.
  card(centre, face, lit, size, turn, shade) {
    const right = V().crossVectors(
      Math.abs(face.y) > 0.95 ? V(1, 0, 0) : UP,
      face,
    );
    right.normalize().applyAxisAngle(face, turn);
    const up = V().crossVectors(face, right),
      corner = (a, b) =>
        V()
          .copy(centre)
          .addScaledVector(right, a * size * 0.5)
          .addScaledVector(up, b * size * 0.5);
    this.quad(
      this.vertex(corner(-1, -1), lit, 0, 0, shade),
      this.vertex(corner(1, -1), lit, 1, 0, shade),
      this.vertex(corner(1, 1), lit, 1, 1, shade),
      this.vertex(corner(-1, 1), lit, 0, 1, shade),
    );
  }
  ball(centre, r, shade, rows = 4, sides = 7) {
    let before = null;
    for (let i = 0; i <= rows; i++) {
      const a = (i / rows) * Math.PI;
      let first;
      for (let k = 0; k <= sides; k++) {
        const b = (k / sides) * TAU,
          n = V(
            Math.sin(a) * Math.cos(b),
            Math.cos(a),
            Math.sin(a) * Math.sin(b),
          );
        const at = this.vertex(
          V().copy(centre).addScaledVector(n, r),
          n,
          k / sides,
          i / rows,
          shade,
        );
        first ??= at;
      }
      if (before !== null)
        for (let k = 0; k < sides; k++)
          this.quad(before + k, before + k + 1, first + k + 1, first + k);
      before = first;
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 3));
    g.setIndex(this.index);
    return g;
  }
}

// ---- Branching trees -------------------------------------------------------

// Proportions of the three shade trees, as parts of their height. Design
// values read off the species' habit: a rain tree forks low into spreading
// limbs under a wide flat crown, a mahogany keeps one straight bole under an
// upright crown, and a mango carries a dense low dome. `clear` is the height
// under which no leaf hangs, as roadside trees are kept for passing trucks.
const HABIT = {
  broadleaf: {
    trunk: 0.03,
    fork: 0.34,
    clear: 0.52,
    limbs: 7,
    crown: { y: 0.74, wide: 0.6, up: 0.24, down: 0.09 },
    boughs: 30,
    bough: 0.19,
    flat: 0.46,
    bark: "#7d7468",
  },
  narrow: {
    trunk: 0.021,
    fork: 0.36,
    clear: 0.45,
    limbs: 9,
    leader: true,
    crown: { y: 0.64, wide: 0.22, up: 0.33, down: 0.28 },
    boughs: 22,
    bough: 0.13,
    flat: 0.8,
    bark: "#75604f",
  },
  mango: {
    trunk: 0.032,
    fork: 0.2,
    limbs: 6,
    crown: { y: 0.56, wide: 0.44, up: 0.38, down: 0.33 },
    boughs: 26,
    bough: 0.19,
    flat: 0.78,
    bark: "#6b6257",
  },
};
// Leaf sprays on one bough and the size of each against the bough's radius.
// Fewer sprays are larger, which keeps the crown as full from far away.
const LEVEL = {
  fine: { sprays: 42, size: 0.78, sides: 9, twigs: 1 },
  mid: { sprays: 15, size: 1.2, sides: 6, twigs: 1 },
  low: { sprays: 5, size: 1.85, sides: 4, twigs: 0 },
};

function skeleton(species, variant) {
  const habit = HABIT[species],
    random = scatter(97 + variant * 131 + species.length * 17),
    { crown } = habit,
    boughs = [];
  for (let i = 0; i < habit.boughs; i++) {
    // Evenly over the dome, from its rim to its top.
    const h = 1 - ((i + 0.5) / habit.boughs) * 1.55,
      a = i * 2.39996 + random() * 0.5,
      ring = Math.sqrt(Math.max(0, 1 - h * h)),
      reach = 0.78 + random() * 0.3,
      r = habit.bough * (0.8 + random() * 0.45);
    boughs.push({
      at: V(
        Math.cos(a) * ring * crown.wide * reach,
        crown.y + (h > 0 ? h * crown.up : h * crown.down) * reach - r * 0.35,
        Math.sin(a) * ring * crown.wide * reach,
      ),
      r,
    });
  }
  return { habit, boughs, random };
}

const curve = (a, b, c, n) => {
  const path = new T.QuadraticBezierCurve3(a, b, c);
  return path.getPoints(n);
};

function treeWood(species, variant, level) {
  const { habit, boughs, random } = skeleton(species, variant),
    { sides, twigs } = LEVEL[level],
    shape = new Shape(),
    bark = new T.Color(habit.bark),
    { trunk, fork, crown } = habit,
    top = V((random() - 0.5) * 0.05, fork, (random() - 0.5) * 0.05),
    lean = V(top.x * 0.2, fork * 0.5, top.z * 0.9);
  shape.tube(
    curve(V(0, -0.01, 0), lean, top, level === "low" ? 2 : 7),
    // A flare where the roots meet the ground.
    (t) => trunk * (1 - 0.3 * t + 0.75 * Math.exp(-t * 9)),
    sides,
    bark,
    2,
  );
  // Roots that stand out of the ground.
  if (level === "fine")
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + random() * 0.6,
        d = V(Math.cos(a), 0, Math.sin(a));
      shape.tube(
        curve(
          V(d.x * trunk, trunk * 1.5, d.z * trunk),
          V(d.x * trunk * 1.9, trunk * 0.35, d.z * trunk * 1.9),
          V(d.x * trunk * 3.4, -0.008, d.z * trunk * 3.4),
          4,
        ),
        (t) => trunk * (0.42 - 0.3 * t),
        5,
        bark,
      );
    }
  // A mahogany's stem runs on through its crown.
  const summit = V(top.x * 1.4, crown.y + crown.up * 0.72, top.z * 1.4);
  if (habit.leader)
    shape.tube(
      curve(top, V(top.x, crown.y, top.z), summit, 6),
      (t) => trunk * (0.7 - 0.56 * t),
      Math.max(4, sides - 2),
      bark,
      2,
    );
  const limbs = [];
  for (let i = 0; i < habit.limbs; i++) {
    const a = (i / habit.limbs) * TAU + random() * 0.7,
      // Limbs of a leader tree leave it at rising heights.
      from = habit.leader
        ? V().lerpVectors(top, summit, (i / habit.limbs) * 0.8)
        : V(top.x, top.y - random() * 0.03, top.z),
      reach = crown.wide * (0.5 + random() * 0.18),
      rise = habit.leader
        ? from.y + crown.wide * (0.42 + random() * 0.2)
        : crown.y + crown.up * (random() * 0.5 - 0.15),
      to = V(Math.cos(a) * reach, rise, Math.sin(a) * reach),
      bend = V(
        lerp(from.x, to.x, 0.42),
        lerp(from.y, to.y, habit.leader ? 0.25 : 0.72),
        lerp(from.z, to.z, 0.42),
      ),
      points = curve(from, bend, to, level === "low" ? 2 : 6),
      thick = trunk * (habit.leader ? 0.3 : 0.56);
    shape.tube(
      points,
      (t) => thick * (1 - 0.62 * t),
      Math.max(3, sides - 3),
      bark,
    );
    limbs.push(points);
  }
  if (twigs)
    for (const { at } of boughs) {
      let best = null,
        near = Infinity;
      for (const points of limbs)
        for (const p of points.slice(2)) {
          const d = p.distanceTo(at) + Math.max(0, p.y - at.y) * 2;
          if (d < near) [near, best] = [d, p];
        }
      const bend = V().lerpVectors(best, at, 0.5);
      bend.y += near * 0.12;
      const thick = trunk * (habit.leader ? 0.13 : 0.2);
      shape.tube(
        curve(best, bend, at, 3),
        (t) => thick * (1 - 0.7 * t),
        4,
        bark,
      );
      if (level === "fine")
        for (let i = 0; i < 4; i++) {
          const a = random() * TAU,
            r = habit.bough * 0.7;
          shape.tube(
            [
              bend,
              V(
                at.x + Math.cos(a) * r,
                at.y + random() * r * 0.6,
                at.z + Math.sin(a) * r,
              ),
            ],
            (t) => thick * 0.42 * (1 - 0.7 * t),
            3,
            bark,
          );
        }
    }
  return shape.geometry();
}

function treeLeaves(species, variant, level) {
  const { habit, boughs } = skeleton(species, variant),
    random = scatter(11 + variant * 53),
    { sprays, size } = LEVEL[level],
    shape = new Shape(),
    { crown } = habit,
    heart = V(0, crown.y - crown.down * 0.4, 0);
  for (const { at, r } of boughs)
    for (let i = 0; i < sprays; i++) {
      // Over the whole bough, thinner underneath where a crown is open.
      const y = 1 - ((i + 0.5) / sprays) * 1.5,
        a = i * 2.39996 + random(),
        ring = Math.sqrt(Math.max(0, 1 - y * y)),
        out = V(Math.cos(a) * ring, y, Math.sin(a) * ring),
        deep = 0.62 + random() * 0.45,
        centre = V(
          at.x + out.x * r * deep,
          at.y + out.y * r * deep * habit.flat,
          at.z + out.z * r * deep,
        ),
        away = V().subVectors(centre, heart).normalize(),
        lit = V().copy(out).multiplyScalar(0.55).add(away).normalize(),
        face = V(
          out.x + (random() - 0.5) * 1.1,
          out.y * 0.8 + 0.25 + (random() - 0.5) * 0.9,
          out.z + (random() - 0.5) * 1.1,
        ).normalize();
      const span = r * size * (0.8 + random() * 0.45);
      if (habit.clear) centre.y = Math.max(centre.y, habit.clear + span * 0.71);
      // Darker inside and below, where the leaves above shade them.
      const open = T.MathUtils.clamp(
          V(
            centre.x / crown.wide,
            (centre.y - crown.y) / crown.up,
            centre.z / crown.wide,
          ).length() *
            0.75 +
            away.y * 0.25,
          0,
          1,
        ),
        shade = lerp(0.42, 1, open * 0.65 + (out.y * 0.5 + 0.5) * 0.35);
      shape.card(
        centre,
        face,
        lit,
        span,
        random() * TAU,
        shade * (0.92 + random() * 0.16),
      );
    }
  return shape.geometry();
}

// ---- Coconut palm ----------------------------------------------------------

// Where the stem ends, for a stem 1 high: palms lean into the light.
export const PALM_TIP = Object.freeze({ x: 0.075, y: 1, z: 0.02 });
function palmStem(level) {
  const shape = new Shape(),
    tip = V(PALM_TIP.x, PALM_TIP.y, PALM_TIP.z),
    rows = level === "low" ? 4 : 14;
  shape.tube(
    curve(V(0, -0.01, 0), V(0.085, 0.42, 0.01), tip, rows),
    (t) => 0.0145 * (1 - 0.34 * t) + 0.014 * Math.exp(-t * 26),
    level === "low" ? 5 : 11,
    new T.Color("#a39a8b"),
  );
  return shape.geometry();
}
// Each frond's stalk as a curve that gravity bends, and the fronds from the
// upright spear at the heart to the old ones hanging under the crown.
function fronds(level) {
  const random = scatter(733),
    count = { fine: 28, mid: 20, low: 12 }[level],
    rows = { fine: 9, mid: 5, low: 3 }[level],
    list = [];
  for (let i = 0; i < count; i++) {
    const age = i / (count - 1),
      a = i * 2.39996 + random() * 0.3,
      rise = lerp(1.35, -0.5, age ** 0.9) + (random() - 0.5) * 0.16,
      length = lerp(0.82, 1.02, Math.sin(Math.min(1, age * 1.4) * 1.57)),
      fall = lerp(0.55, 1.25, Math.sin(age * Math.PI * 0.75)),
      points = [V(0, 0, 0)];
    let angle = rise;
    for (let k = 1; k <= rows; k++) {
      const step = length / rows,
        last = points.at(-1);
      points.push(
        V(
          last.x + Math.cos(a) * Math.cos(angle) * step,
          last.y + Math.sin(angle) * step,
          last.z + Math.sin(a) * Math.cos(angle) * step,
        ),
      );
      angle = Math.max(
        -1.45,
        angle - (fall / rows) * (0.55 + (0.9 * k) / rows),
      );
    }
    list.push({ points, age, side: V(-Math.sin(a), 0, Math.cos(a)) });
  }
  return list;
}
function palmStalks(level) {
  const shape = new Shape(),
    green = new T.Color("#9aa65a"),
    random = scatter(19);
  for (const { points } of fronds(level))
    shape.tube(points, (t) => 0.0125 * (1 - 0.86 * t), 3, green);
  // The fibrous sheath round the heart, and the nuts hanging under it.
  shape.tube(
    [V(0, -0.1, 0), V(0, 0.02, 0), V(0, 0.12, 0)],
    (t) => 0.05 - 0.022 * t,
    6,
    new T.Color("#8b6f49"),
  );
  if (level !== "low")
    for (let i = 0; i < (level === "fine" ? 15 : 8); i++) {
      const a = i * 2.39996,
        r = 0.07 + random() * 0.03;
      shape.ball(
        V(Math.cos(a) * r, -0.05 - random() * 0.09, Math.sin(a) * r),
        0.03,
        new T.Color(i % 4 ? "#8f9a45" : "#a8843f"),
        level === "fine" ? 5 : 3,
        level === "fine" ? 8 : 5,
      );
    }
  return shape.geometry();
}
function palmLeaves(level) {
  const shape = new Shape();
  for (const { points, age, side } of fronds(level)) {
    const rows = points.length - 1,
      // The oldest fronds yellow before they drop.
      tone = new T.Color(
        age > 0.93 ? "#c9a765" : age > 0.84 ? "#dcd98f" : "#ffffff",
      );
    for (const s of [-1, 1]) {
      let before = null;
      for (let k = 0; k <= rows; k++) {
        const t = k / rows,
          p = points[k],
          dir = V()
            .subVectors(
              points[Math.min(rows, k + 1)],
              points[Math.max(0, k - 1)],
            )
            .normalize(),
          over = V().crossVectors(side, dir).normalize();
        if (over.y < 0) over.negate();
        // Leaflets fold down from the stalk, more so on an old frond.
        const fold = lerp(0.25, 0.95, age),
          out = V()
            .copy(side)
            .multiplyScalar(s * Math.cos(fold))
            .addScaledVector(over, -Math.sin(fold)),
          wide = 0.25 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.8)) ** 0.7,
          lit = V()
            .copy(over)
            .addScaledVector(side, s * 0.45)
            .normalize(),
          shade = new T.Color()
            .copy(tone)
            .multiplyScalar(lerp(0.62, 1, t) * lerp(1, 0.78, age));
        const a = shape.vertex(p, lit, t, 0, shade),
          b = shape.vertex(
            V().copy(p).addScaledVector(out, wide),
            lit,
            t,
            1,
            shade,
          );
        if (before) shape.quad(before[0], before[1], b, a);
        before = [a, b];
      }
    }
  }
  return shape.geometry();
}

// ---- Banana ----------------------------------------------------------------

function bananaPlants(variant) {
  const random = scatter(300 + variant * 71),
    plants = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + random(),
      r = i ? 0.12 + random() * 0.14 : 0,
      tall = i ? 0.45 + random() * 0.5 : 1;
    plants.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      tall,
      turn: random() * TAU,
    });
  }
  return { plants, random };
}
function bananaLeafCurves({ x, z, tall, turn }, random, level) {
  const stem = tall * 0.52,
    count = level === "low" ? 5 : 8,
    rows = { fine: 9, mid: 5, low: 3 }[level],
    out = [];
  for (let i = 0; i < count; i++) {
    const age = i / (count - 1),
      a = turn + i * 2.2 + random() * 0.4,
      length = tall * lerp(0.5, 0.62, Math.sin(age * 3)),
      points = [V(x, stem - age * 0.05 * tall, z)];
    let angle = lerp(1.38, 0.55, age);
    for (let k = 1; k <= rows; k++) {
      const last = points.at(-1),
        step = length / rows;
      points.push(
        V(
          last.x + Math.cos(a) * Math.cos(angle) * step,
          last.y + Math.sin(angle) * step,
          last.z + Math.sin(a) * Math.cos(angle) * step,
        ),
      );
      angle -= (lerp(0.7, 2.1, age) / rows) * (0.5 + k / rows);
    }
    out.push({ points, age, side: V(-Math.sin(a), 0, Math.cos(a)), tall });
  }
  return out;
}
function bananaStems(variant, level) {
  const { plants, random } = bananaPlants(variant),
    shape = new Shape();
  plants.forEach((plant, i) => {
    const { x, z, tall } = plant;
    shape.tube(
      [V(x, -0.01, z), V(x, tall * 0.25, z), V(x, tall * 0.54, z)],
      (t) => tall * (0.041 - 0.02 * t),
      level === "low" ? 5 : 9,
      new T.Color("#a3a765"),
    );
    for (const { points } of bananaLeafCurves(plant, random, level))
      shape.tube(
        points,
        (t) => tall * 0.0085 * (1 - 0.8 * t),
        3,
        new T.Color("#b9c478"),
      );
    // One stem of the clump carries its bunch and the purple bud below it.
    if (i === 0 && level !== "low") {
      const hang = curve(
        V(x, tall * 0.55, z),
        V(x + 0.16, tall * 0.68, z),
        V(x + 0.17, tall * 0.36, z),
        7,
      );
      shape.tube(hang, () => 0.008, 4, new T.Color("#8d9a4e"));
      for (let hand = 0; hand < 5; hand++)
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU + hand * 0.4,
            y = tall * (0.53 - hand * 0.032),
            c = V(x + 0.165, y, z),
            d = V(Math.cos(a), 0, Math.sin(a));
          shape.tube(
            curve(
              V().copy(c).addScaledVector(d, 0.012),
              V().copy(c).addScaledVector(d, 0.044),
              V()
                .copy(c)
                .addScaledVector(d, 0.046)
                .add(V(0, 0.034, 0)),
              3,
            ),
            (t) => 0.0078 * (1 - 0.5 * t),
            4,
            new T.Color("#9fb04c"),
          );
        }
      shape.ball(V(x + 0.17, tall * 0.335, z), 0.024, new T.Color("#6f2f45"));
    }
  });
  return shape.geometry();
}
function bananaLeaves(variant, level) {
  const { plants, random } = bananaPlants(variant),
    shape = new Shape();
  for (const plant of plants)
    for (const { points, age, side, tall } of bananaLeafCurves(
      plant,
      random,
      level,
    )) {
      const rows = points.length - 1,
        tone = new T.Color(age > 0.9 ? "#c6b070" : "#ffffff");
      for (const s of [-1, 1]) {
        let before = null;
        for (let k = 0; k <= rows; k++) {
          const t = k / rows,
            dir = V()
              .subVectors(
                points[Math.min(rows, k + 1)],
                points[Math.max(0, k - 1)],
              )
              .normalize(),
            over = V().crossVectors(side, dir).normalize();
          if (over.y < 0) over.negate();
          const wide =
              tall *
              0.083 *
              Math.max(
                0,
                Math.sin(Math.PI * Math.max(0, t - 0.12) ** 0.8 * 1.1),
              ) **
                0.5,
            fold = lerp(-0.3, 0.55, age),
            out = V()
              .copy(side)
              .multiplyScalar(s * Math.cos(fold))
              .addScaledVector(over, -Math.sin(fold)),
            lit = V()
              .copy(over)
              .addScaledVector(side, s * 0.35)
              .normalize(),
            shade = new T.Color().copy(tone).multiplyScalar(lerp(0.7, 1, t));
          const a = shape.vertex(points[k], lit, t, 0, shade),
            b = shape.vertex(
              V().copy(points[k]).addScaledVector(out, wide),
              lit,
              t,
              1,
              shade,
            );
          if (before) shape.quad(before[0], before[1], b, a);
          before = [a, b];
        }
      }
    }
  return shape.geometry();
}

// ---- Low planting ----------------------------------------------------------

// A bush in a 1 m box standing on the ground.
function bush(level, random = scatter(58)) {
  const shape = new Shape(),
    count = { fine: 90, mid: 34, low: 12 }[level],
    size = { fine: 0.3, mid: 0.46, low: 0.72 }[level];
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 1.35,
      a = i * 2.39996 + random() * 0.6,
      ring = Math.sqrt(Math.max(0, 1 - y * y)),
      out = V(Math.cos(a) * ring, y, Math.sin(a) * ring),
      deep = 0.6 + random() * 0.4,
      centre = V(
        out.x * 0.42 * deep,
        0.42 + out.y * 0.46 * deep,
        out.z * 0.42 * deep,
      ),
      face = V(
        out.x + (random() - 0.5) * 0.9,
        out.y + 0.3 + (random() - 0.5) * 0.7,
        out.z + (random() - 0.5) * 0.9,
      ).normalize();
    shape.card(
      centre,
      face,
      V()
        .copy(out)
        .add(V(0, 0.35, 0))
        .normalize(),
      size * (0.8 + random() * 0.4),
      random() * TAU,
      lerp(0.45, 1, deep * 0.5 + (y * 0.5 + 0.5) * 0.5),
    );
  }
  return shape.geometry();
}
// Blossom over the upper half of the same bush.
function blossom(level) {
  const shape = new Shape(),
    random = scatter(91),
    count = { fine: 26, mid: 14, low: 6 }[level];
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 0.85,
      a = i * 2.39996 + random(),
      ring = Math.sqrt(1 - y * y),
      out = V(Math.cos(a) * ring, y, Math.sin(a) * ring);
    shape.card(
      V(out.x * 0.47, 0.45 + out.y * 0.5, out.z * 0.47),
      V()
        .copy(out)
        .add(V(0, 0.2, 0))
        .normalize(),
      out,
      (level === "low" ? 0.34 : 0.22) * (0.8 + random() * 0.4),
      random() * TAU,
      1,
    );
  }
  return shape.geometry();
}
// A clipped hedge, 1 long, 1 high and 1 deep before it is scaled.
export const HEDGE = Object.freeze({ length: 6.4, height: 1.05, depth: 0.72 });
function hedgeLeaves(level) {
  const shape = new Shape(),
    random = scatter(407),
    { length: L, height: H, depth: D } = HEDGE,
    gap = { fine: 0.15, mid: 0.27, low: 0.55 }[level];
  const wall = (normal, wide, tall, at) => {
    const columns = Math.ceil(wide / gap),
      rows = Math.ceil(tall / gap);
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < rows; j++) {
        const u = (i + 0.2 + random() * 0.6) / columns - 0.5,
          v = (j + 0.2 + random() * 0.6) / rows - 0.5,
          p = at(u * wide, v * tall),
          wander = (random() - 0.5) * 0.07;
        shape.card(
          p.addScaledVector(normal, wander),
          V(
            normal.x + (random() - 0.5) * 0.9,
            normal.y + (random() - 0.5) * 0.9 + 0.15,
            normal.z + (random() - 0.5) * 0.9,
          ).normalize(),
          V(normal.x, normal.y + 0.4, normal.z).normalize(),
          gap * 1.9,
          random() * TAU,
          lerp(0.55, 1, p.y / H) * (0.9 + random() * 0.15),
        );
      }
  };
  for (const s of [-1, 1]) {
    wall(V(0, 0, s), L, H, (u, v) => V(u, H / 2 + v, (s * D) / 2));
    wall(V(s, 0, 0), D, H, (u, v) => V((s * L) / 2, H / 2 + v, u));
  }
  wall(V(0, 1, 0), L, D, (u, v) => V(u, H, v));
  return shape.geometry();
}
// Blades of grass, reeds or young rice: three crossed cards, 1 high.
function tuft() {
  const shape = new Shape();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI,
      r = V(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
    shape.quad(
      shape.vertex(V(-r.x, 0, -r.z), UP, 0, 0, 0.55),
      shape.vertex(V(r.x, 0, r.z), UP, 1, 0, 0.55),
      shape.vertex(V(r.x, 1, r.z), UP, 1, 1, 1),
      shape.vertex(V(-r.x, 1, -r.z), UP, 0, 1, 1),
    );
  }
  return shape.geometry();
}

// A planted row 1 long in z and 1 high: two crossed cards that repeat the
// picture, so that a long row of rice costs four triangles.
function grassRow() {
  const shape = new Shape(),
    repeat = 5;
  for (const s of [-1, 1])
    shape.quad(
      shape.vertex(V(-s * 0.22, 0, -0.5), UP, 0, 0, 0.55),
      shape.vertex(V(-s * 0.22, 0, 0.5), UP, repeat, 0, 0.55),
      shape.vertex(V(s * 0.5, 1, 0.5), UP, repeat, 1, 1),
      shape.vertex(V(s * 0.5, 1, -0.5), UP, 0, 1, 1),
    );
  return shape.geometry();
}

// "plant-broadleaf-wood-0-mid" and so on.
export function plantShape(type) {
  const [, kind, part, variant, level] = type.split("-");
  if (HABIT[kind])
    return (part === "wood" ? treeWood : treeLeaves)(
      kind,
      Number(variant),
      level,
    );
  const make = {
    palm: {
      stem: () => palmStem(level),
      stalks: () => palmStalks(level),
      leaves: () => palmLeaves(level),
    },
    banana: {
      wood: () => bananaStems(Number(variant), level),
      leaves: () => bananaLeaves(Number(variant), level),
    },
    bush: { leaves: () => bush(level), bloom: () => blossom(level) },
    hedge: { leaves: () => hedgeLeaves(level) },
    grass: { tuft, row: grassRow },
  }[kind]?.[part];
  if (!make) throw Error("Unknown plant shape " + type);
  return make();
}

// ---- Leaf and bark pictures ------------------------------------------------

const canvasOf = (width, height = width) => {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return [c.getContext("2d", { willReadFrequently: true }), width, height];
};
const tone = (random, hue, sat, light, spread = 10) =>
  `hsl(${hue + (random() - 0.5) * 12} ${sat + (random() - 0.5) * 12}% ${
    light + (random() - 0.5) * spread
  }%)`;
// One leaf blade from its foot, with a paler midrib.
function blade(ctx, x, y, length, width, angle, fill, rib = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    length * 0.25,
    -width,
    length * 0.7,
    -width * 0.8,
    length,
    0,
  );
  ctx.bezierCurveTo(length * 0.7, width * 0.8, length * 0.25, width, 0, 0);
  ctx.fill();
  if (rib) {
    ctx.strokeStyle = "rgba(225,235,170,0.4)";
    ctx.lineWidth = Math.max(1, width * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length * 0.92, 0);
    ctx.stroke();
  }
  ctx.restore();
}
// Leaflets in pairs along a stalk, as rain trees and mahoganies carry them.
function pinnate(
  ctx,
  random,
  x,
  y,
  angle,
  { length, pairs, leaflet, width, hue, sat, light },
) {
  ctx.strokeStyle = "#6c7a3a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
  ctx.stroke();
  for (let i = 0; i <= pairs; i++) {
    const t = 0.16 + (0.84 * i) / pairs,
      px = x + Math.cos(angle) * length * t,
      py = y + Math.sin(angle) * length * t,
      size = leaflet * (0.75 + 0.45 * Math.sin(t * 2.6));
    for (const side of [-1, 1])
      blade(
        ctx,
        px,
        py,
        size,
        width * size,
        angle + side * (1.15 - t * 0.35),
        tone(random, hue, sat, light),
        leaflet > 22,
      );
  }
}
function spray(draw) {
  const [ctx, size] = canvasOf(512);
  draw(ctx, size, scatter(4021));
  return ctx;
}
const radial = (ctx, size, random, count, each) => {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + random() * 0.4,
      r = size * 0.27 * Math.sqrt((count - i) / count);
    each(
      size / 2 + Math.cos(a) * r,
      size / 2 + Math.sin(a) * r,
      a + (random() - 0.5) * 1.1,
    );
  }
};
const pictures = {
  "leaf-broadleaf": () =>
    spray((ctx, size, random) =>
      radial(ctx, size, random, 30, (x, y, a) =>
        pinnate(ctx, random, x, y, a, {
          length: 104,
          pairs: 8,
          leaflet: 25,
          width: 0.36,
          hue: 92,
          sat: 33,
          light: 35,
        }),
      ),
    ),
  "leaf-narrow": () =>
    spray((ctx, size, random) =>
      radial(ctx, size, random, 24, (x, y, a) =>
        pinnate(ctx, random, x, y, a, {
          length: 108,
          pairs: 4,
          leaflet: 50,
          width: 0.26,
          hue: 102,
          sat: 34,
          light: 31,
        }),
      ),
    ),
  "leaf-mango": () =>
    spray((ctx, size, random) =>
      radial(ctx, size, random, 22, (x, y, a) => {
        // A whorl at each twig's end; some of them the bronze of new growth.
        const fresh = random() < 0.045;
        for (let i = 0; i < 9; i++)
          blade(
            ctx,
            x,
            y,
            78 + random() * 34,
            10 + random() * 3,
            a + (i - 4) * 0.42 + random() * 0.2,
            fresh ? tone(random, 58, 36, 40) : tone(random, 104, 33, 29),
          );
      }),
    ),
  "leaf-hedge": () =>
    spray((ctx, size, random) => {
      for (let i = 0; i < 300; i++) {
        const a = random() * TAU,
          r = size * 0.43 * Math.sqrt(random());
        blade(
          ctx,
          size / 2 + Math.cos(a) * r,
          size / 2 + Math.sin(a) * r,
          30 + random() * 14,
          10 + random() * 4,
          random() * TAU,
          tone(random, 98, 34, 24 + (i / 300) * 18),
        );
      }
    }),
  bloom: () =>
    spray((ctx, size, random) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.39996,
          r = size * 0.36 * Math.sqrt(i / 9),
          x = size / 2 + Math.cos(a) * r,
          y = size / 2 + Math.sin(a) * r;
        for (let k = 0; k < 5; k++)
          blade(
            ctx,
            x,
            y,
            62,
            25,
            (k / 5) * TAU + a,
            `hsl(0 0% ${84 + random() * 14}%)`,
            false,
          );
        ctx.fillStyle = "#f0c24a";
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.fill();
      }
    }),
  // Half a coconut frond: the stalk runs along the lower edge.
  "leaf-palm": () => {
    const [ctx, w, h] = canvasOf(1024, 256),
      random = scatter(88);
    for (let x = -40; x < w; x += 15) {
      ctx.save();
      ctx.translate(x, h);
      ctx.rotate(-1.08 + (random() - 0.5) * 0.14);
      const length = h * (1.02 + random() * 0.14);
      ctx.fillStyle = tone(random, 88, 42, 34, 12);
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.quadraticCurveTo(length * 0.6, -6, length, 0);
      ctx.quadraticCurveTo(length * 0.6, 5, 0, 6.5);
      ctx.fill();
      ctx.restore();
    }
    return ctx;
  },
  // Half a banana leaf, torn by the wind between its side veins.
  "leaf-banana": () => {
    const [ctx, w, h] = canvasOf(1024, 256),
      random = scatter(61);
    ctx.fillStyle = "hsl(86 46% 38%)";
    ctx.fillRect(0, 0, w, h);
    for (let x = -80; x < w; x += 6) {
      ctx.strokeStyle = `hsla(${84 + random() * 10} 46% ${31 + random() * 16}% / 0.75)`;
      ctx.lineWidth = 2 + random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + 26, h * 0.4, x + 60, 0);
      ctx.stroke();
    }
    ctx.fillStyle = "hsl(70 52% 62%)";
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = "rgba(150,120,60,0.55)";
    ctx.fillRect(0, 0, w, 5);
    ctx.globalCompositeOperation = "destination-out";
    for (let x = 90; x < w; x += 46 + random() * 120) {
      const deep = h * (0.3 + random() * 0.6);
      ctx.beginPath();
      ctx.moveTo(x + 62, -2);
      ctx.quadraticCurveTo(x + 24, deep * 0.5, x + 60 - deep * 0.26, deep);
      ctx.quadraticCurveTo(x + 52, deep * 0.5, x + 76 + random() * 12, -2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    return ctx;
  },
  "leaf-blade": () => {
    const [ctx, w, h] = canvasOf(256, 256),
      random = scatter(37);
    for (let i = 0; i < 46; i++) {
      const x = w * (0.16 + random() * 0.68),
        lean = (x / w - 0.5) * 90 + (random() - 0.5) * 50,
        tall = h * (0.55 + random() * 0.42);
      ctx.fillStyle = tone(random, 82, 44, 40, 16);
      ctx.beginPath();
      ctx.moveTo(x - 4.5, h);
      ctx.quadraticCurveTo(x - 3, h - tall * 0.6, x + lean, h - tall);
      ctx.quadraticCurveTo(x + 4, h - tall * 0.5, x + 4.5, h);
      ctx.fill();
    }
    return ctx;
  },
};

// The colour runs on under the clear part of the picture, so that a leaf far
// away does not blend into a dark outline, and the alpha spreads a little
// wider there, so that the crown stays as full.
function leafMaterial(picture) {
  const ctx = pictures[picture](),
    { width, height } = ctx.canvas,
    data =
      ctx.getImageData(0, 0, width, height)?.data ??
      // A canvas that gives nothing back leaves plain leaves.
      new Uint8ClampedArray(width * height * 4);
  let r = 0,
    g = 0,
    b = 0,
    n = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] > 250) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] < 128) {
      data[i] = r / n;
      data[i + 1] = g / n;
      data[i + 2] = b / n;
    }
  const map = new T.DataTexture(new Uint8Array(data.buffer), width, height);
  // A DataTexture starts at its first row; turn the picture upright.
  const row = width * 4,
    bytes = map.image.data,
    spare = new Uint8Array(row);
  for (let y = 0; y < height / 2; y++) {
    const a = y * row,
      z = (height - 1 - y) * row;
    spare.set(bytes.subarray(a, a + row));
    bytes.copyWithin(a, z, z + row);
    bytes.set(spare, z);
  }
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  // A planted row repeats the picture along its length.
  map.wrapS = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.34,
    side: T.DoubleSide,
  });
  // Both faces of a spray take the light of the crown's round surface, and
  // some of the sun comes through the leaf.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <normal_fragment_begin>",
        T.ShaderChunk.normal_fragment_begin.replace(
          "gl_FrontFacing ? 1.0 : - 1.0",
          "1.0",
        ),
      )
      .replace(
        "#include <opaque_fragment>",
        "outgoingLight += diffuseColor.rgb * 0.1;\n#include <opaque_fragment>",
      );
  };
  material.customProgramCacheKey = () => "leaf-spray";
  return material;
}

function barkMaterial(rings) {
  const [ctx, size] = canvasOf(256),
    random = scatter(rings ? 7 : 29);
  ctx.fillStyle = "#d8d3cb";
  ctx.fillRect(0, 0, size, size);
  if (rings)
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = "rgba(60,50,40,0.5)";
      ctx.fillRect(0, y, size, 4);
      ctx.fillStyle = "rgba(255,250,240,0.35)";
      ctx.fillRect(0, y + 4, size, 5);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(70,60,48,${random() * 0.3})`;
        ctx.fillRect(random() * size, y + 6, 1.5, 24);
      }
    }
  else
    for (let i = 0; i < 260; i++) {
      // Long fissures between plates of bark.
      const x = random() * size,
        y = random() * size,
        long = 24 + random() * 60;
      for (const [dx, dy] of [
        [0, 0],
        [size, 0],
        [0, size],
        [size, size],
      ]) {
        ctx.strokeStyle =
          i % 3 ? "rgba(52,42,34,0.42)" : "rgba(255,248,236,0.3)";
        ctx.lineWidth = 1 + (i % 4);
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.quadraticCurveTo(
          x - dx + 7,
          y - dy + long / 2,
          x - dx - 2,
          y - dy + long,
        );
        ctx.stroke();
      }
    }
  const map = new T.CanvasTexture(ctx.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map, vertexColors: true });
}

export const plantSurfaces = {
  bark: () => barkMaterial(false),
  "palm-bark": () => barkMaterial(true),
  ...Object.fromEntries(
    Object.keys(pictures).map((name) => [name, () => leafMaterial(name)]),
  ),
};
