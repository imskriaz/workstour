// Schematic 3D massing & flow specimens for hierarchy entities (cluster,
// campus, building, floor, process) that have no single installed floor model.
import * as T from "three";

export const PAL = Object.freeze({
  slate: 0x203842,
  dark: 0x102027,
  steel: 0xaab8be,
  bright: 0xd8e0e4,
  teal: 0x1f7f94,
  cyan: 0x48b8d0,
  amber: 0xf2b24a,
  good: 0x44d08c,
  paper: 0xf1ece2,
  cover: 0x173a48,
  red: 0xc8372d,
  rubber: 0x23282b,
});

export function mat(color, opts = {}) {
  return new T.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.56,
    metalness: opts.metalness ?? 0.25,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

export function addPart(parent, geom, material, opts = {}) {
  const m = new T.Mesh(geom, material);
  if (opts.pos) m.position.set(...opts.pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  m.castShadow = m.receiveShadow = opts.shadow !== false;
  m.userData.partName = opts.name ?? "part";
  m.userData.cover = Boolean(opts.cover);
  if (opts.explode) m.userData.explodeDir = opts.explode;
  if (opts.spin) m.userData.spin = opts.spin;
  parent.add(m);
  return m;
}

function buildCluster(root, spec) {
  const list = (spec.campuses ?? []).slice(0, 25);
  const cols = Math.max(2, Math.ceil(Math.sqrt(list.length || 4)));
  const rows = Math.max(2, Math.ceil((list.length || 4) / cols));
  addPart(
    root,
    new T.BoxGeometry(cols * 0.68 + 0.4, 0.08, rows * 0.58 + 0.4),
    mat(PAL.dark),
    { pos: [0, 0.04, 0], name: "park-slab", explode: [0, -0.35, 0] },
  );
  list.forEach((c, idx) => {
    const col = idx % cols,
      row = Math.floor(idx / cols);
    const x = (col - (cols - 1) / 2) * 0.64;
    const z = (row - (rows - 1) / 2) * 0.54;
    const h = Math.max(0.16, Math.min(0.85, 0.12 + (c.floorCount || 1) * 0.08));
    addPart(root, new T.BoxGeometry(0.46, h, 0.36), mat(PAL.slate), {
      pos: [x, 0.08 + h / 2, z],
      name: c.code || `campus-${idx + 1}`,
      cover: true,
      explode: [x * 0.22, 0.25 + (idx % 4) * 0.08, z * 0.22],
    });
    addPart(
      root,
      new T.BoxGeometry(0.48, 0.025, 0.38),
      mat(idx % 3 === 0 ? PAL.amber : PAL.cyan),
      {
        pos: [x, 0.08 + h + 0.012, z],
        name: "roof-cap",
        explode: [x * 0.22, 0.48 + (idx % 4) * 0.08, z * 0.22],
      },
    );
  });
  return { code: spec.code || "CLUSTER", schematic: true };
}

function buildCampus(root, spec) {
  const blds = (spec.buildings ?? []).slice(0, 12);
  const cols = Math.max(2, Math.ceil(Math.sqrt(blds.length || 2)));
  addPart(
    root,
    new T.BoxGeometry(cols * 0.95 + 0.5, 0.08, 2.2),
    mat(PAL.dark),
    {
      pos: [0, 0.04, 0],
      name: "campus-pad",
      explode: [0, -0.35, 0],
    },
  );
  addPart(
    root,
    new T.BoxGeometry(cols * 0.9 + 0.2, 0.02, 0.28),
    mat(PAL.steel),
    {
      pos: [0, 0.09, 0],
      name: "spine-road",
      explode: [0, -0.15, 0],
    },
  );
  blds.forEach((b, i) => {
    const col = i % cols,
      side = i < cols ? -1 : 1;
    const x = (col - (cols - 1) / 2) * 0.88;
    const z = side * 0.58;
    const floors = Math.max(1, Number(b.floorCount ?? b.floors?.length) || 1);
    const h = 0.22 + floors * 0.22;
    addPart(root, new T.BoxGeometry(0.68, h, 0.62), mat(PAL.slate), {
      pos: [x, 0.08 + h / 2, z],
      name: b.code || `B-${i + 1}`,
      cover: true,
      explode: [x * 0.2, 0.2 + floors * 0.06, z * 0.3],
    });
    addPart(root, new T.BoxGeometry(0.7, 0.04, 0.64), mat(PAL.teal), {
      pos: [x, 0.08 + h + 0.02, z],
      name: "parapet",
      explode: [x * 0.2, 0.44 + floors * 0.06, z * 0.3],
    });
  });
  return { code: spec.code || "CAMPUS", schematic: true };
}

function buildBuilding(root, spec) {
  const floors = Math.max(1, Math.min(8, spec.floors?.length || 2));
  addPart(root, new T.BoxGeometry(2.1, 0.1, 1.4), mat(PAL.dark), {
    pos: [0, 0.05, 0],
    name: "foundation",
    explode: [0, -0.35, 0],
  });
  for (let i = 0; i < floors; i++) {
    const y = 0.14 + i * 0.38;
    addPart(root, new T.BoxGeometry(1.86, 0.06, 1.2), mat(PAL.steel), {
      pos: [0, y, 0],
      name: `floor-${i + 1}-slab`,
      explode: [0, i * 0.32, 0],
    });
    addPart(root, new T.BoxGeometry(1.78, 0.28, 1.12), mat(PAL.cyan), {
      pos: [0, y + 0.17, 0],
      name: `floor-${i + 1}-zone`,
      cover: true,
      explode: [0, i * 0.32 + 0.12, 0],
    });
  }
  addPart(
    root,
    new T.BoxGeometry(0.42, floors * 0.38 + 0.22, 0.42),
    mat(PAL.amber),
    {
      pos: [-0.55, (floors * 0.38 + 0.22) / 2 + 0.08, 0],
      name: "core",
      explode: [-0.45, 0.2, 0],
    },
  );
  addPart(root, new T.BoxGeometry(1.92, 0.07, 1.26), mat(PAL.cover), {
    pos: [0, 0.14 + floors * 0.38, 0],
    name: "roof",
    cover: true,
    explode: [0, floors * 0.34 + 0.35, 0],
  });
  return { code: spec.code || "BUILDING", schematic: true };
}

function buildFloor(root, spec) {
  const sections = (spec.sections ?? ["General"]).slice(0, 10);
  const cols = Math.max(2, Math.ceil(Math.sqrt(sections.length)));
  const rows = Math.max(1, Math.ceil(sections.length / cols));
  const w = cols * 0.72 + 0.3,
    d = rows * 0.64 + 0.3;
  addPart(root, new T.BoxGeometry(w, 0.08, d), mat(PAL.dark), {
    pos: [0, 0.04, 0],
    name: "slab",
    explode: [0, -0.3, 0],
  });
  sections.forEach((sec, i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const x = (col - (cols - 1) / 2) * 0.68;
    const z = (row - (rows - 1) / 2) * 0.58;
    addPart(
      root,
      new T.BoxGeometry(0.56, 0.03, 0.46),
      mat(i % 2 === 0 ? PAL.teal : PAL.slate),
      {
        pos: [x, 0.095, z],
        name: String(sec),
        explode: [x * 0.25, 0.18, z * 0.25],
      },
    );
    addPart(
      root,
      new T.BoxGeometry(0.24, 0.22, 0.18),
      mat(i % 3 === 0 ? PAL.amber : PAL.steel),
      {
        pos: [x, 0.22, z],
        name: `bay-${i + 1}`,
        explode: [x * 0.25, 0.38, z * 0.25],
      },
    );
  });
  addPart(root, new T.BoxGeometry(w, 0.46, 0.04), mat(PAL.slate), {
    pos: [0, 0.31, -d / 2],
    name: "north-wall",
    cover: true,
    explode: [0, 0.3, -0.45],
  });
  return { code: spec.code || "FLOOR", schematic: true };
}

function buildProcess(root, spec) {
  addPart(root, new T.BoxGeometry(0.78, 0.26, 0.68), mat(PAL.teal), {
    pos: [-1.05, 0.13, 0],
    name: "origin-floor",
    explode: [-0.45, 0, 0],
  });
  addPart(root, new T.BoxGeometry(0.78, 0.26, 0.68), mat(PAL.amber), {
    pos: [1.05, 0.13, 0],
    name: "dest-floor",
    explode: [0.45, 0, 0],
  });
  addPart(root, new T.CylinderGeometry(0.09, 0.09, 1.65, 16), mat(PAL.cyan), {
    pos: [0, 0.22, 0],
    rot: [0, 0, Math.PI / 2],
    name: "flow-conduit",
    cover: true,
    explode: [0, 0.4, 0],
  });
  for (let i = 0; i < 3; i++) {
    const cap = addPart(
      root,
      new T.SphereGeometry(0.055, 12, 12),
      mat(PAL.good, { emissive: PAL.good, emissiveIntensity: 0.75 }),
      {
        pos: [-0.6 + i * 0.6, 0.22, 0],
        name: `batch-${i + 1}`,
        explode: [0, 0.15, 0],
      },
    );
    cap.userData.flowOffset = i / 3;
  }
  return { code: spec.code || "FLOW", schematic: true };
}

export function buildEntitySpecimen(root, spec) {
  const kind = spec.entityType;
  if (kind === "cluster") return buildCluster(root, spec);
  if (kind === "campus") return buildCampus(root, spec);
  if (kind === "building") return buildBuilding(root, spec);
  if (kind === "floor") return buildFloor(root, spec);
  if (kind === "process") return buildProcess(root, spec);
  return null;
}
