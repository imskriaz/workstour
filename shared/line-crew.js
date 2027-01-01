import { divisionOf } from "./campus.js";
import { LINE_HALL, bandFrontOf, lineHallOf } from "../core/line-layout.js";
import { VISITOR_GUIDE } from "../core/visitor-centre-pass.js";

// Where the register's crew stand in a production hall, in the building's
// frame. Everyone on the register is placed, at their working headcount.
// Machine minders stand at the machines' long sides, spread evenly along
// the line; the masters and jobbers who walk the line stand in the front
// aisle where it starts, either side of the floor door, leaving the walkway
// clear. Each post names its role by its index in the floor's crew list,
// which is how a visitor's conversation finds them. Design positions: a
// register gives headcounts, not where each one stands.

// How far beside the walkway a section's master stands where its band
// begins, in metres: clear of visitors walking the shed. Design value.
const MASTER_STEP = 2;
// And how far ahead of the band's first machine, towards the door. Design
// value.
const MASTER_AHEAD = 0.8;
// Roles that walk the line rather than mind a machine.
const WALKING = new Set(["manager", "supervisor"]);
// The ID card each register level carries, by the park's crew jobs
// (core/identity.js).
const CARD = { manager: "desk", supervisor: "desk", helper: "helper" };
export const CREW_SPACE = Object.freeze({
  near: 0.35, // clear of a machine's body, at the least, in metres
  far: 0.6, // and at the most
  apart: 0.95, // between two people
  body: 0.3, // from a person's centre to a wall, a machine or the walkway
  step: 0.5, // places tried along a machine
});

const sizeOf = (g, item) =>
  item.along === "x"
    ? { wx: g.length / 2, wz: g.width / 2 }
    : { wx: g.width / 2, wz: g.length / 2 };

// A place beside a machine, `slide` along it from its middle, on its
// working side (south, or east of one that runs along the hall) or the
// other, turned to face it.
function beside({ g, item }, slide, side) {
  const S = CREW_SPACE,
    off =
      side * (g.width / 2 + Math.max(S.near, Math.min(S.far, g.service / 2)));
  return item.along === "x"
    ? { x: item.x + slide, z: item.z + off, yaw: side > 0 ? 0 : Math.PI }
    : {
        x: item.x + off,
        z: item.z + slide,
        yaw: (side * Math.PI) / 2,
      };
}

export function lineCrewPosts(floor) {
  const hall = floor?.crew && lineHallOf(divisionOf(floor.id), floor);
  if (!hall) return [];
  const S = CREW_SPACE,
    machines = hall.groups.flatMap((g) => g.items.map((item) => ({ g, item }))),
    posts = [];
  const clears = ({ x, z }, box) =>
    Math.abs(x - box.x) >= box.width / 2 + S.body ||
    Math.abs(z - box.z) >= box.depth / 2 + S.body;
  const floorClear = ({ x, z }) =>
    Math.abs(x) <= hall.half - S.body - 0.2 &&
    Math.abs(x) >= LINE_HALL.aisle / 2 + S.body &&
    z >= hall.north + S.body + 0.2 &&
    z <= hall.front - S.body - 0.2 &&
    (hall.partitions?.every((wall) => clears({ x, z }, wall)) ?? true) &&
    machines.every(({ g, item }) => {
      const { wx, wz } = sizeOf(g, item);
      return (
        Math.abs(x - item.x) >= wx + S.body ||
        Math.abs(z - item.z) >= wz + S.body
      );
    });
  const keepClear = hall.rooms ? [...hall.rooms, hall.visitorAisle] : [];
  const open = (place) =>
    floorClear(place) && keepClear.every((area) => clears(place, area));
  const free = ({ x, z }) =>
    posts.every((p) => Math.hypot(p.x - x, p.z - z) >= S.apart);
  const stand = (role, index, place, machine, assignment) =>
    posts.push({
      x: +place.x.toFixed(2),
      z: +place.z.toFixed(2),
      yaw: place.yaw,
      index,
      role: role.role,
      level: role.level,
      card: CARD[role.level] ?? "operator",
      machine,
      ...(assignment && { assignment }),
    });
  const people = floor.crew.flatMap((role, index) =>
    Array.from({ length: role.count }, (_, seat) => ({ role, index, seat })),
  );
  const assigned = ({ role, seat }) => {
    const post = hall.rolePosts?.[role.role];
    return Array.isArray(post) ? post[seat] : post;
  };
  for (const person of people.filter(assigned)) {
    const place = assigned(person);
    if (!floorClear(place) || !free(place))
      throw Error(`${floor.code}: blocked post for ${person.role.role}`);
    const assignment =
      hall.visitor &&
      person.role.role === VISITOR_GUIDE.role &&
      person.seat === VISITOR_GUIDE.seat
        ? VISITOR_GUIDE
        : undefined;
    stand(person.role, person.index, place, undefined, assignment);
  }
  const unassigned = people.filter((person) => !assigned(person));

  // Open floor across the hall on a half-metre grid, made once if needed.
  let grid = null;
  const floorPlaces = () => {
    if (!grid) {
      grid = [];
      for (let z = hall.front; z >= hall.north; z -= S.step)
        for (let x = -hall.half; x <= hall.half; x += S.step)
          if (open({ x, z })) grid.push({ x, z });
    }
    return grid;
  };
  // The front aisle, outward from the floor door on either side. In a shed
  // several sections share, a section's master stands where its band begins,
  // beside the walkway, and the first section's at the door.
  const walkers = unassigned.filter(({ role }) => WALKING.has(role.level)),
    first = hall.groups[0]?.section;
  let atDoor = 0;
  walkers.forEach(({ role, index }, i) => {
    if (!role.section || role.section === first) {
      const k = atDoor++;
      stand(role, index, {
        x: (k % 2 ? 1 : -1) * (3 + 3 * Math.floor(k / 2)),
        z: hall.front - LINE_HALL.frontAisle / 2,
        // One receives whoever comes in; the others watch the line.
        yaw: k ? 0 : Math.PI,
      });
      return;
    }
    const wish = {
        x: (i % 2 ? 1 : -1) * (LINE_HALL.aisle / 2 + MASTER_STEP),
        z: (bandFrontOf(hall, role.section) ?? hall.front) + MASTER_AHEAD,
      },
      best = floorPlaces()
        .filter(free)
        .reduce(
          (a, p) =>
            !a ||
            Math.hypot(p.x - wish.x, p.z - wish.z) <
              Math.hypot(a.x - wish.x, a.z - wish.z)
              ? p
              : a,
          null,
        );
    if (!best)
      throw Error(
        `${floor.code}: no free place for a ${role.role} by the walkway`,
      );
    stand(role, index, { ...best, yaw: 0 });
  });

  // Every place someone could stand at a machine. Racks, pallets and
  // trolleys are worked from, not minded.
  const places = machines
    .filter((m) => !m.g.equipment)
    .flatMap((m) => {
      const list = [],
        reach = m.g.length / 2;
      for (const side of [1, -1])
        for (let s = 0; s <= reach; s += S.step)
          for (const slide of s ? [s, -s] : [0]) {
            const place = beside(m, slide, side);
            if (open(place))
              list.push({ ...place, machine: m.g.name, section: m.g.section });
          }
      return list;
    });
  // Share the minders out evenly, machine by machine in process order, and
  // along each machine on both its sides; each takes the nearest free place.
  // In a shed several sections share, each section's minders work its own
  // band's machines.
  const minders = unassigned.filter(({ role }) => !WALKING.has(role.level)),
    bands = new Map();
  for (const person of minders) {
    const key = person.role.section ?? null;
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push(person);
  }
  for (const [band, crew] of bands) {
    // Their band's machines; in a band with none, a store's, its racks and
    // pallets, where they stand on the open floor beside them.
    const ofBand = machines.filter(
        ({ g }) => band === null || g.section === band,
      ),
      working = ofBand.filter(({ g }) => !g.equipment),
      own = working.length ? working : ofBand,
      line = own.length ? own : machines,
      at = crew.map((_, k) =>
        Math.floor(((k + 0.5) * line.length) / crew.length),
      );
    crew.forEach(({ role, index }, k) => {
      const mates = at.filter((m) => m === at[k]).length,
        nth = k - at.indexOf(at[k]),
        machine = line[at[k]],
        wish = beside(
          machine,
          ((nth + 0.5) / mates - 0.5) * machine.g.length,
          nth % 2 ? -1 : 1,
        );
      let best = null;
      for (const place of places) {
        if (band !== null && own.length && place.section !== band) continue;
        const far = Math.hypot(place.x - wish.x, place.z - wish.z);
        if ((!best || far < best.far) && free(place)) best = { ...place, far };
      }
      // More hands than places at the machines, as in a store where the
      // handlers move bales about: the nearest open floor to the work.
      if (!best)
        for (const place of floorPlaces()) {
          const far = Math.hypot(place.x - wish.x, place.z - wish.z);
          if ((!best || far < best.far) && free(place))
            best = { ...place, yaw: wish.yaw, machine: machine.g.name, far };
        }
      if (!best)
        throw Error(
          `${floor.code}: no free place for a ${role.role} at the line`,
        );
      stand(role, index, best, best.machine);
    });
  }
  return posts;
}
