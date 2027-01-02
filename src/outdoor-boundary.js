// The works' boundary: gate, gatehouse, fence, lamps, service rack, loading
// dock, weighbridge and the bridges between buildings. Places and collision
// boxes are the campus's own; the sizes are design dimensions in metres in
// the proportions of the references in core/outdoor-objects.js.
import * as T from "three";
import { dockBays, postSides } from "../shared/boundary-layout.js";
import { H } from "../shared/campus.js";
import { GATEHOUSE as G } from "../core/world.js";
import { Batch, label, sign } from "./render-kit.js";
import { Frame, louvre, machine, railing } from "./outdoor-kit.js";

const C = Object.freeze({
  iron: "#48616b",
  dark: "#2c4853",
  black: "#1c2224",
  plaster: "#d9d6c8",
  band: "#b9b4a4",
  tile: "#8b4a3a",
  concrete: "#aba79c",
  zinc: "#b9c2c0",
  cream: "#e1e3d9",
  amber: "#e3b23a",
  red: "#ad312b",
  white: "#efeee6",
  glass: "#2b424c",
  timber: "#7c5b3b",
  rubber: "#22282b",
});
const QUARTER = Math.PI / 2;
const solid = (addbox, ...box) => addbox?.(...box);

// An I-section post: two flanges and the web between them.
function column(
  b,
  x,
  z,
  tall,
  tint = C.iron,
  { size = 0.22, along = "z", y = 0 } = {},
) {
  const turn = along === "x" ? QUARTER : 0,
    f = b.at(x, y, z, turn);
  for (const s of [-1, 1])
    f.box(0, tall / 2, (s * size) / 2, size, tall, 0.02, tint, "metal");
  f.box(0, tall / 2, 0, 0.014, tall, size, tint, "metal");
  f.box(0, 0.02, 0, size * 1.9, 0.04, size * 1.9, tint, "metal");
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      f.cyl(
        sx * size * 0.72,
        0.06,
        sz * size * 0.72,
        0.045,
        0.06,
        0.045,
        C.zinc,
        "metal",
      );
}
// Alternating warning stripes along local x.
function stripes(b, x, y, z, long, h, d, n, a = C.amber, c = C.rubber) {
  for (let i = 0; i < n; i++)
    b.box(
      x - long / 2 + ((i + 0.5) * long) / n,
      y,
      z,
      long / n,
      h,
      d,
      i % 2 ? c : a,
    );
}

export const boundaryForms = {
  // Steel trusses carry the bridge; a pitched sheet roof covers it.
  footbridge(batch, { b: span = { x0: 0, x1: 16, z: 0 }, addbox, ...options }) {
    const long = span.x1 - span.x0,
      m = machine(batch, options, [(span.x0 + span.x1) / 2, H, span.z]),
      floor = m.part("Deck and cross beams", -1.8),
      truss = m.part("Side trusses", 0),
      roof = m.part("Roof", 1.8),
      wide = 3.35,
      tall = 2.75,
      n = Math.max(4, Math.round(long / 2)),
      at = (i) => -long / 2 + (long * i) / n;
    floor.box(0, -0.05, 0, long, 0.1, wide, "#b7b9b0", "concrete");
    for (let i = 0; i <= n; i++)
      floor.box(at(i), -0.2, 0, 0.12, 0.22, wide + 0.3, C.iron, "metal");
    for (const s of [-0.9, 0.9])
      floor.box(0, -0.19, s, long, 0.16, 0.1, C.iron, "metal");
    for (const s of [-1, 1]) {
      const z = s * (wide / 2 + 0.06);
      for (const y of [-0.16, tall])
        truss.box(0, y, z, long, 0.18, 0.16, C.iron, "metal");
      for (let i = 0; i <= n; i++) {
        truss.box(at(i), tall / 2 - 0.08, z, 0.1, tall, 0.1, C.iron, "metal");
        truss.box(at(i), -0.08, z - s * 0.01, 0.34, 0.3, 0.19, C.iron, "metal");
        if (i < n) {
          const up = i < n / 2;
          truss.beam(
            [at(i), up ? tall : 0, z],
            [at(i + 1), up ? 0 : tall, z],
            0.075,
            C.iron,
          );
          // Woven mesh closes the lower half.
          for (let k = 1; k < 7; k++) {
            truss.box(
              at(i) + (k * long) / n / 7,
              0.58,
              z,
              0.012,
              1.05,
              0.012,
              C.zinc,
              "metal",
            );
            truss.box(
              at(i + 0.5),
              0.08 + k * 0.15,
              z,
              long / n,
              0.012,
              0.012,
              C.zinc,
              "metal",
            );
          }
        }
      }
      truss.beam(
        [-long / 2, 1.12, z - s * 0.12],
        [long / 2, 1.12, z - s * 0.12],
        0.055,
        C.amber,
      );
      const run = Math.hypot(wide / 2 + 0.35, 0.45),
        slope = Math.atan2(0.45, wide / 2 + 0.35);
      roof.box(
        0,
        tall + 0.36,
        s * (wide / 4 + 0.17),
        long + 0.3,
        0.03,
        run,
        "#9fb0ab",
        "corrugated",
        s * slope,
      );
      roof.box(
        0,
        tall + 0.1,
        s * (wide / 2 + 0.38),
        long + 0.3,
        0.12,
        0.12,
        C.iron,
        "metal",
      );
      solid(addbox, span.x0 + long / 2, H + 0.66, span.z + z, long, 1.32, 0.14);
    }
    for (let i = 0; i <= n; i++) {
      for (const s of [-1, 1])
        roof.beam(
          [at(i), tall + 0.1, s * (wide / 2 + 0.06)],
          [at(i), tall + 0.54, 0],
          0.07,
          C.iron,
        );
      if (i % 2) roof.box(at(i), tall + 0.02, 0, 1.2, 0.06, 0.14, "#f7f5e4");
    }
    roof.box(0, tall + 0.6, 0, long + 0.3, 0.05, 0.3, C.iron, "metal");
    m.finish();
  },

  // A brick plinth, steel bars between concrete posts, and barbed strands.
  fence(batch, { x = 0, z = 0, horizontal = true, ...options }) {
    const m = machine(batch, options, [x, 0, z], horizontal ? 0 : -QUARTER),
      base = m.part("Brick plinth and posts", 0),
      bars = m.part("Steel panel", [0, 0, 0.9]),
      wire = m.part("Barbed strands", 0.7),
      long = 4;
    const post = (px) => {
      base.box(px, 1.18, 0, 0.2, 2.36, 0.2, C.concrete, "concrete");
      base.box(px, 2.38, 0, 0.26, 0.06, 0.26, C.band, "concrete");
      wire.beam([px, 2.38, 0], [px, 2.84, -0.28], 0.045, C.zinc);
    };
    post(0);
    if (m.specimen) post(long);
    base.box(long / 2, 0.26, 0, long - 0.2, 0.52, 0.17, "#9d5b47", "masonry");
    base.box(long / 2, 0.55, 0, long - 0.2, 0.06, 0.25, C.band, "concrete");
    for (const y of [0.78, 2.1])
      bars.box(long / 2, y, 0, long - 0.2, 0.05, 0.04, C.iron, "metal");
    for (let i = 0; i < 20; i++)
      bars.box(0.2 + i * 0.19, 1.47, 0, 0.022, 1.68, 0.022, C.iron, "metal");
    for (let i = 0; i < 3; i++)
      wire.beam(
        [0, 2.5 + i * 0.15, -0.07 - i * 0.09],
        [long, 2.5 + i * 0.15, -0.07 - i * 0.09],
        0.012,
        C.zinc,
        "metal",
        "cylLow",
      );
    if (m.specimen)
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 26; k++)
          wire.box(
            0.1 + k * 0.15,
            2.5 + i * 0.15,
            -0.07 - i * 0.09,
            0.008,
            0.07,
            0.008,
            C.zinc,
            "metal",
            k,
            0,
            0.7,
          );
    m.finish();
  },

  // Two plastered piers carry the works' name; the steel leaf slides aside.
  gate(batch, { gate = { x: 0, z: 0 }, addbox, ...options }) {
    const m = machine(batch, options, [gate.x, 0, gate.z + 3]),
      piers = m.part("Piers", 0),
      head = m.part("Name beam", 1.8),
      leaf = m.part("Sliding gate", [0, 0, 1.8]);
    for (const s of [-1, 1]) {
      const x = s * 6.2;
      piers.box(x, 0.35, 0, 1.06, 0.7, 0.96, C.tile, "masonry");
      piers.box(x, 0.73, 0, 1.14, 0.07, 1.04, C.band, "concrete");
      piers.box(x, 2.75, 0, 0.9, 4, 0.8, C.plaster, "concrete");
      // Grooves in the plaster, and lamps on the road side.
      for (let y = 1.3; y < 4.6; y += 0.55)
        for (const f of [-1, 1])
          piers.box(x, y, f * 0.402, 0.9, 0.025, 0.008, "#a9a594", "concrete");
      for (const f of [-1, 1]) {
        piers.box(x, 2.9, f * 0.46, 0.16, 0.3, 0.12, C.black, "metal");
        piers.box(x, 2.88, f * 0.5, 0.11, 0.2, 0.06, "#fbf1c9");
      }
      piers.box(x + s * 0.02, 5.72, 0, 1.06, 0.12, 0.96, C.band, "concrete");
      solid(addbox, gate.x + x, 2.7, gate.z + 3, 0.9, 5.4, 0.8);
    }
    head.box(0, 5.18, 0, 13.4, 0.98, 0.5, C.dark, "metal");
    for (const y of [4.67, 5.69])
      head.box(0, y, 0, 13.5, 0.07, 0.6, C.zinc, "metal");
    head.box(0, 5.78, 0, 13.6, 0.06, 1, "#9fb0ab", "metal");
    for (const x of [-4, -1.35, 1.35, 4])
      for (const f of [-1, 1]) {
        head.beam([x, 5.82, f * 0.1], [x, 5.92, f * 0.72], 0.035, C.black);
        head.box(
          x,
          5.88,
          f * 0.76,
          0.24,
          0.07,
          0.16,
          C.black,
          "metal",
          f * 0.5,
        );
      }
    // The leaf stands open on its rail, clear of both lanes.
    const long = 5.4,
      from = -6.9 - long;
    leaf.box(
      -6.2 - long / 2,
      0.02,
      0.62,
      long * 2,
      0.04,
      0.07,
      C.iron,
      "metal",
    );
    for (const y of [0.22, 1.1, 2.3])
      leaf.box(from + long / 2, y, 0.62, long, 0.09, 0.06, C.iron, "metal");
    for (const x of [from, from + long / 2, from + long])
      leaf.box(x, 1.26, 0.62, 0.09, 2.14, 0.06, C.iron, "metal");
    leaf.box(
      from + long / 2,
      0.66,
      0.62,
      long - 0.1,
      0.8,
      0.02,
      "#5d7882",
      "corrugated",
    );
    for (let x = from + 0.16; x < from + long; x += 0.16) {
      leaf.box(x, 1.72, 0.62, 0.025, 1.24, 0.025, C.iron, "metal");
      leaf.add("cone", x, 2.44, 0.62, 0.05, 0.16, 0.05, C.amber, "metal");
    }
    for (const x of [from + 0.5, from + long - 0.5])
      leaf.cyl(x, 0.11, 0.62, 0.19, 0.06, 0.19, C.zinc, "metal", QUARTER);
    m.finish();
  },

  // The open-sided desk where a visitor signs in and takes a pass.
  reception(batch, { rx = 0, rz = 0, addbox, ...options }) {
    const m = machine(batch, options, [rx, 0, rz]),
      desk = m.part("Counter", 0),
      kit = m.part("Register, screen and passes", 0.8),
      cover = m.part("Canopy", 1.6);
    desk.box(0, 0.06, 0, 2.7, 0.12, 2.6, C.concrete, "concrete");
    desk.box(0, 0.58, 0, 2.2, 0.94, 0.62, C.white);
    for (let x = -1; x <= 1.01; x += 0.25)
      desk.box(x, 0.58, -0.315, 0.012, 0.9, 0.012, "#c4c5ba");
    desk.box(0, 0.16, -0.32, 2.2, 0.08, 0.03, C.dark);
    desk.box(0, 1.1, 0, 2.32, 0.05, 0.82, "#6a4b34", "concrete");
    desk.box(0, 0.94, -0.36, 2.2, 0.18, 0.1, C.dark);
    // A lower shelf lets a seated visitor write.
    desk.box(-0.95, 0.76, -0.46, 0.6, 0.04, 0.3, "#6a4b34", "concrete");
    kit.box(-0.6, 1.15, -0.05, 0.42, 0.03, 0.3, "#8a2f2a");
    kit.box(-0.6, 1.172, -0.05, 0.4, 0.014, 0.28, "#f5f0dd");
    kit.box(-0.6, 1.181, -0.05, 0.005, 0.004, 0.28, "#b9b39c");
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        kit.box(
          -0.6 + s * 0.1,
          1.181,
          -0.15 + i * 0.04,
          0.15,
          0.002,
          0.004,
          "#8fa3b0",
        );
    kit.beam([-0.42, 1.19, 0.06], [-0.3, 1.2, -0.06], 0.012, "#1f4f8c");
    // At the far end, where it hides neither the tray nor the visitor.
    kit.box(0.86, 1.36, 0.16, 0.46, 0.28, 0.03, C.black);
    kit.box(0.86, 1.36, 0.177, 0.43, 0.25, 0.004, "#7fb3c4");
    kit.box(0.86, 1.17, 0.18, 0.06, 0.12, 0.04, C.black);
    kit.box(0.86, 1.13, 0.2, 0.22, 0.015, 0.16, C.black);
    kit.cyl(0.66, 1.2, -0.22, 0.07, 0.11, 0.07, "#4a6a78");
    for (const x of [-1.15, 1.15])
      for (const z of [-1.1, 1.1]) {
        cover.box(x, 1.4, z, 0.1, 2.56, 0.1, C.iron, "metal");
        cover.box(x, 0.14, z, 0.2, 0.04, 0.2, C.iron, "metal");
        cover.beam(
          [x, 2.3, z],
          [x - Math.sign(x) * 0.36, 2.66, z],
          0.05,
          C.iron,
        );
        solid(addbox, rx + x, 1.35, rz + z, 0.1, 2.7, 0.1);
      }
    for (const s of [-1, 1]) {
      cover.box(s * 1.15, 2.7, 0, 0.08, 0.1, 2.5, C.iron, "metal");
      cover.box(0, 2.7, s * 1.1, 2.4, 0.1, 0.08, C.iron, "metal");
      cover.box(0, 2.8, s * 1.38, 2.9, 0.16, 0.05, C.dark, "metal");
      cover.box(s * 1.43, 2.8, 0, 0.05, 0.16, 2.8, C.dark, "metal");
    }
    cover.box(0, 2.82, 0, 2.84, 0.05, 2.74, "#9fb0ab", "corrugated");
    cover.box(0, 2.72, 0, 0.9, 0.04, 0.12, "#f7f5e4");
    solid(addbox, rx, 0.55, rz, 2.2, 1.1, 0.7);
    m.finish();
  },

  // A steel sandwich-panel cabin with windows on the lanes.
  booth(batch, { bx = 0, bz = 0, addbox, ...options }) {
    const m = machine(batch, options, [bx, 0, bz]),
      base = m.part("Floor and desk", -0.5),
      shell = m.part("Walls and windows", 0, { cover: true }),
      roof = m.part("Roof", 1.1);
    base.box(0, 0.08, 0, 2.3, 0.16, 2.5, C.concrete, "concrete");
    base.box(1.24, 0.06, 0.45, 0.4, 0.12, 0.9, C.concrete, "concrete");
    const W = 1,
      D = 1.1,
      low = 0.16,
      high = 2.3;
    for (const x of [-W, W])
      for (const z of [-D, D])
        shell.box(
          x,
          (low + high) / 2,
          z,
          0.1,
          high - low,
          0.1,
          C.dark,
          "metal",
        );
    const face = (f, wide, window) => {
      f.box(0, low + 0.44, 0, wide, 0.88, 0.06, C.cream, "metal");
      f.box(0, high - 0.17, 0, wide, 0.34, 0.06, C.cream, "metal");
      for (let x = -wide / 2 + 0.2; x < wide / 2; x += 0.25)
        f.box(x, low + 0.44, 0.032, 0.012, 0.86, 0.006, "#b9bdb1", "metal");
      if (!window) return;
      f.box(0, 1.5, 0, wide - 0.1, 0.92, 0.02, C.glass, "glazing");
      for (const y of [1.04, 1.96])
        f.box(0, y, 0.01, wide, 0.05, 0.08, C.zinc, "metal");
      for (const x of [-wide / 2 + 0.03, 0, wide / 2 - 0.03])
        f.box(x, 1.5, 0.01, 0.04, 0.92, 0.07, C.zinc, "metal");
      f.box(0, 1.0, 0.11, wide * 0.72, 0.03, 0.2, C.zinc, "metal");
    };
    face(shell.at(0, 0, -D, Math.PI), 1.94, true);
    face(shell.at(0, 0, D, 0), 1.94, true);
    face(shell.at(-W, 0, 0, -QUARTER), 2.14, true);
    // The door and an air conditioner are on the side away from the lanes.
    const back = shell.at(W, 0, 0, QUARTER);
    back.box(0.5, 1.23, 0, 1.1, 2.14, 0.06, C.cream, "metal");
    back.box(-0.5, 1.2, 0.02, 0.86, 2.05, 0.05, "#5f7e84", "metal");
    back.box(-0.5, 1.6, 0.05, 0.5, 0.6, 0.02, C.glass, "glazing");
    back.box(-0.2, 1.15, 0.07, 0.03, 0.16, 0.05, C.black, "metal");
    back.box(0.52, 1.75, 0.16, 0.72, 0.5, 0.28, C.white, "metal");
    louvre(back, 0.52, 1.75, 0.3, 0.6, 0.38, { tint: C.zinc, step: 0.05 });
    roof.box(0, 2.35, 0, 2.5, 0.1, 2.7, C.dark, "metal");
    roof.box(0, 2.42, 0, 2.4, 0.04, 2.6, "#9fb0ab", "corrugated");
    roof.cyl(-0.8, 2.52, -0.9, 0.13, 0.16, 0.13, C.amber);
    m.inside("Desk, chair and monitor", [1.9, 0, 0], (b) => {
      b.box(-0.62, 0.9, 0, 0.55, 0.04, 1.9, "#8a6a48", "concrete");
      b.box(-0.62, 0.5, 0.8, 0.5, 0.76, 0.04, "#8a6a48", "concrete");
      b.box(-0.72, 1.14, -0.3, 0.03, 0.3, 0.48, C.black);
      b.cyl(0.1, 0.44, 0, 0.06, 0.5, 0.06, C.zinc, "metal");
      b.box(0.1, 0.68, 0, 0.44, 0.07, 0.44, C.black);
      b.box(0.3, 1, 0, 0.05, 0.5, 0.42, C.black);
    });
    solid(addbox, bx, 1.1, bz, 2, 2.2, 2.2);
    m.finish();
  },

  bollard(batch, { x = 0, z = 0, width = 0.12 }) {
    const b = new Frame(batch).at(x, 0, z);
    b.cyl(0, 0.03, 0, width * 2, 0.05, width * 2, C.iron, "metal");
    b.cyl(0, 0.53, 0, width, 1.02, width, C.amber);
    b.add("dome", 0, 1.04, 0, width, width, width, C.amber);
    for (const y of [0.62, 0.84])
      b.cyl(0, y, 0, width + 0.006, 0.11, width + 0.006, C.rubber);
    b.cyl(0, 0.73, 0, width + 0.008, 0.04, width + 0.008, "#f5f4ea");
  },

  // The barrier's cabinet and arm. The arm's group is returned: the gate
  // raises it by turning it about z.
  boom(batch, { px = 0, pz = 0, addbox, ...options }) {
    const m = machine(batch, options, [px, 0, pz]),
      cabinet = m.part("Drive cabinet", 0),
      rest = m.part("Tip rest", [-0.8, 0, 0]),
      reach = G.boom.reach;
    cabinet.box(0, 0.05, 0, 0.5, 0.1, 0.62, C.concrete, "concrete");
    cabinet.box(0, 0.63, 0.06, 0.28, 1.06, 0.44, C.amber);
    cabinet.box(0, 1.18, 0.06, 0.32, 0.05, 0.48, C.black);
    cabinet.box(0.145, 0.6, 0.06, 0.01, 0.86, 0.34, "#cf9f2f");
    cabinet.cyl(
      0.155,
      0.72,
      0.18,
      0.03,
      0.02,
      0.03,
      C.zinc,
      "metal",
      0,
      0,
      QUARTER,
    );
    cabinet.cyl(0, 1.27, 0.06, 0.11, 0.13, 0.11, "#e8791f");
    cabinet.cyl(0, 1.02, -0.12, 0.2, 0.12, 0.2, C.iron, "metal", QUARTER);
    rest.box(-0.3 - reach, 0.46, 0, 0.07, 0.92, 0.07, C.iron, "metal");
    rest.box(-0.3 - reach, 0.03, 0, 0.24, 0.05, 0.24, C.iron, "metal");
    for (const s of [-1, 1])
      rest.box(-0.3 - reach, 1, s * 0.07, 0.07, 0.17, 0.02, C.iron, "metal");
    solid(addbox, px, 0.6, pz, 0.3, 1.2, 0.3);
    const arm = new T.Group();
    arm.name = "Boom arm";
    arm.position.set(px, 1.02, pz);
    if (m.specimen) arm.userData.explodeDir = [0, 0.7, 0];
    batch.parent.add(arm);
    const b = new Batch(arm);
    for (let i = 0; i < 10; i++)
      b.cyl(
        -0.2 - ((i + 0.5) * reach) / 10,
        0,
        0,
        0.09,
        reach / 10,
        0.09,
        i % 2 ? C.white : C.red,
        "enamel",
        0,
        0,
        QUARTER,
      );
    b.box(-0.2 - reach / 2, -0.055, 0, reach, 0.025, 0.045, C.rubber);
    b.box(0.02, 0, 0, 0.5, 0.15, 0.13, C.iron);
    b.box(0.3, 0, 0, 0.2, 0.2, 0.12, C.iron);
    for (let i = 1; i < 5; i++)
      b.box(-0.2 - (i * reach) / 5, 0, 0, 0.1, 0.05, 0.1, "#ff6a4d");
    b.flush(false);
    m.finish();
    return arm;
  },

  // An eight-sided galvanised column with its outreach arm and LED head.
  lamp(batch, { lampX = 0, at = 0, addbox, ...options }) {
    const m = machine(batch, options, [lampX, 0, at]),
      pole = m.part("Column", 0),
      head = m.part("Arm and lantern", 1),
      tall = 6.5;
    pole.box(0, 0.09, 0, 0.6, 0.18, 0.6, C.concrete, "concrete");
    pole.box(0, 0.2, 0, 0.36, 0.03, 0.36, C.zinc);
    for (const x of [-0.14, 0.14])
      for (const z of [-0.14, 0.14])
        pole.cyl(x, 0.25, z, 0.035, 0.1, 0.035, C.iron);
    for (let i = 0; i < 4; i++)
      pole.box(
        Math.cos(i * QUARTER) * 0.11,
        0.3,
        Math.sin(i * QUARTER) * 0.11,
        0.1,
        0.18,
        0.012,
        C.zinc,
        "metal",
        0,
        i * QUARTER,
      );
    pole.add("taper", 0, 0.2 + tall / 2, 0, 0.18, tall, 0.18, C.zinc);
    pole.box(0, 0.95, -0.085, 0.085, 0.36, 0.012, "#9fa9a7");
    const arc = (t) => [
      Math.sin(t * QUARTER) * 1.15,
      tall +
        0.12 +
        (1 - Math.cos(t * QUARTER)) * 0.02 +
        Math.sin(t * QUARTER) * 0.3,
      0,
    ];
    for (let i = 0; i < 5; i++)
      head.beam(arc(i / 5), arc((i + 1) / 5), 0.06, C.zinc);
    head.box(
      1.38,
      tall + 0.42,
      0,
      0.62,
      0.075,
      0.26,
      "#5b666a",
      "metal",
      0,
      0,
      0.06,
    );
    for (let i = 0; i < 7; i++)
      head.box(
        1.2 + i * 0.05,
        tall + 0.475,
        0,
        0.012,
        0.05,
        0.22,
        "#4b5559",
        "metal",
        0,
        0,
        0.06,
      );
    head.box(
      1.43,
      tall + 0.38,
      0,
      0.46,
      0.02,
      0.2,
      "#fbf7e0",
      "enamel",
      0,
      0,
      0.06,
    );
    solid(addbox, lampX, 3.25, at, 0.18, 6.5, 0.18);
    m.finish();
  },

  // The pipe rack along the yard: portals, lagged mains and a cable tray.
  header(batch, { bounds = { x0: -16, x1: 16, z0: 0 }, addbox, ...options }) {
    const z = bounds.z0 + 3,
      m = machine(batch, options, [0, 0, z]),
      steel = m.part("Portals", 0),
      pipes = m.part("Mains", 1.6),
      tray = m.part("Cable tray", [0, 0, 1.6]),
      from = bounds.x0 + 5,
      to = bounds.x1 - 4;
    for (let x = bounds.x0 + 7; x <= bounds.x1 - 7; x += 12) {
      column(steel, x, 0, 4.85, C.iron, { size: 0.26 });
      steel.box(x, 4.9, 0, 0.2, 0.18, 2.7, C.iron, "metal");
      steel.box(x, 3.9, 0.62, 0.1, 0.1, 1.24, C.iron, "metal");
      for (const s of [-1, 1])
        steel.beam([x, 4.1, s * 0.1], [x, 4.84, s * 0.85], 0.08, C.iron);
      solid(addbox, x, 2.45, z, 0.24, 4.9, 0.34);
      // Saddles, where each main may slide as it warms.
      for (let i = 0; i < 3; i++)
        steel.box(x, 5.0, -0.8 + i * 0.7, 0.3, 0.06, 0.36, C.zinc, "metal");
    }
    const runs = [
      ["#cfd4d2", 0.44],
      ["#cfd4d2", 0.36],
      ["#3f7f95", 0.3],
    ];
    runs.forEach(([tint, d], i) => {
      const pz = -0.8 + i * 0.7,
        y = 5.02 + d / 2;
      pipes.beam([from, y, pz], [to, y, pz], d, tint);
      for (let x = from + 1.5; x < to; x += 3)
        pipes.cyl(
          x,
          y,
          pz,
          d + 0.03,
          0.06,
          d + 0.03,
          i < 2 ? "#98a3a2" : C.iron,
          "metal",
          0,
          0,
          QUARTER,
        );
    });
    for (const s of [-1, 1])
      tray.box(
        (from + to) / 2,
        4.02,
        0.95 + s * 0.2,
        to - from,
        0.1,
        0.02,
        C.zinc,
        "metal",
      );
    for (let x = from; x <= to; x += 0.5)
      tray.box(x, 3.98, 0.95, 0.04, 0.02, 0.4, C.zinc, "metal");
    for (let i = 0; i < 4; i++)
      tray.beam(
        [from, 4.02, 0.82 + i * 0.085],
        [to, 4.02, 0.82 + i * 0.085],
        0.05,
        i % 2 ? C.black : "#5a3030",
        "enamel",
        "cylLow",
      );
    m.finish();
  },

  // Two raised loading bays under one canopy.
  dock(batch, { service = { x: 0, z: 0 }, addbox, ...options }) {
    const root = batch.parent,
      x0 = service.x + 22.2,
      m = machine(batch, options, [x0, 0, service.z]),
      bay = m.part("Loading bays", 0),
      doors = m.part("Shutters", [-1.4, 0, 0]),
      cover = m.part("Canopy", 1.8);
    // A cantilevered canopy on steel brackets, its sheet falling to a gutter.
    cover.box(
      1.62,
      4.78,
      -1,
      3.75,
      0.03,
      18.8,
      "#9fb0ab",
      "corrugated-across",
      0,
      0,
      -0.06,
    );
    for (let z = -10; z <= 8.01; z += 3) {
      cover.beam([-0.05, 4.82, z], [3.4, 4.6, z], 0.13, C.iron, "metal", "box");
      cover.beam([-0.05, 3.6, z], [1.9, 4.66, z], 0.07, C.iron);
    }
    for (const x of [0.4, 1.5, 2.6, 3.3])
      cover.box(x, 4.74 - x * 0.06, -1, 0.06, 0.08, 18.6, C.iron, "metal");
    cover.box(3.52, 4.56, -1, 0.16, 0.16, 18.8, C.zinc, "metal");
    for (const z of [-10, 8]) {
      column(cover, 3.35, z, 4.5, C.iron, { size: 0.16 });
      cover.cyl(3.55, 2.25, z + 0.22, 0.09, 4.5, 0.09, C.zinc, "metal");
      solid(addbox, x0 + 3.35, 2.32, service.z + z, 0.16, 4.64, 0.16);
    }
    for (const dz of dockBays) {
      const z = service.z + dz;
      // The roller shutter in its guides, its barrel housed above.
      doors.box(0, 2.72, dz, 0.05, 3.2, 4.1, "#8fa0a3", "metal");
      for (let y = 1.2; y < 4.3; y += 0.1)
        doors.box(
          0.035,
          y,
          dz,
          0.03,
          0.055,
          4.06,
          (y * 10) & 1 ? "#a6b5b7" : "#9aabad",
          "metal",
        );
      doors.box(0.06, 1.17, dz, 0.06, 0.12, 4.1, C.iron, "metal");
      for (const s of [-1, 1])
        doors.box(0.05, 2.74, dz + s * 2.1, 0.14, 3.3, 0.14, C.iron, "metal");
      doors.box(0.1, 4.42, dz, 0.42, 0.36, 4.4, "#7f8f92", "metal");
      // The raised floor with its hinged leveller plate.
      bay.box(0.63, 0.55, dz, 1.22, 1.1, 4.86, C.concrete, "concrete");
      bay.box(0.63, 1.115, dz, 1.24, 0.03, 4.9, "#c5c0b2", "concrete");
      bay.box(0.66, 1.135, dz, 1.1, 0.025, 2.1, "#68777b", "metal");
      for (let k = 0; k < 9; k++)
        bay.box(
          0.66,
          1.152,
          dz - 0.9 + k * 0.22,
          1.05,
          0.008,
          0.03,
          "#8a999c",
          "metal",
        );
      bay.box(1.27, 1.1, dz, 0.08, 0.05, 2.1, "#68777b", "metal");
      solid(addbox, x0 + 0.63, 0.56, z, 1.22, 1.12, 4.86);
      stripes(bay.at(1.255, 0, dz, QUARTER), 0, 0.98, 0, 4.86, 0.16, 0.02, 14);
      for (const s of postSides) {
        // Laminated rubber bumpers, and guides that line a lorry up.
        for (let k = 0; k < 5; k++)
          bay.box(
            1.3,
            0.7 + k * 0.07,
            dz + s * 1.45,
            0.14,
            0.055,
            0.32,
            k % 2 ? "#2a3033" : C.rubber,
          );
        boundaryForms.bollard(bay, { x: 1.55, z: dz + s * 2.65, width: 0.17 });
        solid(addbox, x0 + 1.38, 0.55, z + s * 2.65, 0.21, 1.1, 0.21);
        bay.beam(
          [1.9, 0.16, dz + s * 1.62],
          [5, 0.16, dz + s * 1.95],
          0.16,
          C.amber,
        );
        bay.box(3.4, 0.061, dz + s * 2.68, 3.26, 0.012, 0.09, C.amber);
      }
      // Dock light on its swing arm, and the red and green signal.
      bay.beam([0.05, 3.3, dz + 2.35], [0.75, 3.35, dz + 2.1], 0.04, C.amber);
      bay.cyl(
        0.8,
        3.32,
        dz + 2.08,
        0.2,
        0.16,
        0.2,
        C.black,
        "metal",
        QUARTER * 0.7,
      );
      bay.box(0.08, 2.3, dz - 2.42, 0.1, 0.42, 0.2, C.black);
      for (const [y, tint] of [
        [2.4, C.red],
        [2.2, "#57b06b"],
      ])
        bay.cyl(
          0.135,
          y,
          dz - 2.42,
          0.12,
          0.02,
          0.12,
          tint,
          "enamel",
          0,
          0,
          QUARTER,
        );
      sign(
        root,
        x0 + 0.32,
        4.43,
        z,
        1.9,
        0.34,
        label(`Dock ${dz < 0 ? "01" : "02"}`),
        { ry: QUARTER, width: 380 },
      );
    }
    // Steps up to the dock floor between the bays.
    for (let i = 0; i < 5; i++)
      bay.box(
        0.5 + (4 - i) * 0.28 + 0.14,
        0.11 + i * 0.22,
        -1,
        0.28,
        0.22 + 0.001,
        1,
        "#c5c0b2",
        "concrete",
      );
    railing(bay, [1.9, 0.1, -0.5], [0.6, 1.1, -0.5]);
    m.finish();
  },

  // A flush steel deck for a whole lorry, with the weight shown beside it.
  weighbridge(batch, { service = { x: 0, z: 0 }, ground, ...options }) {
    const x = service.x - 25.9,
      z = service.z,
      m = machine(batch, options, [x, 0, z]),
      pit = m.part("Frame and approach", 0),
      deck = m.part("Weighing deck", 1.2),
      post = m.part("Display post", [1.4, 0, 0]);
    if (ground) ground(x, z, 3.4, 13.8, "#65777a", 0.065);
    pit.box(0, -0.02, 0, 3.7, 0.1, 14.1, C.concrete, "concrete");
    for (const s of [-1, 1]) {
      pit.box(s * 1.68, 0.045, 0, 0.1, 0.06, 13.9, C.iron, "metal");
      pit.box(0, 0.045, s * 6.95, 3.4, 0.06, 0.1, C.iron, "metal");
      // Kerb rails keep the wheels on the deck.
      stripes(deck.at(s * 1.58, 0, 0, QUARTER), 0, 0.2, 0, 13.4, 0.12, 0.1, 26);
      for (let k = -6; k <= 6; k += 2)
        deck.box(s * 1.58, 0.11, k, 0.1, 0.1, 0.16, C.iron, "metal");
    }
    for (let i = 0; i < 3; i++) {
      const dz = (i - 1) * 4.52;
      deck.box(0, 0.07, dz, 3.1, 0.05, 4.48, "#5f6d70", "metal");
      // Raised bars of the chequer plate, and the covers over the load cells.
      for (let k = 0; k < 20; k++)
        for (const s of [-0.85, 0.85])
          deck.box(
            s,
            0.098,
            dz - 2.1 + k * 0.22,
            0.95,
            0.008,
            0.03,
            "#7d8b8e",
            "metal",
            0,
            k % 2 ? 0.5 : -0.5,
          );
      for (const sx of [-1.32, 1.32])
        for (const sz of [-1.95, 1.95]) {
          deck.box(sx, 0.1, dz + sz, 0.3, 0.012, 0.3, "#87959a", "metal");
          for (const a of [-0.11, 0.11])
            deck.cyl(sx + a, 0.11, dz + sz + a, 0.03, 0.012, 0.03, C.black);
        }
    }
    m.inside("Load cells and beams", -1.1, (b) => {
      for (const s of [-1.1, -0.4, 0.4, 1.1])
        b.box(s, -0.12, 0, 0.16, 0.3, 13.4, C.iron, "metal");
      for (const sx of [-1.32, 1.32])
        for (const k of [-6.5, -2.3, 2.3, 6.5]) {
          b.cyl(sx, -0.28, k, 0.2, 0.2, 0.2, C.zinc, "metal");
          b.cyl(sx, -0.4, k, 0.34, 0.05, 0.34, C.iron, "metal");
        }
    });
    post.box(2.25, 1.15, -5.6, 0.12, 2.3, 0.12, C.iron, "metal");
    post.box(2.25, 0.03, -5.6, 0.34, 0.06, 0.34, C.iron, "metal");
    post.box(2.25, 2.35, -5.6, 1.2, 0.46, 0.16, C.black, "metal");
    for (let i = 0; i < 5; i++) {
      // Seven-segment figures: 24 680 kg.
      const seg = ["1101101", "0110011", "1011111", "1111111", "1111110"][i],
        cx = 2.62 - i * 0.185;
      const bars = [
        [0, 0.12, 1],
        [0.055, 0.06, 0],
        [0.055, -0.06, 0],
        [0, -0.12, 1],
        [-0.055, -0.06, 0],
        [-0.055, 0.06, 0],
        [0, 0, 1],
      ];
      bars.forEach(([dx, dy, flat], k) => {
        if (seg[k] === "1")
          post.box(
            cx - dx,
            2.35 + dy,
            -5.685,
            flat ? 0.09 : 0.02,
            flat ? 0.02 : 0.1,
            0.006,
            "#ff5a36",
          );
      });
    }
    for (const [y, tint] of [
      [1.8, C.red],
      [1.6, "#57b06b"],
    ])
      post.cyl(2.25, y, -5.68, 0.13, 0.05, 0.13, tint, "enamel", QUARTER);
    sign(batch.parent, x, 0.24, z - 7.06, 1.9, 0.27, label("Weighbridge"), {
      width: 360,
    });
    m.finish();
  },
};
