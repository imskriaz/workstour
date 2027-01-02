// What may stand beside a regional road. Trees, houses, poles and field
// bunds are scenery, so nothing stops a car from driving through one: they
// are kept off the road where they are placed (request 302). The landscape
// round a campus, the ride between campuses and both maps ask here.
// Everything is in park metres.
import { inside } from "../core/boxes.js";
import { clamp } from "../core/math.js";
import { regionalDesign } from "../core/park-region.js";
import { WORLD } from "../core/world.js";
import {
  regionalJunctions,
  regionalPose,
  regionalRoads,
} from "./region-road.js";
import { inRiver } from "./river.js";
import { scatter } from "../core/scatter.js";

const { roadWidth, verge, plotMargin, junctionClear } = regionalDesign;

// A polyline of points as straight pieces { x, z, dx, dz, length }.
export const roadPieces = (points) =>
  points
    .slice(1)
    .map((b, i) => {
      const { x, z } = points[i],
        dx = b.x - x,
        dz = b.z - z;
      return { x, z, dx, dz, length: Math.hypot(dx, dz) };
    })
    .filter(({ length }) => length > 0);

let network;
// Every trunk road and gate road of the park.
export const roadNetwork = () =>
  (network ??= Object.freeze(regionalRoads().flatMap(roadPieces)));

let openGround;
// The same roads with the ground round every junction, for whatever is
// planted or built: drivers see across a junction and a turning car has room.
export const keepClear = () =>
  (openGround ??= Object.freeze(
    roadNetwork().concat(
      regionalJunctions().map(({ x, z }) => ({
        x,
        z,
        dx: 0,
        dz: 0,
        length: 0,
        pad: junctionClear,
      })),
    ),
  ));

// Whether a campus is one of the park's, joined to the others by road. The
// compact regression park stands alone.
export const onRoadNetwork = (slug) =>
  WORLD.campuses.slice(1).some((campus) => campus.slug === slug);

function pieceDistance(piece, x, z) {
  if (!piece.length) return Math.hypot(x - piece.x, z - piece.z) - piece.pad;
  const t = clamp(
    ((x - piece.x) * piece.dx + (z - piece.z) * piece.dz) / piece.length ** 2,
    0,
    1,
  );
  return Math.hypot(x - piece.x - t * piece.dx, z - piece.z - t * piece.dz);
}

// The pieces that come within `reach` metres of a box, so that a scene with
// thousands of plants measures only the roads around it.
export function piecesNear(pieces, { x0, x1, z0, z1 }, reach) {
  return pieces.filter(
    (p) =>
      Math.min(p.x, p.x + p.dx) < x1 + reach &&
      Math.max(p.x, p.x + p.dx) > x0 - reach &&
      Math.min(p.z, p.z + p.dz) < z1 + reach &&
      Math.max(p.z, p.z + p.dz) > z0 - reach,
  );
}

// Metres from a point to the nearest edge of a carriageway, negative on it.
export function roadGap(pieces, x, z) {
  let nearest = Infinity;
  for (const piece of pieces)
    nearest = Math.min(nearest, pieceDistance(piece, x, z));
  return nearest - roadWidth / 2;
}

// Whether something `radius` metres round stands clear of every carriageway
// and its verge.
export function clearOfRoads(pieces, x, z, radius) {
  const least = verge + radius,
    // A hair more than needed, so that rounding never skips a road here.
    reach = least + roadWidth / 2 + 1e-6;
  for (const p of pieces) {
    // Nearly every road is too far off to matter: its box says so cheaply.
    const pad = reach + (p.pad ?? 0);
    if (
      (p.dx < 0 ? x > p.x + pad : x < p.x - pad) ||
      (p.dx < 0 ? x < p.x + p.dx - pad : x > p.x + p.dx + pad) ||
      (p.dz < 0 ? z > p.z + pad : z < p.z - pad) ||
      (p.dz < 0 ? z < p.z + p.dz - pad : z > p.z + p.dz + pad)
    )
      continue;
    if (pieceDistance(p, x, z) - roadWidth / 2 < least) return false;
  }
  return true;
}

// The grounds of the public campuses, except those named.
export const campusPlots = (...except) =>
  WORLD.campuses.slice(1).flatMap(({ slug, bounds: b, origin: o }) =>
    except.includes(slug)
      ? []
      : [
          {
            slug,
            x0: o.x + b.x0,
            x1: o.x + b.x1,
            z0: o.z + b.z0,
            z1: o.z + b.z1,
          },
        ],
  );
export const inPlot = (plots, x, z, margin) =>
  plots.some((plot) => inside(x, z, plot, margin));

// The parts of a strip that `free(x, z, radius)` allows. The strip runs from
// `from` to `to`; `at` gives the position along it. Most strips lie far from
// any road and come back whole.
export function clearRuns(free, from, to, at, radius, step = 1) {
  if (free(...at((from + to) / 2), (to - from) / 2 + radius))
    return [[from, to]];
  const runs = [],
    parts = Math.max(1, Math.ceil((to - from) / step)),
    size = (to - from) / parts;
  for (let i = 0; i < parts; i++) {
    const a = from + i * size;
    if (!free(...at(a + size / 2), radius + size / 2)) continue;
    const last = runs.at(-1);
    if (last && Math.abs(last[1] - a) < 1e-6) last[1] = a + size;
    else runs.push([a, a + size]);
  }
  return runs;
}

// The planting and plots along a ride, in metres. Design values: no measured
// Bangladesh cross-section has been compared yet.
export const ROADSIDE = Object.freeze({
  spacing: 16,
  first: 8,
  // Trees are planted unevenly: this share is missing, and each stands up to
  // `along` and `back` metres out of line.
  gap: 0.16,
  along: 5,
  back: 3.5,
  // From the verge to the near side of a homestead, pond or field.
  plot: 15,
  homestead: 8.5,
  pond: Object.freeze({ width: 17, depth: 12 }),
  crops: Object.freeze({ width: 10.6, depth: 12 }),
  homes: 0.62,
  bank: Object.freeze({ tree: 16, plot: 12 }),
});
// How often each form of tree stands beside a road, and its height. The
// spread is a share of the height, as the art draws it.
export const ROAD_TREES = Object.freeze([
  Object.freeze({ form: "broadleaf", share: 0.45, h: [7, 9.8], spread: 0.54 }),
  Object.freeze({ form: "narrow", share: 0.35, h: [8, 12], spread: 0.27 }),
  Object.freeze({ form: "palm", share: 0.2, h: [8, 11.5], spread: 0.27 }),
]);

const plotRadius = (kind) =>
  kind === "homestead"
    ? ROADSIDE.homestead
    : Math.hypot(ROADSIDE[kind].width, ROADSIDE[kind].depth) / 2;

// The trees and plots beside one length of a road's centre line, each clear
// of the road driven, of every other road, of the campuses and of the river.
export function roadsidePlots(line, first, last, index) {
  const pieces = keepClear().concat(roadPieces(line.points)),
    plots = campusPlots(),
    found = [],
    edge = roadWidth / 2 + verge;
  for (
    let start = first + ROADSIDE.first;
    start < last;
    start += ROADSIDE.spacing
  )
    for (const side of [-1, 1]) {
      const post = regionalPose(line, start),
        seed = Math.abs(Math.round(post.x * 16 + post.z * 19 + side * 7)),
        random = scatter(seed);
      const add = (kind, metres, depth, radius, bank, extra) => {
        const p = regionalPose(line, clamp(metres, first, last)),
          x = p.x + Math.cos(p.heading) * depth * side,
          z = p.z - Math.sin(p.heading) * depth * side;
        if (
          inPlot(plots, x, z, plotMargin + radius) ||
          inRiver(x, z, bank) ||
          !clearOfRoads(pieces, x, z, radius)
        )
          return;
        found.push({
          kind,
          x,
          z,
          radius,
          side,
          seed,
          heading: p.heading,
          ...extra,
        });
      };
      if (random() > ROADSIDE.gap) {
        const pick = random();
        let share = 0;
        const { form, h, spread } =
            ROAD_TREES.find((tree) => pick < (share += tree.share)) ??
            ROAD_TREES[0],
          height = h[0] + random() * (h[1] - h[0]),
          radius = height * spread;
        add(
          "tree",
          start + (random() - 0.5) * 2 * ROADSIDE.along,
          edge + radius + 0.1 + random() * ROADSIDE.back,
          radius,
          ROADSIDE.bank.tree,
          { form, height },
        );
      }
      // The two sides of a road differ, and change along it.
      const kind = ["crops", "homestead", "crops", "pond"][
          (index + (side > 0 ? 2 : 1)) % 4
        ],
        radius = plotRadius(kind);
      if (kind === "homestead" && random() > ROADSIDE.homes) continue;
      add(
        kind,
        start,
        edge +
          ROADSIDE.plot +
          radius +
          (kind === "homestead" ? random() * 9 : 0),
        radius,
        ROADSIDE.bank.plot,
      );
    }
  return found;
}

// Where a direction sign can stand beside a road, looking from `from`
// metres towards `to`: on the verge, as road signs do, outside every campus.
export function signPlace(line, from, to, radius = 0.4) {
  const pieces = roadNetwork().concat(roadPieces(line.points)),
    plots = campusPlots(),
    step = Math.sign(to - from) * 4 || 4;
  for (let at = from; (to - at) * step >= 0; at += step) {
    const p = regionalPose(line, at),
      out = roadWidth / 2 + verge,
      x = p.x + Math.cos(p.heading) * out,
      z = p.z - Math.sin(p.heading) * out;
    if (
      !inPlot(plots, x, z, 2) &&
      !inRiver(x, z, ROADSIDE.bank.tree) &&
      roadGap(pieces, x, z) >= verge / 2 + radius
    )
      return { at, x, z, heading: p.heading };
  }
  return null;
}
