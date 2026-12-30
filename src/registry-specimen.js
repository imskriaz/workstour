// Schematic multi-part 3D specimens for every registry object without a
// measured floor installation. Delegates cluster, campus, building, floor and
// process specimens to registry-entity-specimen.js.
import * as T from "three";
import { makeBody } from "./people.js";
import { cardFor } from "../core/identity.js";
import {
  PAL,
  addPart,
  buildEntitySpecimen,
  mat,
} from "./registry-entity-specimen.js";

function labelTex(
  lines,
  { bg = "#112c38", fg = "#eef6f7", rule = "#48b8d0" } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 348);
  ctx.fillStyle = "#f2b24a";
  ctx.font = "700 26px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(String(lines[0] ?? "").slice(0, 28), 40, 74);
  ctx.fillStyle = fg;
  ctx.font = "700 34px 'Segoe UI', system-ui, sans-serif";
  const words = String(lines[1] ?? "Registry Entry").split(/\s+/);
  let row = "",
    y = 138;
  for (const w of words) {
    const test = row ? `${row} ${w}` : w;
    if (ctx.measureText(test).width > 420 && row) {
      ctx.fillText(row, 40, y);
      row = w;
      y += 42;
      if (y > 268) break;
    } else row = test;
  }
  if (row && y <= 268) ctx.fillText(row, 40, y);
  ctx.fillStyle = "#9ab6be";
  ctx.font = "600 22px Consolas, monospace";
  ctx.fillText(String(lines[2] ?? "").slice(0, 34), 40, 326);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function buildRole(root, spec, people, disposePeople) {
  const count = Math.max(1, Math.min(6, Number(spec.count) || 1));
  const title = String(spec.title || "").toLowerCase();
  const isGuard = title.includes("guard") || title.includes("security");
  const isLead = title.includes("manager") || title.includes("supervisor");
  const job = isGuard ? "guard" : isLead ? "supervisor" : "operator";
  const cardColour = cardFor({ job }).colour;
  const r = Math.max(0.55, count * 0.36 + 0.25);
  addPart(root, new T.CylinderGeometry(r, r + 0.07, 0.08, 24), mat(PAL.slate), {
    pos: [0, 0.04, 0],
    name: "plinth",
    explode: [0, -0.35, 0],
  });
  addPart(
    root,
    new T.TorusGeometry(r - 0.05, 0.018, 10, 36),
    mat(isGuard ? PAL.amber : PAL.cyan, {
      emissive: isGuard ? PAL.amber : PAL.cyan,
      emissiveIntensity: 0.35,
    }),
    {
      pos: [0, 0.082, 0],
      rot: [Math.PI / 2, 0, 0],
      name: "ring",
      explode: [0, -0.15, 0],
    },
  );
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.68;
    const holder = new T.Group();
    holder.position.set(x, 0.08, 0);
    holder.userData.partName = `role-${i + 1}`;
    holder.userData.explodeDir = [(i - (count - 1) / 2) * 0.32, 0.12, 0];
    const body = makeBody(holder, {
      variant: i % 3,
      helmet: !isGuard && !isLead,
      cover: isGuard || isLead ? "none" : "hardhat",
      uniform: isGuard ? 1 : 0,
      postUniforms: isGuard,
      card: cardColour,
      task: null,
    });
    body.group.rotation.y = Math.PI;
    people.push(body);
    disposePeople.push(() => body.dispose());
    root.add(holder);
  }
  return { code: spec.code || "ROLE", schematic: true };
}

function buildRecord(root, spec) {
  addPart(root, new T.BoxGeometry(0.95, 0.03, 0.72), mat(PAL.slate), {
    pos: [0, 0.015, 0],
    name: "pad",
    explode: [0, -0.25, 0],
  });
  addPart(root, new T.BoxGeometry(0.62, 0.025, 0.48), mat(PAL.cover), {
    pos: [0, 0.045, 0],
    name: "back-cover",
    explode: [0, -0.12, 0],
  });
  for (let i = 0; i < 4; i++)
    addPart(
      root,
      new T.BoxGeometry(0.57, 0.014, 0.43),
      mat(PAL.paper, { roughness: 0.9, metalness: 0 }),
      {
        pos: [0.01, 0.068 + i * 0.018, 0],
        name: `page-${i + 1}`,
        explode: [0.04 * (i - 1.5), 0.16 + i * 0.09, 0.03 * i],
      },
    );
  addPart(
    root,
    new T.CylinderGeometry(0.03, 0.03, 0.48, 14),
    mat(PAL.amber, { metalness: 0.65 }),
    {
      pos: [-0.305, 0.095, 0],
      rot: [Math.PI / 2, 0, 0],
      name: "spine",
      explode: [-0.28, 0.08, 0],
    },
  );
  const coverTex = labelTex([
    spec.code || "RECORD",
    spec.title,
    `${spec.section || "Register"} · ×${spec.count ?? 1}`,
  ]);
  addPart(
    root,
    new T.BoxGeometry(0.62, 0.022, 0.48),
    new T.MeshStandardMaterial({
      map: coverTex,
      roughness: 0.45,
      metalness: 0.12,
    }),
    {
      pos: [0, 0.15, 0],
      name: "front-cover",
      cover: true,
      explode: [0, 0.48, 0],
    },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.01, 0.01, 0.24, 10),
    mat(PAL.teal, { metalness: 0.5 }),
    {
      pos: [0.38, 0.045, 0.04],
      rot: [Math.PI / 2, 0, 0.18],
      name: "pen",
      explode: [0.28, 0.2, 0.1],
    },
  );
  return { code: spec.code || "RECORD", schematic: true };
}

function buildMachine(root, spec) {
  addPart(
    root,
    new T.BoxGeometry(1.75, 0.14, 1.05),
    mat(PAL.dark, { metalness: 0.55 }),
    { pos: [0, 0.07, 0], name: "base-skid", explode: [0, -0.35, 0] },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.18, 0.18, 1.05, 22),
    mat(PAL.teal, { metalness: 0.7, roughness: 0.3 }),
    {
      pos: [-0.22, 0.62, 0],
      rot: [Math.PI / 2, 0, 0],
      name: "main-roller",
      spin: "y",
      explode: [0, 0.18, -0.2],
    },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.13, 0.13, 1.05, 20),
    mat(PAL.amber, { metalness: 0.72, roughness: 0.32 }),
    {
      pos: [0.24, 0.56, 0],
      rot: [Math.PI / 2, 0, 0],
      name: "drive-drum",
      spin: "y",
      explode: [0.22, 0.1, 0.25],
    },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.045, 0.045, 1.38, 12),
    mat(PAL.bright, { metalness: 0.85, roughness: 0.22 }),
    {
      pos: [-0.22, 0.62, 0],
      rot: [Math.PI / 2, 0, 0],
      name: "shaft",
      spin: "y",
      explode: [0, 0.32, 0],
    },
  );
  addPart(
    root,
    new T.BoxGeometry(1.36, 0.88, 0.86),
    mat(PAL.slate, { metalness: 0.38 }),
    {
      pos: [-0.05, 0.58, 0],
      name: "main-housing",
      cover: true,
      explode: [0, 0.42, -0.45],
    },
  );
  addPart(
    root,
    new T.BoxGeometry(0.84, 0.46, 0.04),
    mat(PAL.cyan, { roughness: 0.15, metalness: 0.2 }),
    {
      pos: [-0.05, 0.62, 0.44],
      name: "inspection-guard",
      cover: true,
      explode: [0, 0.18, 0.62],
    },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.28, 0.16, 0.28, 4),
    mat(PAL.steel, { metalness: 0.65 }),
    {
      pos: [-0.36, 1.15, 0],
      rot: [0, Math.PI / 4, 0],
      name: "feed-hopper",
      cover: true,
      explode: [-0.22, 0.68, 0],
    },
  );
  addPart(
    root,
    new T.CylinderGeometry(0.16, 0.16, 0.38, 16),
    mat(PAL.teal, { metalness: 0.6 }),
    {
      pos: [0.84, 0.34, 0],
      rot: [0, 0, Math.PI / 2],
      name: "drive-motor",
      explode: [0.58, 0.04, 0],
    },
  );
  addPart(root, new T.BoxGeometry(0.28, 0.52, 0.36), mat(PAL.cover), {
    pos: [0.8, 0.82, 0.24],
    name: "control-box",
    explode: [0.52, 0.3, 0.35],
  });
  addPart(
    root,
    new T.SphereGeometry(0.032, 12, 12),
    mat(PAL.good, { emissive: PAL.good, emissiveIntensity: 0.8 }),
    { pos: [0.95, 0.96, 0.24], name: "led-run", explode: [0.52, 0.36, 0.35] },
  );
  return { code: spec.code || "MACHINE", schematic: true };
}

function buildEquipment(root, spec) {
  const t = String(spec.title || "").toLowerCase();
  if (t.includes("extinguish")) {
    addPart(
      root,
      new T.CylinderGeometry(0.12, 0.12, 0.58, 18),
      mat(PAL.red, { roughness: 0.35, metalness: 0.4 }),
      {
        pos: [0, 0.3, 0],
        name: "cylinder",
        cover: true,
        explode: [0, 0.15, 0],
      },
    );
    addPart(
      root,
      new T.CylinderGeometry(0.025, 0.025, 0.46, 10),
      mat(PAL.steel, { metalness: 0.8 }),
      { pos: [0, 0.28, 0], name: "dip-tube", explode: [0, -0.1, 0] },
    );
    addPart(root, new T.BoxGeometry(0.12, 0.09, 0.08), mat(PAL.amber), {
      pos: [0, 0.63, 0],
      name: "valve",
      explode: [0, 0.38, 0],
    });
    addPart(
      root,
      new T.CylinderGeometry(0.04, 0.015, 0.28, 12),
      mat(PAL.rubber),
      {
        pos: [0.16, 0.46, 0.06],
        rot: [0, 0, -0.25],
        name: "hose",
        explode: [0.28, 0.18, 0.15],
      },
    );
    return { code: spec.code || "EQUIP", schematic: true };
  }
  if (
    t.includes("panel") ||
    t.includes("reader") ||
    t.includes("cabinet") ||
    t.includes("box")
  ) {
    addPart(root, new T.BoxGeometry(0.68, 0.92, 0.32), mat(PAL.slate), {
      pos: [0, 0.46, 0],
      name: "enclosure",
      cover: true,
      explode: [0, 0.15, -0.28],
    });
    for (let i = 0; i < 3; i++)
      addPart(
        root,
        new T.BoxGeometry(0.46, 0.12, 0.14),
        mat(i === 1 ? PAL.amber : PAL.teal),
        {
          pos: [0, 0.28 + i * 0.2, 0],
          name: `module-${i + 1}`,
          explode: [0, (i - 1) * 0.14, 0.05],
        },
      );
    addPart(root, new T.BoxGeometry(0.64, 0.88, 0.03), mat(PAL.cover), {
      pos: [0, 0.46, 0.175],
      name: "front-door",
      cover: true,
      explode: [0, 0.08, 0.5],
    });
    return { code: spec.code || "EQUIP", schematic: true };
  }
  for (const [x, z] of [
    [-0.45, -0.26],
    [0.45, -0.26],
    [-0.45, 0.26],
    [0.45, 0.26],
  ]) {
    addPart(
      root,
      new T.CylinderGeometry(0.07, 0.07, 0.05, 14),
      mat(PAL.rubber),
      {
        pos: [x, 0.07, z],
        rot: [Math.PI / 2, 0, 0],
        name: "wheel",
        spin: "y",
        explode: [x * 0.3, -0.2, z * 0.4],
      },
    );
    addPart(root, new T.BoxGeometry(0.04, 0.78, 0.04), mat(PAL.steel), {
      pos: [x, 0.52, z],
      name: "post",
      explode: [x * 0.25, 0.12, z * 0.3],
    });
  }
  addPart(root, new T.BoxGeometry(1.0, 0.045, 0.6), mat(PAL.slate), {
    pos: [0, 0.18, 0],
    name: "lower-deck",
    explode: [0, -0.05, 0],
  });
  addPart(root, new T.BoxGeometry(1.0, 0.045, 0.6), mat(PAL.cover), {
    pos: [0, 0.56, 0],
    name: "mid-shelf",
    cover: true,
    explode: [0, 0.22, 0],
  });
  addPart(root, new T.BoxGeometry(0.98, 0.05, 0.58), mat(PAL.teal), {
    pos: [0, 0.9, 0],
    name: "top-tray",
    cover: true,
    explode: [0, 0.48, 0],
  });
  addPart(root, new T.BoxGeometry(0.36, 0.24, 0.34), mat(PAL.amber), {
    pos: [-0.2, 0.7, 0],
    name: "load-unit",
    explode: [-0.25, 0.35, 0.15],
  });
  return { code: spec.code || "EQUIP", schematic: true };
}

export function buildRegistrySpecimen(root, spec, people, disposePeople) {
  const entity = buildEntitySpecimen(root, spec);
  if (entity) return entity;
  if (spec.category === "role")
    return buildRole(root, spec, people, disposePeople);
  if (spec.category === "record") return buildRecord(root, spec);
  if (spec.category === "equipment") return buildEquipment(root, spec);
  return buildMachine(root, spec);
}
