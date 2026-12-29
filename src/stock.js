const steel = "#afbfbd",
  wheat = "#d8c69e",
  linen = "#e5e6d7",
  cloth = "#416780";
export function form(b, key, x, y, z, s = 1) {
  const B = (a, c, d, w, h, l, col, surf = "textile") =>
      b.box(x + a * s, y + c * s, z + d * s, w * s, h * s, l * s, col, surf),
    C = (a, c, d, w, h, l, col, flat = false) =>
      b.cyl(
        x + a * s,
        y + c * s,
        z + d * s,
        w * s,
        h * s,
        l * s,
        col,
        "textile",
        0,
        0,
        flat ? Math.PI / 2 : 0,
      );
  switch (key) {
    case "tuft":
      for (let i = 0; i < 11; i++)
        b.add(
          "sphere",
          x + Math.sin(i * 2.4) * s * 0.35,
          y + (0.14 + 0.071 * (i % 3)) * s,
          z + Math.cos(i * 3.5) * s * 0.23,
          0.38 * s,
          0.31 * s,
          0.33 * s,
          linen,
          "raw-fibre",
        );
      break;
    case "bale":
      b.add(
        "bale",
        x,
        y + 0.41 * s,
        z,
        1.15 * s,
        0.82 * s,
        0.78 * s,
        "#cfbd97",
        "textile",
      );
      for (const i of [-0.36, 0.36]) B(i, 0.42, 0, 0.045, 0.84, 0.8, "#705f4e");
      break;
    case "sliver":
      C(0, 0.39, 0, 0.78, 0.78, 0.78, steel);
      C(0, 0.79, 0, 0.68, 0.08, 0.68, linen);
      for (let i = 0; i < 8; i++) {
        const t = i * 0.78;
        C(
          Math.cos(t) * 0.15,
          0.839,
          Math.sin(t) * 0.15,
          0.22,
          0.04,
          0.22,
          wheat,
        );
      }
      break;
    case "bobbin":
    case "cone":
      for (let i = -1; i <= 1; i++) {
        b.add(
          "cone",
          x + i * 0.35 * s,
          y + 0.34 * s,
          z,
          0.34 * s,
          0.65 * s,
          0.34 * s,
          key === "bobbin" ? wheat : linen,
          "textile",
        );
        C(i * 0.35, 0.68, 0, 0.08, 0.09, 0.08, "#987953");
      }
      break;
    case "chip":
      for (let i = 0; i < 12; i++)
        C(
          ((i % 4) - 0.5) * 0.15,
          0.06 + 0.035 * (i % 3),
          Math.floor(i / 4) * 0.17,
          0.15,
          0.13,
          0.16,
          linen,
        );
      break;
    case "roll":
      C(0, 0.36, 0, 0.7, 1.15, 0.7, wheat, true);
      C(0, 0.36, 0, 0.13, 1.18, 0.13, "#806b4b", true);
      break;
    case "rope":
      for (let i = 0; i < 8; i++)
        C(
          Math.sin(i * 1.37) * 0.22,
          0.07 + i * 0.032,
          (i - 4) * 0.12,
          0.23,
          0.16,
          0.23,
          cloth,
        );
      break;
    case "web":
      B(0, 0.09, 0, 1.35, 0.08, 0.92, "#b4c2c1");
      break;
    case "panel":
      for (let i = 0; i < 6; i++)
        B(i * 0.012, 0.055 + i * 0.058, 0, 1.17, 0.049, 0.74, cloth);
      break;
    case "wetgarment":
      for (let i = 0; i < 6; i++)
        b.add(
          "sphere",
          x + Math.sin(i * 2.31) * s * 0.21,
          y + (0.08 + i * 0.032) * s,
          z + Math.cos(i * 1.9) * s * 0.16,
          s * 0.51,
          s * 0.145,
          s * 0.22,
          i % 2 ? "#314954" : "#3b5262",
          "textile",
          0.1,
          i * 0.73,
          0,
        );
      break;
    case "bagged":
      B(0, 0.097, 0, 0.79, 0.18, 0.56, "#4f6a77");
      B(0.018, 0.197, 0.008, 0.84, 0.022, 0.6, "#a8b8b7", "metal");
      B(0.19, 0.213, 0.09, 0.2, 0.009, 0.13, "#e6e5d2");
      break;
    case "garment":
      B(0, 0.1, 0, 0.53, 0.14, 0.94, "#507996");
      for (const i of [-1, 1])
        b.box(
          x + i * 0.32 * s,
          y + 0.1 * s,
          z - 0.31 * s,
          0.33 * s,
          0.13 * s,
          0.3 * s,
          cloth,
          "textile",
          0,
          i * 0.5,
          0,
        );
      break;
    case "carton":
      B(0, 0.38, 0, 1, 0.75, 0.74, "#b89162");
      B(0, 0.385, 0, 0.11, 0.762, 0.75, "#dac39a");
      break;
    case "water":
      C(0, 0.22, 0, 0.86, 0.43, 0.86, "#71a5a7");
      break;
    case "chemical":
      for (let i = 0; i < 2; i++) {
        C((i - 0.5) * 0.4, 0.33, 0, 0.37, 0.66, 0.37, steel);
        C((i - 0.5) * 0.4, 0.68, 0, 0.14, 0.08, 0.14, "#365b65");
      }
      break;
    case "scrap":
      for (let i = 0; i < 8; i++)
        b.box(
          x + Math.sin(i) * s * 0.28,
          y + (0.06 + i * 0.045) * s,
          z + Math.cos(i * 1.7) * s * 0.2,
          0.48 * s,
          0.09 * s,
          0.38 * s,
          i % 2 ? cloth : wheat,
          "textile",
          0,
          i,
          0,
        );
      break;
    case "sample":
      B(0, 0.08, 0, 0.85, 0.09, 0.5, "#d3c2a9");
      B(0, 0.13, 0, 0.47, 0.025, 0.34, cloth);
      break;
    default:
      C(0, 0.12, 0, 0.58, 0.24, 0.58, steel);
  }
}
