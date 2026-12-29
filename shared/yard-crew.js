import { aabb, boxesMeet } from "../core/boxes.js";
import { bandFrontOf, lineHallOf } from "../core/line-layout.js";
import { GATEHOUSE } from "../core/world.js";
import {
  CAMPUS_ROAD,
  COMPACT_SERVICE_PLOTS,
  SERVICE_PLOT,
  YARD_APPROACH_WIDTH,
} from "../core/yard-layout.js";

// Beat length, working clearance, and walking speed are design values.
export const YARD_PATROL = Object.freeze({
  halfLength: 3.5,
  clearance: 0.8,
  height: 1.8,
  speed: 0.85,
});

// In the order of the two mobile posts in yardRoles.
const POSTS = [
  {
    kinds: ["maintenance", "utilities", "effluent", "transport", "office"],
    compact: "boiler",
    offset: -12,
  },
  {
    kinds: ["receiving", "transport", "store", "despatch"],
    compact: "logistics",
    offset: 12,
  },
];

const groundBox = (x, z, width, depth) =>
  aabb(x, YARD_PATROL.height / 2, z, width, YARD_PATROL.height, depth);

// Keep the specified clearance at turning points despite floating-point rounding.
const clearance = YARD_PATROL.clearance + 1e-6;

function workplace(site, post) {
  // The arrival yard's visitor and transport patrols report to reception.
  const floors = site.arrival
    ? site.floors.filter(({ registerSlug }) => registerSlug === site.slug)
    : site.floors;
  for (const kind of post.kinds)
    for (const floor of floors) {
      const section = floor.sections?.find((section) => section.kind === kind);
      if (section) {
        const building = site.building(floor.division);
        const hall =
          floor.level === 0 &&
          floor.sections.length > 1 &&
          lineHallOf(building, floor);
        const sectionFront = hall ? bandFrontOf(hall, section.id) : null;
        return { building, location: section.name, sectionFront };
      }
    }
  const compact = site.facilities.find(
    (facility) => facility.id === post.compact,
  );
  const building =
    site.building(site.floor(compact?.floor)?.division) ?? site.buildings[0];
  const plot =
    compact && site.slug === "park" && COMPACT_SERVICE_PLOTS[compact.id];
  return { building, location: compact?.en ?? building?.short, plot };
}

function obstacles(site, sceneBoxes) {
  const { bounds, buildings, facilities, gate, roads } = site;
  const blockers = [...sceneBoxes];
  for (const { x, z, shell, groundOnly } of buildings) {
    const front = groundOnly ? shell.hallHalfDepth : shell.south;
    blockers.push(
      groundBox(
        x,
        z + (front - shell.north) / 2,
        2 * shell.halfWidth,
        front + shell.north,
      ),
    );
    // Leave the immediate approach to every floor door clear of the patrols.
    blockers.push(
      groundBox(
        x,
        z + (shell.hallHalfDepth + shell.road) / 2,
        YARD_APPROACH_WIDTH,
        shell.road - shell.hallHalfDepth,
      ),
    );
  }
  if (roads) {
    const start = bounds.z0 - CAMPUS_ROAD.northExtension,
      end = roads.eastWest.at(-1) - CAMPUS_ROAD.southInset;
    for (const z of roads.eastWest)
      blockers.push(
        groundBox(
          (bounds.x0 + bounds.x1) / 2,
          z,
          bounds.x1 - bounds.x0,
          CAMPUS_ROAD.eastWestWidth,
        ),
      );
    for (const x of roads.northSouth)
      blockers.push(
        groundBox(
          x,
          (start + end) / 2,
          CAMPUS_ROAD.northSouthWidth,
          end - start,
        ),
      );
  }
  if (gate) {
    const {
      apron: { width, length },
      lane,
    } = GATEHOUSE;
    blockers.push(groundBox(gate.x, gate.z, width, length));
    const stop = site.carts?.stops[0];
    if (stop) {
      const x = gate.x + lane.x;
      // Keep the signed pedestrian approach and the waiting area beside the curb clear.
      blockers.push(
        groundBox(
          (x + stop.curbX) / 2,
          (gate.z + stop.curbZ) / 2,
          Math.abs(x - stop.curbX) + YARD_APPROACH_WIDTH,
          Math.abs(gate.z - stop.curbZ) + YARD_APPROACH_WIDTH,
        ),
      );
    }
  }
  if (site.service) {
    const plots =
      site.slug === "park"
        ? Object.values(COMPACT_SERVICE_PLOTS)
        : facilities.map((place) => ({ ...place, ...SERVICE_PLOT }));
    for (const { x, z, width, depth } of plots)
      blockers.push(groundBox(x, z, width, depth));
  }
  return blockers;
}

function envelope(x, z, eastWest) {
  const { halfLength } = YARD_PATROL;
  return groundBox(
    x,
    z,
    2 * (clearance + (eastWest ? halfLength : 0)),
    2 * (clearance + (eastWest ? 0 : halfLength)),
  );
}

function findPatrol(
  { building, plot, sectionFront },
  offset,
  bounds,
  blockers,
) {
  const reach = 36;
  const originX = (plot?.x ?? building.x) + offset;
  const { shell } = building;
  const originZ = plot
    ? plot.z + plot.depth / 2
    : building.z +
      (sectionFront ??
        (building.groundOnly ? shell.hallHalfDepth : shell.south));
  const searchWidth = 2 * (reach + YARD_PATROL.halfLength + clearance);
  const search = groundBox(originX, originZ, searchWidth, searchWidth);
  const nearby = blockers.filter((box) => boxesMeet(search, box));
  let best = null;
  let distance = Infinity;
  for (const eastWest of [true, false]) {
    for (let dz = -reach; dz <= reach; dz++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const gap = Math.hypot(dx, dz);
        if (gap >= distance) continue;
        const x = originX + dx,
          z = originZ + dz;
        const space = envelope(x, z, eastWest);
        if (
          space.x0 <= bounds.x0 ||
          space.x1 >= bounds.x1 ||
          space.z0 <= bounds.z0 ||
          space.z1 >= bounds.z1 ||
          nearby.some((box) => boxesMeet(space, box))
        )
          continue;
        distance = gap;
        best = { x, z, eastWest, space };
      }
    }
  }
  return best;
}

export function yardPatrols(site, sceneBoxes = []) {
  const blockers = obstacles(site, sceneBoxes);
  return POSTS.map((post) => {
    const work = workplace(site, post);
    const { building, location } = work;
    const patrol =
      building && findPatrol(work, post.offset, site.bounds, blockers);
    if (!patrol)
      throw Error(
        `${site.slug} has no clear yard patrol beside ${building?.short ?? post.kinds[0]}`,
      );
    blockers.push(patrol.space);
    return {
      ...patrol,
      building: building.id,
      site: location ?? building.short,
    };
  });
}

export function yardPatrolPose(patrol, time, phase, moving = true) {
  const { halfLength, speed } = YARD_PATROL;
  const angle = (time * speed) / halfLength + phase;
  const along = halfLength * Math.sin(angle);
  const velocity = moving ? speed * Math.cos(angle) : 0;
  const { eastWest, x, z } = patrol;
  return eastWest
    ? { x: x + along, z, vx: velocity, vz: 0 }
    : { x, z: z + along, vx: 0, vz: velocity };
}
