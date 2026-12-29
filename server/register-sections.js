import { readFileSync } from "node:fs";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";

// Match installed floors once against the reviewed register, by section id.
// Work sections stand on one floor each. A per-floor security section is
// registered at every door serving its programme. Any drift names the
// programme and section before the server accepts a visit.
const byFloor = new Map(),
  doorPosts = new Map();

function checkFitOut(floor, section) {
  const { stations, crew, records } = floor.fitOut;
  const names = (items, name) =>
    items.flatMap((item) => Array(item.count).fill(item[name])).sort();
  const expected = names([...section.machines, ...section.equipment], "name");
  const installed = stations.map(({ title }) => title).sort();
  if (JSON.stringify(expected) !== JSON.stringify(installed))
    throw Error(floor.address + " fit-out inventory differs from register");
  if (
    JSON.stringify(names(section.people, "role")) !==
    JSON.stringify(crew.map(({ role }) => role).sort())
  )
    throw Error(floor.address + " fit-out crew differs from register");
  if (
    JSON.stringify(section.records) !==
    JSON.stringify(records.map(({ name }) => name))
  )
    throw Error(floor.address + " fit-out records differ from register");
}

const programmes = new Map(
  CAMPUS_PLANS.map(({ campus, slug }) => [campus, { slug, floors: [] }]),
);
for (const campus of PUBLIC_CAMPUSES)
  for (const id of campus.floors) {
    const floor = FLOORS[id - 1];
    const programme = programmes.get(floor.registerId);
    if (!programme || programme.slug !== floor.registerSlug)
      throw Error(`Unknown register programme at ${floor.address}`);
    programme.floors.push(floor);
  }

for (const [id, { slug, floors }] of programmes) {
  if (!floors.length) throw Error(`Register ${slug} has no installed floors`);
  const filename = String(id).padStart(2, "0") + "-" + slug + ".json";
  const url = new URL("../docs/campus-register/" + filename, import.meta.url);
  const register = JSON.parse(readFileSync(url, "utf8"));
  if (register.slug !== slug || register.campus !== id)
    throw Error("Campus register differs from installed programme: " + slug);
  const placed = new Map();
  for (const floor of floors)
    for (const section of floor.sections ?? []) placed.set(section.id, floor);
  const sections = new Map();
  let post;
  for (const section of register.sections) {
    if (section.perFloor) {
      if (
        post ||
        placed.has(section.id) ||
        floors.some(
          ({ doorPost }) =>
            doorPost?.id !== section.id ||
            doorPost.name !== section.name ||
            doorPost.kind !== section.kind,
        )
      )
        throw Error(
          `Campus register differs at ${slug} doors: "${section.id}"`,
        );
      post = section;
      for (const floor of floors) doorPosts.set(floor.id, section);
      continue;
    }
    if (sections.has(section.id))
      throw Error(`Register ${slug} repeats section "${section.id}"`);
    const floor = placed.get(section.id);
    if (!floor)
      throw Error(
        `Register section "${slug}/${section.id}" stands on no floor`,
      );
    const installed = floor.sections.find((item) => item.id === section.id);
    if (floor.fitOut) checkFitOut(floor, section);
    if (installed.name !== section.name || installed.kind !== section.kind)
      throw Error(
        `Campus register differs at ${floor.address}: "${section.id}"`,
      );
    sections.set(section.id, section);
  }
  if (!post && floors.some((floor) => floor.doorPost))
    throw Error(
      `Programme ${slug} installs a door post its register does not list`,
    );
  if (placed.size !== sections.size)
    throw Error(
      `Programme ${slug} installs a section its register does not list`,
    );
  for (const floor of floors)
    byFloor.set(
      floor.id,
      floor.sections.map(({ id }) => sections.get(id)),
    );
}

// The register sections on a floor, in the order they stand from the door.
export function registerSections(floor) {
  return byFloor.get(floor.id) ?? [];
}

// The first: the section at the floor door.
export function registerSection(floor) {
  return registerSections(floor)[0];
}

export function registerDoorPost(floor) {
  return doorPosts.get(floor.id);
}

export function floorRegisters(floor) {
  return {
    register: registerSection(floor),
    registers: registerSections(floor),
    doorPost: registerDoorPost(floor),
  };
}
