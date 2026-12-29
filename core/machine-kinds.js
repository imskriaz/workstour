// One record for each kind of machine: what sort of thing it is, how it
// sounds, and what is known about the real one. Everything that needs a fact
// about a machine kind asks here, so adding or correcting a machine is one
// entry rather than an edit in several files.
import { createRegistry } from "./kernel.js";

export const SEWING_HEAD_KEYS = new Set([
  "sewing",
  "overlock",
  "flatlock",
  "coverstitch",
  "placketsetter",
  "ribattach",
  "bartack",
  "eyeletbuttonhole",
  "buttonsew",
  "collarturn",
  "pocketsetter",
  "feedoffarm",
  "buttonhole",
  "chainstitch",
  "waistband",
  "beltloop",
  "welter",
  "jstitch",
  "sealtape",
  "seamseal",
]);

const passive = new Set(
  "bales rack racks rollrack bin cans creel duct rail drain busbar mist valves hoist quench mannequin legform table display board hood booth tank silo exchanger boiler scrubber filter ro basin clarifier switchgear transformer generator pump cabinet gate overhead sparkdetector spinbeam weldbench dock economizer equalization watersoftener capacitorbank syncpanel".split(
    " ",
  ),
);
const sample = new Set(
  "jute-moisture bench lighttable lightbox spectro analyzer meter tensile abrasion twisttest crockmeter testbench digitizer ticket scale hvi afis evenness yarnfault hairiness leastrength reel pillbox burst perspirometer xenon elmendorf chamber ftir hplc uvvis gcms bodincubator hooktiming feeddogtiming".split(
    " ",
  ),
);
const referenceIds = {
  plucker: ["bale-opener", "opener-mast"],
  bales: ["cotton-bale", "bale-opener"],
  mixer: ["mixer"],
  card: ["card", "card-envelope"],
  spindles: ["ring-frame"],
  winder: ["winder"],
  draw: ["draw-frame"],
  sewing: ["sewing-table", "lockstitch-motion"],
  overlock: ["overlock"],
  circular: ["knit-cylinder"],
  creel: ["creel"],
  boiler: ["boiler"],
  transformer: ["transformer"],
  generator: ["generator"],
  basin: ["aeration"],
  clarifier: ["clarifier"],
};

// Which sound a kind makes. A kind with no match takes the usual sound of
// the kind of work on its floor.
const SOUND_BY_NAME = [
  [/loom|warpknit|needler/, "loom"],
  [/sew|overlock|embroider|quilt/, "needle"],
  [/spindle|jetframe|winder|flyer|twister|circular|draw|braider/, "spindle"],
  [/drum|extractor|winch/, "drum"],
  [/basin|clarifier|jets/, "water"],
  [/pump|vessel|ro$|compressor|chiller/, "pump"],
  [/press|strapper|baler/, "press"],
  [/rotor|shredder|mill|card/, "rotor"],
  [/fabricinspection/, "drive"],
];
const SOUND_BY_GROUP = [
  "fan",
  "spindle",
  "rotor",
  "drive",
  "loom",
  "pump",
  "drive",
  "needle",
  "drum",
  "drive",
  "fan",
  "fan",
  "pump",
];

// What has been established about the real machine. Until a kind has an
// entry here its size, speed and sound are design values.
export const machineFacts = createRegistry("machine fact", (fact) => {
  if (!fact.model) throw Error("it needs the make and model it describes");
  if (!/^https?:\/\//.test(fact.source ?? ""))
    throw Error("it needs a source link");
  for (const side of ["length", "width", "height"])
    if (fact.envelope?.[side] !== undefined && !(fact.envelope[side] > 0))
      throw Error(`envelope ${side} must be in metres`);
  if (fact.ratedSpeed && !(fact.ratedSpeed.value > 0 && fact.ratedSpeed.unit))
    throw Error("rated speed needs a value and a unit");
});

const kinds = new Map();
export function kindOf(key) {
  let kind = kinds.get(key);
  if (!kind) {
    const fact = machineFacts.has(key) ? machineFacts.get(key) : null;
    kind = Object.freeze({
      key,
      type:
        key === "trolley"
          ? "handling"
          : sample.has(key)
            ? "sample"
            : passive.has(key)
              ? "observe"
              : "powered",
      sound: SOUND_BY_NAME.find(([name]) => name.test(key))?.[1] ?? null,
      sewingHead: SEWING_HEAD_KEYS.has(key),
      refs: referenceIds[key] || [],
      // From a named real machine, or null while it is still a design value.
      model: fact?.model ?? null,
      envelope: fact?.envelope ?? null,
      ratedSpeed: fact?.ratedSpeed ?? null,
      source: fact?.source ?? null,
    });
    kinds.set(key, kind);
  }
  return kind;
}
// `group` is the kind of work on the floor (1-12), used when the name says nothing.
export const soundOf = (key, group) =>
  kindOf(key).sound ?? SOUND_BY_GROUP[group] ?? "fan";

// The first facts, from the manufacturers' published figures cited in docs/REFERENCES.md.
machineFacts.define("jute-moisture", {
  model: "Aqua-Boy JFM I",
  envelope: { width: 0.115, height: 0.05, length: 0.17 },
  source:
    "https://enercorp.com/wp-content/uploads/2020/02/aqua-boy_moisture_meter_JFMI.pdf",
});
machineFacts.define("card", {
  model: "Rieter C 81",
  envelope: { length: 3.44, width: 2.45 },
  ratedSpeed: { value: 300, unit: "kg/h" },
  source: "https://www.rieter.com/products/systems/fiber-preparation/card-c-81",
});
// Rieter's own rule (brochure p. 30): length is half the spindles times the
// gauge, plus an endstock of 4,180 mm linked to a winder (5,185 mm with
// ROBOload). Up to 1,248 spindles need no intermediate drive. The width is
// over the doffer, retracted. An earlier record gave 10.1 m for 288
// spindles: that is the spindle section alone, without the endstock.
machineFacts.define("spindles", {
  model:
    "Rieter G 38 ring frame, 70 mm gauge, single-sided suction, linked to a winder",
  envelope: { width: 1.062 },
  frame: { gauge: 0.07, endstock: 4.18, withoutDrive: 1248 },
  source:
    "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/end-spinning/rieter-g-38-ring-spinning-machine-brochure-3236-v5-100402-en.pdf#page=30",
});
// The maker gives working widths of 1.8 to 3.2 m and a speed adjustable from
// 0 to 60 m/min. Its overall size is not published: the park's envelope for
// this kind is a design value (see docs/evidence/fabric-inspection-machine.md).
machineFacts.define("fabricinspection", {
  model: "La Meccanica LM79 fabric inspection machine",
  ratedSpeed: { value: 60, unit: "m/min" },
  source:
    "https://www.directindustry.com/prod/la-meccanica/product-172147-2006360.html",
});
machineFacts.define("vector-ix", {
  model: "Lectra Vector Fashion iX, 1.82 m cutting window",
  envelope: { length: 3.82, width: 2.62 },
  source:
    "https://www.kitmeechai.com/wp-content/uploads/2025/03/lectra-technical-datasheet-vectorfashion-ix-series-en.pdf#page=2",
});
machineFacts.define("rexel-r1250", {
  model: "Rexel R1250",
  envelope: { length: 2.5, width: 1.8, height: 2 },
  source: "https://www.rexelpoland.com/en/catalog/pdf/band-knife-machine-r1250",
});
machineFacts.define("eastman-629x", {
  model: "Eastman Blue Streak II 629X",
  source: "https://www.eastmancuts.com/products/blue-streak-ii-2/",
});
machineFacts.define("atom-se20c", {
  model: "Atom SE20C",
  envelope: { length: 0.9, width: 0.87, height: 1.4 },
  source:
    "https://atom.it/wp-content/uploads/ATOM-brochure-FUST_S_MF_ENG_feb016_LOW.pdf#page=4",
});
machineFacts.define("cardinal-534", {
  model: "Eastman Lightweight Cardinal 534",
  source: "https://www.eastmancuts.com/products/lightweight-cardinal/",
});
