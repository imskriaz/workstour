import { Group } from "three";
import { Batch } from "./render-kit.js";
import { homestead, plantTree } from "./roadside-art.js";
import { parkRiver } from "../core/park-region.js";
import { inRiver } from "../shared/river.js";
import {
  campusPlots,
  clearOfRoads,
  clearRuns,
  inPlot,
  onRoadNetwork,
  keepClear,
  piecesNear,
} from "../shared/road-clearance.js";

// The ground beyond the fence: its top and how deep it is. Design values.
export const LANDSCAPE = Object.freeze({
  top: -0.22,
  depth: 0.4,
  // How far the ground runs past the fence, and the planted belt along it.
  ground: 244,
  belt: 130,
});
// A pole line runs between the fence and the road's shoulder, as roadside
// distribution lines do. Metres out from the fence. Design values.
const POLES = Object.freeze({ depth: 4, radius: 0.4, shift: 24 });
// Homesteads stand back from the road behind the first fields.
const HOMESTEAD = Object.freeze({ depth: 49, radius: 8.5, shift: 16 });

const leaves = ["#3a5840", "#4f6b3d", "#54784a", "#617e46", "#77884c"];
const crops = ["#89965a", "#a2a16a", "#748a50", "#91a663", "#817e59"];
const ground = "#6e8056";
const borderSteel = "#48616b";

// A low floodplain surrounds the park. These features sit beyond the walk limits.
export function perimeter(parent, site) {
  const gate = site.gate ?? { x: (site.bounds.x0 + site.bounds.x1) / 2 },
    limit = site.bounds;
  const group = new Group();
  group.name = "Landscape beyond the works";
  parent.add(group);
  const base = new Batch(group),
    { ground: reach, belt } = LANDSCAPE;
  base.box(
    (limit.x0 + limit.x1) / 2,
    LANDSCAPE.top - LANDSCAPE.depth / 2,
    (limit.z0 + limit.z1) / 2,
    limit.x1 - limit.x0 + 2 * reach,
    LANDSCAPE.depth,
    limit.z1 - limit.z0 + 2 * reach,
    ground,
    "foliage",
  );
  base.box(gate.x, -0.066, limit.z1 + 4.8, 8.2, 0.14, 9.6, "#5c6563");

  // The compact regression park joins no road, so a locked double gate
  // closes its opening. Anywhere else cars drive through it.
  const joined = onRoadNetwork(site.slug);
  if (!joined) {
    const boundary = limit.z1 + 0.1;
    for (const [from, to] of [
      [gate.x - 7, gate.x - 0.06],
      [gate.x + 0.06, gate.x + 9],
    ]) {
      const center = (from + to) / 2;
      for (const height of [0.46, 1.18])
        base.box(center, height, boundary, to - from, 0.105, 0.1, borderSteel);
      for (let x = from; x <= to; x += 1)
        base.box(x, 0.66, boundary, 0.09, 1.32, 0.1, borderSteel);
    }
    for (const x of [gate.x - 0.1, gate.x + 0.1])
      base.box(x, 1.16, boundary, 0.12, 0.27, 0.13, "#e1b966", "enamel");
  }
  base.flush(false);

  // Nothing here has a collision box, so whatever is planted or built keeps
  // off the regional roads and out of the neighbouring campuses.
  const { origin } = site,
    around = {
      x0: origin.x + limit.x0,
      x1: origin.x + limit.x1,
      z0: origin.z + limit.z0,
      z1: origin.z + limit.z1,
    },
    roads = joined ? piecesNear(keepClear(), around, reach) : [],
    neighbours = joined ? campusPlots(site.slug) : [];
  const free = (x, z, radius) =>
    clearOfRoads(roads, x + origin.x, z + origin.z, radius) &&
    !inPlot(neighbours, x + origin.x, z + origin.z, radius);

  let seed = 45107;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sections = [];
  const sides = [
    { horizontal: true, edge: limit.z1, road: true },
    { horizontal: true, edge: limit.z0, canal: true },
    { horizontal: false, edge: limit.x0 },
    { horizontal: false, edge: limit.x1, canal: true },
  ];
  for (const { horizontal, edge, road, canal } of sides) {
    const out = Math.sign(edge);
    const pos = (along, depth) =>
      horizontal ? [along, edge + depth * out] : [edge + depth * out, along];
    const start = horizontal
      ? Math.round((limit.x0 - belt) / 50) * 50
      : limit.z0;
    const end = horizontal ? Math.round((limit.x1 + belt) / 50) * 50 : limit.z1;
    // The nearest clear spot to `along`, or nothing within `shift` metres.
    const settle = (along, depth, radius, shift) => {
      for (let off = 0; off <= shift; off += 2)
        for (const at of [along + off, along - off])
          if (free(...pos(at, depth), radius)) return at;
      return null;
    };
    const poles = [];
    if (road)
      for (let part = start; part < end; part += 50)
        poles.push(settle(part + 25, POLES.depth, POLES.radius, POLES.shift));
    for (let part = start; part < end; part += 50) {
      const width = Math.min(50, end - part),
        mid = part + width / 2;
      const chunk = new Group();
      group.add(chunk);
      const batch = new Batch(chunk);
      // Where the river's bank begins, outwards from this part of the
      // fence: nothing is planted or built beyond it.
      let shore = Infinity;
      for (let d = 0; d < 220; d += 2) {
        const [x, z] = pos(mid, d);
        if (inRiver(x + site.origin.x, z + site.origin.z, parkRiver.bank)) {
          shore = d;
          break;
        }
      }
      const rect = (
        along,
        d,
        y,
        length,
        depth,
        height,
        tone,
        surf = "concrete",
      ) => {
        if (d + depth / 2 > shore) return;
        const [x, z] = pos(along, d);
        if (inPlot(neighbours, x + origin.x, z + origin.z, length / 2)) return;
        batch.box(
          x,
          y,
          z,
          horizontal ? length : depth,
          height,
          horizontal ? depth : length,
          tone,
          surf,
        );
      };
      // Raised strips - bunds, crop rows, canal banks - stop at a road.
      const strip = (along, d, y, length, depth, ...rest) => {
        for (const [a, b] of clearRuns(
          free,
          along - length / 2,
          along + length / 2,
          (u) => pos(u, d),
          depth / 2,
        ))
          rect((a + b) / 2, d, y, b - a, depth, ...rest);
      };
      const crown = (along, d, y, w, h, depth, tint, detail = true) => {
        if (d + depth / 2 > shore) return;
        const [x, z] = pos(along, d);
        if (!free(x, z, Math.max(w, depth) / 2)) return;
        batch.add(
          detail ? "crown" : "crownLow",
          x,
          y,
          z,
          w,
          h,
          depth,
          tint,
          "foliage",
          0.12,
          random() * 5,
        );
      };
      const tree = (along, d, h, form = "broadleaf") => {
        if (d + h * 0.3 > shore) return;
        const [x, z] = pos(along, d),
          seed = Math.floor(random() * 1e9);
        if (free(x, z, h * 0.54)) plantTree(batch, form, x, z, h, -0.23, seed);
      };

      rect(mid, 8, -0.24, width, 16, 0.17, "#7f8d61", "foliage");
      // The compact park has a road of its own along its front. A campus on
      // the network has its gate road, and a track round the fence.
      if (road && !joined) {
        rect(mid, 9.6, -0.12, width, 8.4, 0.15, "#998e72");
        rect(mid, 9.6, -0.091, width, 6.4, 0.12, "#5c6563");
        for (let along = part + 3; along < part + width; along += 12)
          rect(along, 9.6, -0.027, 2.6, 0.1, 0.012, "#c1b99d");
      } else {
        rect(mid, 8.5, -0.124, width, 3.1, 0.15, "#a39d7c");
      }
      if (canal) {
        rect(mid, 16, -0.176, width, 7.8, 0.08, "#5d827d", "water");
        for (const d of [11.8, 20.2])
          strip(mid, d, -0.127, width, 0.97, 0.24, "#87956e", "foliage");
      }
      for (let i = 0; i < 12; i++) {
        const along = part + random() * width,
          d = (canal ? 20.4 : 14.8) + random() * 2.8;
        crown(
          along,
          d,
          -0.08 + random() * 0.28,
          1.4 + random() * 2,
          0.55 + random() * 0.48,
          1.1 + random() * 1.3,
          leaves[i % leaves.length],
          false,
        );
      }
      for (let i = 0; i < 5; i++) {
        const along = part + ((i + 0.18 + random() * 0.62) * width) / 5;
        if (!road || Math.abs(along - gate.x) > 10)
          tree(
            along,
            (canal ? 23 : 16) + random() * 5,
            4.4 + random() * 5.5,
            ["broadleaf", "narrow", "broadleaf", "palm", "narrow"][i],
          );
      }

      // Earthen bunds divide individually planted plots and sit above the crop rows.
      let near = 27;
      for (let row = 0; row < 4; row++) {
        const depth = 11 + random() * 11;
        const split = part + width * (0.35 + random() * 0.3);
        for (const [left, right] of [
          [part, split],
          [split, part + width],
        ]) {
          const w = right - left,
            u = (left + right) / 2;
          const tint = crops[Math.floor(random() * crops.length)];
          rect(
            u,
            near + depth / 2,
            -0.184,
            w - 0.72,
            depth - 0.62,
            0.075,
            tint,
            "foliage",
          );
          for (let d = 1; d < depth - 0.56; d += 1.12)
            strip(u, near + d, -0.112, w - 0.92, 0.32, 0.075, tint, "foliage");
        }
        strip(mid, near, -0.105, width, 0.48, 0.2, "#928e66");
        // A bund across the plots runs outwards: cut it into short lengths.
        const lengths = Math.ceil(depth / 2);
        for (let i = 0; i < lengths; i++) {
          const d = near + ((i + 0.5) * depth) / lengths;
          if (free(...pos(split, d), depth / lengths / 2))
            rect(split, d, -0.105, 0.48, depth / lengths, 0.2, "#928e66");
        }
        near += depth;
      }

      const home =
        Math.floor((part - start) / 50) % 3 === 1 && shore > 60
          ? settle(mid, HOMESTEAD.depth, HOMESTEAD.radius, HOMESTEAD.shift)
          : null;
      if (home !== null) {
        // Its front looks at the works.
        const [x, z] = pos(home, HOMESTEAD.depth);
        homestead(
          batch,
          x,
          z,
          horizontal ? Math.PI / 2 : 0,
          LANDSCAPE.top,
          Math.floor(random() * 1e9),
          horizontal ? -out : out,
        );
        tree(home - 14, 51, 7.4);
        tree(home + 13, 55, 10.5, "palm");
      }
      for (let i = 0; i < 15; i++) {
        const along = part + ((i + random()) * width) / 15;
        const d = 105 + 14 * Math.sin((along + edge) / 22) + random() * 32;
        const h = 4.4 + random() * 5.6;
        crown(
          along,
          d,
          h * 0.44,
          6 + random() * 6,
          h,
          8,
          leaves[i % leaves.length],
          false,
        );
      }

      const index = Math.round((part - start) / 50),
        pole = poles[index] ?? null;
      if (pole !== null) {
        const [x, z] = pos(pole, POLES.depth),
          next = poles.slice(index + 1).find((at) => at !== null);
        batch.add("cylLow", x, 3.82, z, 0.2, 7.75, 0.2, "#b1ada0", "concrete");
        batch.box(x, 7.13, z, 0.16, 0.14, 1.62, "#666f70", "metal");
        for (const offset of [-0.64, 0, 0.64]) {
          batch.add("cylLow", x, 7.28, z + offset, 0.1, 0.23, 0.1, "#bdb6a4");
          if (next === undefined) continue;
          const line = (t) => [
            x + (next - pole) * t,
            7.35 - 4.4 * t * (1 - t),
            z + offset,
          ];
          for (let i = 0; i < 4; i++)
            batch.beam(
              line(i / 4),
              line((i + 1) / 4),
              0.023,
              "#4f5753",
              "metal",
              "cylLow",
            );
        }
      }
      batch.flush(false);
      const [x, z] = pos(mid, 54);
      sections.push({ chunk, x, z });
    }
  }
  return (player) => {
    for (const { chunk, x, z } of sections)
      chunk.visible = Math.hypot(player.x - x, player.z - z) < 205;
  };
}
