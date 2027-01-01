import { dyeingGuides } from "./guide-dyeing.js";
import { spinningGuides } from "./guide-spinning.js";
import { weavingGuides } from "./guide-weaving.js";
import { knittingGuides } from "./guide-knitting.js";
import { finishingGuides } from "./guide-finishing.js";
import { sewingGuides } from "./guide-sewing.js";
import { labColourGuides, effluentPhGuide } from "./guide-lab-colour.js";
import { accessGuides } from "./guide-access.js";
import { labMechanicsGuides } from "./guide-lab-mechanics.js";
import { processSpinningGuides } from "./guide-process-spinning.js";
import { garmentToolsGuides } from "./guide-garment-tools.js";

import { utilityEquipmentGuides } from "./guide-utility-equipment.js";
const guides = new Map();
for (const family of [
  dyeingGuides,
  spinningGuides,
  weavingGuides,
  knittingGuides,
  finishingGuides,
  sewingGuides,
  labColourGuides,
  labMechanicsGuides,
  processSpinningGuides,
  garmentToolsGuides,
  utilityEquipmentGuides,
  accessGuides,
]) {
  for (const [name, guide] of Object.entries(family)) {
    if (guides.has(name))
      throw Error(`Duplicate engineering guide for ${name}`);
    guides.set(name, guide);
  }
}
export const guideTitles = [...guides.keys()];

export function engineeringGuide(object) {
  if (object.category !== "machine") return undefined;
  if (object.title === "pH meter" && object.sectionId === "effluent-lab")
    return effluentPhGuide;
  return guides.get(object.title);
}

export const guideSections = [
  ["principle", "Operating principle"],
  ["control", "Process control and diagnosis"],
  ["example", "Worked example"],
  ["handoff", "Handoff and traceability"],
];
