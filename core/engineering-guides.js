import { dyeingGuides } from "./guide-dyeing.js";
import { spinningGuides } from "./guide-spinning.js";
import { weavingGuides } from "./guide-weaving.js";
import { knittingGuides } from "./guide-knitting.js";
import { finishingGuides } from "./guide-finishing.js";
import { sewingGuides } from "./guide-sewing.js";
import { labColourGuides } from "./guide-lab-colour.js";
import { labMechanicsGuides } from "./guide-lab-mechanics.js";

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
]) {
  for (const [name, guide] of Object.entries(family)) {
    if (guides.has(name))
      throw Error(`Duplicate engineering guide for ${name}`);
    guides.set(name, guide);
  }
}
export const guideTitles = [...guides.keys()];

export function engineeringGuide(object) {
  return object.category === "machine" ? guides.get(object.title) : undefined;
}

export const guideSections = [
  ["principle", "Operating principle"],
  ["control", "Process control and diagnosis"],
  ["example", "Worked example"],
  ["handoff", "Handoff and traceability"],
];
