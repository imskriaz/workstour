import { dockBays, postSides } from "../shared/boundary-layout.js";
import { H } from "../shared/campus.js";
import * as T from "three";
import { Batch, label, sign } from "./render-kit.js";
import { GATEHOUSE as G } from "../core/world.js";
const iron = "#48616b",
  deck = "#bdc5bf",
  cream = "#d6ded7",
  dark = "#2c4853",
  amber = "#eabd5e";
export const boundaryForms = {
  footbridge(batch, { b = { x0: 0, x1: 16, z: 0 }, addbox = () => {} }) {
    const dx = b.x1 - b.x0,
      x = (b.x0 + b.x1) / 2;
    batch.box(x, H - 0.13, b.z, dx, 0.26, 3.35, deck);
    for (const side of [-1, 1]) {
      const z = b.z + side * 1.72;
      for (const y of [0.52, 1.12, 3.23])
        batch.box(x, H + y, z, dx, 0.085, 0.095, iron);
      for (let v = b.x0; v < b.x1; v += 3.1) {
        batch.box(v, H + 1.6, z, 0.13, 3.2, 0.13, iron);
        batch.beam([v, H + 0.25, z], [v + 3.05, H + 3.1, z], 0.1, iron);
      }
      addbox(x, H + 0.66, z, dx, 1.32, 0.14);
    }
    batch.box(x, H + 3.38, b.z, dx, 0.18, 3.8, cream);
  },
  fence(batch, { x = 0, z = 0, horizontal = true, sample }) {
    if (sample) batch.box(x + 4, 1.25, z, 0.11, 2.5, 0.11, iron);
    if (horizontal) {
      batch.box(x, 1.25, z, 0.11, 2.5, 0.11, iron);
      batch.box(x + 2, 2.1, z, 4, 0.1, 0.09, iron);
      batch.box(x + 2, 0.48, z, 4, 0.08, 0.09, iron);
    } else {
      batch.box(x, 1.25, z, 0.11, 2.5, 0.11, iron);
      batch.box(x, 1.8, z + 2, 0.1, 0.12, 4, iron);
    }
  },
  gate(batch, { gate = { x: 0, z: 0 }, addbox = () => {} }) {
    for (const x of [gate.x - 6, gate.x + 6]) {
      batch.box(x, 2.7, gate.z + 3, 0.38, 5.4, 0.42, iron);
      addbox(x, 2.7, gate.z + 3, 0.38, 5.4, 0.42);
    }
    batch.box(gate.x, 5.18, gate.z + 3, 13, 0.82, 0.55, dark);
  },
  reception(batch, { rx = 0, rz = 0, addbox = () => {} }) {
    batch.box(rx, 0.55, rz, 2.2, 1.1, 0.7, deck);
    batch.box(rx, 1.12, rz, 2.3, 0.05, 0.8, dark);
    batch.box(rx - 0.6, 1.17, rz - 0.05, 0.42, 0.04, 0.3, "#f3ebcb"); // visitor register
    addbox(rx, 0.55, rz, 2.2, 1.1, 0.7);
    for (const dx of [-1.15, 1.15])
      for (const dz of [-1.1, 1.1]) {
        batch.box(rx + dx, 1.35, rz + dz, 0.1, 2.7, 0.1, iron, "metal");
        addbox(rx + dx, 1.35, rz + dz, 0.1, 2.7, 0.1);
      }
    batch.box(rx, 2.74, rz, 2.7, 0.1, 2.6, iron, "metal");
  },
  booth(batch, { bx = 0, bz = 0, addbox = () => {} }) {
    batch.box(bx, 1.1, bz, 2, 2.2, 2.2, cream);
    batch.box(bx, 2.26, bz, 2.3, 0.12, 2.5, dark);
    batch.box(bx - 1.01, 1.45, bz, 0.03, 0.7, 1.3, "#5f7e84");
    batch.box(bx, 1.45, bz - 1.11, 1.2, 0.7, 0.03, "#5f7e84");
    addbox(bx, 1.1, bz, 2, 2.2, 2.2);
  },
  bollard(batch, { x = 0, z = 0, width = 0.12, finish = "metal" }) {
    batch.cyl(x, 0.55, z, width, 1.1, width, amber, finish);
  },
  boom(batch, { px = 0, pz = 0, addbox = () => {} }) {
    const root = batch.parent;
    batch.box(px, 0.6, pz, 0.3, 1.2, 0.3, amber, "metal");
    addbox(px, 0.6, pz, 0.3, 1.2, 0.3);
    const gateBoom = new T.Group();
    gateBoom.position.set(px, 1.02, pz);
    root.add(gateBoom);
    const arm = new Batch(gateBoom);
    for (let i = 0; i < 8; i++)
      arm.box(
        -0.3 - ((i + 0.5) * G.boom.reach) / 8,
        0,
        0,
        G.boom.reach / 8,
        0.1,
        0.08,
        i % 2 ? "#f3ebcb" : "#ad312b",
        "metal",
      );
    arm.flush(false);
    return gateBoom;
  },
  lamp(batch, { lampX = 0, at = 0, addbox = () => {} }) {
    const pole = [lampX, 3.25, at, 0.18, 6.5, 0.18];
    batch.cyl(...pole, iron);
    addbox(...pole);
    batch.box(lampX + 0.63, 6.52, at, 1.45, 0.13, 0.37, iron);
    batch.box(lampX + 1.1, 6.43, at, 0.48, 0.08, 0.37, "#f3ebcb");
  },
  header(batch, { bounds = { x0: -16, x1: 16, z0: 0 }, addbox = () => {} }) {
    const header = bounds.z0 + 3;
    for (let x = bounds.x0 + 7; x <= bounds.x1 - 7; x += 12) {
      const pole = [x, 2.45, header, 0.24, 4.9, 0.34];
      batch.box(...pole, iron);
      addbox(...pole);
      batch.box(x, 4.93, header, 0.35, 0.2, 2.5, iron);
    }
    for (let i = 0; i < 3; i++)
      batch.beam(
        [bounds.x0 + 5, 5.16, header - 0.8 + i * 0.7],
        [bounds.x1 - 4, 5.16, header - 0.8 + i * 0.7],
        0.45,
        i === 2 ? "#427981" : "#bac3ba",
      );
  },
  dock(batch, { service = { x: 0, z: 0 }, addbox = () => {} }) {
    const root = batch.parent;
    batch.box(
      service.x + 23.8,
      4.7,
      service.z - 1,
      3.65,
      0.2,
      18.8,
      iron,
      "metal",
    );
    for (const z of [service.z - 10, service.z + 8]) {
      batch.box(service.x + 25.55, 2.32, z, 0.15, 4.64, 0.16, iron, "metal");
      addbox(service.x + 25.55, 2.32, z, 0.15, 4.64, 0.16);
      batch.beam(
        [service.x + 22.24, 3.73, z],
        [service.x + 24.1, 4.6, z],
        0.13,
        iron,
      );
    }
    for (const dz of dockBays) {
      const x = service.x + 22.2,
        z = service.z + dz;
      batch.box(x, 2.18, z, 0.12, 4.18, 4.5, "#7a8c90", "metal");
      for (let y = 0.4; y < 4.2; y += 0.32)
        batch.box(x + 0.085, y, z, 0.07, 0.045, 4.46, "#526b72", "metal");
      batch.box(x + 0.63, 0.56, z, 1.22, 1.12, 4.86, deck, "concrete");
      addbox(x + 0.63, 0.56, z, 1.22, 1.12, 4.86);
      sign(
        root,
        x + 0.14,
        4.11,
        z,
        1.9,
        0.5,
        label(`Dock ${dz < 0 ? "01" : "02"}`),
        { ry: Math.PI / 2, width: 380 },
      );
      for (const i of postSides) {
        boundaryForms.bollard(batch, {
          x: x + 1.38,
          z: z + i * 2.65,
          width: 0.17,
        });
        addbox(x + 1.38, 0.55, z + i * 2.65, 0.21, 1.1, 0.21);
        batch.box(
          x + 1.26,
          0.91,
          z + i * 1.84,
          0.09,
          0.49,
          0.18,
          "#384247",
          "enamel",
        );
        batch.box(x + 3.4, 0.061, z + i * 2.68, 3.26, 0.022, 0.09, amber);
      }
      for (let i = 0; i < 9; i++)
        batch.box(
          x + 1.255,
          0.51,
          z - 2.04 + i * 0.51,
          0.088,
          0.28,
          0.24,
          i % 2 ? iron : amber,
        );
    }
  },
  weighbridge(batch, { service = { x: 0, z: 0 }, ground }) {
    const root = batch.parent;
    if (!ground)
      ground = (x, z, w, l, col, off) =>
        batch.box(x, -0.11 + off, z, w, 0.18, l, col, "paving");
    ground(service.x - 25.9, service.z, 3.4, 13.8, "#65777a", 0.065);
    for (const side of [-1, 1])
      batch.box(
        service.x - 25.9 + side * 1.67,
        0.09,
        service.z,
        0.1,
        0.065,
        13.8,
        amber,
      );
    sign(
      root,
      service.x - 25.9,
      1.15,
      service.z - 7.04,
      2.8,
      0.8,
      label("Weighbridge"),
      { width: 360 },
    );
  },
};
