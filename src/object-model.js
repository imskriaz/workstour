// Copies share geometry and materials to keep the cost of repeated posts low.
import {
  BufferAttribute,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { placeKind } from "../core/object-kinds.js";
import { visitorRegisterPage } from "./visitor-register-page.js";
import { samplePage } from "./door-post-pages.js";
import { objectForms } from "./object-forms.js";
import { unitGeometry } from "./render-kit.js";

const geometries = new Map();
let surface, glass, leafGeometry;
const leafMaterials = new Map();

export function disposeObjectModels() {
  for (const { geometry, pane } of geometries.values()) {
    geometry.dispose();
    pane?.dispose();
  }
  geometries.clear();
  surface?.dispose();
  glass?.dispose();
  leafGeometry?.dispose();
  for (const material of leafMaterials.values()) {
    material.map?.dispose();
    material.dispose();
  }
  leafMaterials.clear();
  surface = glass = leafGeometry = undefined;
}

function build(piece) {
  const parts = [];
  let page, pane;
  const put = (shape, x, y, z, width, height, depth, tint, finish) => {
    const part = new Object3D();
    part.geometry = unitGeometry(shape);
    part.tint = tint;
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    if (finish === "glass") pane = part;
    else parts.push(part);
    return part;
  };
  objectForms[piece.form](piece, put, (...size) => {
    page = size;
  });
  const color = new Color();
  const shapedPart = (part) => {
    part.updateMatrix();
    const geometry = part.geometry.index
      ? part.geometry.toNonIndexed()
      : part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    color.set(part.tint);
    const { count } = geometry.attributes.position;
    const tints = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(tints, i * 3);
    geometry.setAttribute("color", new BufferAttribute(tints, 3));
    return geometry;
  };
  const shaped = parts.map(shapedPart);
  const geometry = mergeGeometries(shaped);
  for (const part of shaped) part.dispose();
  geometry.computeBoundingSphere();
  return { geometry, page, pane: pane && shapedPart(pane) };
}

// Register sizes share the artwork and scale the plane to the page they hold.
function sampleLeaf([height, width, depth, x = 0], piece) {
  const artwork = piece.recordVariant ?? "floor-entry";
  let leafMaterial = leafMaterials.get(artwork);
  if (!leafMaterial) {
    const [bookWidth, , bookDepth] = piece.size;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = Math.round((canvas.width * bookDepth) / bookWidth);
    const context = canvas.getContext("2d");
    if (piece.recordVariant)
      visitorRegisterPage(
        context,
        canvas.width,
        canvas.height,
        piece.recordVariant,
      );
    else samplePage(context, canvas.width, canvas.height);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    leafMaterial = piece.recordVariant
      ? new MeshStandardMaterial({ map, roughness: 0.89, metalness: 0 })
      : new MeshBasicMaterial({ map, toneMapped: false });
    leafMaterials.set(artwork, leafMaterial);
    leafGeometry ??= new PlaneGeometry();
  }
  const leaf = new Mesh(leafGeometry, leafMaterial);
  leaf.scale.set(width, depth, 1);
  leaf.position.set(x, height, 0);
  leaf.rotation.x = -Math.PI / 2;
  return leaf;
}

// A mesh of an installed piece (placeKind) at its own x, y and z.
export function pieceMesh(piece) {
  // Only shape inputs belong here. A different placement or practice page
  // can reuse a mesh, a different seat or case cannot.
  const key = JSON.stringify([
    piece.form,
    piece.size,
    piece.style,
    piece.seatHeight,
    piece.backInset,
    piece.upperSlatTopGap,
    piece.bodyHeight,
    piece.barrelDiameter,
    Boolean(piece.recordVariant),
  ]);
  if (!geometries.has(key)) geometries.set(key, build(piece));
  const { geometry, page, pane } = geometries.get(key);
  surface ??= new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.15,
  });
  const mesh = new Mesh(geometry, surface);
  mesh.position.set(piece.x ?? 0, piece.y ?? 0, piece.z ?? 0);
  if (page) mesh.add(sampleLeaf(page, piece));
  if (pane) {
    glass ??= new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.19,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    mesh.add(new Mesh(pane, glass));
  }
  return mesh;
}

// Put one of a kind in a scene: `at` is { x, y, z } in the parent's metres,
// with an optional turn about the vertical in radians.
export function placeObject(parent, id, { turn = 0, ...at } = {}) {
  const mesh = pieceMesh(placeKind(id, at));
  mesh.rotation.y = turn;
  mesh.userData.kind = id;
  parent.add(mesh);
  return mesh;
}
