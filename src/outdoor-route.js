import * as T from "three";
import { paint } from "./render-kit.js";
import { tileSpan } from "./yard-surfaces.js";
import { regionalDesign } from "../core/park-region.js";
import { regionalPose } from "../shared/region-road.js";
const { roadWidth, verge } = regionalDesign;
// How a road beyond the fence is finished. Design values in metres, in the
// manner of a Bangladeshi regional road: a bituminous carriageway, a painted
// line near each edge, and earthen shoulders that fall away to the fields.
const FINISH = Object.freeze({
  asphalt: "#676d6c",
  earth: "#a3906c",
  paint: "#e9e4cf",
  line: 0.12,
  inset: 0.22,
  drop: 0.24,
});
const tinted = new Map();
// One material for each finish, kept between rides and never owned by a tile.
function finish(surface, color) {
  if (!tinted.has(surface)) {
    const source = paint(surface),
      own = source.clone();
    // The pieces of a batch tile their picture per instance; a ribbon has its
    // own coordinates in metres.
    own.color.set(color);
    tinted.set(surface, own);
  }
  return tinted.get(surface);
}
// A band along the road between two offsets, each with its own height.
function band(tile, stations, [u0, y0], [u1, y1], surface, color) {
  const span = tileSpan[surface] ?? 1,
    positions = [],
    uv = [],
    indices = [];
  stations.forEach(({ x, z, cos, sin, at }, i) => {
    for (const [u, y] of [
      [u0, y0],
      [u1, y1],
    ]) {
      positions.push(x + u * cos, y, z - u * sin);
      uv.push(u / span, at / span);
    }
    if (i)
      indices.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Seen from above, whichever way its corners were taken.
  if (geometry.getAttribute("normal").getY(0) < 0) {
    geometry.setIndex(indices.reverse());
    geometry.computeVertexNormals();
  }
  const mesh = new T.Mesh(geometry, finish(surface, color));
  mesh.userData.ownGeometry = true;
  mesh.userData.flat = true;
  mesh.receiveShadow = true;
  tile.add(mesh);
}
export function routeForm(
  { parent: tile },
  { distances = [0, 32], centre, local = (p) => p },
) {
  const point = (d) =>
      centre ? local(regionalPose(centre, d)) : { x: 0, z: d },
    stations = distances.map((at) => {
      const { x, z } = point(at),
        before = point(at - 0.15),
        after = point(at + 0.15),
        tangent = Math.atan2(before.x - after.x, before.z - after.z);
      return { x, z, at, cos: Math.cos(tangent), sin: Math.sin(tangent) };
    }),
    half = roadWidth / 2,
    top = 0.022;
  band(tile, stations, [-half, top], [half, top], "asphalt", FINISH.asphalt);
  for (const side of [-1, 1]) {
    const line = side * (half - FINISH.inset);
    band(
      tile,
      stations,
      [line, top + 0.012],
      [line - side * FINISH.line, top + 0.012],
      "enamel",
      FINISH.paint,
    );
    band(
      tile,
      stations,
      [side * half, top - 0.004],
      [side * (half + verge), top - FINISH.drop],
      "earth",
      FINISH.earth,
    );
  }
}
// The atlas draws the same roads in the colours of its map.
export function atlasRoad(root, roadside, surface) {
  for (const { width, height, color } of [
    { width: roadWidth + verge * 2, height: -0.19, color: "#1e3740" },
    { width: roadWidth, height: -0.135, color: "#324f5a" },
  ]) {
    const road = [];
    for (const { x, z, dx, dz, length } of roadside) {
      const half = width / 2;
      const u = (dz * half) / length,
        v = (-dx * half) / length;
      const a = [x + u, height, z + v],
        b = [x - u, height, z - v],
        c = [x + dx - u, height, z + dz - v],
        d = [x + dx + u, height, z + dz + v];
      road.push(...a, ...b, ...c, ...a, ...c, ...d);
      // Round the joins so the shoulder is continuous around the bend.
      for (const [px, pz] of [
        [x, z],
        [x + dx, z + dz],
      ])
        for (let i = 0; i < 12; i++) {
          const start = (i * Math.PI) / 6,
            end = ((i + 1) * Math.PI) / 6;
          road.push(
            px,
            height,
            pz,
            px + Math.cos(end) * half,
            height,
            pz + Math.sin(end) * half,
            px + Math.cos(start) * half,
            height,
            pz + Math.sin(start) * half,
          );
        }
    }
    surface(root, road, { color });
  }
}
import { ROAD } from "../shared/region-layout.js";
export function trunk(
  batch,
  {
    span = 32,
    middle = 16,
    heading = 0,
    from = 1,
    to = 33,
    road = { x: 0, z: 0, dx: 0, dz: 32, length: 34 },
    origin = { x: 0, z: 0 },
  },
) {
  const ux = road.dx / road.length,
    uz = road.dz / road.length;
  for (const [top, width, overlap, colour, surface] of [
    [ROAD.verge, roadWidth + verge * 2, roadWidth / 2, FINISH.earth, "earth"],
    [ROAD.carriageway, roadWidth, roadWidth / 4, FINISH.asphalt, "asphalt"],
  ]) {
    // Pieces run on a little at a join, but never in through a fence.
    const back = from > 0 ? 0 : overlap,
      on = to < road.length ? 0 : overlap,
      at = (middle + (on - back) / 2) / road.length;
    batch.box(
      road.x + road.dx * at - origin.x,
      top - ROAD.depth / 2,
      road.z + road.dz * at - origin.z,
      width,
      ROAD.depth,
      span + back + on,
      colour,
      surface,
      0,
      heading,
    );
  }
  // Lines stop short of a join, where another road's surface may cross.
  const start = Math.max(0, middle - span / 2) + (from > 0 ? 0 : roadWidth),
    end =
      Math.min(road.length, middle + span / 2) -
      (to < road.length ? 0 : roadWidth),
    mark = (at, across, wide, long) =>
      batch.floorPaint(
        road.x + ux * at + uz * across - origin.x,
        ROAD.carriageway + 0.018,
        road.z + uz * at - ux * across - origin.z,
        wide,
        long,
        FINISH.paint,
        heading,
      );
  if (end - start < 1) return;
  for (const side of [-1, 1])
    mark(
      (start + end) / 2,
      side * (roadWidth / 2 - FINISH.inset),
      FINISH.line,
      end - start,
    );
  for (let at = start + 1.6; at + 1.6 <= end; at += 8) mark(at, 0, 0.1, 3.2);
}
