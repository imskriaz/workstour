// The world as data: campuses hold buildings, buildings hold storeys, and each
// storey is an instance of a floor template. Metres; Y up, north = -Z.
//
// Four identities that used to be one number are kept apart here:
//   template  what the floor is (its equipment, process, routes and crew), 1-64
//   floor id  one installed floor somewhere in the world; what a pass grants
//   building  where it stands, always in its campus's own coordinates
//   campus    a site with its own origin, gate and fence
//
// In the original park the floor id and the template happen to be equal, and
// every existing pass, link and route keeps its meaning. A new campus adds
// floors with new ids that reuse templates.
import { two } from "./math.js";
import { floorCodeOf } from "./codes.js";
import { createRegistry } from "./kernel.js";
import { PARK } from "./park.js";
import { CAMPUS_PLANS } from "./campus-plans.js";
import { planCampus } from "./campus-layout.js";
import { planOffices } from "./offices-layout.js";
import { TEMPLATE_GROUP, TEMPLATE_NAMES } from "./floor-templates.js";
import { doorPostOf } from "./door-post.js";

export { PARK, TEMPLATE_GROUP, TEMPLATE_NAMES };

export const STOREY_HEIGHT = 5.4;

// The standard building shell every storey is planned inside: how far its
// walls stand from the building's position. Design values until building
// sizes follow their machine lines.
export const SHELL = Object.freeze({
  halfWidth: 22.5, // east and west walls
  north: 13.4, // back wall
  south: 24.2, // front of the landing, stair and lift core
  hallHalfWidth: 22, // the process hall inside the walls
  hallHalfDepth: 13,
  road: 28, // centreline of the road its door, berth and cart lift face
});

// Gatehouse offsets from the gate datum in metres. These are design values.
export const GATEHOUSE = Object.freeze({
  apron: { width: 12, length: 14 },
  reception: { x: 4.35, z: 2 },
  // The visitor's pass and safety kit, on a tray beside the receptionist.
  kit: { x: 4.7, z: 2.1 },
  booth: { x: 4.4, z: 4.7 },
  lane: { x: 2.2, z: 5.6, half: 0.7, approachDepth: 1 },
  boom: { x: 1, z: 5.6, reach: 4.6 },
  guard: { x: 0.4, z: 4.6 },
});

// How far beyond its outermost road or wall a campus's fence stands when the
// definition does not give its bounds. Design values.
const FENCE = Object.freeze({ road: 2, wall: 6, gate: 7 });

// Where nobody walks beyond: the given bounds, or a fence around everything.
function siteBounds(source, roads) {
  if (source.bounds) {
    const { x0, x1, z0, z1 } = source.bounds;
    if (![x0, x1, z0, z1].every(Number.isFinite) || x0 >= x1 || z0 >= z1)
      throw Error(source.slug + " bounds need x0 < x1 and z0 < z1");
    return { x0, x1, z0, z1 };
  }
  const shellOf = (b) => b.shell ?? SHELL;
  const xs = source.buildings.flatMap((b) => [
      b.x - shellOf(b).halfWidth - FENCE.wall,
      b.x + shellOf(b).halfWidth + FENCE.wall,
    ]),
    zs = source.buildings.flatMap((b) => [
      b.z - shellOf(b).north - FENCE.wall,
      b.z + shellOf(b).south + FENCE.wall,
    ]);
  if (roads) {
    xs.push(-roads.reach, roads.reach);
    for (const x of roads.northSouth) xs.push(x - FENCE.road, x + FENCE.road);
    for (const z of roads.eastWest) zs.push(z - FENCE.wall, z + FENCE.wall);
  }
  if (source.gate)
    zs.push(source.gate.z - FENCE.gate, source.gate.z + FENCE.gate);
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  };
}

// A campus's road grid, checked and with the vehicle lanes worked out.
function roadLayout(source) {
  const r = source.roads;
  if (!r) return null;
  if (!Array.isArray(r.eastWest) || !Array.isArray(r.northSouth))
    throw Error(source.slug + " roads need eastWest and northSouth lists");
  const rising = (list) =>
    list.length > 0 &&
    list.every((v, i) => Number.isFinite(v) && (!i || v > list[i - 1]));
  if (!rising(r.eastWest) || !rising(r.northSouth) || r.northSouth.length < 2)
    throw Error(source.slug + " roads must be listed in rising order");
  const last = r.northSouth.length - 1,
    inset = r.edgeInset ?? 0;
  return {
    eastWest: [...r.eastWest],
    northSouth: [...r.northSouth],
    // Where vehicles turn: the outer roads' junctions sit inside their centrelines.
    junctions: r.northSouth.map((x, i) =>
      i === 0 ? x + inset : i === last ? x - inset : x,
    ),
    reach:
      r.reach ??
      Math.max(Math.abs(r.northSouth[0]), Math.abs(r.northSouth[last])) + 2.5,
  };
}

// The register sections a storey holds. A storey is one section, or several
// that share the floor (`sections`); `section`, `sectionKind` and
// `sectionId` name the first, which is where the floor door opens.
function sectionsOf(entry) {
  const list = (entry.sections ?? [entry])
    .filter((item) => item.name || item.id !== undefined)
    .map((item) => ({
      ...(item.id !== undefined ? { id: item.id } : {}),
      name: item.name || null,
      kind: item.kind || null,
    }));
  if (!list.length) return {};
  return {
    section: list[0].name,
    sectionKind: list[0].kind,
    ...(list[0].id !== undefined ? { sectionId: list[0].id } : {}),
    sections: list,
  };
}

// Building and floor IDs are dense in installation order. A public campus ID
// comes from its definition, so retiring a campus cannot renumber the others.
export function buildWorld(campusList) {
  const campuses = [],
    buildings = [],
    floors = [],
    byCampus = new Map(),
    bySection = new Map(),
    slugs = new Set();
  for (const [index, source] of campusList.entries()) {
    const c = source.campusId ?? index;
    if (!/^[a-z][a-z0-9-]*$/.test(source.slug) || slugs.has(source.slug))
      throw Error("Campus needs a unique slug: " + source.slug);
    if (!Number.isInteger(c) || c < 0 || byCampus.has(c))
      throw Error(`${source.slug} needs a unique non-negative campus number`);
    slugs.add(source.slug);
    const roads = roadLayout(source);
    const campus = {
      id: c,
      slug: source.slug,
      name: source.name,
      origin: { ...source.origin },
      gate: source.gate && { ...source.gate },
      // The campus where a visit starts: the visitor reception and the
      // transport pool on the river bank (request 213). One, checked below.
      arrival: !!source.arrival,
      roads,
      deliveryTraffic: source.deliveryTraffic !== false,
      bounds: siteBounds(source, roads),
      facilities: [...(source.facilities ?? [])],
      boards: [...(source.boards ?? [])],
      garden: !!source.garden,
      // Building id of the utilities building, if the campus has one.
      service: null,
      buildings: [],
      floors: [],
    };
    campuses.push(campus);
    byCampus.set(c, campus);
    const floorNumbers = new Set();
    for (const [b, plan] of source.buildings.entries()) {
      if (!plan.storeys.length)
        throw Error(`${source.slug} building ${b + 1} has no storeys`);
      if (plan.groundOnly && plan.storeys.length !== 1)
        throw Error(`${source.slug} building ${b + 1} needs one ground storey`);
      const id = buildings.length + 1,
        first = floors.length + 1;
      const building = {
        id,
        code: "D" + two(c ? b + 1 : id),
        name: plan.name,
        short: plan.short,
        bn: plan.bn,
        color: plan.color,
        ...(plan.style ? { style: plan.style } : {}),
        ...(plan.form ? { form: plan.form } : {}),
        // Its walls, and the working line of a production hall, whose line
        // does not fit the standard storey (core/line-layout.js).
        shell: plan.shell ?? SHELL,
        ...(plan.groundOnly ? { groundOnly: true } : {}),
        ...(plan.curbGroundFloor ? { curbGroundFloor: true } : {}),
        ...(plan.footbridges === false ? { footbridges: false } : {}),
        ...(plan.line ? { line: plan.line } : {}),
        ...(plan.stackedLine ? { stackedLine: true } : {}),
        ...(plan.registerSlug
          ? { registerSlug: plan.registerSlug, registerId: plan.registerId }
          : {}),
        campus: c,
        // In the campus's own coordinates. A campus is walked, drawn and
        // driven in these; world.toWorld gives the position between campuses.
        x: plan.x,
        z: plan.z,
        first,
        last: first + plan.storeys.length - 1,
        ...(plan.berth === undefined ? {} : { berth: plan.berth }),
      };
      if (roads && !roads.eastWest.includes(plan.z + SHELL.road))
        throw Error(
          `${source.slug} building ${b + 1} needs an east-west road at z ${plan.z + SHELL.road}, ${SHELL.road} m south of it`,
        );
      buildings.push(building);
      campus.buildings.push(id);
      if (source.service === b + 1) campus.service = id;
      for (const [level, entry] of plan.storeys.entries()) {
        const template =
          typeof entry === "number" ? entry : Number(entry.template);
        if (!TEMPLATE_NAMES[template - 1])
          throw Error(`${source.slug} uses unknown floor template ${template}`);
        const floorId = floors.length + 1;
        const floorNumber = entry.floorNumber ?? campus.floors.length + 1;
        if (
          !Number.isSafeInteger(floorNumber) ||
          floorNumber < 1 ||
          floorNumbers.has(floorNumber)
        )
          throw Error(
            `${source.slug} has an invalid or duplicate floor number: ${floorNumber}`,
          );
        floorNumbers.add(floorNumber);
        const code = floorCodeOf(c, floorNumber);
        const doorPost = plan.doorPost ?? source.doorPost;
        const floor = {
          id: floorId,
          // Campus and floor within it (request 212): C1F1 is the first
          // floor of campus 1. Its objects follow as C1F1E1 (objectCode).
          code,
          name:
            typeof entry === "number"
              ? TEMPLATE_NAMES[template - 1]
              : entry.name || TEMPLATE_NAMES[template - 1],
          division: id,
          level,
          template,
          group: TEMPLATE_GROUP[template],
          campus: c,
          address: `${source.slug}/${building.code}/${level + 1}`,
          ...(building.registerSlug
            ? {
                registerSlug: building.registerSlug,
                registerId: building.registerId,
              }
            : {}),
          ...(entry.fitOut ? { fitOut: entry.fitOut } : {}),
          ...(entry.line ? { line: entry.line } : {}),
          ...(doorPost
            ? { doorPost: doorPostOf(doorPost, building, code, entry.line) }
            : {}),
          ...(typeof entry === "number" ? {} : sectionsOf(entry)),
        };
        // Every register section on the floor answers for it: a floor shared
        // by several sections is found from any one of them.
        for (const section of floor.sections ?? []) {
          if (section.id === undefined) continue;
          const key = (floor.registerSlug ?? source.slug) + "/" + section.id;
          if (
            typeof section.id !== "string" ||
            !/^[a-z][a-z0-9-]*$/.test(section.id) ||
            bySection.has(key)
          )
            throw Error(`Invalid or duplicate register section "${key}"`);
          bySection.set(key, floor);
        }
        floors.push(floor);
        campus.floors.push(floorId);
      }
    }
  }
  const byAddress = new Map(floors.map((f) => [f.address, f]));
  // A world names at most one campus where visits start; without one, the
  // first campus after the park (or the park alone) receives them.
  const arrivals = campuses.filter((c) => c.arrival);
  if (arrivals.length > 1)
    throw Error(
      `One campus receives visitors; found ${arrivals.map((c) => c.slug).join(", ")}`,
    );
  return {
    campuses,
    campusById: (id) => byCampus.get(id) ?? null,
    arrival: arrivals[0] ?? campuses[1] ?? campuses[0],
    buildings,
    floors,
    floorAt: (address) => byAddress.get(address) ?? null,
    floorAtSection: (key) => bySection.get(key) ?? null,
    // A point in a campus's own coordinates, and back. Rendering near a
    // distant campus works in these, not in world metres.
    toLocal: (campus, p) => ({
      ...p,
      x: p.x - byCampus.get(campus).origin.x,
      z: p.z - byCampus.get(campus).origin.z,
    }),
    toWorld: (campus, p) => ({
      ...p,
      x: p.x + byCampus.get(campus).origin.x,
      z: p.z + byCampus.get(campus).origin.z,
    }),
  };
}

// Every campus that exists. To add one, define it here (or in a file this
// one imports); it is checked as it is registered, and the world is built
// from whatever is registered, in that order.
export const campuses = createRegistry("campus", (campus) => {
  if (!campus.name) throw Error("it needs a name");
  if (!Number.isFinite(campus.origin?.x) || !Number.isFinite(campus.origin?.z))
    throw Error("it needs an origin with x and z in metres");
  if (!Array.isArray(campus.buildings) || !campus.buildings.length)
    throw Error("it needs at least one building");
  if (campus.service !== undefined && !campus.buildings[campus.service - 1])
    throw Error("its service building " + campus.service + " does not exist");
  for (const [i, b] of campus.buildings.entries()) {
    if (!b.name || !Number.isFinite(b.x) || !Number.isFinite(b.z))
      throw Error(`building ${i + 1} needs a name and a position`);
    if (!Array.isArray(b.storeys) || !b.storeys.length)
      throw Error(`building ${i + 1} needs at least one storey`);
    for (const entry of b.storeys) {
      const template =
        typeof entry === "number" ? entry : Number(entry?.template);
      if (!TEMPLATE_NAMES[template - 1])
        throw Error(
          `building ${i + 1} uses unknown floor template ${template}`,
        );
    }
  }
});
campuses.define(PARK.slug, PARK);

const buying = CAMPUS_PLANS.find((plan) => plan.slug === "buying-office"),
  teaching = CAMPUS_PLANS.find((plan) => plan.slug === "teaching-block");
for (const plan of CAMPUS_PLANS) {
  if (plan === buying || plan === teaching) continue;
  campuses.define(
    plan.slug,
    plan.arrival
      ? planOffices(plan, buying, teaching, SHELL)
      : planCampus(plan, SHELL),
  );
}

// The world in service.
export const WORLD = buildWorld(
  campuses.all().map((campus) => ({ ...campus, slug: campus.id })),
);
