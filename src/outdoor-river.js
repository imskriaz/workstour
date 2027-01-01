import { parkRiver, regionalDesign } from "../core/park-region.js";
import { riverBand } from "../shared/river.js";
import * as T from "three";

// Heights and colours. Design values. Both surfaces stand above every
// scene's ground (the campus landscape's and the ride's terrain tops)
// and 5 cm apart, so neither shimmers against the other at a distance.
export const RIVER_ART = Object.freeze({
  bankY: -0.16,
  waterY: -0.11,
  bank: "#142c35",
  water: "#0f4e64",
  shallows: "#286a72",
  deck: "#2e4650",
  parapet: "#638f9f",
});

// Two strips along the centre line, as triangles, moved by (dx, dz).
function ribbon(half, y, dx = 0, dz = 0, colors, sample) {
  const { left, right } = sample
      ? {
          left: [
            { x: -half, z: -16 },
            { x: -half, z: 16 },
          ],
          right: [
            { x: half, z: -16 },
            { x: half, z: 16 },
          ],
        }
      : riverBand(half),
    out = [];
  for (let i = 1; i < left.length; i++) {
    const a = [left[i - 1].x - dx, y, left[i - 1].z - dz],
      b = [right[i - 1].x - dx, y, right[i - 1].z - dz],
      c = [right[i].x - dx, y, right[i].z - dz],
      d = [left[i].x - dx, y, left[i].z - dz];
    if (!colors) out.push(...a, ...b, ...c, ...a, ...c, ...d);
    else {
      // Shallow margins blend into the deeper channel within one mesh.
      // Separate translucent strips would fight the water at atlas scale.
      const across = (p, q, t) => [
        p[0] + (q[0] - p[0]) * t,
        y,
        p[2] + (q[2] - p[2]) * t,
      ];
      const stops = [0, 0.13, 0.54, 0.86, 1];
      const tint = [
        RIVER_ART.shallows,
        RIVER_ART.water,
        "#13596c",
        RIVER_ART.water,
        RIVER_ART.shallows,
      ].map((c) => new T.Color(c).toArray());
      for (let n = 1; n < stops.length; n++) {
        const u = stops[n - 1],
          v = stops[n],
          left = across(a, b, u),
          right = across(d, c, v);
        out.push(
          ...left,
          ...across(a, b, v),
          ...right,
          ...left,
          ...right,
          ...across(d, c, u),
        );
        for (const j of [n - 1, n, n, n - 1, n, n - 1]) colors.push(...tint[j]);
      }
    }
  }
  return out;
}

// A flat mesh from triangle positions.
export function flatSurface(parent, positions, material, attributes = {}) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  for (const [name, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new T.Float32BufferAttribute(data, size));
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

export const riverForms = {
  bank({ parent: root }, { surface = flatSurface, dx, dz, sample }) {
    const { bankY } = RIVER_ART;
    surface(
      root,
      ribbon(
        sample ? parkRiver.bank / 2 : parkRiver.width / 2 + parkRiver.bank,
        bankY,
        dx,
        dz,
        null,
        sample,
      ),
      {
        color: RIVER_ART.bank,
      },
    );
  },
  river({ parent: root }, { surface = flatSurface, dx, dz, sample }) {
    const { waterY } = RIVER_ART;
    const colors = [];
    surface(
      root,
      ribbon(sample ? 14 : parkRiver.width / 2, waterY, dx, dz, colors, sample),
      {
        vertexColors: true,
        roughness: 0.82,
        metalness: 0.04,
      },
      { color: [colors, 3] },
    );
  },
  bridge(
    batch,
    {
      cx = 0,
      cz = 0,
      heading = 0,
      ux = 0,
      uz = 1,
      width = regionalDesign.roadWidth + 2 * regionalDesign.verge,
      span = 32,
    },
  ) {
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
  },
};
