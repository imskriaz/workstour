// What each register section is installed as: the floor template whose
// machines do its work, whether it must stand on the ground, and the building
// form around it. Status campus scope §2: spinning, weaving and wet processing are
// single-storey sheds and ground-floor bays; garments, knitting, offices and
// laboratories stack. The template is the nearest of the 64 compact-park
// floors, a design value until a campus's structure review replaces it.

import { BY_KIND, RULES } from "./section-rules.js";
import { sectionLineItems } from "./line-layout.js";

// A campus's own forms for the same kind of building, from its reference.
const FORM_SWAPS = {
  "jute-mill": {
    plant: "jute-services",
    wet: "jute-services",
    lab: "jute-mixed",
    office: "jute-mixed",
    studio: "jute-mixed",
    warehouse: "jute-hall",
    workshop: "jute-workshop",
  },
  "denim-mill": { weaving: "denim" },
  "home-textile-terry": { weaving: "terry" },
  "sweater-factory": { knit: "sweater", garment: "sweater" },
  "intimates-socks": { garment: "bonded" },
  "testing-laboratory": { lab: "clean-lab", warehouse: "lab", studio: "lab" },
  "buying-office": { studio: "studio", lab: "showroom", warehouse: "office" },
  "container-depot": { warehouse: "depot", lab: "office" },
  "loom-cluster": {
    weaving: "loom-pavilion",
    warehouse: "market",
    wet: "loom-pavilion",
    plant: "loom-pavilion",
    workshop: "loom-pavilion",
    lab: "market",
    scour: "loom-pavilion",
  },
  "teaching-block": {
    lab: "teaching",
    studio: "teaching",
    office: "teaching",
    garment: "teaching",
    workshop: "workshop",
    plant: "plant",
  },
  wool: { wet: "scour" },
  "fibre-recycling": { spinning: "recovery" },
  "embroidery-printing": { garment: "print" },
};

// Campuses whose whole programme stacks: an office, a laboratory and a
// teaching block are multi-storey buildings with a ground-floor plant.
const STACKED = new Set(["testing-laboratory", "teaching-block"]);

// Storeys in one block: export-zone standard factory buildings are six
// storeys (Status campus scope [36]); other blocks keep four (design value).
export const STOREY_LIMIT = Object.freeze({
  garment: 6,
  knit: 6,
  sweater: 6,
  bonded: 6,
  other: 4,
});

export function fitSection(section, slug) {
  const name = String(section.name).toLowerCase();
  const rule = RULES.find(([pattern]) => pattern.test(name));
  const [template, profile, ground] = rule
    ? rule.slice(1)
    : (BY_KIND[section.kind] ?? []);
  if (!template)
    throw Error(
      `${slug}: no floor fits section "${section.name}" (${section.kind})`,
    );
  const swapped = FORM_SWAPS[slug]?.[profile] ?? profile;
  const stays = STACKED.has(slug) && !["plant", "workshop"].includes(profile);
  return Object.freeze({
    template,
    profile: swapped,
    ground: stays ? false : ground,
    matched: !!rule,
  });
}

// Stacking floors share a block with their own family: garment making with
// garment making, offices and laboratories with each other.
const MAKING = new Set(["garment", "knit", "sweater", "bonded", "print"]);
const family = (profile) => (MAKING.has(profile) ? "making" : "support");

// An estate names its unit before a colon: "Button unit: packing".
const unitOf = (name) => (/^([^:]+ unit):/.exec(name) ?? [])[1] ?? null;

// Consecutive register sections with the same `share` stand on one floor, as
// a real mill puts its blow room, cards and ring frames in one shed. The plan
// names each shared floor and its source in `shares`. The floor takes the
// first section's template and form; its machines are every section's, each
// marked with its section so the hall lays them out in bands.
function storeysOf(sections, slug, shares) {
  const storeys = [],
    seen = new Map();
  for (const section of sections) {
    if (section.perFloor) continue;
    const last = storeys.at(-1);
    // A section with `hall` lays its machines and equipment out at their
    // own sizes, as a car park shows its vehicles in their bays.
    if (!section.share && section.hall) {
      storeys.push({
        ...section,
        machines: sectionLineItems(section),
      });
      continue;
    }
    if (!section.share) {
      storeys.push(section);
      continue;
    }
    // The section's machines, then its handling equipment, in its band.
    const machines = sectionLineItems(section);
    const about = shares[section.share];
    // A godown gathers its despatch from the end of the register: the plan
    // says so with `gather`, and the floor stands where its first section
    // does. Any other share runs unbroken.
    const joining =
      last?.share === section.share
        ? last
        : about?.gather
          ? seen.get(section.share)
          : null;
    if (joining) {
      joining.sections.push(section);
      joining.machines.push(...machines);
      continue;
    }
    if (!about?.name || !about?.basis)
      throw Error(
        `${slug}: shared floor "${section.share}" needs a name and a basis in shares`,
      );
    if (seen.has(section.share))
      throw Error(`${slug}: shared floor "${section.share}" is split`);
    const storey = {
      share: section.share,
      name: about.name,
      kind: section.kind,
      basis: about.basis,
      sections: [section],
      machines,
    };
    seen.set(section.share, storey);
    storeys.push(storey);
  }
  // A shared floor stands on the ground if the plan or any of its sections requires it.
  return storeys.map((storey) =>
    storey.share
      ? {
          ...storey,
          ground:
            shares[storey.share].ground === true ||
            storey.sections.some((s) => fitSection(s, slug).ground),
        }
      : storey,
  );
}

// Register sections in order become buildings: a section that must stand on
// the ground gets a single-storey building of its own; consecutive stacking
// sections of one family and one unit share a block up to its storey limit. Floor order stays
// the register order, so installed floor numbers and section ids keep their
// meaning.
export function planBuildings(sections, slug, shares = {}) {
  const blocks = [];
  for (const section of storeysOf(sections, slug, shares)) {
    const first = section.sections?.[0] ?? section,
      found = fitSection(first, slug),
      shared = shares[section.share],
      // A shared floor stands on the ground if any of its sections must.
      fit = section.share
        ? {
            template: shared.template ?? found.template,
            profile: shared.profile ?? found.profile,
            ground: section.ground,
          }
        : found,
      unit = unitOf(first.name);
    const last = blocks.at(-1),
      limit = STOREY_LIMIT[fit.profile] ?? STOREY_LIMIT.other;
    if (
      !fit.ground &&
      last &&
      !last.ground &&
      family(last.profile) === family(fit.profile) &&
      last.unit === unit &&
      last.sections.length < limit
    )
      last.sections.push({ ...section, template: fit.template });
    else
      blocks.push({
        ground: fit.ground,
        profile: fit.profile,
        unit,
        sections: [{ ...section, template: fit.template }],
      });
  }
  return blocks;
}
