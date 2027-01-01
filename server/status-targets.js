import { ROOM_DOOR_NAME } from "../core/room-access.js";
import { floorObjectsOf, workObjectEntries } from "../core/floor-objects.js";
import { lineHallOf } from "../core/line-layout.js";
import { objectKinds } from "../core/object-kinds.js";
import { WORLD } from "../core/world.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { FLOOR_GUARD } from "../shared/workspaces.js";

export const inventoryCategories = [
  ["machines", "machine"],
  ["equipment", "equipment"],
  ["people", "role"],
  ["records", "record"],
];

// The board reads the register files live. The installed Atlas and world came
// from the running build, so compare the two before claiming a visitor target.
const keyOf = (section, category, name, count) =>
  JSON.stringify([section.id, section.name, category, name, count]);

function addLineTargets(add, sections, hall, detail) {
  const byId = new Map(sections.map((section) => [section.id, section])),
    only = sections.length === 1 ? sections[0].id : undefined,
    groups = Map.groupBy(hall.groups, ({ section, name, equipment }) =>
      JSON.stringify([section ?? only, name, Boolean(equipment)]),
    );
  for (const [
    { section, name, equipment, count, items, unitsPerItem = 1, surfaceOnly },
    another,
  ] of groups.values())
    if (
      !another &&
      !surfaceOnly &&
      Number.isSafeInteger(unitsPerItem) &&
      unitsPerItem > 0 &&
      items.length * unitsPerItem === count &&
      items.every(({ x, z }) => Number.isFinite(x) && Number.isFinite(z))
    )
      add(
        byId.get(section ?? only),
        equipment ? "equipment" : "machine",
        name,
        count,
        "panel",
      );

  for (const [id, doors] of Map.groupBy(
    hall.roomDoors ?? [],
    (d) => d.section,
  )) {
    if (
      doors.every(
        (d) => Number.isFinite(d.x) && Number.isFinite(d.z) && d.access,
      )
    )
      add(
        byId.get(id),
        "equipment",
        ROOM_DOOR_NAME,
        doors.length,
        "room-reader",
      );
  }

  // The scene assigns appearances in post order, which can differ from
  // register order when supervisors walk the line or a post is reserved.
  const roster = lineCrewPosts(detail);
  const byIndex = Map.groupBy(roster.keys(), (i) => roster[i].index);
  for (const [
    index,
    { section, role, count, level },
  ] of detail.crew.entries()) {
    const crewIndices = byIndex.get(index);
    if (!crewIndices || crewIndices.length !== count) continue;
    const crewCard = roster[crewIndices[0]].card;
    if (
      crewCard &&
      crewIndices.every((i) => {
        const post = roster[i];
        return (
          post.role === role &&
          post.level === level &&
          post.card === crewCard &&
          Number.isFinite(post.x) &&
          Number.isFinite(post.z)
        );
      })
    )
      add(byId.get(section ?? only), "role", role, count, {
        target: "crew",
        crewCard,
        // The target cache is shared by successive Status snapshots.
        crewIndices: Object.freeze(crewIndices),
      });
  }
}

function addDoorPostTargets(add, section, post, visitor) {
  add(section, "role", FLOOR_GUARD, 1, "crew");
  add(section, "machine", "Door access card reader", 1, "reader");
  // The live handset starts a training call. Only while it is busy does it open the panel.
  const { layout, objects } = post;
  const live = visitor && layout !== "standard" && objects.some(isRegisterBook);
  for (const [name, category] of postNames(objects, live))
    add(section, category, name, 1, "panel");
}

const isRegisterBook = ({ form }) => form === "register";

// The register names the pieces at a post answer to. Paired items such as the
// desk and chair are selected separately but share one name.
function postNames(objects, live = false) {
  const names = new Map();
  for (const { kind, form, name, registeredAs = name } of objects) {
    if (form === "radio" && live) continue;
    names.set(registeredAs, objectKinds.get(kind).category);
  }
  return names;
}

const targetsByFloor = new WeakMap();
function floorTargets(floor, building, { floorDetail, floorRegisters }) {
  if (targetsByFloor.has(floor)) return targetsByFloor.get(floor);
  const { registers, doorPost } = floorRegisters(floor);
  const targets = new Map();
  const add = (section, category, name, count, target) => {
    if (!section) return;
    const key = keyOf(section, category, name, count);
    if (targets.get(key)) targets.set(key, target);
  };
  for (const section of doorPost ? [...registers, doorPost] : registers)
    for (const [field, category] of inventoryCategories)
      for (const entry of section[field] ?? []) {
        const name =
          typeof entry === "string" ? entry : (entry?.name ?? entry?.role);
        const count = entry?.count === undefined ? 1 : entry.count;
        const key = keyOf(section, category, name, count);
        targets.set(key, targets.has(key) ? null : "register");
      }

  const detail = floorDetail(floor.id),
    hall = detail.programme === "line" && lineHallOf(building, floor);
  if (hall) {
    addLineTargets(add, registers, hall, detail);
    if (hall.visitor && WORLD.arrival.gate && floor.campus === WORLD.arrival.id)
      add(
        registers.find(({ id }) => id === "visitor-gate-and-security"),
        "machine",
        "Vehicle boom barrier",
        1,
        "barrier",
      );
  }
  const { post, work } = floorObjectsOf(floor, building);
  for (const { section, category, name, count, code } of workObjectEntries(
    work,
  ))
    add(
      registers.find(({ id }) => id === section),
      category,
      name,
      count,
      {
        target: "panel",
        objectCode: code,
      },
    );
  if (doorPost && floor.doorPost)
    addDoorPostTargets(add, doorPost, post, hall?.visitor);

  // A floor whose programme lists no post of its own answers to the site
  // standard's, with the same pieces standing at its door.
  const standard = !floor.doorPost && post ? postNames(post.objects) : null;

  const targetFor = (section, category, name, count) => {
    // Every storey has a door, reader and guard, even without an Atlas post.
    if (
      !floor.doorPost &&
      section.id === "floor-security" &&
      section.perFloor &&
      count === 1
    ) {
      if (category === "role" && name === FLOOR_GUARD) return "door-guard";
      if (category === "machine" && name === "Door access card reader")
        return "door-reader";
    }
    if (
      section.id === "floor-security" &&
      section.perFloor &&
      count === 1 &&
      standard?.get(name) === category
    ) {
      return "panel";
    }
    const target = targets.get(keyOf(section, category, name, count));
    if (target?.crewIndices) {
      // Reordering roles or changing a level can move posts even when
      // the selected role's name and headcount still match the build.
      const installed = registers.find(({ id }) => id === section.id);
      if (
        section.people?.length !== installed.people.length ||
        !installed.people.every(({ role, level, count }, index) => {
          const live = section.people[index];
          return (
            live?.role === role && live.level === level && live.count === count
          );
        })
      )
        return "register";
    }
    return target;
  };
  targetsByFloor.set(floor, targetFor);
  return targetFor;
}

let installed;
export async function readStatusTargets() {
  // Missing register data is reported by statusInventory. An unavailable
  // installed catalogue must not prevent the board displaying those errors.
  installed ??= Promise.all([
    import("./floors.js"),
    import("./register-sections.js"),
  ])
    .then(([{ floorDetail }, { floorRegisters }]) => ({
      floorDetail,
      floorRegisters,
    }))
    .catch(() => null);
  const source = await installed;
  if (source) return (floor, building) => floorTargets(floor, building, source);
}
