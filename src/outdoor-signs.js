import { sign, label } from "./render-kit.js";
import { CART_COLOURS } from "./outdoor-cart.js";

// Design dimensions in metres. These remain shelter-free roadside fittings.
const POST = 0.11;
const PLATE_WIDTH = 2.35;
const PLATE_HEIGHT = 0.56;

function directionPosts(batch, x, z, heading, height = 2.3) {
  const dx = Math.cos(heading);
  const dz = -Math.sin(heading);
  for (const side of [-1, 1]) {
    const px = x + side * 0.92 * dx;
    const pz = z + side * 0.92 * dz;
    batch.box(
      px,
      height / 2,
      pz,
      POST,
      height,
      POST,
      "#a6aca2",
      "enamel",
      0,
      heading,
    );
    batch.box(px, 0.05, pz, 0.28, 0.1, 0.28, "#8c928d", "concrete", 0, heading);
  }
}

export function directionForm(
  batch,
  { x = 0, z = 0, heading = 0, name = "Regional road", caption = "" } = {},
) {
  const tile = batch.parent;
  const nx = x + 0.062 * Math.sin(heading);
  const nz = z + 0.062 * Math.cos(heading);
  directionPosts(batch, x, z, heading);
  batch.box(
    x,
    2.1,
    z,
    PLATE_WIDTH + 0.12,
    PLATE_HEIGHT + 0.12,
    0.06,
    "#d7bd54",
    "enamel",
    0,
    heading,
  );
  batch.box(
    x,
    2.1,
    z - 0.045 * Math.cos(heading),
    PLATE_WIDTH + 0.2,
    PLATE_HEIGHT + 0.2,
    0.04,
    "#3c4d51",
    "enamel",
    0,
    heading,
  );
  for (const side of [-1, 1]) {
    const px = x + side * 0.76 * Math.cos(heading);
    const pz = z - side * 0.76 * Math.sin(heading);
    batch.box(
      px,
      2.1,
      pz - 0.08 * Math.cos(heading),
      0.05,
      0.68,
      0.07,
      "#53666b",
      "enamel",
      0,
      heading,
    );
  }
  sign(tile, nx, 2.1, nz, PLATE_WIDTH, PLATE_HEIGHT, label(name, caption), {
    ry: heading,
  });
}

export function stopForm(batch) {
  batch.box(0, 1.15, 0, POST, 2.3, POST, CART_COLOURS.steel, "enamel");
  batch.box(0, 2.08, 0, 1.25, 0.62, 0.12, "#3b6965", "enamel");
  // The painted frame sits behind the face so the route name remains legible.
  batch.box(0, 2.08, 0.035, 1.31, 0.68, 0.04, "#d9c168", "enamel");
  sign(batch.parent, 0, 2.08, 0.091, 1.23, 0.6, label("Cart stop"), {
    width: 340,
  });
  batch.box(0, 1.45, 0.07, 0.28, 0.38, 0.12, "#d4d5c7", "enamel");
  batch.box(0, 1.68, 0.15, 0.34, 0.08, 0.18, "#b8b7a9", "enamel");
  for (const y of [1.42, 1.47, 1.52])
    batch.box(0, y, 0.145, 0.14, 0.018, 0.018, "#4b5e61", "enamel");
  batch.box(0, 1.45, 0.14, 0.12, 0.13, 0.02, "#a53f32", "enamel");
  batch.cyl(
    0,
    1.45,
    0.155,
    0.035,
    0.025,
    0.035,
    "#eee5bf",
    "enamel",
    Math.PI / 2,
  );
  batch.box(0, 1.13, 0, 0.51, 0.49, 0.2, CART_COLOURS.chassis, "enamel");
  batch.cyl(0, 1.17, 0.106, 0.17, 0.04, 0.17, "#edd39a", "enamel", Math.PI / 2);
}
