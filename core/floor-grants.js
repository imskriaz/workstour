import { WORLD } from "./world.js";

const ADDRESS = /^([a-z][a-z0-9-]*)\/(D(?:0[1-9]|[1-9]\d+))\/(0|[1-9]\d*)$/;
const RANGE = /^\d{1,4}(-\d{1,4})?$/;

export function resolveFloorAddress(address) {
  const match = ADDRESS.exec(address);
  if (!match)
    return {
      error: `Use a floor address like jute-mill/D12/1. Received "${address}".`,
      malformed: true,
    };

  const floor = WORLD.floorAt(address);
  if (floor) return { floor };

  const [, slug, code] = match;
  const campus = WORLD.campuses.find((item) => item.slug === slug);
  const building = campus?.buildings
    .map((id) => WORLD.buildings[id - 1])
    .find((item) => item.code === code);
  return {
    error: building
      ? `Storeys in ${slug}/${code} run from 1 to ${building.last - building.first + 1}. "${address}" does not fit.`
      : `Unknown floor address "${address}".`,
  };
}

export function floorIdOfGrant(grant) {
  if (Number.isInteger(grant) && grant >= 1 && grant <= WORLD.floors.length)
    return grant;
  if (typeof grant !== "string")
    throw Error(`Floor grant IDs run from 1 to ${WORLD.floors.length}.`);
  const { floor, error } = resolveFloorAddress(grant);
  if (error) throw Error(error);
  return floor.id;
}

function parse(text, count, { qualified = false, keywords = true } = {}) {
  const spec = String(text ?? "").trim();
  const keyword = spec.toLowerCase();
  if (keywords && (!spec || keyword === "none")) return [];
  if (keywords && keyword === "all")
    return Array.from({ length: count }, (_, i) => i + 1);

  const found = new Set();
  const parts = keywords
    ? spec.split(/[\s,]+/).filter(Boolean)
    : String(text).split(",");
  for (const part of parts) {
    if (qualified && part.includes("/")) {
      found.add(floorIdOfGrant(part));
      continue;
    }
    if (!RANGE.test(part)) {
      if (!keywords)
        throw Error(
          `Use a floor number, range or address. Received "${part}".`,
        );
      const example = qualified ? "1-6,12,jute-mill/D12/1" : "1-6,12,17";
      throw Error(`Floors are written like ${example}, or all; not "${part}".`);
    }
    const [from, to = from] = part.split("-").map(Number);
    if (from < 1 || to > count || from > to)
      throw Error(`Floors run from 1 to ${count}; "${part}" does not fit.`);
    for (let id = from; id <= to; id++) found.add(id);
  }
  return [...found];
}

export const floorsFrom = (text, count) => parse(text, count);

export const grantsFrom = (text, keywords = true) =>
  parse(text, WORLD.floors.length, { qualified: true, keywords });
