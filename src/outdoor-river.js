import { parkRiver, regionalDesign } from "../core/park-region.js";
import { riverBand } from "../shared/river.js";
import { Frame, machine } from "./outdoor-kit.js";
import { openWater } from "./water-surface.js";
import { grain } from "./yard-surfaces.js";
import * as T from "three";

// Heights and colours. Design values. Both surfaces stand above every
// scene's ground (the campus landscape's and the ride's terrain tops)
// and 5 cm apart, so neither shimmers against the other at a distance.
export const RIVER_ART = Object.freeze({
  bankY: -0.16,
  waterY: -0.11,
});
// The river as it is seen from the ground, silty and green under a pale sky,
// and as the atlas draws it on its dark map.
const NEAR = Object.freeze({
  channel: ["#79806a", "#5d6f63", "#566a62", "#5d6f63", "#79806a"],
  bank: ["#7c8554", "#8d8460", "#9a8b69", "#756a50"],
  deck: "#a5a298",
  rail: "#c9c6ba",
});
const ATLAS = Object.freeze({
  channel: ["#286a72", "#0f4e64", "#13596c", "#0f4e64", "#286a72"],
  bank: ["#142c35", "#142c35", "#142c35", "#142c35"],
  deck: "#2e4650",
  rail: "#638f9f",
});
const art = (atlas) => (atlas ? ATLAS : NEAR);

// A strip along the centre line as triangles, moved by (dx, dz). Its colours
// blend from side to side through `stops`: separate translucent strips would
// fight the water at atlas scale.
function ribbon(half, y, dx = 0, dz = 0, stops, tints, sample) {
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
    out = [],
    colors = [],
    tint = tints.map((c) => new T.Color(c).toArray()),
    across = (p, q, t) => [
      p[0] + (q[0] - p[0]) * t,
      y,
      p[2] + (q[2] - p[2]) * t,
    ];
  for (let i = 1; i < left.length; i++) {
    const a = [left[i - 1].x - dx, y, left[i - 1].z - dz],
      b = [right[i - 1].x - dx, y, right[i - 1].z - dz],
      c = [right[i].x - dx, y, right[i].z - dz],
      d = [left[i].x - dx, y, left[i].z - dz];
    for (let n = 1; n < stops.length; n++) {
      const u = stops[n - 1],
        v = stops[n];
      out.push(
        ...across(a, b, u),
        ...across(a, b, v),
        ...across(d, c, v),
        ...across(a, b, u),
        ...across(d, c, v),
        ...across(d, c, u),
      );
      for (const j of [n - 1, n, n, n - 1, n, n - 1]) colors.push(...tint[j]);
    }
  }
  return [out, { color: [colors, 3] }];
}

// A flat mesh from triangle positions. `finish` prepares its material.
export function flatSurface(
  parent,
  positions,
  material,
  attributes = {},
  finish = (m) => m,
) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  for (const [name, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new T.Float32BufferAttribute(data, size));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(
    geometry,
    finish(
      new T.MeshStandardMaterial({
        roughness: 0.96,
        side: T.DoubleSide,
        ...material,
      }),
    ),
  );
  mesh.userData.owned = true;
  mesh.userData.flat = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const riverForms = {
  bank({ parent: root }, { dx, dz, sample, atlas }) {
    const { bank, width } = parkRiver,
      whole = width + bank * 2,
      tints = art(atlas).bank,
      // Grass, bare silt and the wet edge, on both sides of the channel.
      side = [0, 0.3, 0.72, 1].map((t) => (t * bank) / whole);
    const [positions, attributes] = sample
      ? ribbon(
          bank / 2,
          RIVER_ART.bankY,
          dx,
          dz,
          [0, 0.3, 0.72, 1],
          tints,
          true,
        )
      : ribbon(
          whole / 2,
          RIVER_ART.bankY,
          dx,
          dz,
          [...side, ...side.map((t) => 1 - t).reverse()],
          [...tints, ...[...tints].reverse()],
        );
    flatSurface(
      root,
      positions,
      { vertexColors: true },
      attributes,
      atlas ? undefined : grain,
    );
  },
  river({ parent: root }, { dx, dz, sample, atlas }) {
    const [positions, attributes] = ribbon(
      sample ? 14 : parkRiver.width / 2,
      RIVER_ART.waterY,
      dx,
      dz,
      [0, 0.13, 0.54, 0.86, 1],
      art(atlas).channel,
      sample,
    );
    flatSurface(
      root,
      positions,
      { vertexColors: true, roughness: 0.82, metalness: 0.04 },
      attributes,
      atlas ? undefined : openWater,
    );
  },
  // A concrete girder bridge: footways behind a kerb, and railings of posts
  // with three bars each. The deck's top stays just under the road surface
  // the car drives on, so the girders stand in the water of this low river;
  // the Library shows them and a pier.
  bridge(
    batch,
    {
      cx = 0,
      cz = 0,
      heading = 0,
      width = regionalDesign.roadWidth + 2 * regionalDesign.verge,
      span = 32,
      atlas,
      sample,
    },
  ) {
    const { deck, rail } = art(atlas);
    if (atlas) {
      const b = new Frame(batch).at(cx, 0, cz, heading);
      b.box(0, -0.14, 0, width, 0.3, span, deck, "concrete");
      for (const side of [-1, 1])
        b.box((side * width) / 2, 0.55, 0, 0.35, 1.1, span, rail, "concrete");
      return;
    }
    const m = machine(batch, { sample }, [cx, 0, cz], heading),
      slab = m.part("Deck slab", 0),
      sides = m.part("Footways and railings", 1.4),
      under = m.part("Girders and pier", -2.4),
      road = regionalDesign.roadWidth;
    slab.box(0, -0.14, 0, width, 0.3, span, deck, "concrete");
    if (sample) {
      slab.box(0, 0.02, 0, road, 0.03, span, "#676d6c", "asphalt");
      for (const s of [-1, 1])
        slab.box(s * (road / 2 - 0.22), 0.04, 0, 0.12, 0.012, span, "#e9e4cf");
      for (let z = -span / 2 + 3; z < span / 2; z += 8)
        slab.box(0, 0.04, z, 0.1, 0.012, 3.2, "#e9e4cf");
    }
    for (const s of [-1, 1]) {
      const inner = road / 2 + 0.9,
        outer = width / 2;
      sides.box(
        (s * (inner + outer)) / 2,
        0.11,
        0,
        outer - inner,
        0.22,
        span,
        "#b4b0a4",
        "concrete",
      );
      sides.box(
        s * (inner + 0.08),
        0.13,
        0,
        0.16,
        0.26,
        span,
        "#e9e4d3",
        "kerbstone",
      );
      const n = Math.round(span / 1.5);
      for (let i = 0; i <= n; i++) {
        const z = -span / 2 + 0.12 + ((span - 0.24) * i) / n;
        sides.box(s * (outer - 0.14), 0.76, z, 0.2, 1.1, 0.2, rail, "concrete");
        sides.box(
          s * (outer - 0.14),
          1.33,
          z,
          0.25,
          0.05,
          0.25,
          rail,
          "concrete",
        );
      }
      for (const y of [0.55, 0.85, 1.15])
        sides.box(s * (outer - 0.14), y, 0, 0.12, 0.13, span, rail, "concrete");
      // Steel joints where the spans meet.
      for (const z of [-span / 2 + 0.06, span / 2 - 0.06])
        sides.box(s * (road / 2 + 0.45), 0.02, z, 0.9, 0.03, 0.1, "#4b5456");
    }
    if (sample) {
      for (const x of [-4.2, -1.4, 1.4, 4.2]) {
        under.box(x, -1.0, 0, 0.45, 1.42, span - 0.6, "#a9a599", "concrete");
        under.box(x, -1.62, 0, 0.62, 0.24, span - 0.6, "#a9a599", "concrete");
      }
      for (const z of [-span / 3, 0, span / 3])
        under.box(0, -0.9, z, 8.6, 0.9, 0.25, "#a09c90", "concrete");
      under.box(0, -2.2, 0, 10.4, 0.9, 1.5, "#b0aca0", "concrete");
      for (const x of [-4, 0, 4])
        under.cyl(x, -4.6, 0, 1.1, 4, 1.1, "#a39f93", "concrete");
    }
    m.finish();
  },
};
