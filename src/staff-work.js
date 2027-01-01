import { DoubleSide, Group, Mesh, PlaneGeometry, Vector3 } from "three";
import { Batch, disposeGroup, paint, solid } from "./render-kit.js";

// The stations share a work cycle with the skeleton. All hand and prop
// coordinates are in metres relative to the worker's feet, facing local -Z.
const stockTasks = {
  bale: ["lot", "Check bale ticket", "Scan lot number", "File receipt"],
  sliver: ["sliver", "Collect sliver sample", "Examine strand", "Label sample"],
  cone: ["cone", "Pick up package", "Inspect winding", "Release package"],
  shade: [
    "shade",
    "Collect swatch",
    "Compare shade pair",
    "Stack checked swatch",
  ],
  cutting: [
    "cut",
    "Align cut panel",
    "Check edge against rule",
    "Return cut panel",
  ],
  bundle: [
    "bundle",
    "Pick bundle ticket",
    "Check panel order",
    "Stack numbered work",
  ],
  carton: ["carton", "Read carton label", "Scan shipment", "Record dispatch"],
  sample: ["sample", "Collect specimen", "Examine specimen", "File sample"],
  reading: ["record", "Read instrument", "Enter reading", "Check record"],
};
export function floorDuty(f) {
  if (f.template === 1 || f.template === 7) return "bale";
  if ([2, 3, 4, 8].includes(f.template)) return "sliver";
  if (f.template <= 17) return "cone";
  if (f.template <= 27 || f.group === 8) return "shade";
  if (f.group === 6) return "cutting";
  if (f.group === 7 || f.template <= 49) return "bundle";
  if (f.template <= 55 || f.template === 64) return "carton";
  return f.group === 10 ? "sample" : "reading";
}
const noteDuty = [
  "record",
  "Read station display",
  "Log operating condition",
  "Compare with shift record",
];
const routines = {
  sewing: ["seam", "Align panels", "Guide seam", "Set finished piece aside"],
  desk: ["desk", "Review shift sheet", "Enter job record", "File paperwork"],
  reader: noteDuty,
};
export const SEWING_CYCLE_SECONDS = 8.4;
export const SEWING_FEED_START = 0.27;
export const SEWING_FEED_END = 0.69;
export function crewAppearance(f, job, index) {
  // A consistent mixed roster across lines, labs and offices. The cutting
  // coordinator and several line supervisors use the same model as operators.
  const n = (f.template * 11 + index * 7 + (job === "desk" ? 5 : 0)) % 13;
  const variant = n < (f.group === 7 ? 8 : 5) ? 2 : n % 2;
  const cover =
    job === "desk"
      ? "none"
      : f.template >= 61 && f.template !== 63
        ? "hardhat"
        : f.group <= 4 || f.group === 7 || f.group === 8
          ? "cloth"
          : "none";
  return { variant, cover };
}
export function floorUniform(floor, index) {
  return (floor.id + index * 7) % 6;
}
const tint = ["#334d69", "#91493f", "#466b65", "#b29b77", "#51678a"];
function cloth(b, x, y, z, w, d, color) {
  b.add("rounded", x, y, z, w, 0.019, d, color, "textile");
  b.box(
    x + w * 0.28,
    y + 0.011,
    z,
    w * 0.1,
    0.005,
    d * 0.86,
    "#a7b4ad",
    "textile",
  );
}
export function workBench(parent, x, z, yaw, task, index = 0) {
  const root = new Group();
  root.name = "Work in progress";
  root.position.set(x, 0, z);
  root.rotation.y = yaw;
  parent.add(root);
  const info = stockTasks[task] || routines[task],
    key = info[0],
    seated = key === "seam" || key === "desk",
    held = task === "reader";
  const top =
    key === "seam" ? 0.845 : key === "desk" ? 0.826 : held ? 1.025 : 0.915;
  const b = new Batch(root),
    color = tint[index % tint.length];
  if (!seated && !held) {
    b.box(0, top - 0.045, -0.4, 0.79, 0.058, 0.37, "#c8c9b9");
    for (const sx of [-0.34, 0.34])
      for (const sz of [-0.54, -0.25]) {
        b.box(
          sx,
          (top - 0.085) / 2,
          sz,
          0.028,
          top - 0.085,
          0.03,
          "#728680",
          "metal",
        );
        b.cyl(
          sx,
          0.044,
          sz,
          0.077,
          0.031,
          0.077,
          "#3f4743",
          "enamel",
          0,
          0,
          Math.PI / 2,
        );
      }
    b.box(0, 0.3, -0.4, 0.71, 0.028, 0.32, "#8d9f97", "metal");
    for (const side of [-0.27, 0.25])
      b.box(side, top - 0.005, -0.41, 0.18, 0.013, 0.2, "#777d72", "metal");
  }
  if (key === "seam") {
    for (let k = 0; k < 3; k++)
      cloth(b, 0.29, top + k * 0.019, -0.6, 0.23, 0.33, color);
  } else if (key === "desk") {
    for (let k = 0; k < 4; k++)
      b.box(
        0.24,
        top + k * 0.004,
        -0.34,
        0.15,
        0.003,
        0.19,
        "#e2dfc9",
        "textile",
      );
  } else if (held) {
    b.box(0, top, -0.29, 0.28, 0.025, 0.23, "#8a7359");
    b.box(0, top + 0.017, -0.29, 0.24, 0.004, 0.19, "#e1dfca", "textile");
    for (let j = 0; j < 5; j++)
      b.box(
        -0.02,
        top + 0.021,
        -0.37 + j * 0.029,
        0.15,
        0.002,
        0.003,
        "#789194",
      );
  } else if (key === "lot" || key === "sliver") {
    for (let k = 0; k < 6; k++)
      b.add(
        "sphere",
        -0.24 + 0.04 * (k % 3),
        top + 0.034 + 0.027 * (k % 2),
        -0.39 - 0.034 * Math.floor(k / 3),
        0.09,
        0.07,
        0.1,
        "#dfd8bb",
        "raw-fibre",
      );
    b.box(0.25, top + 0.01, -0.42, 0.14, 0.02, 0.18, "#dedbc6", "textile");
  } else if (key === "cut" || key === "bundle" || key === "shade") {
    for (let k = 0; k < 3; k++)
      cloth(b, -0.25, top + 0.016 + k * 0.016, -0.41, 0.22, 0.22, color);
    if (key === "cut")
      b.box(0, top + 0.007, -0.53, 0.34, 0.006, 0.027, "#a5b1ab", "metal");
  } else if (key === "cone") {
    b.add("cone", -0.25, top + 0.072, -0.43, 0.1, 0.14, 0.1, "#cebb90", "yarn");
  } else if (key === "carton") {
    b.box(-0.22, top + 0.09, -0.43, 0.21, 0.18, 0.18, "#ae9369", "textile");
    b.box(-0.22, top + 0.183, -0.43, 0.058, 0.002, 0.18, "#c2ae8f");
  }
  b.flush(false);
  const piece = new Group();
  root.add(piece);
  const parts = new Batch(piece);
  let drape = null;
  if (key === "seam") {
    const geometry = new PlaneGeometry(0.36, 0.44, 12, 14).rotateX(
      -Math.PI / 2,
    );
    const material = paint("textile").clone();
    material.color.set(color);
    material.side = DoubleSide;
    drape = new Mesh(geometry, material);
    drape.userData.ownMaterial = true;
    piece.add(drape);
  } else if (["bundle", "shade", "cut"].includes(key))
    cloth(parts, 0, 0.009, 0, 0.19, 0.135, color);
  else if (key === "cone") {
    parts.add("cone", 0, 0.063, 0, 0.09, 0.126, 0.09, color, "yarn");
    parts.cyl(0, 0.13, 0, 0.03, 0.015, 0.03, "#bba37e");
  } else if (key === "sliver" || key === "sample")
    parts.add("sphere", 0, 0.019, 0, 0.11, 0.054, 0.08, "#dfd8bb", "raw-fibre");
  else {
    parts.box(0, 0.003, 0, 0.135, 0.006, 0.104, "#e7e4ce", "textile");
    for (let k = 0; k < 8; k++)
      parts.box(
        -0.048 + k * 0.009,
        0.007,
        -0.009,
        0.003 + (k % 2) * 0.003,
        0.002,
        0.043,
        "#48514e",
      );
  }
  parts.flush(false);
  const tool =
    key === "lot" || key === "carton"
      ? solid(root, "rounded", 0, 0, 0, 0.038, 0.044, 0.091, "#405454")
      : ["desk", "record"].includes(key)
        ? solid(root, "cyl", 0, 0, 0, 0.009, 0.115, 0.009, "#355459")
        : null;
  const left = new Vector3(),
    right = new Vector3(),
    state = { left, right, label: info[1], index: 0 };
  const period =
    key === "seam" ? SEWING_CYCLE_SECONDS : key === "desk" ? 10 : 8.4;
  function update(time, idle = false) {
    const phase = (time % period) / period;
    const stage = phase < 0.3 ? 0 : phase < 0.72 ? 1 : 2;
    const u =
      stage === 0
        ? phase / 0.3
        : stage === 1
          ? (phase - 0.3) / 0.42
          : (phase - 0.72) / 0.28;
    const ease = u * u * (3 - 2 * u),
      lift = Math.sin(Math.PI * u);
    const workZ =
      key === "seam" ? -0.57 : held ? -0.29 : key === "desk" ? -0.37 : -0.385;
    const stroke = stage === 1 ? Math.sin(u * Math.PI * 6) : 0;
    let px =
      stage === 0
        ? -0.2 + 0.15 * ease
        : stage === 1
          ? -0.05 + 0.05 * ease
          : 0.2 * ease;
    let py = top + (stage === 1 ? 0 : 0.042 * lift),
      pz = workZ;
    if (key === "seam") {
      // Observed pick, align, feed, release and return. Both hands stay clear
      // of the needle while the work moves toward the back of the table.
      const stops = [0, 0.16, SEWING_FEED_START, SEWING_FEED_END, 0.84, 1];
      const path = [
        [-0.28, -0.38],
        [-0.08, -0.51],
        [-0.08, -0.56],
        [-0.08, -0.72],
        [0.25, -0.42],
        [-0.28, -0.38],
      ];
      let segment = 0;
      while (segment < 4 && phase >= stops[segment + 1]) segment++;
      const progress =
        (phase - stops[segment]) / (stops[segment + 1] - stops[segment]);
      const blend =
        segment === 2 ? progress : progress * progress * (3 - 2 * progress);
      px = path[segment][0] + (path[segment + 1][0] - path[segment][0]) * blend;
      pz = path[segment][1] + (path[segment + 1][1] - path[segment][1]) * blend;
      py =
        top +
        0.005 +
        ([0, 3, 4].includes(segment)
          ? 0.045 * Math.sin(Math.PI * progress)
          : 0);
      piece.visible = segment !== 4;
      state.feeding = segment === 2;
      state.sewingLabel = [
        "Pick cut panels",
        "Align seam edges",
        "Guide seam",
        "Release sewn panel",
        "Reach for next panel",
      ][segment];
    }
    if (held) {
      px = -0.065;
      py = top + 0.023;
      pz = workZ;
    }
    piece.position.set(px, py, pz);
    if (drape) {
      const vertices = drape.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i),
          z = vertices.getZ(i),
          overhang = Math.max(0, pz + z + 0.44);
        vertices.setY(i, 0.004 * Math.sin(x * 31 + z * 19) - 0.7 * overhang);
      }
      vertices.needsUpdate = true;
      drape.geometry.computeVertexNormals();
    }
    piece.rotation.y =
      (key === "shade" || key === "cone") && stage === 1
        ? 0.36 * Math.sin(Math.PI * u)
        : 0;
    left.set(px - 0.074, py + 0.026, pz + 0.035);
    right.set(
      px + 0.081 + (held ? 0.036 * stroke : 0),
      py + 0.035 + (stage === 1 ? 0.021 * stroke : 0.025),
      pz + 0.043,
    );
    if (key === "seam") {
      left.z = Math.max(-0.53, pz + 0.14);
      right.z = Math.max(-0.5, pz + 0.17);
    }
    if (tool) {
      if (key === "lot" || key === "carton") {
        right.x = stage === 1 ? px + 0.05 : 0.16;
        right.y = top + 0.13 + 0.04 * (1 - lift);
        tool.rotation.x = -0.84;
        tool.position.copy(right);
        tool.position.z -= 0.033;
      } else {
        tool.rotation.z = -0.48;
        tool.rotation.x = -0.5;
        tool.position.copy(right);
        tool.position.y += 0.027;
      }
    }
    if (idle && key === "seam") {
      left.set(-0.12, 0.87, -0.35);
      right.set(0.11, 0.86, -0.34);
    }
    state.label =
      key === "seam"
        ? idle
          ? "Waiting at machine"
          : state.sewingLabel
        : info[stage + 1];
    state.index = stage;
    state.phase = phase;
    return state;
  }
  return {
    root,
    update,
    dispose() {
      drape?.geometry.dispose();
      disposeGroup(root);
      root.removeFromParent();
    },
  };
}
