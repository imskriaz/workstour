// Scene builders, textures and real campus/machine helpers extracted from
// src/showcase-preview.js so each module stays well under 400 lines.
import * as T from "three";
import { modelFor } from "../core/machine-models/index.js";
import { buildModel } from "./machine-model.js";
import { makeBody } from "./people.js";
import { CARDS } from "../core/identity.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";

export const BAY = { w: 6.8, d: 5.2, panX: 2.35, panZ: 1.75 };
export const MODES = new Set(["watch", "operate", "trace", "park", "crew"]);
export const BADGES = {
  watch: "01 · LIVE LINES",
  operate: "02 · X-RAY & SPLIT",
  trace: "03 · MATERIAL FLOW",
  park: "04 · 21 CAMPUSES",
  crew: "05 · CREW IN FOCUS",
};

export const POSES = {
  watch: [
    [2.7, 2.25, 3.8],
    [0, 0.72, 0.05],
  ],
  operate: [
    [1.55, 1.38, 2.05],
    [0, 0.88, 0],
  ],
  trace: [
    [0.0, 2.95, 4.35],
    [0, 0.62, 0.15],
  ],
  park: [
    [0.3, 4.15, 5.15],
    [0, 0.25, 0],
  ],
  crew: [
    [0, 1.44, 4.9],
    [0, 0.88, -0.05],
  ],
};

function makeGridCanvas(bg) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "rgba(92, 194, 242, 0.11)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= c.width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }
  return { c, ctx };
}

export function makeFloorTexture() {
  const { c, ctx } = makeGridCanvas("#16262e");
  ctx.strokeStyle = "rgba(242, 178, 74, 0.52)";
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = "rgba(72, 184, 208, 0.42)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, c.height * 0.68);
  ctx.lineTo(c.width - 46, c.height * 0.68);
  ctx.stroke();
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeClusterTexture() {
  const { c, ctx } = makeGridCanvas("#0e2228");
  ctx.strokeStyle = "#175e73";
  ctx.lineWidth = 36;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, 212);
  ctx.bezierCurveTo(140, 178, 340, 240, 524, 198);
  ctx.stroke();
  ctx.strokeStyle = "rgba(92, 194, 242, 0.25)";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = "rgba(242, 178, 74, 0.28)";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 40, c.width - 72, c.height - 80);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeFlowArrow(fromX, toX, z) {
  const g = new T.Group();
  const mat = new T.MeshBasicMaterial({
    color: 0xf2b24a,
    transparent: true,
    opacity: 0.82,
  });
  const len = Math.abs(toX - fromX);
  const bar = new T.Mesh(new T.PlaneGeometry(len - 0.16, 0.065), mat);
  bar.rotation.x = -Math.PI / 2;
  bar.position.set((fromX + toX) / 2, 0.02, z);
  const head = new T.Mesh(new T.ConeGeometry(0.12, 0.24, 3), mat);
  head.rotation.z = toX > fromX ? -Math.PI / 2 : Math.PI / 2;
  head.rotation.y = Math.PI / 2;
  head.scale.set(1, 1, 0.18);
  head.position.set(toX - 0.08, 0.022, z);
  g.add(bar, head);
  return { group: g, mat, disposables: [bar.geometry, head.geometry, mat] };
}

export function applyCoverOpacity(built, pct) {
  const alpha = Math.max(0.1, 1 - pct / 100);
  const clear = pct > 0;
  for (const part of built.parts) {
    if (!part.cover) continue;
    for (const mat of part.materials) {
      mat.transparent = clear;
      mat.opacity = clear ? alpha : 1;
      mat.depthWrite = !clear;
      mat.needsUpdate = true;
    }
  }
}

function normalizeCampuses(campuses) {
  const xs = campuses.map((c) => c.origin?.x ?? 0);
  const zs = campuses.map((c) => c.origin?.z ?? 0);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  const minZ = Math.min(...zs),
    maxZ = Math.max(...zs);
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  return campuses.map((c) => ({
    ...c,
    nx: (((c.origin?.x ?? 0) - minX) / spanX - 0.5) * 5.2,
    nz: (((c.origin?.z ?? 0) - minZ) / spanZ - 0.5) * 3.6,
  }));
}

export function populateScene(next, content) {
  const lockModel = modelFor("Lockstitch machine");
  const overModel = modelFor("Overlock machine") || lockModel;
  const builtMachines = [],
    people = [],
    interactive = [],
    extraDisposables = [],
    flowBatches = [],
    flowArrows = [],
    campusPins = [];
  let heroBuilt = null;

  const addMachine = (model, x, z, along = "x", meta = {}) => {
    if (!model) return null;
    const b = buildModel(model, { x, z, along }, 0);
    b.active = true;
    b.group.userData.demoMeta = {
      kind: "machine",
      machine: b,
      label: meta.label || "Lockstitch machine",
      note: meta.note || "Click to toggle this station.",
    };
    content.add(b.group);
    builtMachines.push(b);
    interactive.push(b.group);
    return b;
  };
  const addPerson = (x, z, turn, job = "operator", variant = 0) => {
    const isGuard = job === "guard";
    const body = makeBody(content, {
      variant,
      helmet: false,
      cover: "none",
      uniform: isGuard ? 1 : 0,
      postUniforms: isGuard,
      card: CARDS[isGuard ? "security" : job]?.colour ?? CARDS.operator.colour,
      task: null,
    });
    body.group.position.set(x, 0, z);
    body.group.rotation.y = turn;
    body.baseTurn = turn;
    body.roleKey = job;
    const roleMeta = {
      operator: {
        label: "Sewing operator",
        note: "Holding stitch tension at 4,200 RPM with needle guard closed.",
        replies: {
          safety:
            "I check the needle guard, belt cover and stop pedal before every batch.",
          entry:
            "Visitors walk the marked green aisle — stay clear behind my pedal zone.",
          output:
            "This lockstitch station holds 45–55 pieces per hour depending on seam length.",
        },
      },
      supervisor: {
        label: "Line supervisor",
        note: "Tracking hourly seam targets and bottleneck balance across the floor.",
        replies: {
          safety:
            "Every interlock, emergency exit and extinguisher sign is logged every shift.",
          entry:
            "Sign in at reception, collect your RFID pass, then tap the floor reader.",
          output:
            "We balance operator count, WIP bundles and inline QC to prevent pile-ups.",
        },
      },
      guard: {
        label: "Floor guard",
        note: "Checking visitor passes at the door and keeping aisles and exits clear.",
        replies: {
          safety:
            "Both fire doors stay unlocked outward and the yellow escape path is clear.",
          entry:
            "Show your visitor pass at the gate reader — sample floors open for everyone.",
          output:
            "I log entry counts, delivery handoffs and emergency muster headcounts.",
        },
      },
    };
    body.group.userData.demoMeta = {
      kind: "person",
      roleKey: job,
      person: body,
      ...roleMeta[job],
    };
    // Subtle ground highlight ring under the selected speaking crew member.
    const ringGeo = new T.RingGeometry(0.32, 0.39, 32);
    const ringMat = new T.MeshBasicMaterial({
      color:
        job === "supervisor" ? 0xf2b24a : job === "guard" ? 0x44d08c : 0x48b8d0,
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
    });
    const ring = new T.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.015, z);
    body.ringMat = ringMat;
    content.add(ring);
    extraDisposables.push(ringGeo, ringMat);
    people.push(body);
    interactive.push(body.group);
  };

  if (next === "watch") {
    addMachine(lockModel, -1.65, -0.35, "x", { label: "Station 01" });
    addMachine(lockModel, 0, -0.35, "x", { label: "Station 02" });
    addMachine(lockModel, 1.65, -0.35, "x", { label: "Station 03" });
    addPerson(-1.65, 0.68, 0, "operator", 1);
    addPerson(0, 0.68, 0, "operator", 2);
    addPerson(1.9, 0.78, -0.7, "supervisor", 0);
  } else if (next === "operate") {
    heroBuilt = addMachine(lockModel, 0, 0, "x", {
      label: "Lockstitch machine",
      note: "Drag X-ray or Split sliders to inspect inside.",
    });
    applyCoverOpacity(heroBuilt, 0);
    heroBuilt.spread(0);
  } else if (next === "trace") {
    addMachine(lockModel, -2.05, -0.25, "x", {
      label: "Step 1 · Lockstitch seam",
    });
    addMachine(overModel, 0, -0.25, "x", { label: "Step 2 · Overlock finish" });
    addMachine(lockModel, 2.05, -0.25, "x", { label: "Step 3 · Topstitch" });
    const a1 = makeFlowArrow(-1.42, -0.68, 0.85);
    const a2 = makeFlowArrow(0.68, 1.42, 0.85);
    content.add(a1.group, a2.group);
    flowArrows.push(a1, a2);
    extraDisposables.push(...a1.disposables, ...a2.disposables);
    const batchGeo = new T.BoxGeometry(0.38, 0.16, 0.28);
    [0x48b8d0, 0xf2b24a, 0x44d08c].forEach((color, i) => {
      const mat = new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.28,
        roughness: 0.45,
      });
      const mesh = new T.Mesh(batchGeo, mat);
      mesh.castShadow = true;
      mesh.position.set(-2.05, 0.12, 0.85);
      content.add(mesh);
      flowBatches.push({ mesh, offset: i / 3 });
      extraDisposables.push(mat);
    });
    extraDisposables.push(batchGeo);
  } else if (next === "park") {
    const padGeo = new T.BoxGeometry(0.56, 0.04, 0.42);
    const shedGeo = new T.BoxGeometry(0.18, 0.14, 0.14);
    const tallGeo = new T.BoxGeometry(0.14, 0.28, 0.14);
    const roadGeo = new T.BoxGeometry(0.03, 0.012, 0.9);
    const padMat = new T.MeshStandardMaterial({
      color: 0x1e3844,
      roughness: 0.85,
    });
    const roadMat = new T.MeshStandardMaterial({
      color: 0x08151b,
      roughness: 0.92,
    });
    const pinGeo = new T.SphereGeometry(0.055, 10, 10);
    extraDisposables.push(
      padGeo,
      shedGeo,
      tallGeo,
      roadGeo,
      padMat,
      roadMat,
      pinGeo,
    );
    for (const c of normalizeCampuses(PUBLIC_CAMPUSES)) {
      const grp = new T.Group();
      grp.position.set(c.nx, 0.02, c.nz);
      const floors = c.floors?.length ?? 1;
      const isTall = floors >= 18;
      grp.add(new T.Mesh(padGeo, padMat));
      // Each marker contains a small site cluster. It mirrors the live park's
      // roads and building massing while staying light enough for the landing page.
      const siteMat = new T.MeshStandardMaterial({
        color: isTall ? 0x2c6075 : 0x3b5863,
        roughness: 0.6,
        metalness: 0.18,
      });
      extraDisposables.push(siteMat);
      const count = Math.min(
        5,
        Math.max(3, Math.round((c.buildings?.length ?? 1) / 9)),
      );
      for (let i = 0; i < count; i += 1) {
        const building = new T.Mesh(
          isTall && i === 0 ? tallGeo : shedGeo,
          siteMat,
        );
        const x = (i - (count - 1) / 2) * 0.105;
        const z = i % 2 === 0 ? -0.07 : 0.07;
        building.position.set(x, isTall && i === 0 ? 0.17 : 0.09, z);
        building.scale.set(i % 2 ? 1.28 : 1, 1, i % 3 === 0 ? 1.24 : 1);
        building.castShadow = true;
        grp.add(building);
      }
      const siteRoad = new T.Mesh(roadGeo, roadMat);
      siteRoad.rotation.y = Math.PI / 2;
      siteRoad.position.set(0, 0.025, 0.2);
      grp.add(siteRoad);
      const pinMat = new T.MeshBasicMaterial({
        color: c.id === 23 ? 0xf2b24a : isTall ? 0x48b8d0 : 0x44d08c,
      });
      const pin = new T.Mesh(pinGeo, pinMat);
      pin.position.y = isTall ? 0.5 : 0.31;
      grp.add(pin);
      campusPins.push({ pin, baseY: pin.position.y, phase: c.id * 0.4 });
      extraDisposables.push(pinMat);
      grp.userData.demoMeta = {
        kind: "campus",
        label: `C${c.id} · ${c.name}`,
        note: `${floors} ${floors === 1 ? "floor" : "floors"} in CL-01 Textile & Garment`,
      };
      content.add(grp);
      interactive.push(grp);
    }
  } else {
    addMachine(lockModel, -2.15, -0.95, "x", { label: "Station · Lockstitch" });
    addPerson(-1.05, 0.16, Math.PI + 0.18, "operator", 1);
    addPerson(0, 0.02, Math.PI, "supervisor", 0);
    addPerson(1.05, 0.16, Math.PI - 0.18, "guard", 2);
  }

  return {
    builtMachines,
    people,
    interactive,
    extraDisposables,
    flowBatches,
    flowArrows,
    campusPins,
    heroBuilt,
  };
}
