import * as T from "three";
import { regionalDesign } from "../core/park-region.js";
import { regionalPose } from "../shared/region-road.js";
const { roadWidth } = regionalDesign;
export function routeForm(
  { parent: tile },
  { distances = [0, 32], centre, local = (p) => p },
) {
  const point = (d) =>
    centre ? local(regionalPose(centre, d)) : { x: 0, z: d };
  const positions = [],
    indices = [];
  for (const [i, metres] of distances.entries()) {
    const p = point(metres);
    const before = point(metres - 0.15);
    const after = point(metres + 0.15);
    const tangent = Math.atan2(before.x - after.x, before.z - after.z);
    for (const side of [-1, 1])
      positions.push(
        p.x + side * Math.cos(tangent) * roadWidth * 0.5,
        0.022,
        p.z - side * Math.sin(tangent) * roadWidth * 0.5,
      );
    if (i)
      indices.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const road = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: "#535f5c",
      roughness: 0.97,
      side: T.DoubleSide,
    }),
  );
  road.userData.owned = true;
  road.receiveShadow = true;
  tile.add(road);
}
export function atlasRoad(root, roadside, surface) {
  const { verge } = regionalDesign;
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
  const { verge } = regionalDesign;
  for (const [top, width, overlap, colour] of [
    [ROAD.verge, roadWidth + verge * 2, roadWidth / 2, "#aaa58a"],
    [ROAD.carriageway, roadWidth, roadWidth / 4, "#5f6866"],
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
      "concrete",
      0,
      heading,
    );
  }
}
