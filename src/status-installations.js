import { objectCode } from "../core/codes.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectKinds, placeKind } from "../core/object-kinds.js";
import { outdoorObjects } from "../core/outdoor-objects.js";
import { modelFor } from "../core/machine-models/index.js";
import { WORLD } from "../core/world.js";

import { designReference } from "./design-reference.js";
// A catalog example never supplies a floor target, installed count or sign-off.
const examples = new Map([
  [
    "commons-main-gate-equipment-hand-held-metal-detector",
    ["metal-detector", "Garrett Super Scanner V"],
  ],
  ["commons-main-gate-equipment-torch", ["patrol-torch", "Maglite ML300LX"]],
  ["commons-main-gate-machine-cctv-camera", ["cctv-camera", "AXIS M3067-P"]],
]);
export function floorSceneModels(floorCode) {
  if (!floorCode) return [];
  const floor = WORLD.floors.find((entry) => entry.code === floorCode);
  const building = floor && WORLD.buildings[floor.division - 1];
  return floor && building?.shell && (building.line || building.stackedLine)
    ? [{ code: floor.code, floorScene: { code: floor.code } }]
    : [];
}

export function floorHas3dScene(floorCode) {
  return floorSceneModels(floorCode).length > 0;
}

export function modelIndex(models, key) {
  if (!key) return models.length ? 0 : -1;
  return models.findIndex((model) =>
    [model.modelId, model.code, model.label].includes(key),
  );
}

export function variantModels(object) {
  if (!object.variants?.length) return [];
  const base = designReference(object);
  return object.variants.flatMap((variant) => {
    if (!variant.renderKind || !variant.id) return [];
    const model = base.find(({ kind }) => kind === variant.renderKind);
    if (!model) return [];
    return [
      {
        ...model,
        code: variant.name,
        modelId: variant.id,
        label: variant.name,
        variant: variant.name,
        reference: "online",
      },
    ];
  });
}

// Machines that the park draws in full at another place, by their title. The
// view says where it stands; it is no evidence for the floor that lists it.
const PARK_KIN = new Map([
  ...[
    "Single-needle lockstitch machine",
    "Lockstitch sewing machine",
    "Sample lockstitch machine",
  ].map((title) => [
    title,
    { hall: "C23F6", name: "Single-needle lockstitch sewing head" },
  ]),
  ...["Overlock machine", "Overlock, 3-thread", "Sample overlock machine"].map(
    (title) => [title, { hall: "C23F6", name: "Overlock machine" }],
  ),
  // The park has one overlock; these two have more loopers than it shows.
  ...["Overlock, 4-thread", "Overlock, 5-thread"].map((title) => [
    title,
    {
      hall: "C23F6",
      name: "Overlock machine",
      as: "Overlock machine with 3 threads",
    },
  ]),
  [
    "Flatlock machine, 3-thread",
    { hall: "C23F3", name: "Flatlock machine, teaching" },
  ],
  ["Cooling tower", { outdoor: "cooling" }],
  ["Distribution transformer, 11 kV to 400 V", { outdoor: "transformer" }],
  ["Ring main unit, 11 kV", { outdoor: "switchgear" }],
  ["Diesel generator set, 1 MVA", { outdoor: "generator" }],
  ["Fire-tube steam boiler", { outdoor: "boiler" }],
  ["Biological aeration tank", { outdoor: "aeration" }],
  ["Equalisation tank with aerator", { outdoor: "equalisation" }],
  ["Clarifier", { outdoor: "clarifier" }],
  ["Weighbridge platform, 60 t", { outdoor: "weighbridge" }],
  ["Solar inverter", { outdoor: "inverter" }],
  ["Electric fire pump", { outdoor: "pump" }],
  ["Diesel fire pump", { outdoor: "pump" }],
  ["Jockey pump", { outdoor: "pump" }],
]);
// A camera or a card reader is one registered form with a named source,
// wherever it is fixed, so the park's drawing of it serves every place.
function fittingInPark({ id, title, category }) {
  const kinds = objectKinds
    .all()
    .filter(
      (kind) =>
        kind.category === category &&
        kind.basis.citation &&
        (kind.name === title || kind.registeredAs.includes(title)),
    );
  if (kinds.length !== 1) return [];
  return [
    {
      modelId: id + "-park",
      label: "As in the park",
      code: kinds[0].name,
      park: true,
      detailed: true,
      pieces: [placeKind(kinds[0].id, { x: 0, y: 0, z: 0 })],
    },
  ];
}
function elsewhereInPark(object) {
  const kin = PARK_KIN.get(object.title);
  if (!kin) return fittingInPark(object);
  const view = {
    modelId: object.id + "-park",
    park: true,
    detailed: true,
  };
  if (kin.outdoor) {
    const { name, size, source } = outdoorObjects.find(
      ({ id }) => id === kin.outdoor,
    );
    return [{ ...view, outdoor: kin.outdoor, label: name, code: size, source }];
  }
  const floor = WORLD.floors.find(({ code }) => code === kin.hall),
    hall = lineHallOf(WORLD.buildings[floor.division - 1], floor),
    group = hall.groups.find(({ name }) => name === kin.name);
  return [
    {
      ...view,
      label: `${kin.as ?? group.name}, as at ${kin.hall}`,
      code: kin.hall,
      group,
      item: group.items[0],
      hall,
    },
  ];
}

// The machine or fitting exactly as the park draws it, from the park's own
// source, so a change there is a change here. One position stands for its row.
// It is no evidence: `detailed` says whether its parts are modelled or only
// its outline, and the review decides the rest.
function asInPark(object, entry) {
  const [first] = installations(object, entry);
  return first
    ? [
        {
          ...first,
          modelId: object.id + "-park",
          label: "As in the park",
          park: true,
          detailed: Boolean(first.group && modelFor(first.group.name)),
        },
      ]
    : [];
}

export function viewerModels(object, entry) {
  const own = ownModels(object, entry);
  return own.length || object.category !== "machine" || object.acceptance
    ? own
    : elsewhereInPark(object);
}
function ownModels(object, entry) {
  if (object.outdoor)
    return [
      {
        outdoor: object.outdoor,
        modelId: object.id,
        label: object.title,
        code: object.outdoorSize,
        // The park's own drawing of it.
        park: true,
        detailed: true,
        source: object.outdoorSource,
      },
    ];
  // One choice per roster position. A generic uniform would inflate headcount
  // and would also conceal a stale or missing assignment.
  if (object.category === "role") return installations(object, entry);
  // A hall position supplies the asset code, never the geometry of a named
  // product. Keep placement lookups available to the inventory separately.
  const named = variantModels(object);
  // Named products without a model of their own: a form or a fitting shows its
  // plain design, never as one of those products. A machine shows nothing.
  const reference = named.length
    ? named
    : object.variants?.length
      ? (object.category === "machine" ? [] : designReference(object)).map(
          (model) => ({
            ...model,
            reference: true,
            code: "Design preview",
          }),
        )
      : designReference(object);
  if (
    object.category === "machine" &&
    object.target === "panel" &&
    !object.objectCode &&
    !object.acceptance
  )
    return [...reference, ...asInPark(object, entry)];
  const installed = installations(object, entry);
  if (installed.length || object.acceptance) {
    if (!reference.length && !object.acceptance) return asInPark(object, entry);
    return [
      ...installed,
      ...reference.filter((model) => model.reference === "online"),
    ];
  }
  const example = examples.get(object.id);
  if (!example || entry || !object.review?.reference) return reference;
  const [id, code] = example;
  const kind = objectKinds.get(id);
  if (
    kind.name !== object.title ||
    kind.category !== object.category ||
    !kind.basis.citation
  )
    return [];
  return [
    {
      reference: "online",
      code,
      pieces: [placeKind(id, { x: 0, y: 0, z: 0 })],
    },
  ];
}
function crewModels(object, entry, floor) {
  const guard =
    object.id === `${floor.code}-floor-security-role-floor-security-guard` &&
    object.title === "Floor security guard" &&
    object.count === 1 &&
    object.target === (floor.doorPost ? "crew" : "door-guard");
  const { crewIndices, crewCard } = object;
  if (!guard) {
    const registered = entry.objects?.find((row) => row.id === object.id);
    if (
      object.target !== "crew" ||
      registered?.target !== "crew" ||
      registered.title !== object.title ||
      registered.section !== object.section ||
      registered.count !== object.count ||
      registered.crewCard !== crewCard ||
      !["desk", "operator", "helper"].includes(crewCard) ||
      !Array.isArray(crewIndices) ||
      !Array.isArray(registered.crewIndices) ||
      registered.crewIndices.length !== crewIndices.length ||
      !Number.isSafeInteger(object.count) ||
      object.count <= 0 ||
      crewIndices.length !== object.count ||
      !Array.from(crewIndices).every(
        (index, i) =>
          Number.isSafeInteger(index) &&
          index >= 0 &&
          (i === 0 || index > crewIndices[i - 1]) &&
          index === registered.crewIndices[i],
      )
    )
      return [];
  }
  // Use the installation picker so large teams stay legible on a phone.
  return (guard ? [null] : crewIndices).map((crewIndex, i) => ({
    modelId: guard
      ? `${floor.code}-GUARD`
      : `${object.id}-post-${crewIndex + 1}`,
    label: guard
      ? `${floor.code} · Guard (design)`
      : `${floor.code} · ${i + 1}/${object.count} (design)`,
    code: guard
      ? `${floor.code}-GUARD`
      : `${floor.code} · ${i + 1}/${object.count} (design)`,
    pieces: [
      {
        form: "person",
        job: guard ? "guard" : crewCard,
        name: object.title,
        registeredAs: object.title,
        basis: "design",
        size: [0.52, 1.8, 0.4],
        x: 0,
        y: 0,
        z: 0,
        ...(guard ? { variant: 0 } : { floorId: floor.id, crewIndex }),
      },
    ],
  }));
}
// Match the selected installation, never a similar name in another room.
export function installations(object, entry) {
  if (!entry || !object.target) return [];
  const floor = WORLD.floors[Number(entry.id) - 1];
  if (!floor || floor.code !== entry.code) return [];
  const building = WORLD.buildings[floor.division - 1];
  if (
    object.id ===
      `${floor.code}-floor-security-machine-door-access-card-reader` &&
    object.title === "Door access card reader" &&
    object.category === "machine" &&
    object.count === 1 &&
    object.target === (floor.doorPost ? "reader" : "door-reader")
  )
    return [{ doorReader: true, code: `${floor.code} · Reader (design)` }];
  if (object.category === "role") return crewModels(object, entry, floor);
  const { post, work } = floorObjectsOf(floor, building);
  const matches = (section) =>
    object.id.startsWith(`${floor.code}-${section}-${object.category}-`);
  if (matches("floor-security") && object.count === 1) {
    const pieces = post?.objects.filter(
      (p) =>
        (p.registeredAs ?? p.name) === object.title &&
        objectKinds.get(p.kind).category === object.category,
    );
    return pieces?.length
      ? [{ pieces, code: pieces.map((p) => p.code).join(" + ") }]
      : [];
  }
  if (object.target !== "panel") return [];
  if (object.objectCode) {
    const pieces = work.filter(
      (p) =>
        matches(p.section) &&
        (p.registeredAs ?? p.name) === object.title &&
        (objectKinds.get(p.kind).category === object.category ||
          (p.stock && object.category === "equipment")),
    );
    const count = pieces.reduce(
      (n, p) =>
        n +
        (object.category === "equipment" && p.stock ? p.stock : (p.units ?? 1)),
      0,
    );
    if (pieces[0]?.code !== object.objectCode || count !== object.count)
      return [];
    return pieces.map((p) => ({ pieces: [p], code: p.code }));
  }
  const hall = lineHallOf(building, floor);
  const groups = hall?.groups.filter(
    (g) =>
      !g.surfaceOnly &&
      matches(g.section ?? floor.sections?.[0]?.id) &&
      g.name === object.title &&
      (g.equipment ? "equipment" : "machine") === object.category &&
      g.count === object.count &&
      g.items.length * (g.unitsPerItem ?? 1) === object.count,
  );
  if (groups?.length !== 1) return [];
  const group = groups[0];
  return group.items.map((item) => ({
    code: objectCode(floor.code, item.n),
    group,
    item,
    hall,
  }));
}

const typePrefix = { machine: "M", equipment: "E", role: "R", record: "D" };

export function shortCode(object, floor, inventory) {
  const installed = installations(object, floor)[0]?.code.match(/E(\d+)/);
  if (installed) return `E${installed[1].padStart(3, "0")}`;
  const rows =
    floor?.objects ??
    inventory?.commons?.find(
      (group) => group.id === (object.outdoor ? "grounds" : "commons"),
    )?.objects ??
    [];
  const ordinal =
    rows
      .filter((row) => row.category === object.category)
      .findIndex((row) => row.id === object.id) + 1;
  const prefix = typePrefix[object.category] ?? "O";
  return `${prefix}${String(ordinal > 0 ? ordinal : 1).padStart(3, "0")}`;
}
