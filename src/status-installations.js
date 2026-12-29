import { objectCode } from "../core/codes.js";
import { floorObjectsOf } from "../core/floor-objects.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectKinds } from "../core/object-kinds.js";
import { WORLD } from "../core/world.js";
// Match the selected installation, never a similar name in another room.
export function installations(object, entry) {
  if (!entry || object.category === "role" || !object.target) return [];
  const floor = WORLD.floors[Number(entry.id) - 1];
  if (!floor || floor.code !== entry.code) return [];
  const building = WORLD.buildings[floor.division - 1];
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

export function shortCode(object, floor) {
  return (
    installations(object, floor)[0]?.code.match(/E\d+/)?.[0] ??
    floor?.code ??
    "GLOBAL"
  );
}
