import { objectCode } from "../core/codes.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectKinds, placeKind } from "../core/object-kinds.js";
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
export function viewerModels(object, entry) {
  const installed = installations(object, entry);
  if (installed.length || object.acceptance) return installed;
  const example = examples.get(object.id);
  if (!example || entry || !object.review?.reference)
    return designReference(object);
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
  if (
    object.category === "role" &&
    ["crew", "door-guard"].includes(object.target) &&
    (object.title === "Floor security guard" ||
      floor.programme === "line" ||
      floor.fitOut) &&
    Number.isInteger(object.count) &&
    object.count > 0
  ) {
    const pieces = Array.from({ length: object.count }, (_, index) => ({
      form: "person",
      name: object.title,
      registeredAs: object.title,
      basis: "design",
      size: [0.52, 1.8, 0.4],
      x: (index - (object.count - 1) / 2) * 0.72,
      y: 0,
      z: 0,
      variant: index % 3,
    }));
    const guard = object.title === "Floor security guard";
    return [{ pieces, code: `${floor.code}-${guard ? "GUARD" : "CREW"}` }];
  }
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
  const rows = floor?.objects ?? inventory?.commons?.[0]?.objects ?? [];
  const ordinal =
    rows
      .filter((row) => row.category === object.category)
      .findIndex((row) => row.id === object.id) + 1;
  const prefix = typePrefix[object.category] ?? "O";
  return `${prefix}${String(ordinal > 0 ? ordinal : 1).padStart(3, "0")}`;
}
