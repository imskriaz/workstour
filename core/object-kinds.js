// One record for each kind of object that is placed around the park: what it
// is called, its form and size in metres, the register names it answers to,
// what it is for and where its size comes from. An installed piece is this
// record plus a position and its own code, so a correction here reaches every
// place that uses the kind.
import { aabb } from "./boxes.js";
import { createRegistry } from "./kernel.js";
import { defineLabKinds } from "./lab-object-kinds.js";
import {
  defineOfficeSupplyKinds,
  OFFICE_SUPPLY_FORMS,
} from "./office-supply-kinds.js";
import { RECORD_PAGES, recordUseFor } from "./record-pages.js";
import { defineSampleObjectKinds } from "./sample-object-kinds.js";
import { defineStudentServiceKinds } from "./student-service-kinds.js";

export const DESIGN_VALUE = "design";
export const OBJECT_FORMS = Object.freeze([
  "desk",
  "stool",
  "chair",
  "register",
  "radio",
  "detector",
  "torch",
  "whistle",
  "key-box",
  "clipboard",
  "pad",
  "tray",
  "bound-book",
  "binder",
  "range-presentation-binder",
  "stock-box",
  "tile-set",
  "ruler-set",
  "dress-form",
  "tape-tray",
  "wall-board",
  "floor-mat",
  "density-column",
  "microscope-camera",
  "light-tube",
  "co2-extinguisher",
  "hygrometer",
  "cutter-template",
  "dice-tray",
  ...OFFICE_SUPPLY_FORMS,
]);
// Where a piece rests: on the floor (it takes part in collision), on a desk,
// or against a wall.
const MOUNTS = ["floor", "desk", "wall", "ceiling"];
const CATEGORIES = ["equipment", "machine", "record"];

// Keep the description short enough for the compact panel.
export const USE_LENGTH = 140;

const words = (value) => typeof value === "string" && value.trim() !== "";
const positive = (value) => Number.isFinite(value) && value > 0;

export function checkObjectKind(kind) {
  if (!words(kind.name)) throw Error("it needs a name");
  if (!OBJECT_FORMS.includes(kind.form))
    throw Error(`unknown form "${kind.form}"`);
  const { size } = kind;
  if (!Array.isArray(size) || size.length !== 3 || !size.every(positive))
    throw Error("its size must be width, height and depth in metres");
  if (!kind.registeredAs?.length || !kind.registeredAs.every(words))
    throw Error("it needs the register names it answers to");
  if (!words(kind.use)) throw Error("it needs to say what it is for");
  if (kind.use.length > USE_LENGTH)
    throw Error(`its use must fit its card, ${USE_LENGTH} characters`);
  if (!MOUNTS.includes(kind.mount))
    throw Error(`unknown mount "${kind.mount}"`);
  if (!CATEGORIES.includes(kind.category))
    throw Error(`unknown category "${kind.category}"`);
  if (
    kind.basis !== DESIGN_VALUE &&
    !(words(kind.basis?.model) && /^https:\/\//.test(kind.basis?.citation))
  )
    throw Error("its basis must be a model with a citation, or design value");
  if (
    kind.form === "chair" &&
    !(
      positive(kind.seatHeight) &&
      kind.seatHeight < size[1] &&
      positive(kind.backInset) &&
      kind.backInset < size[2] &&
      positive(kind.upperSlatTopGap) &&
      kind.upperSlatTopGap < size[1] - kind.seatHeight
    )
  )
    throw Error(
      "a chair needs a seat, back inset and slat gap within its size",
    );
  if (
    kind.form === "radio" &&
    !(
      positive(kind.bodyHeight) &&
      kind.bodyHeight < size[1] &&
      words(kind.bodyBasis)
    )
  )
    throw Error("a radio needs a sourced case height below the antenna tip");
  if (kind.category === "record" && !kind.page?.lines?.length)
    throw Error("a record needs a practice page to read");
}

export const objectKinds = createRegistry("object kind", checkObjectKind);

const FURNITURE = [
  "Guard desk and stool at the floor entrance",
  "Guard desk and wooden chair at the floor entrance",
];
const PORTABLE = ["Torch and whistle"];
const cited = (model, citation) => Object.freeze({ model, citation });
const define = (id, kind) =>
  objectKinds.define(id, {
    mount: "desk",
    category: "equipment",
    basis: DESIGN_VALUE,
    ...kind,
    size: Object.freeze(kind.size),
    registeredAs: Object.freeze(kind.registeredAs),
  });

define("guard-desk", {
  form: "desk",
  name: "Guard desk",
  size: [1.2, 0.75, 0.7],
  registeredAs: FURNITURE,
  mount: "floor",
  basis: cited(
    "OTOBI Beverley R004 desk envelope, Bangladesh",
    "https://otobi.com/shop/office-furniture/office-table/computer-table/otobi-computer-table-alice-tccp002lb/",
  ),
  use: "The guard checks passes and records arrivals here.",
});
define("guard-stool", {
  form: "stool",
  name: "Guard stool",
  size: [0.42, 0.47, 0.42],
  registeredAs: [FURNITURE[0]],
  mount: "floor",
  use: "The guard sits here between checks.",
});
// The form follows the Ekram Sweaters factory profile, Bangladesh, p. 15.
// The photo gives no dimensions. Size and seat height are design values.
define("guard-chair", {
  form: "chair",
  name: "Guard chair",
  size: [0.4, 0.87, 0.38],
  seatHeight: 0.47,
  backInset: 0.028,
  upperSlatTopGap: 0.04,
  formBasis: "Ekram Sweaters factory profile, p. 15, Bangladesh",
  registeredAs: [FURNITURE[1]],
  mount: "floor",
  use: "The guard sits here between checks.",
});
define("floor-entry-register", {
  form: "register",
  name: "Floor entry register",
  size: [0.4, 0.03, 0.3],
  registeredAs: ["Floor entry register"],
  use: "Sample book. The guard records the pass and entry and exit times.",
});
// Case footprint and overall design height, including the antenna.
define("two-way-radio", {
  form: "radio",
  name: "Two-way radio handset",
  size: [0.062, 0.245, 0.044],
  bodyHeight: 0.128,
  bodyBasis:
    "Motorola Solutions DP1400 data sheet, p. 3, 2,250 mAh battery, United States",
  registeredAs: ["Two-way radio handset"],
  category: "machine",
  use: "The guard contacts the security control room on this radio.",
});
define("metal-detector", {
  form: "detector",
  name: "Hand-held metal detector",
  size: [0.42, 0.0413, 0.083],
  registeredAs: ["Hand-held metal detector, floor"],
  basis: cited(
    "Garrett Super Scanner V 1165190 specification, United States",
    "https://garrett.com/sites/default/files/2020-04/Super-Scanner-V-spec-sheet-1555400_rev_F_0.pdf#page=2",
  ),
  use: "Security sweeps this hand-held detector within about one inch of a person while moving it, then checks any alarm.",
});
define("guard-torch", {
  form: "torch",
  name: "Torch",
  size: [0.108, 0.0241, 0.0241],
  registeredAs: PORTABLE,
  basis: cited(
    "Streamlight ProTac 1L-1AA envelope, United States",
    "https://www.streamlight.com/docs/default-source/fact-sheet/279.pdf#page=1",
  ),
  use: "The guard carries the torch on rounds and during power cuts.",
});
define("guard-whistle", {
  form: "whistle",
  name: "Whistle",
  size: [0.0731, 0.0188, 0.0225],
  registeredAs: PORTABLE,
  basis: cited(
    "Due Emme LJW2 envelope, Italy",
    "https://www.2m-italia.it/uploads/CATALOGO-2M-alta-risol-2023.pdf#page=49",
  ),
  use: "The guard can use the whistle to get nearby staff's attention.",
});
define("emergency-key-box", {
  form: "key-box",
  name: "Staff emergency key box",
  size: [0.12, 0.153, 0.04],
  registeredAs: ["Emergency exit key box"],
  mount: "wall",
  basis: cited(
    "Securikey EK1SFA envelope, United Kingdom",
    "https://www.securikey.co.uk/product/solid-fronted-emergency-key-box-with-cylinder-lock/",
  ),
  use: "Staff spare keys. Leave through the exit without a key.",
});

// What stands on the floors fitted from the site standard, where a closer
// reference than the Offices pieces is known. The six Offices posts keep theirs.
define("plastic-stool", {
  form: "stool",
  style: "moulded",
  name: "Guard stool",
  size: [0.41, 0.478, 0.346],
  registeredAs: [FURNITURE[0]],
  mount: "floor",
  basis: cited(
    "RFL Power Stool High, Bangladesh",
    "https://www.rokomari.com/product/322256/rfl-power-stool-high-red-95205",
  ),
  use: "The guard sits here between checks.",
});
define("patrol-torch", {
  form: "torch",
  name: "Torch",
  size: [0.29845, 0.057, 0.057],
  barrelDiameter: 0.0381,
  registeredAs: PORTABLE,
  basis: cited(
    "Maglite ML300LX 3D, United States (comparator)",
    "https://maglite.com/pages/specifications-ml300lx-3d",
  ),
  use: "The guard carries the torch on rounds and during power cuts.",
});
define("break-glass-key-box", {
  form: "key-box",
  style: "break-glass",
  name: "Emergency key box",
  size: [0.12, 0.153, 0.04],
  registeredAs: ["Emergency exit key box"],
  mount: "wall",
  basis: cited(
    "Securikey EK0 glass-fronted key box, United Kingdom",
    "https://cdn.shopify.com/s/files/1/0248/8939/3230/files/EK0_-_Glass_Fronted_Emergency_Key_Box_With_Seal_And_Hammer_compressed.pdf",
  ),
  use: "One spare key behind glass. Not the way out: exits stay unlocked and open from inside while people work (Labour Act 2006, s.62).",
});

// The floor's four records, as papers at the post. Sizes are design values.
const record = (id, form, name, size, use) =>
  define(id, {
    form,
    name,
    size,
    use,
    registeredAs: [name],
    category: "record",
    page: RECORD_PAGES[id],
  });
record(
  "entry-exit-log",
  "clipboard",
  "Floor entry and exit log",
  [0.22, 0.012, 0.31],
  "The guard notes who goes in and out of this floor, and when.",
);
record(
  "material-gate-pass",
  "pad",
  "Material movement gate pass, floor copy",
  [0.15, 0.015, 0.1],
  "The floor keeps a copy of each pass for material that leaves or arrives.",
);
record(
  "exit-aisle-check-sheet",
  "clipboard",
  "Exit and aisle check sheet",
  [0.17, 0.012, 0.23],
  "The guard marks each check that the exits are unlocked and the aisles clear.",
);
record(
  "incident-note",
  "tray",
  "Incident note",
  [0.16, 0.03, 0.11],
  "The guard writes down anything unusual and who was told.",
);

defineSampleObjectKinds(define);
defineStudentServiceKinds(define);
defineLabKinds(define);
defineOfficeSupplyKinds(define);

export const basisText = (kind) =>
  kind.basis === DESIGN_VALUE ? DESIGN_VALUE : kind.basis.model;

// An installed piece of a kind, with its own copy of everything a place may
// change: where it stands and, if need be, which register name it answers.
export function placeKind(id, placement = {}) {
  const kind = objectKinds.get(id);
  const {
    form,
    name,
    size,
    use,
    registeredAs,
    seatHeight,
    backInset,
    upperSlatTopGap,
    bodyHeight,
    bodyBasis,
    formBasis,
    style,
    barrelDiameter,
  } = kind;
  const own = {
    seatHeight,
    backInset,
    upperSlatTopGap,
    bodyHeight,
    bodyBasis,
    formBasis,
    style,
    barrelDiameter,
  };
  for (const key of Object.keys(own))
    if (own[key] === undefined) delete own[key];
  return {
    kind: id,
    form,
    name,
    // Left out where the piece is listed under its own name.
    ...(registeredAs[0] !== name && { registeredAs: registeredAs[0] }),
    size: [...size],
    basis: basisText(kind),
    note: recordUseFor(id, placement.recordVariant) ?? use,
    ...own,
    ...placement,
  };
}

// The space a placed piece takes, its base at y. `turn` is the same turn about
// the vertical that placeObject takes; between quarter turns the box is the
// one that holds the turned piece.
export function objectBox({ x, y = 0, z, turn = 0, size: [w, height, d] }) {
  const c = Math.abs(Math.cos(turn)),
    s = Math.abs(Math.sin(turn));
  return aabb(x, y + height / 2, z, w * c + d * s, height, w * s + d * c);
}
