import * as T from "three";
import { regionalDesign } from "../core/park-region.js";
import { regionalPose } from "../shared/region-road.js";
import { Batch, disposeGroup, label, sign } from "./render-kit.js";
import {
  ROADSIDE,
  roadPieces,
  roadsidePlots,
  signPlace,
} from "../shared/road-clearance.js";
import { riverSurfaces } from "./river-art.js";
import { homestead, plantTree } from "./roadside-art.js";

const colours = ["#73834d", "#88905a", "#536a46", "#7d8b53"];
// The top of the ground beside the road, in metres.
const GROUND = -0.25;
const { roadWidth, chunkLength } = regionalDesign;

// The ride between two campuses. Roadside plots come from shared/road-clearance.js,
// which keeps them off every road, and disappear behind the view horizon.
export function regionalScene(scene, route, source, destination, range) {
  // The road is drawn along its centre line; the car keeps to its left.
  const { centre } = route,
    [open, shut] = centre.open;
  const root = new T.Group();
  root.name = "Regional road corridor";
  scene.add(root);
  const tiles = new Map();
  const local = (p) => ({
    ...p,
    x: p.x - source.origin.x,
    z: p.z - source.origin.z,
  });
  const points = centre.points.map(local);
  const xs = points.map(({ x }) => x),
    zs = points.map(({ z }) => z);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    z0 = Math.min(...zs),
    z1 = Math.max(...zs);
  const terrain = new Batch(root);
  terrain.box(
    (x0 + x1) / 2,
    GROUND - 0.21,
    (z0 + z1) / 2,
    x1 - x0 + 2 * range,
    0.42,
    z1 - z0 + 2 * range,
    "#707f52",
    "foliage",
  );
  terrain.flush(false);
  // The river, with a bridge where the route crosses it (request 181).
  riverSurfaces(
    root,
    undefined,
    roadPieces(centre.points),
    source.origin.x,
    source.origin.z,
  );
  // The direction signs stand on the verge just outside each campus.
  const signs = [
    [signPlace(centre, 0, centre.length), "Regional road"],
    [signPlace(centre, centre.length, 0), "Gate and shuttle stop"],
  ].filter(([place]) => place);

  function pavement(tile, distances) {
    const positions = [],
      indices = [];
    for (const [i, metres] of distances.entries()) {
      const p = local(regionalPose(centre, metres));
      const before = local(regionalPose(centre, metres - 0.15));
      const after = local(regionalPose(centre, metres + 0.15));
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
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    );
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

  function makeTile(index) {
    const tile = new T.Group();
    root.add(tile);
    const b = new Batch(tile);
    const first = index * chunkLength;
    const last = Math.min(first + chunkLength, centre.length);
    // Inside a fence the car runs on that campus's own paving.
    const from = Math.max(first, open),
      to = Math.min(last, shut);
    if (to > from)
      pavement(tile, [
        from,
        ...centre.distances.filter((p) => p > from && p < to),
        to,
      ]);
    for (let start = Math.ceil(from / 8) * 8; start + 3.2 <= to; start += 8) {
      const p = local(regionalPose(centre, start));
      const next = local(regionalPose(centre, start + 3.2));
      b.beam([p.x, 0.035, p.z], [next.x, 0.035, next.z], 0.095, "#e7dfbd");
    }
    for (const plot of roadsidePlots(centre, first, last, index)) {
      const { x, z } = local(plot),
        { heading, seed } = plot;
      if (plot.kind === "tree")
        plantTree(b, plot.form, x, z, plot.height, GROUND, seed);
      else if (plot.kind === "homestead")
        homestead(b, x, z, heading, GROUND, seed, plot.side);
      else if (plot.kind === "pond") {
        const { width, depth } = ROADSIDE.pond;
        b.box(
          x,
          -0.17,
          z,
          width,
          0.04,
          depth,
          "#617f77",
          "glazing",
          0,
          heading,
        );
      } else {
        const c = Math.cos(heading),
          s = Math.sin(heading);
        for (let row = -2; row <= 2; row++)
          b.box(
            x + row * c * 2.3,
            -0.13,
            z - row * s * 2.3,
            1.4,
            0.08,
            ROADSIDE.crops.depth,
            colours[(row + 2) % colours.length],
            "foliage",
            0,
            heading,
          );
      }
    }
    for (const [place, caption] of signs) {
      if (place.at < first || place.at >= last) continue;
      const { x, z } = local(place);
      b.box(x, 1.15, z, 0.11, 2.3, 0.11, "#a6aca2", "metal");
      sign(tile, x, 2.1, z, 2.35, 0.56, label(destination.name, caption), {
        ry: place.heading,
      });
    }
    b.flush(false);
    return tile;
  }

  return {
    update(driven) {
      const distance = (driven / route.length) * centre.length;
      const first = Math.floor(Math.max(0, distance - range) / chunkLength);
      const last =
        Math.ceil(Math.min(centre.length, distance + range) / chunkLength) - 1;
      for (const [id, tile] of tiles)
        if (id < first || id > last) {
          disposeGroup(tile);
          tiles.delete(id);
        }
      for (let id = first; id <= last; id++)
        if (!tiles.has(id)) tiles.set(id, makeTile(id));
    },
    dispose: () => disposeGroup(root),
  };
}
