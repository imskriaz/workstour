import { BoxGeometry, Group, Mesh, MeshPhysicalMaterial } from "three";
import { aabb } from "../shared/traversal.js";
import { floorRoom, handlingBay } from "../shared/workspaces.js";
import { Batch, label, sign } from "./render-kit.js";

export function fitWorkspaces(group, f, boxes, targets, onSound) {
  const room = floorRoom(f.template),
    bay = handlingBay(f),
    carts = [];
  if (room) {
    const g = new Group();
    g.position.set(room.x, 0, room.z);
    group.add(g);
    const b = new Batch(g),
      w = room.width / 2,
      d = room.depth / 2,
      wall = "#c4ccc0",
      frame = "#566761";
    const fixed = (
      x,
      y,
      z,
      width,
      height,
      depth,
      color,
      material = "enamel",
    ) => {
      b.box(x, y, z, width, height, depth, color, material);
      boxes.push(aabb(room.x + x, y, room.z + z, width, height, depth));
    };
    // Entry is in the front-left corner; the wide observation window faces the line.
    fixed(0, 1.47, -d, room.width, 2.94, 0.12, wall);
    fixed(w, 1.47, 0, 0.12, 2.94, room.depth, wall);
    fixed(-w, 1.47, 0, 0.12, 2.94, room.depth, wall);
    const windowWidth = room.width - room.doorWidth;
    const windowX = room.doorWidth / 2;
    fixed(windowX, 0.51, d, windowWidth, 1.02, 0.12, wall);
    fixed(windowX, 2.64, d, windowWidth, 0.6, 0.12, wall);
    boxes.push(
      aabb(room.x + windowX, 1.69, room.z + d, windowWidth, 1.36, 0.08),
    );
    const window = new Mesh(
      new BoxGeometry(windowWidth, 1.36, 0.035),
      new MeshPhysicalMaterial({
        color: "#bfd1ce",
        transparent: true,
        opacity: 0.16,
        roughness: 0.16,
        metalness: 0.05,
        depthWrite: false,
      }),
    );
    window.position.set(windowX, 1.69, d);
    window.userData.owned = true;
    g.add(window);
    for (const x of [-0.97, 0.75, w - 0.08])
      b.box(x, 1.68, d, 0.052, 1.35, 0.069, frame, "metal");
    b.box(windowX, 1.02, d, windowWidth, 0.056, 0.16, frame, "metal");
    b.box(0, 2.96, 0, room.width, 0.075, room.depth, wall);
    b.box(-1.77, 2.42, d, 1.55, 0.5, 0.11, frame);
    const plate = sign(
      g,
      -1.77,
      2.42,
      d + 0.064,
      1.54,
      0.49,
      label(room.name),
      { width: 430 },
    );
    plate.userData.use = () => ({ framing: plate });
    plate.userData.prompt = `${room.name}: ${room.role}`;
    targets.push(plate);
    fixed(0.28, 0.76, -0.3, 1.65, 0.09, 0.78, "#b09a74", "textile");
    for (const x of [-0.44, 1.0])
      for (const z of [-0.56, -0.04])
        b.box(x, 0.36, z, 0.055, 0.72, 0.055, frame, "metal");
    b.box(0.68, 1.03, -0.48, 0.5, 0.32, 0.037, frame);
    b.box(0.68, 0.86, -0.48, 0.045, 0.15, 0.037, frame);
    const record = sign(
      g,
      0.68,
      1.03,
      -0.456,
      0.465,
      0.282,
      label(
        room.type === "stores"
          ? "Lot register"
          : room.type === "quality"
            ? "Sample register"
            : "Shift schedule",
        f.code + " · " + room.role,
      ),
      { width: 280 },
    );
    record.userData.use = () => ({ framing: record });
    record.userData.prompt = "Read the record";
    targets.push(record);
    for (let i = 0; i < 4; i++)
      b.box(
        -0.25 + i * 0.17,
        0.82,
        -0.12,
        0.15,
        0.015,
        0.22,
        ["#ddd8c7", "#e3ddcf", "#aec4ba", "#d1b293"][i],
        "textile",
      );
    fixed(-1.69, 0.71, -1.98, 0.63, 1.42, 0.59, "#788b83", "metal");
    for (const y of [0.42, 0.86, 1.26])
      b.box(-1.69, y, -1.674, 0.16, 0.029, 0.037, frame);
    b.add("rounded", 0.23, 0.46, 0.49, 0.46, 0.065, 0.45, "#575f59");
    b.add("rounded", 0.23, 0.77, 0.72, 0.46, 0.37, 0.064, "#58645d");
    b.cyl(0.23, 0.22, 0.49, 0.065, 0.43, 0.065, frame, "metal");
    b.cyl(0.23, 0.04, 0.49, 0.41, 0.052, 0.41, frame, "metal");
    const chair = aabb(room.x + 0.23, 0.48, room.z + 0.49, 0.47, 0.9, 0.48);
    chair.staffSeat = true;
    boxes.push(chair);
    b.flush();
  }
  for (const [i, x] of (bay?.positions || []).entries()) {
    const z = bay.z,
      g = new Group();
    g.position.set(x, 0, z);
    group.add(g);
    const b = new Batch(g),
      steel = "#a4b2ad",
      frame = "#52645f",
      wheel = "#313d3c",
      wide = bay.width;
    b.add("rounded", 0, 0.265, 0, wide, 0.075, bay.depth, frame, "metal");
    for (const xx of [-wide / 2 + 0.12, wide / 2 - 0.12])
      for (const zz of [-0.27, 0.27]) {
        b.box(xx, 0.187, zz, 0.073, 0.105, 0.11, steel, "metal");
        b.cyl(
          xx,
          0.105,
          zz,
          0.19,
          0.082,
          0.19,
          wheel,
          "enamel",
          0,
          0,
          Math.PI / 2,
        );
      }
    for (const xx of [-wide / 2 + 0.04, wide / 2 - 0.04])
      b.beam([xx, 0.29, 0.33], [xx, 0.94, 0.38], 0.035, steel);
    b.beam(
      [-wide / 2 + 0.04, 0.94, 0.38],
      [wide / 2 - 0.04, 0.94, 0.38],
      0.046,
      steel,
    );
    if (bay.type === "Sliver can") {
      for (const xx of [-0.257, 0.257]) {
        b.cyl(xx, 0.65, -0.02, 0.47, 0.68, 0.47, "#b0bab4", "metal");
        b.cyl(xx, 0.998, -0.02, 0.448, 0.023, 0.448, "#dfdac7", "raw-fibre");
      }
    } else if (bay.type === "Warp beam" || bay.type === "Fabric roll") {
      b.cyl(
        0,
        0.583,
        -0.06,
        0.5,
        wide - 0.2,
        0.5,
        bay.type === "Warp beam" ? "#c1b696" : "#7f99a4",
        "textile",
        0,
        0,
        Math.PI / 2,
      );
      for (const s of [-1, 1])
        b.cyl(
          s * (wide / 2 - 0.1),
          0.582,
          -0.06,
          0.58,
          0.043,
          0.58,
          steel,
          "metal",
          0,
          0,
          Math.PI / 2,
        );
    } else if (bay.type === "Laundry") {
      for (const s of [-1, 1]) {
        b.box(s * 0.51, 0.59, 0, 0.056, 0.58, 0.71, "#a5b7b1");
        b.box(0, 0.59, s * 0.334, 1.03, 0.58, 0.045, "#b5c1ba");
      }
      for (let k = 0; k < 4; k++)
        b.add(
          "rounded",
          (k - 1.5) * 0.208,
          0.89,
          0.012,
          0.287,
          0.12,
          0.57,
          "#576d80",
          "textile",
        );
    } else
      for (let k = 0; k < 4; k++)
        b.add(
          "rounded",
          0.024 * (k % 2),
          0.34 + k * 0.078,
          0,
          0.71,
          0.072,
          0.54,
          bay.type === "Cut work" ? "#829e9a" : "#bea884",
          "textile",
        );
    b.flush();
    const zone = aabb(x, 0.51, z + 0.53, wide + 0.08, 1.02, 1.96);
    boxes.push(zone);
    const state = { progress: 0, dest: 0, braked: true, cart: g };
    const control = sign(
      g,
      0,
      0.888,
      0.413,
      0.57,
      0.22,
      (c, w, h) =>
        label(
          bay.type + " trolley " + (i + 1),
          state.braked
            ? "Brake set"
            : state.dest !== state.progress
              ? "Moving in bay"
              : "Ready",
          "#344d4b",
        )(c, w, h),
      { width: 280 },
    );
    control.userData.prompt = "Use the control";
    control.userData.use = () => {
      if (state.dest !== state.progress) return;
      if (state.braked) state.braked = false;
      else state.dest = state.dest === 0 ? 1 : 0;
      control.userData.redraw();
      onSound?.("click", x, 0.88, g.position.z);
    };
    targets.push(control);
    carts.push({ state, control, z });
  }
  return (dt) => {
    for (const { state, control, z } of carts) {
      if (state.progress === state.dest) continue;
      state.progress +=
        Math.sign(state.dest - state.progress) *
        Math.min(Math.abs(state.dest - state.progress), dt * 0.65);
      state.cart.position.z = z + state.progress * 1.03;
      if (state.progress === state.dest) {
        state.braked = true;
        control.userData.redraw();
      }
    }
  };
}
