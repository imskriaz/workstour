import { roofLayout } from "../core/roof-layout.js";
function plant(kind) {
  return (batch, { x = 0, z = 0, y = 0, ...size }) => {
    const {
      width: w,
      depth: l,
      height: h,
    } = size.width
      ? size
      : roofLayout({
          profile: true,
          roof: "flat",
          eave: { x0: -20, x1: 20, z0: -14, z1: 14 },
        }).equipment.find((p) => p.kind === kind);
    batch.box(x, y + 0.22, z, w + 0.24, 0.32, l + 0.24, "#a8a699", "concrete");
    if (kind === "tank") {
      batch.cyl(x, y + 0.36 + h / 2, z, w, h, l, "#41545a", "metal");
      for (const at of [0.12, 0.48, 0.84])
        batch.cyl(
          x,
          y + 0.36 + h * at,
          z,
          w + 0.08,
          0.115,
          l + 0.08,
          "#65787a",
          "metal",
        );
      batch.cyl(
        x,
        y + 0.43 + h,
        z,
        w * 0.47,
        0.18,
        l * 0.47,
        "#374650",
        "metal",
      );
      batch.box(
        x + w / 2 + 0.12,
        y + 1.65,
        z,
        0.13,
        3,
        0.13,
        "#afc1bd",
        "metal",
      );
      batch.box(x + w / 2, y + 3.12, z, 0.36, 0.13, 0.13, "#afc1bd", "metal");
    } else {
      batch.box(x, y + 0.37 + h / 2, z, w, h, l, "#b2bab3", "metal");
      batch.box(
        x,
        y + 0.32 + h / 2,
        z + l / 2,
        w * 0.86,
        h * 0.67,
        0.08,
        "#46585a",
        "metal",
      );
      for (const sign of [-1, 1]) {
        batch.cyl(
          x + sign * 0.78,
          y + 0.43 + h,
          z,
          1.31,
          0.18,
          1.31,
          "#324d52",
          "metal",
        );
        batch.cyl(
          x + sign * 0.78,
          y + 0.53 + h,
          z,
          0.35,
          0.12,
          0.35,
          "#99a6a3",
          "metal",
        );
      }
    }
  };
}
export const roofForms = { tank: plant("tank"), fan: plant("fan") };
