// How each class of handling equipment in a line hall is drawn, from its
// footprint (core/equipment-footprints.js): racks with their shelves,
// loaded pallets, tables, trolleys, bins and tanks. Enough form to read what
// it is and where it stands; colours are design values.

import {
  RACK_SHELF_THICKNESS,
  rackShelfY,
  surfaceTop,
} from "../core/floor-objects.js";

import { co2Extinguisher } from "./fire-safety-forms.js";

const COLOUR = Object.freeze({
  steel: "#7f8e92",
  upright: "#2f6f9a", // pallet racking's blue frames
  beam: "#e07b2a", // and its orange beams
  timber: "#a8865a",
  load: "#d9cfb3", // bales, cones and cartons under wrap
  carton: "#b8946a",
  top: "#c9c3b2",
  bin: "#3f7c66",
  tank: "#b9c2c0",
  cabinet: "#a9b3b5",
  cloth: "#e7e1d0",
  vehicle: "#e8e8e2",
  iron: "#d8d9d2",
  dark: "#252a2b",
  paper: "#d6c28a",
  paperEdge: "#6b4d35",
});

// These are drawing details inside the registered design footprints. The
// footprint still comes from the equipment definition, so a layout change
// moves or resizes the complete assembly without changing its placement.
function pressingWorkstation(batch, g, item, put, legs) {
  const { length: L, width: W, height: Hm } = g,
    top = Math.min(Hm - 0.08, 0.88),
    legHeight = top - 0.04;
  legs(legHeight, COLOUR.steel);
  put(0, top, 0, L, 0.08, W, COLOUR.top, "metal");

  // A steam iron rests soleplate-down on the station. The contrasting handle
  // and short rear cable make it read as an iron at the hall's viewing scale.
  const ironX = -L * 0.16;
  put(ironX, top + 0.045, 0, L * 0.42, 0.07, W * 0.42, COLOUR.iron, "metal");
  put(
    ironX + L * 0.04,
    top + 0.15,
    0,
    L * 0.2,
    0.2,
    W * 0.22,
    COLOUR.dark,
    "metal",
  );
  put(
    ironX + L * 0.18,
    top + 0.17,
    0,
    L * 0.08,
    0.05,
    W * 0.3,
    COLOUR.dark,
    "metal",
  );
  put(L * 0.35, top + 0.04, 0, 0.04, 0.04, W * 0.46, COLOUR.dark, "metal");
}

export function equipmentPiece(batch, g, item) {
  const along = item.along === "x",
    { length: L, width: W, height: Hm } = g;
  const put = (a, y, c, l, h, w, color, surface = "enamel") =>
    along
      ? batch.box(item.x + a, y, item.z + c, l, h, w, color, surface)
      : batch.box(item.x + c, y, item.z + a, w, h, l, color, surface);
  const legs = (top, color = COLOUR.steel) => {
    for (const a of [-1, 1])
      for (const c of [-1, 1])
        put(
          a * (L / 2 - 0.05),
          top / 2,
          c * (W / 2 - 0.05),
          0.05,
          top,
          0.05,
          color,
          "metal",
        );
  };
  switch (g.kind) {
    case "sample-extinguisher":
      co2Extinguisher(
        { size: [L, Hm, W], style: "stand" },
        (shape, x, y, z, w, h, d, tint) =>
          shape === "cyl"
            ? batch.cyl(item.x + x, y, item.z + z, w, h, d, tint, "metal")
            : put(x, y, z, w, h, d, tint, "metal"),
      );
      return;
    case "pressing-iron":
      pressingWorkstation(batch, g, item, put, legs);
      return;
    case "racking":
    case "rack": {
      const racking = g.kind === "racking",
        levels = racking ? 3 : 4,
        frame = racking ? COLOUR.upright : COLOUR.steel;
      legs(Hm, frame);
      for (let k = 0; k <= levels; k++) {
        const y = rackShelfY(Hm, k, levels);
        put(
          0,
          y,
          0,
          L,
          RACK_SHELF_THICKNESS,
          W,
          racking ? COLOUR.beam : COLOUR.steel,
          "metal",
        );
        if (k < levels && k !== item.openShelf)
          put(
            0,
            y + ((Hm - 0.2) / levels) * 0.35,
            0,
            L * 0.86,
            ((Hm - 0.2) / levels) * 0.6,
            W * 0.8,
            racking ? COLOUR.load : COLOUR.carton,
          );
      }
      return;
    }
    case "pallet":
    case "bale":
    case "platform": {
      put(0, 0.07, 0, L, 0.14, W, COLOUR.timber);
      if (g.kind !== "platform")
        put(
          0,
          0.14 + (Hm - 0.14) / 2,
          0,
          L * 0.96,
          Hm - 0.14,
          W * 0.96,
          COLOUR.load,
          "textile",
        );
      return;
    }
    case "sample-tag":
    case "table":
    case "stall": {
      const top = surfaceTop(g, item);
      legs(top - 0.04);
      put(0, top - 0.02, 0, L, 0.04, W, COLOUR.top);
      if (g.kind === "stall") put(0, 2.3, 0, L + 0.2, 0.05, W + 0.2, "#c2563e");
      return;
    }
    case "trolley":
    case "pallet-truck":
    case "beam-truck": {
      for (const a of [-1, 1])
        for (const c of [-1, 1])
          batch.cyl(
            item.x + (along ? a * (L / 2 - 0.12) : c * (W / 2 - 0.08)),
            0.08,
            item.z + (along ? c * (W / 2 - 0.08) : a * (L / 2 - 0.12)),
            0.14,
            0.14,
            0.14,
            "#2b2b2b",
            "metal",
          );
      put(0, 0.2, 0, L, 0.06, W, COLOUR.steel, "metal");
      // The handle at one end.
      put(
        -L / 2 + 0.03,
        (Hm + 0.2) / 2,
        0,
        0.04,
        Hm - 0.2,
        W * 0.8,
        COLOUR.steel,
        "metal",
      );
      // A beam truck carries its warp beam across the bed.
      if (g.kind === "beam-truck")
        put(0, 0.65, 0, L * 0.9, 0.8, 0.8, COLOUR.cloth, "textile");
      return;
    }
    case "bin":
      put(0, Hm / 2, 0, L, Hm, W, COLOUR.bin);
      return;
    case "tank":
      batch.cyl(item.x, Hm / 2, item.z, L, Hm, W, COLOUR.tank, "metal");
      return;
    case "roll":
    case "warp-beam":
      put(0, 0.12, 0, L * 0.9, 0.24, W * 0.6, COLOUR.steel, "metal");
      put(0, Hm / 2 + 0.05, 0, L, Hm * 0.8, W * 0.8, COLOUR.cloth, "textile");
      return;
    case "container":
    case "container-40":
      put(0, Hm / 2, 0, L, Hm, W, "#3c6e8f", "metal");
      return;
    case "vehicle":
      put(0, 0.7, 0, L, 1.0, W, COLOUR.vehicle, "metal");
      put(L / 4, 1.6, 0, L / 2, 1.1, W, COLOUR.vehicle, "metal");
      return;
    case "form":
      batch.cyl(item.x, Hm / 2, item.z, 0.05, Hm, 0.05, COLOUR.steel, "metal");
      put(0, Hm - 0.35, 0, L * 0.7, 0.6, W * 0.5, COLOUR.cloth, "textile");
      return;
    default:
      // A cabinet, hood, cage, creel, booth, sofa or reel frame: its box.
      put(0, Hm / 2, 0, L, Hm, W, COLOUR.cabinet);
  }
}
