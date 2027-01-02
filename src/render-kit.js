import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { fibreMaterial, compressedBale } from "./fibre-surface.js";
import { tileSpan, yardTile, leafTile } from "./yard-surfaces.js";
import { plantShape, plantSurfaces } from "./plant-models.js";
import { openWater } from "./water-surface.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const C = {};
const axes = new T.Object3D(),
  color = new T.Color();
export function paint(surface = "enamel") {
  if (C[surface]) return C[surface];
  if (surface === "raw-fibre") return (C[surface] = fibreMaterial());
  if (Object.hasOwn(plantSurfaces, surface))
    return (C[surface] = plantSurfaces[surface]());
  const c = document.createElement("canvas");
  if (surface === "leaves" || surface === "pinnae") {
    c.width = c.height = 256;
    leafTile(c.getContext("2d"), surface === "pinnae");
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return (C[surface] = new T.MeshBasicMaterial({
      map,
      color: new T.Color().setScalar(1.75),
      alphaTest: 0.42,
      alphaToCoverage: true,
      side: T.DoubleSide,
    }));
  }
  if (surface === "photovoltaic") moduleCells(c);
  else if (Object.hasOwn(tileSpan, surface)) yardTile(surface, c);
  else {
    c.width = c.height = 128;
    const ctx = c.getContext("2d"),
      im = ctx.createImageData(128, 128);
    let seed = 41;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        seed = (1664525 * seed + 1013904223) >>> 0;
        const brickRow = Math.floor(y / 16);
        const brickX = (x + (brickRow % 2) * 16) % 32;
        let n =
          surface === "metal"
            ? 238 + 7 * Math.sin(y * 6.2) + (seed % 9)
            : surface === "brick" || surface === "pier-brick"
              ? (y % 16 < 2 || brickX < 2
                  ? 153
                  : 218 +
                    ((Math.floor((x + (brickRow % 2) * 16) / 32) * 11 +
                      brickRow * 7) %
                      24)) +
                (seed % 8)
              : surface === "water"
                ? 224 +
                  12 * Math.sin(x * 0.15 + Math.sin(y * 0.17) * 1.9) +
                  (seed % 8)
                : surface === "foliage"
                  ? 195 + (seed % 38) + 10 * Math.sin(x * 0.7 + y * 0.4)
                  : surface === "glazing"
                    ? 218 + 24 * (1 - y / 128) + (seed % 4)
                    : surface === "textile"
                      ? 222 + (x % 3 === 0 ? 14 : 0) + (y % 2) * 9 + (seed % 6)
                      : surface === "concrete"
                        ? 220 + (seed % 30)
                        : 241 + (seed % 12);
        const i = (y * 128 + x) * 4;
        im.data.set([n, n, n, 255], i);
      }
    ctx.putImageData(im, 0, 0);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  // The entrance pier has three brick lengths across and 54 courses above
  // the plinth. Keep its running bond independent of wide façade panels.
  if (Object.hasOwn(tileSpan, surface))
    map.anisotropy = surface === "paving" ? 4 : 2;
  else if (surface === "pier-brick") {
    map.repeat.set(3 / 4, 54 / 8);
    map.anisotropy = 4;
  } else map.repeat.set(2, 2);
  const m = new T.MeshStandardMaterial({
    map,
    roughness: ["photovoltaic", "water", "glazing", "panes"].includes(surface)
      ? 0.23
      : surface === "metal"
        ? 0.36
        : surface === "enamel"
          ? 0.57
          : 0.88,
    metalness:
      surface === "metal"
        ? 0.62
        : surface === "photovoltaic" ||
            surface === "glazing" ||
            surface === "panes"
          ? 0.31
          : 0.05,
  });
  if (surface === "concrete") inMetres(m, 1.2, true);
  if (tileSpan[surface]) inMetres(m, tileSpan[surface], fullWidth.has(surface));
  if (surface === "open-water") openWater(m);
  C[surface] = m;
  return m;
}
// One grain of a wall's surface is a hand wide when the picture is stretched
// over a whole floor. A large piece repeats it every `span` metres instead,
// which leaves a concrete grain about 5 mm wide, as plaster has.
// With `whole`, a piece smaller than that still shows the picture's full
// width, as a kerb's blocks need; otherwise it shows its own share of it.
const fullWidth = new Set(["kerbstone", "draincover"]);
function inMetres(material, span, whole = false) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
      #if defined( USE_MAP ) && defined( USE_INSTANCING )
        vec3 pieceSize = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
        vec2 faceSize = abs( normal.y ) > 0.5 ? pieceSize.xz : abs( normal.x ) > 0.5 ? pieceSize.zy : pieceSize.xy;
        vMapUv *= ${whole ? `max( faceSize / ${span.toFixed(1)}, vec2( 1.0 ) )` : `faceSize / ${span.toFixed(1)}`};
      #endif`,
    );
  };
  material.customProgramCacheKey = () =>
    `in-metres-${span}${whole ? "-whole" : ""}`;
}
// A quarter of a solar module: three of its six cells across and twelve of
// its half-cut cells along, with their wires and the white gaps between.
function moduleCells(canvas) {
  const w = (canvas.width = 192),
    h = (canvas.height = 384),
    ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c9d2d8";
  ctx.fillRect(0, 0, w, h);
  for (let column = 0; column < 3; column++)
    for (let row = 0; row < 12; row++) {
      const x = column * 64 + 2,
        y = row * 32 + 1.5 + (row === 0 ? 3 : 0);
      ctx.fillStyle = (column + row) % 2 ? "#14233d" : "#172845";
      ctx.fillRect(x, y, 60, 29 - (row === 0 ? 3 : 0));
      ctx.fillStyle = "rgba(190,205,220,0.55)";
      for (let wire = 0; wire < 9; wire++)
        ctx.fillRect(x + 3 + wire * 6.6, y, 0.9, 29);
    }
}
function gableEnd() {
  const shape = new T.Shape([
    new T.Vector2(-0.5, 0),
    new T.Vector2(0.5, 0),
    new T.Vector2(0, 1),
  ]);
  const end = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  return end.translate(0, 0, -0.5);
}
const g = {
  spray: mergeGeometries(
    [0, 1, 2].map((i) =>
      new T.PlaneGeometry().rotateX(0.67).rotateY((i * Math.PI * 2) / 3),
    ),
  ),
  frond: new T.PlaneGeometry().rotateX(-Math.PI / 2),
  rounded: new RoundedBoxGeometry(1, 1, 1, 2, 0.105),
  bale: compressedBale(),
  box: new T.BoxGeometry(1, 1, 1),
  // Ground selection reads the face normal from the geometry.
  floorPaint: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 16),
  cylLow: new T.CylinderGeometry(0.5, 0.5, 1, 8),
  // An eight-sided column that narrows towards its top.
  taper: new T.CylinderGeometry(0.3, 0.5, 1, 8),
  cone: new T.CylinderGeometry(0.24, 0.5, 1, 16),
  // A roof's gable end: 1 wide in x at its foot, 1 high, 1 thick in z.
  gable: gableEnd(),
  sphere: new T.SphereGeometry(0.5, 12, 8),
  // A dished end, its rim 1 wide at y = 0 and its crown at 0.5.
  dome: new T.SphereGeometry(0.5, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  // A ring 1 wide in the xy plane, and a wall 1 wide and 1 high, open at
  // both ends, seen from inside as well.
  ring: new T.TorusGeometry(0.47, 0.03, 6, 28),
  wall: new T.CylinderGeometry(0.5, 0.5, 1, 40, 1, true),
  wallIn: new T.CylinderGeometry(0.5, 0.5, 1, 40, 1, true).scale(-1, 1, 1),
  disc: new T.CylinderGeometry(0.5, 0.5, 1, 40),
  crown: new T.IcosahedronGeometry(0.5, 1),
  crownLow: new T.IcosahedronGeometry(0.5),
};
export function unitGeometry(type) {
  if (!g[type] && type.startsWith("plant-")) g[type] = plantShape(type);
  return g[type];
}
export class Batch {
  constructor(parent) {
    this.parent = parent;
    this.bins = new Map();
    // Whose pieces these are, so that one machine of many can be shown apart.
    this.owner = null;
  }
  add(type, x, y, z, w, h, l, tint, surf = "enamel", rx = 0, ry = 0, rz = 0) {
    axes.position.set(x, y, z);
    axes.rotation.set(rx, ry, rz);
    axes.scale.set(w, h, l);
    axes.updateMatrix();
    this.place(type, axes.matrix.clone(), tint, surf);
  }
  // A piece whose place is known already as a matrix of its own.
  place(type, matrix, tint, surf = "enamel") {
    const key = type + ":" + surf;
    if (!this.bins.has(key)) this.bins.set(key, []);
    this.bins.get(key).push([matrix, tint, this.owner]);
  }
  box(...a) {
    this.add("box", ...a);
  }
  floorPaint(x, y, z, width, length, tint, yaw = 0) {
    this.add("floorPaint", x, y, z, width, 1, length, tint, "enamel", 0, yaw);
  }
  cyl(...a) {
    this.add("cyl", ...a);
  }
  beam(a, b, r, tint, surf = "metal", shape = "cyl") {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      v = B.clone().sub(A),
      mid = B.add(A).multiplyScalar(0.5);
    axes.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.clone().normalize(),
    );
    this.add(
      shape,
      mid.x,
      mid.y,
      mid.z,
      r,
      v.length(),
      r,
      tint,
      surf,
      axes.rotation.x,
      axes.rotation.y,
      axes.rotation.z,
    );
  }
  flush(castShadow = true) {
    for (const [k, items] of this.bins) {
      const [type, surf] = k.split(":");
      const m = new T.InstancedMesh(
        unitGeometry(type),
        paint(surf),
        items.length,
      );
      items.forEach(([mat, t], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, color.set(t));
      });
      if (items.some(([, , owner]) => owner))
        m.userData.owners = items.map(([, , owner]) => owner);
      m.computeBoundingSphere();
      m.receiveShadow = true;
      m.castShadow = castShadow && type !== "floorPaint";
      this.parent.add(m);
    }
    this.bins.clear();
  }
}
export function solid(parent, type, x, y, z, w, h, l, tint) {
  const m = new T.Mesh(
    g[type],
    new T.MeshStandardMaterial({
      color: tint,
      roughness: 0.54,
      metalness: 0.15,
    }),
  );
  m.userData.ownMaterial = true;
  m.position.set(x, y, z);
  m.scale.set(w, h, l);
  parent.add(m);
  return m;
}
export function sign(parent, x, y, z, w, h, draw, options = {}) {
  const c = document.createElement("canvas");
  c.width = options.width || 640;
  c.height = options.height || Math.round((c.width * h) / w);
  const ctx = c.getContext("2d");
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    toneMapped: false,
    side: options.two ? T.DoubleSide : T.FrontSide,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  plane.position.set(x, y, z);
  plane.rotation.y = options.ry || 0;
  plane.userData.owned = true;
  plane.userData.redraw = (fn = draw) => {
    ctx.save();
    fn(ctx, c.width, c.height);
    ctx.restore();
    tex.needsUpdate = true;
  };
  plane.userData.redraw();
  parent.add(plane);
  return plane;
}
export function text(c, s, x, y, px = 24, col = "#f2f4e7", weight = 600) {
  c.fillStyle = col;
  c.font = `${weight} ${px}px 'Segoe UI','Nirmala UI','Noto Sans Bengali',Arial,sans-serif`;
  c.fillText(s, x, y);
}
export function wrap(c, s, x, y, max, px, leading, col = "#edf1e9", limit = 5) {
  c.font = `500 ${px}px 'Segoe UI',Arial,sans-serif`;
  let line = "",
    count = 0;
  for (const word of s.split(/\s+/)) {
    const trial = line ? line + " " + word : word;
    if (line && c.measureText(trial).width > max) {
      text(c, line, x, y, px, col, 500);
      y += leading;
      count++;
      if (count >= limit) return y;
      line = word;
    } else line = trial;
  }
  if (line) text(c, line, x, y, px, col, 500);
  return y + leading;
}
export function label(top, bottom = "", bg = "#183948", accent = "#eac06f") {
  return (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = accent;
    c.fillRect(0, 0, w * 0.018, h);
    const p = w * 0.048;
    c.font = `700 ${h * (bottom ? 0.38 : 0.54)}px Arial`;
    const size = Math.min(
      h * (bottom ? 0.38 : 0.54),
      ((w - p * 1.7) / Math.max(1, c.measureText(top).width)) *
        h *
        (bottom ? 0.38 : 0.54),
    );
    text(c, top, p, bottom ? h * 0.46 : h * 0.68, size);
    if (bottom)
      wrap(c, bottom, p, h * 0.81, w - 2 * p, h * 0.19, h * 0.2, "#c5d6d7", 1);
  };
}
export function disposeGroup(gr) {
  gr.removeFromParent();
  gr.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.userData.owned) {
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    }
    if (o.userData.ownMaterial) o.material.dispose();
    if (o.userData.ownGeometry) o.geometry.dispose();
  });
  gr.clear();
}
export function disposeKit() {
  for (const m of Object.values(C)) {
    m.map.dispose();
    m.dispose();
  }
  for (const k of Object.keys(C)) delete C[k];
  /* Unit geometries are intentionally shared; three reuploads them on the next visit. */ Object.values(
    g,
  ).forEach((v) => v.dispose());
}
