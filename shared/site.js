// One campus made ready to visit: its buildings and floors, and everything
// worked out from its layout - where a visitor can walk, where carts run and
// the circuit delivery trucks drive. The engine, the scene and the atlas are
// handed a site; none of them reads a campus that was fixed when the code
// loaded. Everything is in the campus's own coordinates.
import { GATEHOUSE, WORLD } from "../core/world.js";
import { TRUCK, createDeliveryLoop } from "./traffic.js";
import { createRoads } from "./shuttle.js";
import { createTraversal } from "./traversal.js";

export function createSite(world, slug) {
  const campus = world.campuses.find((c) => c.slug === slug);
  if (!campus)
    throw Error(
      `No campus is called "${slug}". Known: ${world.campuses.map((c) => c.slug).join(", ")}`,
    );
  const buildings = campus.buildings.map((id) => world.buildings[id - 1]),
    floors = campus.floors.map((id) => world.floors[id - 1]),
    buildingById = new Map(buildings.map((d) => [d.id, d])),
    floorById = new Map(floors.map((f) => [f.id, f])),
    { gate, roads, bounds } = campus,
    { lane } = GATEHOUSE;
  const walk = createTraversal({ buildings, floors, gate, roads, bounds });
  // Carts need a road to run on and a gate to wait at.
  const carts =
    roads && gate
      ? createRoads(campus, buildings, gate, walk.buildingAt)
      : null;
  // Trucks need a circuit: two roads each way, far enough apart to turn.
  const ring =
    campus.deliveryTraffic &&
    roads &&
    roads.eastWest.length > 1 &&
    roads.eastWest.at(-1) - roads.eastWest[0] > 2 * TRUCK.turn &&
    roads.junctions.at(-1) - roads.junctions[0] > 2 * TRUCK.turn;
  return Object.freeze({
    id: campus.id,
    slug,
    name: campus.name,
    origin: campus.origin,
    // Visits start at this campus: its ghat and transport pool receive them.
    arrival: !!campus.arrival,
    gate,
    // On round centimetres like the gate, so every reader of it agrees.
    entryApproach: gate
      ? Object.freeze({
          x: +(gate.x + lane.x).toFixed(2),
          y: gate.y,
          z: +(gate.z + lane.z + lane.approachDepth).toFixed(2),
        })
      : null,
    roads,
    bounds,
    facilities: campus.facilities,
    boards: campus.boards,
    garden: campus.garden,
    buildings,
    floors,
    // The utilities building, whose yard and roof carry the site services.
    service: buildingById.get(campus.service) ?? null,
    // A building or floor of this site by its id, or nothing if it is elsewhere.
    building: (id) => buildingById.get(id),
    floor: (id) => floorById.get(id),
    walk,
    carts,
    loop: ring ? createDeliveryLoop(roads) : null,
    itineraries:
      slug === "park"
        ? []
        : [
            Object.freeze({
              id: slug + "-order",
              name: campus.name + " register order",
              floors: Object.freeze([...campus.floors]),
            }),
          ],
  });
}

// The sites of the world in service, each built the first time it is asked for.
const built = new Map();
export function siteOf(slug = WORLD.campuses[0].slug) {
  if (!built.has(slug)) built.set(slug, createSite(WORLD, slug));
  return built.get(slug);
}
