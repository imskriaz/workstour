import {
  outdoorObjects,
  registerOutdoorForms,
} from "../core/outdoor-objects.js";
import { Batch, sign, label } from "./render-kit.js";
import { gardenForms } from "./outdoor-planting.js";
import { gardenBedForms } from "./outdoor-garden.js";
import { landingForms } from "./outdoor-landing.js";
import { riverForms } from "./outdoor-river.js";
import { landForms } from "./outdoor-land.js";
import { routeForm, atlasRoad, trunk } from "./outdoor-route.js";
import { pavingForms } from "./outdoor-paving.js";
import { boundaryForms } from "./outdoor-boundary.js";
import { serviceForms } from "./outdoor-services.js";
import { roofForms } from "./outdoor-roof.js";
import { drawCart, CART_COLOURS } from "./outdoor-cart.js";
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
  roofForms,
  {
    building: buildingForm,
    stair: stairForm,
    sky: skyForm,
    truck: truckForm,
    trunk,
    cart: ({ parent }, { wheels }) => drawCart(parent, wheels),
    regional: (b, p) =>
      p.roadside ? atlasRoad(b.parent, p.roadside, p.surface) : routeForm(b, p),
    direction(
      b,
      { x = 0, z = 0, heading = 0, name = "Regional road", caption = "" },
    ) {
      const tile = b.parent;
      b.box(x, 1.15, z, 0.11, 2.3, 0.11, "#a6aca2", "metal");
      sign(
        tile,
        x + 0.062 * Math.sin(heading),
        2.1,
        z + 0.062 * Math.cos(heading),
        2.35,
        0.56,
        label(name, caption),
        {
          ry: heading,
        },
      );
    },
    // Design dimensions for unplaced catalogue examples.
    shop(b) {
      b.box(0, 1.5, 0, 4, 3, 3, "#b4825c", "brick");
      b.box(0, 3, 0, 4.4, 0.13, 3.5, "#758987", "metal");
      b.box(0, 1.25, 1.52, 3.3, 2.5, 0.1, "#5b716e", "metal");
      for (let i = 0; i < 12; i++)
        b.box(0, 0.12 + i * 0.2, 1.59, 3.3, 0.04, 0.06, "#43565b", "metal");
      b.box(0, 2.68, 2, 3.8, 0.1, 1.2, "#38716b", "metal", 0.23);
    },
    stop(b) {
      b.box(0, 1.15, 0, 0.11, 2.3, 0.11, CART_COLOURS.steel, "metal");
      b.box(0, 2.08, 0, 1.25, 0.62, 0.12, "#3b6965");
      sign(b.parent, 0, 2.08, 0.066, 1.23, 0.6, label("Cart stop"), {
        width: 340,
      });
      b.box(0, 1.13, 0, 0.51, 0.49, 0.2, CART_COLOURS.chassis);
      b.cyl(0, 1.17, 0.106, 0.17, 0.04, 0.17, "#edd39a", "metal", Math.PI / 2);
    },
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
  ghat: [0.65, 0.35, -1],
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
