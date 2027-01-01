import { CAMPUS_ROAD } from "../core/yard-layout.js";
import { GATEHOUSE } from "../core/world.js";
import { scatter } from "../core/scatter.js";
import {
  clearOfRoads,
  keepClear,
  inPlot,
  campusPlots,
} from "./road-clearance.js";
import { inRiver } from "./river.js";

// Design dimensions. Leave junctions and crossings open through the kerb
// and drain, even when an oversized line hall offsets its row of buildings.
const path = 1.8,
  crossing = 4.8;
export const approachDepth = 28;
export const stripes = {
  count: 8,
  width: crossing / 14,
  pitch: crossing / 8,
  inset: 0.325,
};
export function yardPlan(site, buildings = site.buildings) {
  const { roads, gate, bounds: b } = site;
  const streets = [],
    crossings = [],
    walks = [];
  if (!roads) return { streets, crossings, walks };
  const ew = CAMPUS_ROAD.eastWestWidth,
    ns = CAMPUS_ROAD.northSouthWidth;
  const south = roads.eastWest.at(-1);
  for (const { x, z } of buildings) {
    const row = roads.eastWest.find(
      (r) => Math.abs(r - z - approachDepth) < 0.01,
    );
    if (row !== undefined)
      crossings.push({ x, z: row, width: crossing, length: ew });
  }
  if (gate && gate.z - GATEHOUSE.apron.length / 2 > south + ew / 2) {
    const from = south + ew / 2,
      to = gate.z - GATEHOUSE.apron.length / 2;
    walks.push({
      x: gate.x + GATEHOUSE.lane.x,
      z: (from + to) / 2,
      w: path * 1.5,
      l: to - from,
    });
    crossings.push({
      x: gate.x + GATEHOUSE.lane.x,
      z: south,
      width: crossing,
      length: ew,
    });
  }
  function street(horizontal, axis, from, to, width, joins) {
    const gaps = joins.map((v) => [
      v - (horizontal ? ns : ew) / 2,
      v + (horizontal ? ns : ew) / 2,
    ]);
    const spans = (cuts) => {
      const out = [];
      let a = from;
      for (const [left, right] of [...cuts, [to, to]].sort(
        (p, q) => p[0] - q[0],
      )) {
        if (left > a)
          out.push([(a + Math.min(left, to)) / 2, Math.min(left, to) - a]);
        a = Math.max(a, right);
        if (a >= to) break;
      }
      return out;
    };
    const gapsAndStripes = [...gaps];
    if (horizontal)
      for (const c of crossings)
        if (c.z === axis)
          gapsAndStripes.push([c.x - c.width / 2, c.x + c.width / 2]);
    const rect = (v, offset, span, depth) =>
      horizontal
        ? { x: v, z: axis + offset, w: span, l: depth }
        : { x: axis + offset, z: v, w: depth, l: span };
    const edges = [];
    // Keep the existing north footway and give cross streets a path
    // on the side facing into the site.
    const side = horizontal ? -1 : axis < (b.x0 + b.x1) / 2 ? 1 : -1;
    for (const [v, length] of spans(gaps)) {
      walks.push(
        rect(
          v,
          horizontal ? -5 : (side * (width + path)) / 2,
          length,
          horizontal ? 2 : path,
        ),
      );
    }
    const clear = spans(gapsAndStripes);
    for (const [v, length] of clear) {
      for (const sign of [-1, 1]) {
        const offset = sign * (horizontal && sign < 0 ? 4 : width / 2);
        edges.push({
          kerb: rect(v, offset, length, 0.18),
          drain: rect(v, offset - sign * 0.2, length, 0.21),
        });
      }
    }
    const dashes = [];
    for (const [v, length] of clear)
      for (let u = v - length / 2 + 2; u < v + length / 2 - 1.5; u += 8)
        dashes.push(rect(u, 0, 3, 0.13));
    const parts = horizontal ? [[(from + to) / 2, to - from]] : spans(gaps);
    streets.push({
      horizontal,
      axis,
      from,
      to,
      width,
      edges,
      dashes,
      parts: parts.map(([v, length]) => rect(v, 0, length, width)),
    });
  }
  for (const z of roads.eastWest)
    street(true, z, b.x0 - 0.5, b.x1 + 0.5, ew, roads.northSouth);
  for (const x of roads.northSouth)
    street(
      false,
      x,
      b.z0 - CAMPUS_ROAD.northExtension,
      south - CAMPUS_ROAD.southInset,
      ns,
      roads.eastWest,
    );
  return { streets, walks, crossings };
}

// Only the strip outside the walkable fence can receive new trunks.
// The same exclusions apply at a regional road, river or neighbouring plot.
export function boundaryGarden(site) {
  const { bounds: b, origin, gate, roads } = site;
  const neighbours = campusPlots(site.slug),
    random = scatter(site.id + 195);
  const trees = [];
  function plant(x, z, horizontal) {
    const X = x + origin.x,
      Z = z + origin.z;
    if (
      (gate && Math.abs(x - gate.x) < 14 && z > gate.z) ||
      (roads?.northSouth.some((a) => Math.abs(a - x) < 6) && z < b.z0) ||
      (roads?.eastWest.some((a) => Math.abs(a - z) < 8) && !horizontal) ||
      !clearOfRoads(keepClear(), X, Z, 4) ||
      inRiver(X, Z, 4) ||
      inPlot(neighbours, X, Z, 4)
    )
      return;
    const seed = Math.floor(random() * 100000),
      species = ["palm", "narrow", "broadleaf", "narrow", "broadleaf"][
        seed % 5
      ];
    trees.push({ x, z, horizontal, seed, species, height: 6 + random() * 3.5 });
  }
  for (const x of [b.x0 - 1.7, b.x1 + 1.7])
    for (let z = b.z0 + 5; z < b.z1 - 4; z += 9.5) plant(x, z, false);
  for (const z of [b.z0 - 2, b.z1 + 2])
    for (let x = b.x0 + 6; x < b.x1 - 5; x += 10.5) plant(x, z, true);
  return trees;
}
