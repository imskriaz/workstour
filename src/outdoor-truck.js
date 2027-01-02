// The covered delivery van of the works roads: a cab-over truck with a
// corrugated box body, as Bangladeshi garment factories ship with. It fills
// the envelope of shared/traffic.js; the sizes are design dimensions in
// metres in a light Tata truck's proportions. Its nose points to -z.
import * as T from "three";
import { Batch } from "./render-kit.js";
import { machine } from "./outdoor-kit.js";

const PAINT = Object.freeze([
  { cab: "#d8dcd6", body: "#4f7a86", stripe: "#c9a13b" },
  { cab: "#c79a3a", body: "#b9bdb0", stripe: "#8d3a2e" },
  { cab: "#7d98a0", body: "#597068", stripe: "#d9cf9f" },
]);
const C = Object.freeze({
  frame: "#2b3336",
  rubber: "#191c1d",
  trim: "#3c4649",
  glass: "#22343d",
  steel: "#a9b1b0",
  lamp: "#f3efd8",
  tail: "#b5352b",
  amber: "#dd8a2c",
  timber: "#7a5c3e",
});
const QUARTER = Math.PI / 2;
const WHEEL = Object.freeze({ radius: 0.45, x: 1.0, front: -1.95, rear: 1.72 });

export function deliveryTruck(root, variant = 0, { sample } = {}) {
  const group = new T.Group();
  group.name = "Delivery vehicle";
  root.add(group);
  const base = new Batch(group),
    m = machine(base, { sample }),
    { cab: paint, body: coat, stripe } = PAINT[variant];

  const chassis = m.part("Chassis", -0.4);
  for (const s of [-1, 1]) {
    chassis.box(s * 0.42, 0.74, 0.05, 0.07, 0.2, 5.5, C.frame);
    // Leaf springs, fuel tank, battery box and the guard between the wheels.
    for (const z of [WHEEL.front, WHEEL.rear])
      for (let i = 0; i < 4; i++)
        chassis.box(
          s * 0.62,
          0.52 + i * 0.022,
          z,
          0.08,
          0.018,
          1.15 - i * 0.2,
          C.trim,
        );
    chassis.box(s * 1.08, 0.62, -0.1, 0.05, 0.07, 1.9, C.steel);
    chassis.box(s * 1.08, 0.8, -0.1, 0.05, 0.07, 1.9, C.steel);
    chassis.box(s * 1.0, 0.42, WHEEL.rear + 0.62, 0.42, 0.46, 0.015, C.rubber);
  }
  for (const z of [-2.3, -1.1, 0.1, 1.2, 2.5])
    chassis.box(0, 0.74, z, 0.84, 0.14, 0.08, C.frame);
  for (const z of [WHEEL.front, WHEEL.rear])
    chassis.cyl(
      0,
      WHEEL.radius,
      z,
      0.13,
      1.7,
      0.13,
      C.trim,
      "metal",
      0,
      0,
      QUARTER,
    );
  chassis.add("sphere", 0, WHEEL.radius, WHEEL.rear, 0.4, 0.36, 0.4, C.trim);
  chassis.beam([0, 0.56, -1.4], [0, WHEEL.radius, WHEEL.rear], 0.09, C.steel);
  chassis.cyl(-0.82, 0.68, -0.35, 0.46, 0.95, 0.46, C.steel, "metal", QUARTER);
  chassis.box(0.8, 0.68, -0.5, 0.36, 0.36, 0.5, C.frame);
  chassis.beam([0.3, 0.5, -1.2], [0.62, 0.44, 1.1], 0.09, C.steel);
  chassis.box(0, 0.62, 2.86, 2.1, 0.13, 0.07, C.amber);
  for (const s of [-1, 1]) {
    chassis.box(s * 0.86, 0.82, 2.87, 0.36, 0.13, 0.05, C.tail);
    chassis.box(s * 0.64, 0.82, 2.875, 0.1, 0.13, 0.05, C.amber);
  }
  chassis.box(0, 0.82, 2.87, 0.5, 0.15, 0.03, C.lamp);

  // The cab: a lower body, pillars and glass raked back, and a domed roof.
  const cab = m.part("Cab", [0, 0, -1.5], { cover: true }),
    nose = -2.83,
    back = -1.18,
    half = 1.06;
  cab.add(
    "rounded",
    0,
    1.17,
    (nose + back) / 2,
    half * 2,
    0.92,
    back - nose,
    paint,
  );
  cab.add(
    "rounded",
    0,
    2.34,
    (nose + back) / 2 + 0.16,
    half * 1.88,
    0.2,
    back - nose - 0.3,
    paint,
  );
  cab.box(0, 1.95, back - 0.04, half * 1.9, 0.85, 0.06, paint);
  const lean = 0.2,
    sill = 1.6,
    head = 2.28;
  const slant = Math.atan2(lean, head - sill);
  cab.box(
    0,
    (sill + head) / 2,
    nose + 0.05 + lean / 2,
    half * 1.78,
    Math.hypot(lean, head - sill),
    0.03,
    C.glass,
    "glazing",
    slant,
  );
  for (const s of [-1, 1]) {
    cab.beam(
      [s * half * 0.93, sill - 0.02, nose + 0.05],
      [s * half * 0.9, head, nose + 0.05 + lean],
      0.09,
      paint,
      "enamel",
      "box",
    );
    cab.box(
      s * half * 0.94,
      (sill + head) / 2,
      back - 0.15,
      0.06,
      head - sill + 0.06,
      0.28,
      paint,
    );
    cab.box(
      s * (half * 0.94),
      (sill + head) / 2,
      (nose + back) / 2 + 0.02,
      0.025,
      head - sill - 0.04,
      0.96,
      C.glass,
      "glazing",
    );
    // Door seams, handle, step and the black arch over the wheel.
    for (const z of [-2.56, back - 0.24])
      cab.box(s * (half + 0.003), 1.28, z, 0.012, 0.66, 0.014, C.trim);
    cab.box(s * (half + 0.02), 1.42, back - 0.38, 0.03, 0.045, 0.16, C.trim);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      cab.box(
        s * (half - 0.02),
        WHEEL.radius + 0.06 + Math.sin(a) * 0.57,
        WHEEL.front + Math.cos(a) * 0.57,
        0.14,
        0.06,
        0.25,
        C.trim,
        "enamel",
        a - QUARTER,
      );
    }
    cab.cyl(
      s * (half - 0.05),
      WHEEL.radius + 0.1,
      WHEEL.front,
      1.06,
      0.1,
      1.06,
      C.rubber,
      "enamel",
      0,
      0,
      QUARTER,
    );
    cab.box(s * 0.98, 0.56, -2.66, 0.2, 0.05, 0.3, C.trim);
    // Mirrors stand out on two arms.
    for (const y of [1.72, 2.12])
      cab.beam(
        [s * half * 0.95, y, nose + 0.2],
        [s * 1.27, y, nose + 0.1],
        0.03,
        C.trim,
      );
    cab.add("rounded", s * 1.29, 1.92, nose + 0.1, 0.16, 0.42, 0.08, C.trim);
    cab.box(
      s * 1.29,
      1.92,
      nose + 0.145,
      0.13,
      0.37,
      0.008,
      "#a9c0c6",
      "glazing",
    );
    // Headlamp, indicator and fog lamp.
    cab.add("rounded", s * 0.8, 1.02, nose - 0.005, 0.36, 0.2, 0.06, C.trim);
    cab.cyl(
      s * 0.84,
      1.02,
      nose - 0.035,
      0.17,
      0.03,
      0.17,
      C.lamp,
      "enamel",
      QUARTER,
    );
    cab.cyl(
      s * 0.69,
      1.02,
      nose - 0.035,
      0.11,
      0.03,
      0.11,
      C.amber,
      "enamel",
      QUARTER,
    );
    // A wiper on each half of the screen.
    cab.beam(
      [s * 0.12, sill + 0.02, nose + 0.03],
      [s * 0.66, sill + 0.24, nose + 0.1],
      0.022,
      C.rubber,
      "enamel",
      "box",
    );
  }
  cab.box(0, 1.02, nose - 0.005, 1.18, 0.3, 0.03, C.trim);
  for (let i = 0; i < 5; i++)
    cab.box(0, 0.91 + i * 0.056, nose - 0.025, 1.12, 0.018, 0.02, C.steel);
  cab.box(0, 1.34, nose - 0.005, 0.34, 0.09, 0.02, C.steel);
  cab.add("rounded", 0, 0.66, nose - 0.01, 2.14, 0.3, 0.2, C.trim);
  cab.box(0, 0.66, nose - 0.115, 0.52, 0.13, 0.012, "#e9ead9");
  cab.box(0, 1.46, nose - 0.002, half * 1.98, 0.05, 0.02, stripe);
  cab.box(0, 2.47, -2.1, 1.1, 0.07, 0.2, C.amber);

  const load = m.part("Cargo body", [0, 1.1, 0], { cover: true }),
    z0 = -1.02,
    z1 = 2.84,
    long = z1 - z0,
    mid = (z0 + z1) / 2,
    low = 0.94,
    high = 3.0;
  for (const s of [-1, 1]) {
    load.box(s * 0.42, 0.89, mid, 0.09, 0.1, long, C.timber);
    load.box(s * 1.1, (low + high) / 2, mid, 0.04, high - low, long, coat);
    for (let z = z0 + 0.12; z < z1; z += 0.155)
      load.box(
        s * 1.125,
        (low + high) / 2,
        z,
        0.03,
        high - low - 0.2,
        0.08,
        coat,
      );
    for (const y of [low + 0.04, high - 0.04])
      load.box(s * 1.125, y, mid, 0.06, 0.09, long + 0.02, C.steel);
    for (const z of [z0, z1])
      load.box(s * 1.11, (low + high) / 2, z, 0.08, high - low, 0.08, C.steel);
    load.box(s * 1.145, 1.32, mid, 0.012, 0.13, long - 0.2, stripe);
    for (let i = 0; i < 4; i++)
      load.box(
        s * 1.15,
        low + 0.04,
        z0 + 0.35 + i * 1.05,
        0.02,
        0.05,
        0.12,
        C.amber,
      );
  }
  load.box(0, (low + high) / 2, z0, 2.2, high - low, 0.04, coat);
  load.box(0, low, mid, 2.2, 0.06, long, C.timber);
  load.box(0, high, mid, 2.28, 0.05, long + 0.04, "#c6cbc4");
  for (let z = z0 + 0.3; z < z1; z += 0.6)
    load.box(0, high + 0.03, z, 2.2, 0.03, 0.06, "#aeb4ad");
  // Two rear leaves, each with hinges, a lock rod and its handle.
  const doors = m.part("Rear doors", [0, 0.6, 1.3]);
  for (const s of [-1, 1]) {
    doors.box(
      s * 0.53,
      (low + high) / 2,
      z1,
      1.04,
      high - low - 0.14,
      0.045,
      coat,
    );
    for (const y of [1.25, 1.97, 2.69])
      doors.box(s * 1.02, y, z1 + 0.03, 0.14, 0.07, 0.04, C.steel);
    doors.beam(
      [s * 0.18, low + 0.05, z1 + 0.05],
      [s * 0.18, high - 0.06, z1 + 0.05],
      0.035,
      C.steel,
    );
    for (const y of [1.1, 1.97, 2.84])
      doors.box(s * 0.18, y, z1 + 0.045, 0.12, 0.05, 0.04, C.steel);
    doors.box(s * 0.3, 1.62, z1 + 0.07, 0.26, 0.04, 0.025, C.steel);
  }
  m.inside("Cartons", [0, 2.6, 0], (b) => {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) {
          b.box(
            -0.68 + k * 0.68,
            1.25 + j * 0.5,
            z0 + 0.4 + i * 0.62,
            0.64,
            0.46,
            0.58,
            (i + j + k) % 2 ? "#b48d5f" : "#bd986b",
            "concrete",
          );
          b.box(
            -0.68 + k * 0.68,
            1.25 + j * 0.5,
            z0 + 0.4 + i * 0.62,
            0.08,
            0.465,
            0.585,
            "#cbb07f",
          );
        }
  });
  m.inside("Seats and wheel", [0, 1.2, -1.5], (b) => {
    for (const s of [-0.5, 0.5]) {
      b.add("rounded", s, 1.42, -1.75, 0.55, 0.16, 0.5, C.trim);
      b.add("rounded", s, 1.8, -1.45, 0.55, 0.66, 0.14, C.trim);
    }
    b.add("ring", 0.5, 1.72, -2.3, 0.42, 0.42, 0.5, C.rubber, "enamel", -0.6);
    b.beam([0.5, 1.7, -2.3], [0.5, 1.3, -2.56], 0.05, C.rubber);
  });
  m.finish();
  base.flush();

  const wheels = [];
  for (const side of [-1, 1])
    for (const z of [WHEEL.front, WHEEL.rear]) {
      const wheel = new T.Group(),
        b = new Batch(wheel),
        dual = z === WHEEL.rear,
        d = WHEEL.radius * 2;
      wheel.name = dual ? "Rear wheels" : "Front wheel";
      wheel.position.set(side * (dual ? 0.95 : WHEEL.x), WHEEL.radius, z);
      for (const out of dual ? [-0.15, 0.13] : [0]) {
        b.cyl(side * out, 0, 0, d, 0.17, d, C.rubber, "enamel", 0, 0, QUARTER);
        b.cyl(
          side * out,
          0,
          0,
          d * 0.93,
          0.235,
          d * 0.93,
          C.rubber,
          "enamel",
          0,
          0,
          QUARTER,
        );
        // Tread blocks show that the wheel turns.
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          b.box(
            side * out,
            Math.cos(a) * (d / 2),
            Math.sin(a) * (d / 2),
            0.2,
            0.018,
            0.06,
            "#0f1112",
            "enamel",
            a,
          );
        }
      }
      const face = side * ((dual ? 0.13 : 0) + 0.122);
      b.cyl(
        face,
        0,
        0,
        d * 0.58,
        0.02,
        d * 0.58,
        "#d0d4d0",
        "enamel",
        0,
        0,
        QUARTER,
      );
      b.cyl(
        face + side * 0.012,
        0,
        0,
        d * 0.44,
        0.012,
        d * 0.44,
        "#8f9896",
        "enamel",
        0,
        0,
        QUARTER,
      );
      b.cyl(
        face + side * 0.035,
        0,
        0,
        0.17,
        0.08,
        0.17,
        C.trim,
        "enamel",
        0,
        0,
        QUARTER,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.cyl(
          face + side * 0.02,
          Math.cos(a) * 0.125,
          Math.sin(a) * 0.125,
          0.03,
          0.03,
          0.03,
          C.trim,
          "enamel",
          0,
          0,
          QUARTER,
        );
        b.cyl(
          face + side * 0.012,
          Math.cos(a + 0.39) * 0.2,
          Math.sin(a + 0.39) * 0.2,
          0.06,
          0.016,
          0.06,
          C.rubber,
          "enamel",
          0,
          0,
          QUARTER,
        );
      }
      b.flush();
      if (sample) {
        const mount = new T.Group();
        mount.name = wheel.name;
        mount.userData.explodeDir = [side * 0.9, 0, 0];
        wheel.userData.spin = "x";
        group.add(mount);
        mount.add(wheel);
      } else group.add(wheel);
      wheels.push(wheel);
    }

  return {
    group,
    // The route and its right of way live in shared/traffic.js.
    place(pose, travelled) {
      group.position.set(pose.x, 0, pose.z);
      group.rotation.y = pose.heading;
      for (const wheel of wheels) wheel.rotation.x = -travelled / WHEEL.radius;
    },
  };
}
