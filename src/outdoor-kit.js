// Shared construction for the outdoor machines and structures: a frame to
// draw in local coordinates, named assemblies that the Library can separate,
// and the fittings that many of them carry.
import * as T from "three";
import { Batch } from "./render-kit.js";

const UP = new T.Vector3(0, 1, 0);
const pose = new T.Object3D();

// Draws into a batch from a place and heading of its own.
export class Frame {
  constructor(target, matrix = new T.Matrix4()) {
    this.target = target;
    this.matrix = matrix;
  }
  at(x, y, z, yaw = 0) {
    const local = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    return new Frame(this.target, this.matrix.clone().multiply(local));
  }
  place(type, matrix, tint, surf = "enamel") {
    // Yard steel is painted or galvanised. The bare-metal surface is for
    // polished machine parts, and outdoors it would read nearly black.
    if (surf === "metal") surf = "enamel";
    this.target.place(type, this.matrix.clone().multiply(matrix), tint, surf);
  }
  add(type, x, y, z, w, h, l, tint, surf = "enamel", rx = 0, ry = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(w, h, l);
    pose.updateMatrix();
    this.place(type, pose.matrix, tint, surf);
  }
  box(...a) {
    this.add("box", ...a);
  }
  cyl(...a) {
    this.add("cyl", ...a);
  }
  beam(a, b, r, tint, surf = "metal", shape = "cyl") {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      along = to.clone().sub(from);
    pose.position.copy(from).add(to).multiplyScalar(0.5);
    pose.quaternion.setFromUnitVectors(UP, along.clone().normalize());
    pose.scale.set(r, along.length(), r);
    pose.updateMatrix();
    this.place(shape, pose.matrix, tint, surf);
  }
}

// A named assembly with a batch of its own, which moves by `away` metres
// when the Library separates the object. A bare number lifts it.
export function assembly(parent, name, away = 0) {
  const group = new T.Group();
  group.name = name;
  group.userData.explodeDir = Array.isArray(away) ? away : [0, away, 0];
  parent.add(group);
  return { group, batch: new Batch(group) };
}

// One machine standing at `origin`. In the park all of its parts share the
// caller's batch; as a specimen each part is an assembly, its shell is
// marked as a cover for X-ray, and `inside` parts are drawn as well.
export function machine(batch, options, origin = [0, 0, 0], yaw = 0) {
  const specimen = Boolean(options.sample),
    made = [],
    site = new Frame(batch).at(...origin, yaw);
  const part = (name, away, { cover = false } = {}) => {
    if (!specimen) return site;
    const { group, batch: own } = assembly(batch.parent, name, away);
    made.push({ group, own, cover });
    return new Frame(own).at(...origin, yaw);
  };
  return {
    specimen,
    part,
    inside(name, away, draw) {
      if (specimen) draw(part(name, away));
    },
    // Something that turns: by the park's clock near the visitor, or by the
    // Library's Run control. One that never turns is drawn with the rest.
    turning(name, away, at, axis, speed, draw) {
      const rotor = new T.Group(),
        home = new T.Vector3(...at)
          .applyAxisAngle(UP, yaw)
          .add(new T.Vector3(...origin));
      if (!specimen && !options.near)
        return draw(new Frame(batch).at(...home.toArray()));
      rotor.position.copy(home);
      const own = new Batch(rotor);
      draw(own);
      own.flush();
      if (specimen) {
        rotor.userData.spin = axis;
        const { group } = assembly(batch.parent, name, away);
        group.add(rotor);
      } else {
        batch.parent.add(rotor);
        options.near(home.x, home.z, (time) => {
          rotor.rotation[axis] = time * speed;
        });
      }
    },
    finish() {
      for (const { group, own, cover } of made) {
        own.flush();
        if (cover)
          group.traverse((node) => {
            if (node.isMesh) node.userData.cover = true;
          });
      }
    },
  };
}

// Posts with two rails between two points, `gap` metres apart at most.
export function railing(
  b,
  from,
  to,
  { tint = "#e0b133", tall = 1.05, gap = 1.8, toe = false } = {},
) {
  const n = Math.max(
      1,
      Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / gap),
    ),
    point = (i, h) =>
      from.map((v, k) => v + ((to[k] - v) * i) / n + (k === 1 ? h : 0));
  for (let i = 0; i <= n; i++) b.beam(point(i, 0), point(i, tall), 0.05, tint);
  for (const h of [0.55, tall])
    b.beam(point(0, h), point(n, h), h === tall ? 0.055 : 0.042, tint);
  if (toe) b.beam(point(0, 0.06), point(n, 0.06), 0.07, tint, "metal", "box");
}

// A pipe through `points` with round elbows, and flanges at both ends.
export function pipe(
  b,
  points,
  d,
  tint,
  { flanged = true, surf = "metal" } = {},
) {
  for (let i = 1; i < points.length; i++) {
    b.beam(points[i - 1], points[i], d, tint, surf);
    if (i < points.length - 1)
      b.add("sphere", ...points[i], d, d, d, tint, surf);
  }
  if (flanged)
    for (const [end, next] of [
      [points[0], points[1]],
      [points.at(-1), points.at(-2)],
    ])
      flange(b, end, next, d, tint);
}
// A bolted joint at `at` on a pipe that runs towards `next`.
export function flange(b, at, next, d, tint) {
  const way = new T.Vector3(...next).sub(new T.Vector3(...at)).normalize(),
    half = Math.max(0.02, d * 0.12),
    a = way.clone().multiplyScalar(-half),
    c = way.clone().multiplyScalar(half);
  b.beam(
    [at[0] + a.x, at[1] + a.y, at[2] + a.z],
    [at[0] + c.x, at[1] + c.y, at[2] + c.z],
    d * 1.65,
    tint,
  );
}
// A gate valve on a pipe: body, stem and handwheel. `axis` is the stem's.
export function valve(b, [x, y, z], d, tint, wheel = "#b8392f", axis = "y") {
  b.add("sphere", x, y, z, d * 1.9, d * 1.9, d * 1.9, tint, "metal");
  const tip = (h) => [
    x + (axis === "x" ? h : 0),
    y + (axis === "y" ? h : 0),
    z + (axis === "z" ? h : 0),
  ];
  b.beam(tip(0), tip(d * 2.9), d * 0.35, "#c9cdc9");
  const turn =
    axis === "y"
      ? [Math.PI / 2, 0, 0]
      : axis === "x"
        ? [0, Math.PI / 2, 0]
        : [0, 0, 0];
  b.add(
    "ring",
    ...tip(d * 2.8),
    d * 2.4,
    d * 2.4,
    d * 2.4,
    wheel,
    "metal",
    ...turn,
  );
}

// A wall ladder facing local +z, with safety hoops above `caged` metres.
export function ladder(
  b,
  x,
  z,
  y0,
  y1,
  { tint = "#c8a73c", caged = Infinity } = {},
) {
  for (const s of [-0.21, 0.21])
    b.beam([x + s, y0, z], [x + s, y1 + 0.9, z], 0.045, tint);
  for (let y = y0 + 0.28; y < y1 + 0.05; y += 0.3)
    b.beam([x - 0.21, y, z], [x + 0.21, y, z], 0.028, tint, "metal", "cylLow");
  for (let y = y0 + 1.2; y < y1; y += 2.1)
    for (const s of [-0.21, 0.21])
      b.beam(
        [x + s, y, z],
        [x + s, y, z - 0.22],
        0.035,
        tint,
        "metal",
        "cylLow",
      );
  const hoop = (y) => {
    const n = 7,
      at = (i) => {
        const a = Math.PI * (i / n);
        return [x - 0.36 * Math.cos(a), y, z + 0.68 * Math.sin(a)];
      };
    for (let i = 0; i < n; i++)
      b.beam(at(i), at(i + 1), 0.04, tint, "metal", "cylLow");
    return at;
  };
  if (y1 - y0 > caged) {
    let at;
    for (let y = y0 + caged; y <= y1 + 0.95; y += 0.9) at = hoop(y);
    for (const i of [1, 3.5, 6]) {
      const [px, , pz] = at(i);
      b.beam(
        [px, y0 + caged, pz],
        [px, y1 + 0.95, pz],
        0.03,
        tint,
        "metal",
        "cylLow",
      );
    }
  }
}

// A framed bank of slanted blades on a face looking along local +z.
export function louvre(
  b,
  x,
  y,
  z,
  w,
  h,
  {
    tint = "#8f9a94",
    frame = tint,
    step = 0.11,
    tilt = 0.7,
    back = "#1d2628",
  } = {},
) {
  b.box(x, y, z - 0.01, w, h, 0.02, back);
  for (const s of [-1, 1]) {
    b.box(x + (s * w) / 2, y, z + 0.03, 0.05, h + 0.05, 0.08, frame, "metal");
    b.box(x, y + (s * h) / 2, z + 0.03, w + 0.05, 0.05, 0.08, frame, "metal");
  }
  const n = Math.max(2, Math.floor(h / step));
  for (let i = 0; i < n; i++)
    b.box(
      x,
      y - h / 2 + ((i + 0.5) * h) / n,
      z + 0.035,
      w - 0.03,
      0.012,
      step * 0.95,
      tint,
      "metal",
      tilt,
    );
}
// A ring of bolts round a round cover looking along local `axis`.
export function boltRing(b, [x, y, z], r, n, size, tint, axis = "x") {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      p = Math.cos(a) * r,
      q = Math.sin(a) * r;
    if (axis === "x")
      b.add(
        "cylLow",
        x,
        y + p,
        z + q,
        size,
        size,
        size,
        tint,
        "metal",
        0,
        0,
        Math.PI / 2,
      );
    else if (axis === "z")
      b.add(
        "cylLow",
        x + p,
        y + q,
        z,
        size,
        size,
        size,
        tint,
        "metal",
        Math.PI / 2,
      );
    else b.add("cylLow", x + p, y, z + q, size, size, size, tint, "metal");
  }
}
// A stack of porcelain sheds from `y0` to `y1` under its terminal.
export function bushing(
  b,
  x,
  z,
  y0,
  y1,
  d,
  { glaze = "#6f4536", sheds = 9 } = {},
) {
  b.cyl(x, y0 + 0.03, z, d * 1.15, 0.07, d * 1.15, "#8b9797", "metal");
  b.cyl(x, (y0 + y1) / 2, z, d * 0.5, y1 - y0, d * 0.5, glaze);
  for (let i = 0; i < sheds; i++) {
    const t = (i + 0.7) / sheds,
      w = d * (1 - t * 0.22) * (i % 2 ? 0.84 : 1);
    b.add(
      "cone",
      x,
      lerp(y0 + 0.06, y1, t),
      z,
      w,
      ((y1 - y0) / sheds) * 0.55,
      w,
      glaze,
    );
  }
  b.cyl(x, y1 + 0.07, z, d * 0.22, 0.16, d * 0.22, "#c98a4b", "metal");
}
const lerp = T.MathUtils.lerp;
