import { gardenBedForms } from "./outdoor-garden.js";
import { plantTree } from "./roadside-art.js";
function foliage(batch) {
  const brush = {
    beam: (a, b, r, tint) => batch.beam(a, b, r, tint, "concrete", "box"),
    add(type, x, y, z, w, h, l, tint, surface, rx = 0, ry = 0, rz = 0) {
      if (type === "sphere")
        return batch.add("crownLow", x, y, z, w, h, l, tint, surface);
      const palm = h < 0.12;
      if (palm) {
        batch.add(
          "frond",
          x,
          y,
          z,
          w * 1.16,
          1,
          l * 1.95,
          tint,
          "pinnae",
          rx,
          ry,
          rz,
        );
      } else {
        batch.add(
          "spray",
          x,
          y,
          z,
          w * 1.28,
          h * 1.35,
          l * 1.28,
          tint,
          "leaves",
          rx,
          ry,
          rz,
        );
      }
    },
  };
  return brush;
}
function tree(species) {
  return (
    batch,
    {
      x = 0,
      z = 0,
      height = 8,
      seed = 417,
      base = -0.02,
      overview,
      distant,
      atlas,
    },
  ) => {
    if (atlas) {
      const leaves = ["#112c27", "#15362f", "#183e36", "#0f2622"],
        green = Math.floor(seed * leaves.length);
      batch.add(
        "cylLow",
        x,
        height * 0.26,
        z,
        0.23,
        height * 0.63,
        0.22,
        "#736653",
        "concrete",
      );
      batch.add(
        "crownLow",
        x,
        height * 0.64,
        z,
        height * 0.86,
        height * 0.75,
        height * 0.84,
        leaves[green],
        "foliage",
        0.08,
        seed * Math.PI,
      );
      batch.add(
        "crownLow",
        x + height * 0.18,
        height * 0.73,
        z + height * 0.14,
        height * 0.63,
        height * 0.66,
        height * 0.61,
        leaves[(green + 1) % leaves.length],
        "foliage",
        0.17,
        seed * 2 * Math.PI,
      );
      return;
    }
    const brush = distant ? batch : foliage(batch);
    if (overview) {
      // At regional scale each canopy covers only a couple of pixels.
      const w =
        height * (species === "narrow" ? 0.4 : species === "palm" ? 0.5 : 0.83);
      batch.add(
        "crownLow",
        x,
        height * 0.68,
        z,
        w,
        height * (species === "palm" ? 0.22 : 0.55),
        w,
        "#587344",
        "foliage",
      );
    } else plantTree(brush, species, x, z, height, base, seed);
  };
}
const palm = tree("palm");
export const gardenForms = {
  palm(batch, options) {
    return options.patch
      ? gardenBedForms.gardenTree(batch, options)
      : palm(batch, options);
  },
  narrow: tree("narrow"),
  broadleaf: tree("broadleaf"),
  hedge(batch, { x = 0, z = 0, horizontal = true, overview }) {
    const brush = foliage(batch);
    const length = 6.4;
    if (overview)
      batch.box(
        x,
        0.32,
        z,
        horizontal ? length : 1,
        0.68,
        horizontal ? 1 : length,
        "#54723b",
        "foliage",
      );
    else
      for (let i = -3; i <= 3; i++)
        brush.add(
          "crown",
          x + (horizontal ? i : 0),
          0.39,
          z + (horizontal ? 0 : i),
          1.45,
          0.95 + (i % 2) * 0.08,
          1.42,
          i % 2 ? "#648440" : "#536f37",
          "foliage",
          0,
          i * 0.7,
        );
  },
};
