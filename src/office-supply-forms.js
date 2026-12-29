import { visitorObject } from "./office-furnishings.js";

const STEEL = "#687775";
const DARK = "#253034";

export const officeSupplyForms = {
  cctv: visitorObject("cctv"),
  // The Buying Office uses a compact fixed dome. Visitor-centre and teaching
  // cameras keep their separate scene forms and dimensions.
  "fixed-dome-cctv"({ size: [w, h, d] }, put) {
    const white = "#e7e6dc";
    const black = "#202527";
    const glass = "#28434a";
    const plate = h * 0.08;
    put("cyl", 0, plate / 2, 0, w, plate, d, white, "enamel");
    put(
      "sphere",
      0,
      h * 0.45,
      0,
      w * 0.96,
      h * 0.75,
      d * 0.96,
      white,
      "enamel",
    );
    put("sphere", 0, h * 0.27, 0, w * 0.42, h * 0.34, d * 0.42, black, "metal");
    put(
      "sphere",
      0,
      h * 0.22,
      d * 0.2,
      w * 0.2,
      h * 0.16,
      d * 0.2,
      glass,
      "glazing",
    );
  },
  "order-file-folder-box"({ size: [w, h, d] }, put) {
    const box = "#435b5f";
    const folderColours = ["#d8c394", "#b8c7b1", "#c4a884", "#a9b9c4"];
    put("box", 0, h * 0.06, 0, w, h * 0.12, d, box);
    for (const x of [-w * 0.46, w * 0.46])
      put("box", x, h * 0.5, 0, w * 0.08, h * 0.88, d * 0.96, box);
    put("box", 0, h * 0.94, 0, w, h * 0.08, d, box);
    for (let i = 0; i < 6; i++) {
      const z = d * (i - 2.5) * 0.13;
      put(
        "box",
        0,
        h * 0.5,
        z,
        w * 0.78,
        h * 0.72,
        d * 0.1,
        folderColours[i % folderColours.length],
      );
      put(
        "box",
        -w * 0.34,
        h * 0.82,
        z,
        w * 0.1,
        h * 0.08,
        d * 0.11,
        "#6c7880",
      );
    }
  },
  extinguisher: visitorObject("extinguisher"),
  "water-dispenser": visitorObject("water-dispenser"),
  "first-aid": visitorObject("first-aid"),
  "ablution-tap": visitorObject("ablution-tap"),
  "hanger-bundle"({ size: [w, h, d] }, put) {
    // The stacked shoulders and hooks identify spares laid flat for the rail.
    put("box", 0, h * 0.075, 0, w, h * 0.15, d, "#59645d");
    for (let i = 0; i < 5; i++) {
      const y = h * (0.235 + i * 0.16);
      put("rounded", 0, y, d * 0.24, w * 0.88, h * 0.16, d * 0.073, "#a78159");
      for (const side of [-1, 1]) {
        const bar = put(
          "rounded",
          side * w * 0.205,
          y,
          -d * 0.04,
          w * 0.46,
          h * 0.16,
          d * 0.07,
          "#b48b63",
        );
        bar.rotation.y = -side * 0.52;
      }
      put("rounded", 0, y, -d * 0.37, w * 0.08, h * 0.15, d * 0.17, STEEL);
    }
  },
  "cable-tray"({ size: [w, h, d] }, put) {
    put("box", 0, h * 0.09, 0, w, h * 0.18, d, STEEL);
    for (const z of [-d * 0.46, d * 0.46])
      put("box", 0, h * 0.28, z, w, h * 0.55, d * 0.08, STEEL);
    for (const x of [-w * 0.4, w * 0.4])
      put("box", x, h * 0.58, 0, w * 0.04, h * 0.84, d * 0.91, STEEL);
    for (const z of [-d * 0.18, 0, d * 0.18])
      put("box", 0, h * 0.25, z, w, h * 0.14, d * 0.1, "#39484c");
  },
  "computer-tower"({ size: [w, h, d] }, put) {
    put("rounded", 0, h / 2, 0, w, h, d * 0.98, DARK);
    for (let i = 0; i < 6; i++)
      put(
        "box",
        0,
        h * (0.2 + i * 0.04),
        d * 0.495,
        w * 0.72,
        h * 0.016,
        d * 0.01,
        "#697678",
      );
    put(
      "box",
      -w * 0.24,
      h * 0.79,
      d * 0.494,
      w * 0.1,
      h * 0.04,
      d * 0.012,
      "#a5b1ae",
    );
  },
};
