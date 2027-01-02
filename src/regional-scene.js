import * as T from "three";
import { regionalDesign } from "../core/park-region.js";
import { regionalPose } from "../shared/region-road.js";
import { Batch, disposeGroup } from "./render-kit.js";
import {
  roadPieces,
  roadsidePlots,
  signPlace,
} from "../shared/road-clearance.js";
import { riverSurfaces } from "./river-art.js";
import { drawOutdoor } from "./outdoor-forms.js";

// The top of the ground beside the road, in metres.
const GROUND = -0.25;
const { chunkLength } = regionalDesign;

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
  drawOutdoor(terrain, "terrain", {
    x: (x0 + x1) / 2,
    y: GROUND - 0.21,
    z: (z0 + z1) / 2,
    w: x1 - x0 + 2 * range,
    h: 0.42,
    l: z1 - z0 + 2 * range,
    col: "#707f52",
  });
  terrain.flush(false);
  // The river, with a bridge where the route crosses it (request 181).
  riverSurfaces(root, {
    roads: roadPieces(centre.points),
    dx: source.origin.x,
    dz: source.origin.z,
  });
  // The direction signs stand on the verge just outside each campus.
  const signs = [
    [signPlace(centre, 0, centre.length), "Regional road"],
    [signPlace(centre, centre.length, 0), "Gate and shuttle stop"],
  ].filter(([place]) => place);

  function pavement(tile, distances) {
    drawOutdoor(tile, "regional", { centre, distances, local });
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
      b.floorPaint(
        (p.x + next.x) / 2,
        0.035,
        (p.z + next.z) / 2,
        0.12,
        3.2,
        "#e7dfbd",
        Math.atan2(next.x - p.x, next.z - p.z),
      );
    }
    for (const plot of roadsidePlots(centre, first, last, index)) {
      const { x, z } = local(plot),
        { heading, seed } = plot;
      const kind =
        plot.kind === "tree"
          ? plot.form
          : plot.kind === "homestead"
            ? "home"
            : plot.kind === "pond"
              ? "pond"
              : "crops";
      drawOutdoor(b, kind, {
        ...plot,
        x,
        z,
        heading,
        seed,
        base: GROUND,
        distant: true,
      });
    }
    for (const [place, caption] of signs) {
      if (place.at < first || place.at >= last) continue;
      const { x, z } = local(place);
      drawOutdoor(b, "direction", {
        x,
        z,
        heading: place.heading,
        name: destination.name,
        caption,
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
