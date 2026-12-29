import * as T from "three";
import { mix } from "../core/math.js";
import { parkRiver, regionalDesign } from "../core/park-region.js";
import {
  clearOfRoads,
  inPlot,
  keepClear,
  roadNetwork,
} from "../shared/road-clearance.js";
import { inRiver } from "../shared/river.js";
import { riverSurfaces } from "./river-art.js";
import { Batch } from "./render-kit.js";

// Plot spacing and planting are scenery design values in model metres.
const FIELD = { width: 133, depth: 96, border: 1100 };
// Refined coastal-slate & deep botanical palette matching the command map.
const crops = [
  "#26403d",
  "#223a38",
  "#2b4742",
  "#1e3433",
  "#2f4b44",
  "#243d3b",
  "#28433f",
  "#203736",
  "#2d4943",
];
const leaves = ["#18332c", "#1e3e34", "#24473a", "#2b5241"];
const { roadWidth, verge } = regionalDesign;

function hash(x, z) {
  const value = Math.sin(151.13 * x + 49.17 * z) * 43758.5453;
  return value - Math.floor(value);
}

function surface(parent, positions, material, attributes = {}) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  for (const [key, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, size));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      roughness: 0.96,
      side: T.DoubleSide,
      ...material,
    }),
  );
  mesh.userData.owned = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function furrows() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const image = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) {
      // Soft architectural soil & woven micro-grain without harsh speckle noise.
      const ridge = Math.sin((x * 2 * Math.PI) / 16) * 2.5;
      const cross = Math.cos((y * 2 * Math.PI) / 32) * 1.4;
      const fine = (hash(x * 0.5, y * 0.5) - 0.5) * 4.5;
      const grey = Math.max(210, Math.min(250, 236 + ridge + cross + fine));
      image.data.set([grey, grey, grey, 255], (y * canvas.width + x) * 4);
    }
  context.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export function regionalGround(root, lots) {
  const parcels = lots.map(([x0, z0, w, h]) => ({
    x0,
    z0,
    x1: x0 + w,
    z1: z0 + h,
  }));
  const minX = Math.min(...lots.map(([x]) => x)) - FIELD.border;
  const maxX = Math.max(...lots.map(([x, , w]) => x + w)) + FIELD.border;
  const minZ = Math.min(...lots.map(([, z]) => z)) - FIELD.border;
  const maxZ = Math.max(...lots.map(([, z, , h]) => z + h)) + FIELD.border;
  const roadside = roadNetwork();
  const props = new Batch(root);
  props.box(
    (minX + maxX) / 2,
    -0.59,
    (minZ + maxZ) / 2,
    (maxX - minX) * 4,
    0.25,
    (maxZ - minZ) * 4,
    "#989c72",
    "foliage",
  );

  function free(x, z, margin) {
    return (
      !inRiver(x, z, margin + parkRiver.bank) &&
      !inPlot(parcels, x, z, margin) &&
      clearOfRoads(keepClear(), x, z, margin)
    );
  }

  function tree(batch, x, z, seed) {
    const height = 4.25 + seed * 4.8;
    if (!free(x, z, height * 0.65 + 4)) return;
    const green = Math.floor(seed * leaves.length);
    batch.add(
      "cylLow",
      x,
      height * 0.26,
      z,
      0.23,
      height * 0.63,
      0.22,
      "#736653",
      "concrete",
    );
    batch.add(
      "crownLow",
      x,
      height * 0.64,
      z,
      height * 0.86,
      height * 0.75,
      height * 0.84,
      leaves[green],
      "foliage",
      0.08,
      seed * Math.PI,
    );
    batch.add(
      "crownLow",
      x + height * 0.18,
      height * 0.73,
      z + height * 0.14,
      height * 0.63,
      height * 0.66,
      height * 0.61,
      leaves[(green + 1) % leaves.length],
      "foliage",
      0.17,
      seed * 2 * Math.PI,
    );
  }

  const positions = [],
    tint = [],
    uv = [];
  const color = new T.Color();
  const corner = (column, row) => [
    column * FIELD.width + hash(column, row) * 52 + row * 13,
    row * FIELD.depth + hash(-column - 1, row) * 38 + column * 5,
  ];
  const colStart =
    Math.floor((minX - (maxZ / FIELD.depth) * 13) / FIELD.width) - 2;
  const colEnd =
    Math.ceil((maxX - (minZ / FIELD.depth) * 13) / FIELD.width) + 2;
  const rowStart = Math.floor((minZ - colEnd * 5) / FIELD.depth) - 1;
  const rowEnd = Math.ceil((maxZ - colStart * 5) / FIELD.depth) + 1;
  for (let row = rowStart; row < rowEnd; row++)
    for (let col = colStart; col < colEnd; col++) {
      const points = [
        corner(col, row),
        corner(col + 1, row),
        corner(col + 1, row + 1),
        corner(col, row + 1),
      ];
      const x = points.reduce((total, p) => total + p[0], 0) / points.length;
      const z = points.reduce((total, p) => total + p[1], 0) / points.length;
      const seed = hash(col + 9, row - 18);
      const water = seed > 0.967 && free(x, z, FIELD.depth * 0.35);
      color.set(water ? "#719190" : crops[Math.floor(seed * crops.length)]);
      const direction = hash(col - 6, row + 13) * Math.PI;
      for (const i of [0, 2, 1, 0, 3, 2]) {
        const [px, pz] = points[i];
        const inset = water ? 0.2 : 0.017;
        positions.push(mix(px, x, inset), -0.31, mix(pz, z, inset));
        tint.push(color.r, color.g, color.b);
        uv.push(
          water
            ? 0.3
            : ((px - x) * Math.cos(direction) +
                (pz - z) * Math.sin(direction)) /
                (3.4 + seed * 2),
          (pz - z) / FIELD.depth,
        );
      }
      if (seed < 0.31) {
        const [a, b] = points;
        const crowns = 3 + Math.floor(hash(row, col + 4) * 5);
        for (let i = 0; i < crowns; i++) {
          const fraction = (i + hash(col, row + i)) / crowns;
          tree(
            props,
            mix(a[0], b[0], fraction),
            mix(a[1], b[1], fraction),
            hash(col + i, row + 3),
          );
        }
      }
      if (seed > 0.92 && seed < 0.94 && free(points[0][0] + 26, z, 26)) {
        const hx = points[0][0] + 26;
        props.box(hx, 1.35, z, 11, 3.2, 6.8, "#ab8b73", "brick");
        for (const side of [-1, 1])
          props.box(
            hx,
            3.37,
            z + side * 1.8,
            11.9,
            0.2,
            3.99,
            seed < 0.91 ? "#778786" : "#8b7364",
            "metal",
            side * 0.27,
          );
      }
    }
  surface(
    root,
    positions,
    { vertexColors: true, map: furrows() },
    {
      color: [tint, 3],
      uv: [uv, 2],
    },
  );

  // Roadside trees use the same road centre lines as those used for the ride.
  for (const { x, z, dx, dz, length } of roadside)
    for (let t = 23; t < length - 10; t += 36) {
      const seed = hash(x + t, z);
      const offset = (seed < 0.5 ? -1 : 1) * (15 + seed * 11);
      if (seed < 0.82)
        tree(
          props,
          x + (dx * t - dz * offset) / length,
          z + (dz * t + dx * offset) / length,
          hash(x, z + t),
        );
    }
  props.flush(false);

  const bank = [],
    water = [],
    belt = new Batch(root);
  // Put the windbreak and drainage outside the manufacturing parcel. The
  // same gate roads that the shuttle uses leave gaps in both.
  for (const [x, z, w, h] of lots) {
    const side = hash(x, z) < 0.5 ? -1 : 1;
    for (const [length, edge] of [
      [w, "north"],
      [h, "side"],
      [w, "south"],
    ]) {
      const at = (along, depth) =>
        edge === "side"
          ? [side < 0 ? x - depth : x + w + depth, z + along]
          : [x + along, edge === "north" ? z - depth : z + h + depth];
      let previous;
      for (let along = 5; along <= length - 5; along += 9) {
        const seed = hash(x + along, z + length + (edge === "south" ? 20 : 0));
        if (edge === "south" && seed < 0.55) continue;
        const depth = 16 + 5 * Math.sin(along / 41);
        tree(belt, ...at(along + seed * 5, depth + seed * 3), seed);
        if (seed > 0.66)
          tree(belt, ...at(along + 1, depth + 8), hash(x + length, z + along));
        if (edge !== "north") continue;
        const centre = at(along, depth + 13);
        if (!free(...centre, 7)) {
          previous = undefined;
          continue;
        }
        if (previous) {
          for (const [out, y, width] of [
            [bank, -0.258, 4.0],
            [water, -0.218, 2.5],
          ]) {
            const [ax, az] = previous,
              [bx, bz] = centre;
            const a = [ax, y, az - width / 2],
              b = [bx, y, bz - width / 2],
              c = [bx, y, bz + width / 2],
              d = [ax, y, az + width / 2];
            out.push(...a, ...c, ...b, ...a, ...d, ...c);
          }
        }
        previous = centre;
      }
    }
  }
  belt.flush();
  riverSurfaces(root, surface, roadside);
  if (bank.length) surface(root, bank, { color: "#737957" });
  if (water.length) surface(root, water, { color: "#627e72" });

  for (const { width, height, color } of [
    { width: roadWidth + verge * 2, height: -0.19, color: "#aaa58a" },
    { width: roadWidth, height: -0.135, color: "#656d68" },
  ]) {
    const road = [];
    for (const { x, z, dx, dz, length } of roadside) {
      const half = width / 2;
      const u = (dz * half) / length,
        v = (-dx * half) / length;
      const a = [x + u, height, z + v],
        b = [x - u, height, z - v],
        c = [x + dx - u, height, z + dz - v],
        d = [x + dx + u, height, z + dz + v];
      road.push(...a, ...b, ...c, ...a, ...c, ...d);
      // Round the joins so the shoulder is continuous around the bend.
      for (const [px, pz] of [
        [x, z],
        [x + dx, z + dz],
      ])
        for (let i = 0; i < 12; i++) {
          const start = (i * Math.PI) / 6,
            end = ((i + 1) * Math.PI) / 6;
          road.push(
            px,
            height,
            pz,
            px + Math.cos(end) * half,
            height,
            pz + Math.sin(end) * half,
            px + Math.cos(start) * half,
            height,
            pz + Math.sin(start) * half,
          );
        }
    }
    surface(root, road, { color });
  }
}
