import * as T from "three";
import { H } from "../shared/campus.js";
import { Batch } from "./render-kit.js";

const stone = "#d1c7b2",
  clay = "#985f4b",
  frame = "#62737a";
const glass = "#365864",
  bark = "#735d46";
const greens = ["#365f39", "#4b7441", "#67894a", "#547640", "#75934e"];

export function landscape(root, batch, addbox) {
  let seed = 621;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
  const patches = new Map();
  function canopy(x, z) {
    const col = Math.floor((x + 145) / 72);
    const row = Math.floor((z + 100) / 54);
    const key = col + "/" + row;
    if (!patches.has(key)) {
      const detailed = new T.Group(),
        distant = new T.Group();
      detailed.name = "Garden foliage";
      distant.name = "Distant foliage";
      distant.visible = false;
      root.add(detailed, distant);
      patches.set(key, {
        x: col * 72 - 109,
        z: row * 54 - 73,
        detailed,
        distant,
        full: new Batch(detailed),
        low: new Batch(distant),
      });
    }
    return patches.get(key);
  }
  function crown(
    patch,
    x,
    y,
    z,
    w,
    h,
    l,
    tint,
    surface,
    keepDistant,
    rx,
    ry,
    rz,
  ) {
    patch.full.add("crown", x, y, z, w, h, l, tint, surface, rx, ry, rz);
    if (keepDistant)
      patch.low.add(
        "crownLow",
        x,
        y,
        z,
        w * 1.16,
        h * 1.07,
        l * 1.16,
        tint,
        surface,
        rx,
        ry,
        rz,
      );
  }
  function tree(x, z, size, palm) {
    const patch = canopy(x, z);
    const height = (palm ? 6.25 : 4.65) * size;
    batch.beam(
      [x, 0, z],
      [x + 0.23 * size, height, z - 0.2 * size],
      0.33 * size,
      bark,
      "concrete",
    );
    addbox(x, height / 2, z, 0.57 * size, height, 0.57 * size);
    if (palm) {
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const reach = (1.6 + rand() * 0.57) * size,
          tint = greens[i % greens.length];
        for (let j = 0; j < 5; j++) {
          const f = 0.27 + j * 0.16,
            droop = -0.42 + Math.sin(f * Math.PI) * 0.77 - f * 0.5;
          crown(
            patch,
            x + 0.23 * size + dx * f * reach,
            height + droop * size,
            z - 0.2 * size + dz * f * reach,
            0.81 * size,
            0.17 * size,
            (0.49 - j * 0.05) * size,
            tint,
            "foliage",
            j % 2 === 0,
            0,
            -a,
            0.1 - j * 0.105,
          );
        }
      }
      return;
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        r = (0.48 + rand() * 0.76) * size;
      const bx = x + Math.cos(a) * r,
        bz = z + Math.sin(a) * r;
      const y = height + (rand() - 0.48) * 1.08 * size;
      batch.beam(
        [x, height * 0.54, z],
        [bx, y, bz],
        0.105 * size,
        bark,
        "concrete",
        "cylLow",
      );
      crown(
        patch,
        bx,
        y,
        bz,
        2.4 * size,
        1.75 * size,
        2.25 * size,
        greens[i % 5],
        "foliage",
        true,
        0.3,
        a,
        -0.16,
      );
      for (let j = 0; j < 3; j++)
        crown(
          patch,
          bx + (rand() - 0.5) * 1.75 * size,
          y + (0.35 + rand() * 0.95) * size,
          bz + (rand() - 0.5) * 1.75 * size,
          1.48 * size,
          1.07 * size,
          1.3 * size,
          greens[(i + j + 1) % 5],
          "foliage",
          j === 1,
        );
    }
  }
  function bed(x, z, w, l, planting) {
    const patch = canopy(x, z);
    batch.box(x, 0.035, z, w, 0.13, l, "#626a4c", "concrete");
    for (const s of [-1, 1]) {
      batch.box(
        x,
        0.075,
        z + (s * l) / 2,
        w + 0.14,
        0.23,
        0.13,
        stone,
        "concrete",
      );
      batch.box(x + (s * w) / 2, 0.075, z, 0.13, 0.23, l, stone, "concrete");
    }
    for (let i = 0; i < planting; i++) {
      const px = x + (rand() - 0.5) * (w - 0.45),
        pz = z + (rand() - 0.5) * (l - 0.43);
      const scale = 0.25 + rand() * 0.35;
      crown(
        patch,
        px,
        0.18 + scale * 0.39,
        pz,
        scale * 1.3,
        scale,
        scale,
        greens[i % 5],
        "foliage",
        i % 3 !== 1,
      );
      if (i % 7 === 0)
        patch.full.add(
          "crown",
          px + 0.12,
          0.23 + scale * 0.78,
          pz,
          0.12,
          0.098,
          0.12,
          i % 2 ? "#c87888" : "#eab16a",
          "enamel",
        );
    }
  }
  const gardens = [
    [-107, 97.7, 9, 4.3],
    [-80, 98, 4.1, 4.5],
    [-48, 97.8, 14, 4.5],
    [-107, 39.4, 10, 8.4],
    [-74, 40, 9.4, 8.2],
    [-47, 40, 10, 8.3],
    [17, 39, 9.3, 7.1],
    [46, 39.2, 10.6, 7.4],
    [108, 39.4, 10, 7.6],
    [-109, -23.3, 11, 7.2],
    [-108, -75.6, 10.2, 4.3],
    [-41, -76.8, 15.5, 3.9],
    [27, -76.8, 15, 3.9],
    [76, -76.7, 10, 3.9],
    [-105, 47.5, 10.2, 2.6],
    [79, 47.3, 10, 2.45],
    [15, 47.2, 10.4, 2.6],
  ];
  for (const [i, [x, z, w, l]] of gardens.entries()) {
    bed(x, z, w, l, Math.ceil(w * l * 0.64));
    tree(x - w * 0.18, z + 0.16, 0.79 + rand() * 0.26, i % 4 === 0 || l < 4);
    if (w > 9 && i < 10)
      tree(x + w * 0.27, z + 0.21, 0.68 + rand() * 0.19, i % 3 !== 0);
  }

  // Screen the site edge with uneven crowns and leave a separate planted stormwater strip.
  for (let i = 0; i < 28; i++)
    tree(-130 + i * 9.7, -89 - rand() * 7, 0.68 + rand() * 0.62, i % 5 === 0);
  batch.box(-103, 0.026, -15, 18.7, 0.15, 3.2, "#7b7a58", "concrete");
  batch.box(-103, 0.11, -15, 17.9, 0.05, 1.31, "#63847f", "water");
  for (const side of [-1, 1])
    for (let i = 0; i < 32; i++) {
      const x = -111.9 + i * 0.56,
        z = -15 + side * (0.77 + rand() * 0.4);
      batch.add(
        "cone",
        x,
        0.28,
        z,
        0.13,
        0.45 + rand() * 0.28,
        0.13,
        greens[i % 5],
        "foliage",
        0.1,
        0,
        rand() - 0.5,
      );
    }
  for (const { full, low } of patches.values()) {
    full.flush();
    low.flush(false);
  }
  return (player) => {
    for (const { x, z, detailed, distant } of patches.values()) {
      const dx = Math.max(0, Math.abs(x - player.x) - 36);
      const dz = Math.max(0, Math.abs(z - player.z) - 27);
      const range = detailed.visible && !distant.visible ? 25 : 20;
      detailed.visible = Math.hypot(dx, dz) < range;
      distant.visible = !detailed.visible;
    }
  };
}

export function facade(batch, division, count, detailed = true) {
  for (let floor = 0; floor < count; floor++) {
    const y = floor * H;
    batch.box(0, y + 0.99, -13.165, 42.1, 1.59, 0.14, clay, "brick");
    batch.box(0, y + 4.79, -13.18, 44, 0.29, 0.21, stone, "concrete");
    for (let x = -18; x <= 18; x += 6) {
      batch.box(x, y + 3.05, -13.18, 5.53, 2.43, 0.145, glass, "glazing");
      batch.box(x, y + 4.16, -13.43, 5.64, 0.17, 0.7, stone, "concrete");
      if (!detailed) continue;
      batch.box(x, y + 2.01, -13.28, 5.56, 0.115, 0.32, frame, "metal");
      for (let dx = -2.65; dx <= 2.67; dx += 1.066)
        batch.box(
          x + dx,
          y + 3.05,
          -13.274,
          0.085,
          2.42,
          0.067,
          frame,
          "metal",
        );
    }
    for (const side of [-1, 1]) {
      batch.box(side * 22.16, y + 1.08, 0, 0.15, 1.4, 25.68, clay, "brick");
      batch.box(side * 22.22, y + 4.41, 0, 0.48, 0.18, 24.9, stone, "concrete");
      batch.box(side * 21.04, y + 2.46, 13.19, 1.48, 4.41, 0.18, clay, "brick");
      batch.box(
        side * 11.68,
        y + 1.66,
        13.175,
        18.07,
        1.59,
        0.13,
        clay,
        "brick",
      );
      batch.box(
        side * 11.73,
        y + 4.06,
        13.35,
        18.72,
        0.18,
        0.57,
        stone,
        "concrete",
      );
      batch.box(
        side * 11.78,
        y + 2.51,
        13.27,
        18.72,
        0.11,
        0.39,
        frame,
        "metal",
      );
      if (detailed && (division.id + floor) % 4 === 1) {
        const xf = side * 17.75;
        batch.box(xf, y + 1.79, 13.36, 1.26, 0.79, 0.35, frame, "metal");
        for (let n = 0; n < 6; n++)
          batch.box(
            xf - 0.48 + n * 0.19,
            y + 1.8,
            13.546,
            0.065,
            0.61,
            0.066,
            "#aab2a4",
            "metal",
          );
      }
    }
  }
}

export function deliveryTruck(root, variant) {
  const group = new T.Group();
  group.name = "Delivery vehicle";
  root.add(group);
  const b = new Batch(group);
  const cab = ["#477178", "#a59057", "#87968a"][variant];
  const cargo = ["#8b6250", "#aeb2a4", "#597068"][variant];
  b.box(0, 0.63, -0.02, 1.88, 0.37, 5.34, frame, "metal");
  b.box(0, 1.52, -1.65, 2.22, 1.58, 1.98, cab);
  b.box(0, 1.63, -2.57, 2.16, 0.78, 0.24, cab);
  b.box(0, 1.97, -2.652, 1.84, 0.61, 0.045, glass, "glazing");
  b.box(0, 1.98, -2.68, 0.075, 0.6, 0.05, frame, "metal");
  b.box(0, 0.77, -2.76, 2.35, 0.21, 0.27, frame, "metal");
  b.box(0, 1.12, -2.71, 1.37, 0.28, 0.1, "#29353a");
  for (const s of [-1, 1]) {
    b.box(s * 1.12, 2, -1.76, 0.052, 0.57, 0.82, glass, "glazing");
    b.box(s * 1.28, 1.83, -2.34, 0.12, 0.31, 0.18, frame, "metal");
    b.box(s * 0.88, 1.12, -2.77, 0.32, 0.19, 0.07, "#e7d7a2");
    b.box(s * 0.91, 0.9, 2.79, 0.19, 0.16, 0.08, "#c07862");
  }
  b.box(0, 1.98, 1.14, 2.32, 1.98, 3.25, cargo, "metal");
  b.box(0, 2.995, 1.14, 2.36, 0.11, 3.3, "#9a9d91", "metal");
  b.box(0, 1.976, 2.8, 0.12, 1.83, 0.13, frame, "metal");
  for (const s of [-1, 1])
    for (let z = -0.35; z < 2.7; z += 0.22)
      b.box(s * 1.17, 1.98, z, 0.061, 1.85, 0.051, cargo, "metal");
  b.box(0, 0.87, 2.8, 2.21, 0.15, 0.15, "#d5be6e");
  b.flush();
  const wheels = [];
  for (const x of [-1.04, 1.04])
    for (const z of [-1.78, 1.96]) {
      const wheel = new T.Group();
      wheel.position.set(x, 0.45, z);
      group.add(wheel);
      const wb = new Batch(wheel);
      wb.cyl(0, 0, 0, 0.91, 0.34, 0.91, "#222b2b", "enamel", 0, 0, Math.PI / 2);
      wb.cyl(
        Math.sign(x) * 0.187,
        0,
        0,
        0.52,
        0.08,
        0.52,
        "#9ca29a",
        "metal",
        0,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        wb.box(
          Math.sign(x) * 0.231,
          Math.cos(a) * 0.147,
          Math.sin(a) * 0.147,
          0.03,
          0.06,
          0.06,
          frame,
        );
      }
      wb.flush();
      wheels.push(wheel);
    }

  return {
    group,
    // The route and its right of way live in shared/traffic.js.
    place(pose, travelled) {
      group.position.set(pose.x, 0, pose.z);
      group.rotation.y = pose.heading;
      for (const wheel of wheels) wheel.rotation.x = -travelled / 0.45;
    },
  };
}
