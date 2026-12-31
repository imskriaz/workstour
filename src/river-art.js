// The river drawn in three dimensions: a bank, the water and, where a road
// crosses, a bridge's deck and parapets. The 3D map, the ride and the
// arrival campus use it, each in its own coordinates.
import { parkRiver, regionalDesign } from "../core/park-region.js";
import { riverBand, riverCrossings } from "../shared/river.js";
import * as T from "three";
import { Batch } from "./render-kit.js";

// Heights and colours. Design values. Both surfaces stand above every
// scene's ground (the campus landscape's and the ride's terrain tops)
// and 5 cm apart, so neither shimmers against the other at a distance.
export const RIVER_ART = Object.freeze({
  bankY: -0.16,
  waterY: -0.11,
  bank: "#142c35",
  water: "#0f4e64",
  deck: "#2e4650",
  parapet: "#638f9f",
});

// Two strips along the centre line, as triangles, moved by (dx, dz).
function ribbon(half, y, dx = 0, dz = 0) {
  const { left, right } = riverBand(half),
    out = [];
  for (let i = 1; i < left.length; i++) {
    const a = [left[i - 1].x - dx, y, left[i - 1].z - dz],
      b = [right[i - 1].x - dx, y, right[i - 1].z - dz],
      c = [right[i].x - dx, y, right[i].z - dz],
      d = [left[i].x - dx, y, left[i].z - dz];
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

// A flat mesh from triangle positions.
export function flatSurface(parent, positions, material) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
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
  return mesh;
}

// `surface(parent, positions, material)` makes a mesh in the caller's way.
// `roads` are segments { x, z, dx, dz, length } that may cross the river.
export function riverSurfaces(
  root,
  surface = flatSurface,
  roads = [],
  dx = 0,
  dz = 0,
) {
  const { bankY, waterY } = RIVER_ART;
  surface(root, ribbon(parkRiver.width / 2 + parkRiver.bank, bankY, dx, dz), {
    color: RIVER_ART.bank,
  });
  surface(root, ribbon(parkRiver.width / 2, waterY, dx, dz), {
    color: RIVER_ART.water,
    roughness: 0.82,
    metalness: 0.04,
  });
  const batch = new Batch(root);
  for (const road of roads) bridge(batch, road, dx, dz);
  batch.flush(false);
}

// A road segment's bridge: a deck as wide as the road and its verges, and a
// parapet each side, spanning the water and the banks.
export function bridge(
  batch,
  { x, z, dx: rx, dz: rz, length },
  dx = 0,
  dz = 0,
  width = regionalDesign.roadWidth + 2 * regionalDesign.verge,
) {
  const crossing = riverCrossings([
    { x, z },
    { x: x + rx, z: z + rz },
  ])[0];
  if (!crossing) return;
  const span = parkRiver.width + parkRiver.bank * 2 + 8,
    ux = rx / length,
    uz = rz / length,
    heading = Math.atan2(rx, rz),
    cx = crossing.x - dx,
    cz = crossing.z - dz;
  // The deck's top stays just under the road surface the car drives on.
  batch.box(
    cx,
    -0.14,
    cz,
    width,
    0.3,
    span,
    RIVER_ART.deck,
    "concrete",
    0,
    heading,
  );
  for (const side of [-1, 1])
    batch.box(
      cx + uz * side * (width / 2),
      0.55,
      cz - ux * side * (width / 2),
      0.35,
      1.1,
      span,
      RIVER_ART.parapet,
      "concrete",
      0,
      heading,
    );
}
