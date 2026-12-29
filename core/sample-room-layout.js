import { LIBRARY_WORK_SHELF, SAMPLE_TAG_STOCK } from "./sample-room-objects.js";

const SAMPLE_ITEM_ORDER = [
  "Cutting table",
  "Sample cutting machine, band knife",
  "Single-needle lockstitch sewing head",
  "Overlock machine",
  "Button attaching machine",
  "Pressing iron, steam",
  "Sample tag",
  "Sample rack",
  "Fire extinguisher, CO2",
];

// These small sample-room objects are fitted locally. Their generic classes
// remain zero-floor-footprint for all other campuses and sections.
const SAMPLE_FITOUT = Object.freeze([
  {
    name: "Pressing iron, steam",
    kind: "pressing-iron",
    count: 4,
    length: 1.4,
    width: 0.8,
    height: 1.1,
    service: 0.4,
    items: [
      [-6.4, 5.05],
      [-3.7, 5.05],
      [3.7, 5.05],
      [6.4, 5.05],
    ],
  },
  {
    name: "Sample tag",
    kind: "sample-tag",
    count: SAMPLE_TAG_STOCK,
    unitsPerItem: SAMPLE_TAG_STOCK,
    surfaceOnly: true,
    worktop: 0.86,
    length: 1.2,
    width: 0.7,
    height: 1,
    service: 0.4,
    items: [[9.1, 5.05]],
  },
  {
    name: "Fire extinguisher, CO2",
    kind: "sample-extinguisher",
    count: 2,
    length: 0.32,
    width: 0.32,
    height: 0.85,
    service: 0.25,
    items: [
      [-2.45, 4.35],
      [2.45, 4.35],
    ],
  },
]);

export function addSampleFitout(line) {
  const groups = [];
  for (const group of line.groups) {
    groups.push(group);
    if (group.name !== "Button attaching machine") continue;
    for (const definition of SAMPLE_FITOUT)
      groups.push({
        ...definition,
        equipment: true,
        section: "sample-room",
        basis: "design",
        items: definition.items.map(([x, z]) => ({
          x,
          z,
          along: "x",
        })),
      });
  }
  let next = line.groups[0].items[0].n;
  return {
    ...line,
    groups: groups.map((group) => ({
      ...group,
      ...(group.name === "Digital measurement tablet" && {
        furnishing: "tablet-desk",
      }),
      items: group.items.map((item, i) => ({
        ...item,
        n: next++,
        ...(group.name === LIBRARY_WORK_SHELF.name &&
          i === LIBRARY_WORK_SHELF.index && {
            openShelf: LIBRARY_WORK_SHELF.level,
          }),
      })),
    })),
  };
}

export function sampleOrder(name) {
  const index = SAMPLE_ITEM_ORDER.indexOf(name);
  return index < 0 ? SAMPLE_ITEM_ORDER.length : index;
}
