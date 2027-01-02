import {
  outdoorObjects,
  registerOutdoorForms,
} from "../core/outdoor-objects.js";
import { Batch } from "./render-kit.js";
import { gardenForms } from "./outdoor-planting.js";
import { gardenBedForms } from "./outdoor-garden.js";
import { landingForms } from "./outdoor-landing.js";
import { riverForms } from "./outdoor-river.js";
import { landForms } from "./outdoor-land.js";
import { routeForm, atlasRoad, trunk } from "./outdoor-route.js";
import { pavingForms } from "./outdoor-paving.js";
import { boundaryForms } from "./outdoor-boundary.js";
import { serviceForms } from "./outdoor-services.js";
import { machineForms } from "./outdoor-machines.js";
import { drawCart } from "./outdoor-cart.js";
import { shopForm } from "./outdoor-shop.js";
import { directionForm, stopForm } from "./outdoor-signs.js";
import { truckForm } from "./outdoor-traffic.js";
import { skyForm } from "./outdoor-sky.js";
import { buildingForm, stairForm } from "./outdoor-building.js";

export const outdoorForms = registerOutdoorForms(outdoorObjects, [
  gardenForms,
  gardenBedForms,
  landingForms,
  riverForms,
  landForms,
  pavingForms,
  boundaryForms,
  serviceForms,
  machineForms,
  {
    building: buildingForm,
    stair: stairForm,
    sky: skyForm,
    truck: truckForm,
    trunk,
    cart: ({ parent }, { wheels }) => drawCart(parent, wheels),
    regional: (b, p) =>
      p.roadside ? atlasRoad(b.parent, p.roadside, p.surface) : routeForm(b, p),
    direction: directionForm,
    // Design dimensions for unplaced catalogue examples.
    shop: shopForm,
    stop: stopForm,
  },
]);
// Scene callers keep their existing shared batch. A viewer owns a fresh group.
export function drawOutdoor(target, id, options) {
  const form = outdoorForms.get(id);
  if (!form) throw Error("Unknown outdoor form " + id);
  const owned = target.isObject3D;
  const batch = owned ? new Batch(target) : target;
  const opts = options ?? { sample: true };
  if (opts.sample) sampleContext(batch, id, opts);
  const result = form(batch, opts);
  if (owned) batch.flush();
  return result;
}

// Show the working side of each installation before a visitor orbits it.
const viewpoints = {
  gate: [0.35, 0.12, -1],
  header: [0.5, 0.3, 1],
  shop: [0.55, 0.3, 1],
  home: [-1, 0.46, -0.6],
  booth: [-0.64, 0.4, -1],
  dock: [1, 0.36, 0.53],
  pump: [0.54, 0.38, -1],
  welfare: [-0.42, 0.38, -1],
  switchgear: [0.48, 0.35, -1],
  generator: [0.5, 0.4, -1],
  truck: [0.78, 0.42, -1],
  launch: [1, 0.45, 0.55],
  nouka: [1, 0.35, 0.48],
  bridge: [1, 0.44, 0.64],
  ghat: [0.5, 0.42, 1],
  jetty: [0.75, 0.5, 1],
  footbridge: [0.56, 0.28, 1],
  building: [0.55, 0.38, 1],
  boilerhouse: [0.52, 0.25, -1],
  cable: [0.35, 0.45, 1],
  stair: [-0.82, 0.56, 1],
  direction: [0.3, 0.25, 1],
};
export function outdoorView(id, size) {
  return (
    viewpoints[id] ?? [
      size.x > size.z * 3 ? 0.15 : 0.58,
      size.y < Math.max(size.x, size.z) * 0.3 ? 1.6 : 0.5,
      1,
    ]
  );
}

// Design sample extents. Thin paint needs its road surface to show contrast.
// Attach context only to the isolated specimen, never to a scene placement.
function sampleContext(batch, id, opts) {
  if (id === "street") {
    opts.y = -0.09;
    for (let z = -12; z <= 12; z += 8)
      drawOutdoor(batch, "dash", { z, y: 0.024 });
    for (const x of [-4, 4]) drawOutdoor(batch, "kerb", { x, l: 32, y: 0.029 });
  }
  if (id === "crossing" || id === "dash") {
    drawOutdoor(batch, "street", {
      w: id === "crossing" ? 10 : 1.7,
      l: id === "crossing" ? 8 : 4.5,
      y: -0.1,
    });
  }
  if (id === "kerb" || id === "drain") {
    drawOutdoor(batch, "street", { w: 1.25, x: -0.45, l: 8, y: -0.1 });
    drawOutdoor(batch, "walk", { w: 0.95, x: 0.65, l: 8, y: -0.09 });
    Object.assign(opts, {
      l: 8,
      y: 0.03,
      drain: { x: 0, z: 0, w: 0.21, l: 8 },
    });
  }
  if (id === "cable") {
    drawOutdoor(batch, "pole", { x: 0 });
    drawOutdoor(batch, "pole", { x: 32 });
  }

  if (id === "header") opts.bounds = { x0: -21, x1: 20, z0: 0 };
}
