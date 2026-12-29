import * as T from "three";
import { Batch } from "./render-kit.js";

export const paint = {
  cream: "#e4e6dc",
  gray: "#c8cfca",
  steel: "#aab8b7",
  charcoal: "#303a3c",
  dark: "#465257",
  mint: "#92b4a4",
  green: "#50756c",
  blue: "#426a7e",
  red: "#a54134",
  yellow: "#d2a44c",
  cotton: "#eeead7",
  canvas: "#d0c298",
  denim: "#38637e",
  lightBlue: "#8eafb6",
};

const halfTurn = Math.PI / 2;
export const revolution = 2 * Math.PI;

class Parts extends Batch {
  frame(w, h, d, y = 0.1, tone = paint.dark) {
    this.box(0, y, 0, w, 0.16, d, tone, "metal");
    for (const x of [-w / 2 + 0.17, w / 2 - 0.17])
      for (const z of [-d / 2 + 0.14, d / 2 - 0.14])
        this.box(x, 0.055, z, 0.25, 0.11, 0.2, paint.charcoal, "metal");
    if (h > 0) this.box(0, y + h / 2, 0, w - 0.08, h, d - 0.08, tone);
  }
  roller(x, y, z, diameter, length, color = paint.steel, surface = "metal") {
    this.cyl(
      x,
      y,
      z,
      diameter,
      length,
      diameter,
      color,
      surface,
      0,
      0,
      halfTurn,
    );
  }
  barrel(x, y, z, diameter, depth, color = paint.steel, surface = "metal") {
    this.cyl(x, y, z, diameter, depth, diameter, color, surface, halfTurn);
  }
  ring(x, y, z, radius, thickness, color, plane = "horizontal", steps = 16) {
    for (let i = 0; i < steps; i++) {
      const point = (j) => {
        const a = (j * revolution) / steps;
        return plane === "horizontal"
          ? [x + radius * Math.cos(a), y, z + radius * Math.sin(a)]
          : [x + radius * Math.cos(a), y + radius * Math.sin(a), z];
      };
      this.beam(point(i), point(i + 1), thickness, color);
    }
  }
  cabinet(x, w, h, d, color = paint.cream, z = 0, mat = "enamel") {
    this.box(x, h / 2 + 0.08, z, w, h, d, color, mat);
    this.box(x, 0.115, z, w + 0.075, 0.13, d + 0.08, paint.dark, "metal");
  }
  cover(x, y, z, w, h, tint = paint.gray) {
    this.box(x, y, z, w, h, 0.045, paint.dark);
    this.box(x, y, z + 0.026, w - 0.025, h - 0.025, 0.018, tint);
    this.box(x + w * 0.37, y, z + 0.051, 0.05, 0.14, 0.028, paint.dark);
    this.box(
      x - w * 0.46,
      y + h * 0.31,
      z + 0.03,
      0.033,
      0.07,
      0.03,
      paint.steel,
      "metal",
    );
    this.box(
      x - w * 0.46,
      y - h * 0.31,
      z + 0.03,
      0.033,
      0.07,
      0.03,
      paint.steel,
      "metal",
    );
  }
  vent(x, y, z, w = 0.38, rows = 5, color = paint.dark) {
    for (let i = 0; i < rows; i++)
      this.box(x, y + i * 0.037, z, w, 0.014, 0.013, color);
  }
  window(x, y, z, w, h, tint = "#49595c") {
    this.box(x, y, z, w + 0.055, h + 0.055, 0.035, paint.dark);
    this.box(x, y, z + 0.022, w, h, 0.017, tint);
    this.box(x, y + 0.32 * h, z + 0.032, w - 0.025, 0.013, 0.011, "#779093");
  }
  bench(w, d, color = paint.cream, h = 0.88) {
    this.box(0, h, 0, w, 0.095, d, color);
    for (const x of [-w / 2 + 0.13, w / 2 - 0.13])
      for (const z of [-d / 2 + 0.12, d / 2 - 0.12])
        this.box(x, h / 2, z, 0.075, h, 0.075, paint.dark, "metal");
    this.beam(
      [-w / 2 + 0.13, 0.27, -d / 2 + 0.12],
      [w / 2 - 0.13, 0.27, -d / 2 + 0.12],
      0.055,
      paint.dark,
    );
  }
  cone(x, y, z, diameter, h, color = paint.cotton) {
    this.add("cone", x, y + h / 2, z, diameter, h, diameter, color, "textile");
    this.cyl(x, y + h, z, diameter * 0.26, 0.07, diameter * 0.26, "#987956");
    this.cyl(
      x,
      y - 0.005,
      z,
      diameter * 1.04,
      0.027,
      diameter * 1.04,
      paint.dark,
    );
  }
  cloth(x, y, z, w, d, color = paint.denim, layers = 1) {
    for (let i = 0; i < layers; i++)
      this.box(
        x + i * 0.009,
        y + i * 0.023,
        z - i * 0.006,
        w,
        0.025,
        d,
        color,
        "textile",
      );
  }
  sliverCan(x, y, z, diameter = 0.57, height = 0.81, color = paint.gray) {
    this.cyl(x, y + height / 2, z, diameter, height, diameter, color);
    this.cyl(
      x,
      y + 0.08,
      z,
      diameter + 0.028,
      0.05,
      diameter + 0.028,
      paint.dark,
    );
    this.cyl(
      x,
      y + height - 0.06,
      z,
      diameter + 0.027,
      0.048,
      diameter + 0.027,
      paint.steel,
      "metal",
    );
    this.cyl(
      x,
      y + height - 0.026,
      z,
      diameter * 0.86,
      0.035,
      diameter * 0.86,
      paint.dark,
    );
    this.ring(
      x,
      y + height - 0.012,
      z,
      diameter * 0.28,
      0.058,
      paint.cotton,
      "horizontal",
      10,
    );
  }
  pipe(points, size = 0.09, color = paint.steel) {
    for (const [i, end] of points.slice(1).entries()) {
      this.beam(points[i], end, size, color);
      if (i < points.length - 2)
        this.add("sphere", ...end, size, size, size, color, "metal");
    }
  }
  fasteners(x, y, z, radius, n = 8) {
    for (let i = 0; i < n; i++) {
      const theta = (i * revolution) / n;
      this.barrel(
        x + radius * Math.cos(theta),
        y + radius * Math.sin(theta),
        z,
        0.037,
        0.035,
      );
    }
  }
}

export function makeParts(group, spec, floor) {
  const parts = new Parts(group);
  parts.spec = spec;
  parts.floor = floor;
  parts.motion = [];
  const rotors = [];
  parts.envelope = (width, height, depth, options = {}) => {
    parts.bounds = { width, height, depth, x: 0, z: 0, ...options };
  };
  parts.moving = (x, y, z, update, build) => {
    const sub = new T.Group();
    sub.position.set(x, y, z);
    group.add(sub);
    const batch = new Parts(sub);
    build(batch);
    batch.flush();
    rotors.push(sub);
    parts.motion.push((cycle, state) =>
      update(sub, cycle * revolution, cycle, state),
    );
    return sub;
  };
  // Many spindles turn independently. Paint all rotating parts of one finish
  // in a single instance batch, retaining their individual axes and pivots.
  parts.finish = () => {
    parts.flush();
    const batches = new Map(),
      transform = new T.Matrix4(),
      tint = new T.Color();
    for (const pivot of rotors) {
      for (const mesh of [...pivot.children]) {
        const key = mesh.geometry.uuid + mesh.material.uuid;
        if (!batches.has(key))
          batches.set(key, {
            geometry: mesh.geometry,
            mat: mesh.material,
            items: [],
          });
        for (let n = 0; n < mesh.count; n++) {
          mesh.getMatrixAt(n, transform);
          mesh.getColorAt(n, tint);
          batches.get(key).items.push({
            pivot,
            local: transform.clone(),
            color: tint.clone(),
          });
        }
        mesh.removeFromParent();
        mesh.dispose();
      }
      pivot.removeFromParent();
    }
    for (const batch of batches.values()) {
      batch.mesh = new T.InstancedMesh(
        batch.geometry,
        batch.mat,
        batch.items.length,
      );
      batch.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.mesh.receiveShadow = true;
      // The parent LOD gates the whole station. A translating head can move
      // beyond its start bounding sphere within the machine envelope.
      batch.mesh.frustumCulled = false;
      batch.items.forEach((item, n) => batch.mesh.setColorAt(n, item.color));
      group.add(batch.mesh);
    }
    const update = (cycle, state) => {
      for (const fn of parts.motion) fn(cycle, state);
      for (const pivot of rotors) pivot.updateMatrix();
      for (const { mesh, items } of batches.values()) {
        items.forEach(({ pivot, local }, n) =>
          mesh.setMatrixAt(n, transform.multiplyMatrices(pivot.matrix, local)),
        );
        mesh.instanceMatrix.needsUpdate = true;
        mesh.boundingSphere = null;
      }
    };
    return update;
  };
  return parts;
}

export function bale(parts, x, y, z, w, h, d, open = false) {
  const { canvas, cotton, dark } = paint;
  parts.add(
    "bale",
    x,
    y + h / 2,
    z,
    w,
    h,
    d,
    open ? "#f3edd8" : canvas,
    open ? "raw-fibre" : "textile",
  );
  if (open)
    for (let i = 0; i < 13; i++) {
      const across = Math.sin(i * 2.399 + x),
        along = Math.cos(i * 3.27 + z);
      parts.add(
        "crown",
        x + across * w * 0.37,
        y + h * (0.981 + 0.015 * (i % 3)),
        z + along * d * 0.38,
        w * (0.22 + 0.035 * (i % 4)),
        h * 0.073,
        d * 0.27,
        i % 3 ? "#e6e1ce" : "#f3ecda",
        "raw-fibre",
        0.065 * along,
        across * 0.8,
        0.05 * across,
      );
    }
  if (!open) {
    for (const shift of [-0.33, 0, 0.33]) {
      parts.box(
        x + w * shift,
        y + h / 2,
        z,
        0.024,
        h,
        d + 0.025,
        dark,
        "textile",
      );
    }
    parts.box(
      x,
      y + h * 0.67,
      z + d * 0.517,
      w * 0.19,
      h * 0.19,
      0.009,
      cotton,
    );
  }
}
