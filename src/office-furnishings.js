import { visitorParts } from "./visitor-furnishings.js";
import { workstationTop } from "../core/object-placements.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { unitGeometry } from "./render-kit.js";

// Concord Interior's BESTSELLER office in Dhaka establishes the furniture
// forms. The dimensions here are design values within the registered sizes.
const FORM = new Map([
  ["Reception desk", "reception"],
  ["Reception counter", "reception"],
  ["Security desk", "desk"],
  ["Waiting sofa", "sofa"],
  ["Visitor waiting sofa", "sofa"],
  ["Tea corner counter", "reception"],
  ["Park model table", "park-model"],
  ["Self check-in workstation", "workstation"],
  ["Safety induction board", "board"],
  ["Visitor waiting bench", "bench"],
  ["Sample wall, hanging rail", "rail"],
  ["Meeting table", "table"],
  ["Meeting chair", "chair"],
  ["Whiteboard", "board"],
  ["Display screen, range presentation", "display"],
  ["Briefing display screen", "display"],
  ["Projector and screen", "projection"],
  ["Video conference unit", "conference"],
  ["Office computer", "workstation"],
  ["Office computer, HR", "workstation"],
  ["Merchandising desk computer", "workstation"],
  ["Costing workstation", "workstation"],
  ["CAD pattern workstation", "workstation"],
  ["QA workstation", "workstation"],
  ["Audit workstation", "workstation"],
  ["Document workstation, shipping", "workstation"],
  ["Accounting software workstation", "workstation"],
  ["Artwork workstation", "workstation"],
]);

const FITTING_FORMS = new Set([
  "cctv",
  "smoke-detector",
  "cubicle",
  "basin",
  "visitor-arch",
  "desk-book",
  "extinguisher",
  "pass-printer",
  "visitor-phone",
  "visitor-locker",
  "water-dispenser",
  "floor-mat",
  "ablution",
  "first-aid",
]);

const COLOUR = {
  black: "#2d3232",
  screen: "#263e48",
  white: "#ebe9e0",
  steel: "#7d8582",
  seat: "#747978",
  timber: "#b48b5f",
  clothes: ["#cbb7a2", "#686e7f", "#a98271", "#dddbd2"],
};

export function visitorObject(form) {
  return ({ size: [length, height, width], style }, put) =>
    visitorParts(
      form,
      { length, width, height, style },
      COLOUR,
      (x, y, z, w, h, d, colour, surface, shape = "box") =>
        put(shape, x, y, z, w, h, d, colour, surface),
    );
}

function partsFor(form, { length, width, height }) {
  const parts = [];
  const put = (x, y, z, w, h, d, colour, surface = "enamel", shape = "box") =>
    parts.push({ x, y, z, w, h, d, colour, surface, shape });
  const { black, screen, white, steel, seat, timber, clothes } = COLOUR;
  const legs = (top, inset = 0.34) => {
    for (const x of [-length * inset, length * inset])
      for (const z of [-width * 0.34, width * 0.34])
        put(x, top / 2, z, 0.05, top, 0.05, black, "metal");
  };
  const desktop = (top, colour) => {
    legs(top - 0.05);
    put(0, top - 0.025, 0, length, 0.05, width, colour);
  };
  if (visitorParts(form, { length, width, height }, COLOUR, put, desktop))
    return parts;
  switch (form) {
    case "reception":
      put(0, 0.045, 0, length * 0.85, 0.09, width * 0.83, black);
      put(0, (height + 0.09) / 2, 0, length, height - 0.09, width, white);
      break;
    case "sofa": {
      const seatY = height * 0.47;
      put(0, seatY * 0.52, 0, length * 0.93, seatY * 0.68, width * 0.88, black);
      put(
        0,
        seatY - 0.05,
        width * 0.055,
        length * 0.84,
        0.12,
        width * 0.85,
        seat,
        "textile",
        "rounded",
      );
      put(
        0,
        (height + seatY) / 2,
        -width * 0.37,
        length,
        height - seatY,
        width * 0.26,
        seat,
        "textile",
        "rounded",
      );
      for (const x of [-1, 1])
        put(
          x * length * 0.46,
          seatY + 0.07,
          0,
          length * 0.08,
          0.23,
          width * 0.93,
          seat,
          "textile",
          "rounded",
        );
      break;
    }
    case "bench":
      legs(height * 0.55);
      put(
        0,
        height * 0.55,
        0,
        length,
        0.09,
        width,
        timber,
        "enamel",
        "rounded",
      );
      put(
        0,
        height * 0.81,
        -width * 0.37,
        length,
        height * 0.38,
        0.085,
        seat,
        "textile",
        "rounded",
      );
      for (const x of [-length * 0.34, length * 0.34])
        put(
          x,
          height * 0.7,
          -width * 0.37,
          0.05,
          height * 0.31,
          0.05,
          black,
          "metal",
        );
      break;
    case "rail":
      for (const x of [-length * 0.45, length * 0.45]) {
        put(x, 0.03, 0, 0.06, 0.06, width, steel, "metal");
        put(x, height / 2, 0, 0.042, height, 0.042, steel, "metal");
      }
      put(0, height - 0.025, 0, length, 0.045, 0.045, steel, "metal");
      // Shirts hang along the rail with their fronts exposed to the aisle.
      for (const [i, colour] of clothes.entries()) {
        const x = (i - 1.5) * length * 0.2;
        put(x, height - 0.067, 0, 0.02, 0.1, 0.027, black);
        put(x, height - 0.38, 0, length * 0.115, 0.56, 0.05, colour, "textile");
        put(x, height - 0.18, 0, length * 0.19, 0.115, 0.05, colour, "textile");
      }
      break;
    case "chair": {
      const seatY = height * 0.52;
      legs(seatY);
      put(0, seatY, 0, length, 0.075, width, black, "enamel", "rounded");
      put(
        0,
        (height + seatY) / 2,
        -width * 0.41,
        length * 0.94,
        height - seatY,
        width * 0.18,
        black,
        "enamel",
        "rounded",
      );
      break;
    }
    case "desk":
    case "table":
      desktop(height, form === "table" ? black : timber);
      break;
    case "tablet-desk": {
      desktop(height, timber);
      put(0, height + 0.013, -width * 0.24, 0.32, 0.026, 0.23, black);
      put(0, height + 0.027, -width * 0.24, 0.29, 0.004, 0.2, screen);
      break;
    }
    case "workstation": {
      const top = workstationTop(height);
      desktop(top, black);
      put(
        0,
        top + 0.021,
        -width * 0.17,
        length * 0.2,
        0.042,
        width * 0.2,
        steel,
      );
      put(
        0,
        (top + height) / 2,
        -width * 0.22,
        length * 0.43,
        height - top,
        width * 0.06,
        screen,
      );
      put(0, top + 0.01, width * 0.12, length * 0.32, 0.02, width * 0.2, steel);
      break;
    }
    case "conference":
      put(0, 0.045, 0, length * 0.82, 0.09, width, black);
      put(
        0,
        height * 0.4,
        0,
        length * 0.11,
        height * 0.72,
        width * 0.2,
        steel,
        "metal",
      );
      put(0, height * 0.78, 0, length, height * 0.44, width * 0.15, screen);
      break;
    default: {
      const frame = form === "board" ? steel : black,
        face = form === "display" ? screen : white;
      put(0, height / 2, -width * 0.09, length, height, width * 0.82, frame);
      put(
        0,
        height / 2,
        width * 0.42,
        length * 0.94,
        height * 0.91,
        width * 0.16,
        face,
      );
    }
  }
  return parts;
}

export function officeFurnishings(g, drawOnly = false) {
  const form =
    g.furnishing ??
    FORM.get(g.name) ??
    (FITTING_FORMS.has(g.kind) ? g.kind : null);
  if (!form) return null;
  const parts = partsFor(form, g);
  const subs = drawOnly
    ? []
    : parts.map(({ x, y, z, w, h, d, shape }) => {
        const unit = unitGeometry(shape);
        return (unit.index ? unit.toNonIndexed() : unit.clone())
          .scale(w, h, d)
          .translate(x, y, z);
      });
  const geometry = drawOnly ? null : mergeGeometries(subs),
    material = drawOnly ? null : new T.MeshBasicMaterial({ visible: false });
  for (const sub of subs) sub.dispose();
  const yaw = (item) => item.yaw ?? (item.along === "x" ? 0 : -Math.PI / 2),
    floor = (item) => (item.y ?? g.height / 2) - g.height / 2;
  return {
    draw(batch, item) {
      const a = yaw(item),
        c = Math.cos(a),
        s = Math.sin(a);
      for (const part of parts) {
        const { shape, x, y, z, w, h, d, colour, surface } = part;
        batch.add(
          shape,
          item.x + x * c + z * s,
          y + floor(item),
          item.z - x * s + z * c,
          w,
          h,
          d,
          colour,
          surface,
          0,
          a,
        );
      }
    },
    pick(item) {
      // Use the same outline for sight as the drawing, including open legs
      // and spaces between objects. The full footprint still holds clearance.
      const pick = new T.Mesh(geometry, material);
      pick.position.set(item.x, floor(item), item.z);
      pick.rotation.y = yaw(item);
      pick.userData.owned = item === g.items[0];
      return pick;
    },
  };
}

export function drawFitting(batch, group, item) {
  officeFurnishings(group, true).draw(batch, item);
}
