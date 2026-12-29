import { objectCode } from "./codes.js";
import { floorPostOf } from "./floor-post.js";
import { HALL_SLAB, lineHallOf } from "./line-layout.js";
import { STOREY_HEIGHT } from "./world.js";
import { objectBox, objectKinds, placeKind } from "./object-kinds.js";

// Draw and place from the same surface heights, in metres.
export const RACK_SHELF_THICKNESS = 0.05;
export const rackShelfY = (height, level, levels = 4) =>
  0.1 + (level * (height - 0.2)) / levels;

export function surfaceTop(group, item) {
  if (item.openShelf !== undefined)
    return rackShelfY(group.height, item.openShelf) + RACK_SHELF_THICKNESS / 2;
  return group.worktop ?? group.height;
}

const workByFloor = new WeakMap();
const empty = Object.freeze([]);

export function floorObjectsOf(floor, building) {
  const post = floorPostOf(floor, building);
  if (!floor.line?.objects?.length) return { post, work: empty };
  if (!workByFloor.has(floor)) {
    const hall = lineHallOf(building, floor);
    const used = new Set(post?.objects.map(({ code }) => code));
    for (const group of hall.groups)
      if (!group.surfaceOnly)
        for (const { n } of group.items) used.add(objectCode(floor.code, n));
    const work = floor.line.objects.map((entry) => {
      const code = objectCode(floor.code, entry.n);
      if (
        !Number.isSafeInteger(entry.n) ||
        entry.n < 1 ||
        !floor.sections.some(({ id }) => id === entry.section)
      )
        throw Error(`${code} has no valid number or section`);
      if (used.has(code)) throw Error(`Duplicate floor object ${code}`);
      used.add(code);
      return Object.freeze(resolve(entry, hall, code));
    });
    workByFloor.set(floor, Object.freeze(work));
  }
  return { post, work: workByFloor.get(floor) };
}

function resolve({ kind, section, on, wallSide, n, ...at }, hall, code) {
  const piece = placeKind(kind, { ...at, section, code });
  const { mount, category } = objectKinds.get(kind);
  for (const count of [piece.units, piece.stock])
    if (count !== undefined && (!Number.isSafeInteger(count) || count < 1))
      throw Error(`${code} needs a positive whole register count`);
  if (piece.stock && category !== "record")
    throw Error(`${code} can only link stock to a record`);
  if (mount === "desk") {
    const [name, index] = on ?? [];
    const group = hall.groups.find(
      (g) => g.section === section && g.name === name,
    );
    const item = group?.items[index];
    if (!item || (group.surfaceOnly && piece.stock && item.n !== n))
      throw Error(`${code} has no matching support for ${kind}`);
    const turn = item.yaw ?? (item.along === "x" ? 0 : -Math.PI / 2);
    const { x, z } = at;
    Object.assign(piece, {
      x: item.x + x * Math.cos(turn) + z * Math.sin(turn),
      y: surfaceTop(group, item),
      z: item.z - x * Math.sin(turn) + z * Math.cos(turn),
      turn: at.faceOpposite ? turn + Math.PI : turn,
      on: item.n,
    });
    const box = objectBox({ ...piece, x, z, turn: 0 });
    if (
      box.x0 < -group.length / 2 ||
      box.x1 > group.length / 2 ||
      box.z0 < -group.width / 2 ||
      box.z1 > group.width / 2
    )
      throw Error(`${code} overhangs its support`);
  } else if (mount === "wall") {
    const [width, height, depth] = piece.size;
    const wall = hall.partitions?.find(
      (part) =>
        Math.abs(part.z - at.z) < 0.001 &&
        Math.abs(part.x - at.x) + width / 2 <= part.width / 2 &&
        at.y + height <= part.height,
    );
    if (!wall || ![-1, 1].includes(wallSide))
      throw Error(`${code} has no wall face for ${kind}`);
    piece.z = wall.z + (wallSide * (wall.depth + depth)) / 2;
    piece.turn = wallSide < 0 ? Math.PI : 0;
  } else if (mount === "ceiling") {
    piece.y =
      STOREY_HEIGHT + HALL_SLAB.y - HALL_SLAB.thickness / 2 - piece.size[1];
  }
  if (![piece.x, piece.y, piece.z].every(Number.isFinite))
    throw Error(`${code} has no position for ${kind}`);
  return piece;
}

export function workObjectEntries(work) {
  const totals = new Map();
  for (const piece of work) {
    const { category } = objectKinds.get(piece.kind);
    const name = piece.registeredAs ?? piece.name;
    const add = (entryCategory, count) => {
      const key = JSON.stringify([piece.section, entryCategory, name]);
      const entry = totals.get(key) ?? {
        section: piece.section,
        category: entryCategory,
        name,
        count: 0,
        code: piece.code,
      };
      entry.count += count;
      totals.set(key, entry);
    };
    add(category, piece.units ?? 1);
    if (piece.stock) add("equipment", piece.stock);
  }
  return [...totals.values()];
}
