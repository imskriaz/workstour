import { footprintOf } from "./machine-footprints.js";
import { equipmentFootprintOf } from "./equipment-footprints.js";

// A section's working line, laid out from the register's machine counts.
// A building whose line does not fit the standard 44 x 26 m storey is one
// open hall, as a mill's production hall is: the line starts behind the
// front wall, where the floor door is, and runs back as far as it needs.
// There is no separate teaching room; the machines are the line's own.
// Positions are in the hall's frame: x across the building, centred; z from
// 0 where the standard storey's back wall would be (26 m behind the front
// wall), positive towards the front, negative northward. Design values.
export const LINE_HALL = Object.freeze({
  aisle: 3.2, // the walkway from the floor door to the far wall
  frontAisle: 2, // along the front wall
  endAisle: 2, // along the north wall
  sideAisle: 1.5, // along the side walls
  spare: 1, // free depth that keeps a line in the standard storey
  widthStep: 4, // widths tried, from the standard storey's width up
  maxWidth: 160,
  // A wider hall pushes the campus's columns apart, a deeper one only its
  // own row, so the narrowest hall within this much of the least roof wins.
  widthSlack: 0.15,
  wall: 0.4,
});
const FINISH_Y = 0.018;
export const HALL_SLAB = Object.freeze({ y: -0.16, thickness: 0.31 });
const FINISH_THICKNESS = 0.035;
export const LINE_FLOOR_FINISH = Object.freeze({
  y: FINISH_Y,
  thickness: FINISH_THICKNESS,
  top: FINISH_Y + FINISH_THICKNESS / 2,
});

export function sectionLineItems({ id, equipment, machines }) {
  return [
    ...(machines ?? []).map(([name, count]) => [name, count, id]),
    ...(equipment ?? []).map(([name, count]) => [name, count, id, "equipment"]),
  ];
}

export function stackedLineShell(standard, storeys) {
  const lineHalfWidth = Math.max(...storeys.map(({ line }) => line.width / 2)),
    hallNorth =
      standard.hallHalfDepth +
      Math.max(...storeys.map(({ line }) => line.depth));
  return Object.freeze({
    ...standard,
    halfWidth: Math.max(standard.halfWidth, lineHalfWidth + LINE_HALL.wall),
    north: hallNorth + LINE_HALL.wall,
    lineHalfWidth,
    hallNorth,
  });
}

// Lay the machines out in an open hall of one width. Rows run across the
// hall from the west wall to the east, from the front wall back, stepping
// over the walkway from the floor door. A machine longer than half the hall
// stands north-south. `front` is how far the front wall stands ahead of the
// frame's origin; `depth` is how far the hall must reach behind it.
function pack(entries, width, front, bandGap) {
  const H = LINE_HALL,
    west = -width / 2 + H.sideAisle,
    east = width / 2 - H.sideAisle,
    gap = H.aisle / 2,
    groups = [];
  let x = west,
    z = front - H.frontAisle,
    row = 0,
    band,
    // Each machine and piece of equipment is numbered along the hall, in
    // the order it is laid out: its object code is C1F1E<n> (core/codes.js).
    object = 0;
  for (const { name, count, f, section, equipment } of entries) {
    const long = f.length + f.service,
      wide = f.width + f.service,
      along = long > east - gap ? "z" : "x",
      [a, b] = along === "x" ? [long, wide] : [wide, long];
    if (a > east - gap) return null;
    // Each section of a shared hall starts a fresh row: its machines stand
    // together, behind a painted line, and its crew work there.
    if (section !== band && x > west) {
      z -= row + bandGap;
      row = 0;
      x = west;
    }
    band = section;
    const items = [];
    const step = () => {
      if (x < gap && x + a > -gap) x = gap;
    };
    for (let i = 0; i < count; i++) {
      step();
      if (x + a > east) {
        z -= row;
        row = 0;
        x = west;
        step();
      }
      items.push({
        x: +(x + a / 2).toFixed(2),
        z: +(z - b / 2).toFixed(2),
        along,
        n: ++object,
      });
      x += a;
      row = Math.max(row, b);
    }
    groups.push({
      name,
      count,
      kind: f.kind,
      basis: f.basis,
      length: f.length,
      width: f.width,
      height: f.height,
      service: f.service,
      ...(section !== undefined ? { section } : {}),
      ...(equipment ? { equipment } : {}),
      items,
    });
  }
  const depth = row - z + H.endAisle;
  return {
    width,
    depth: +Math.max(0, depth).toFixed(2),
    spare: +Math.max(0, -depth).toFixed(2),
    groups,
  };
}

// The working line of one register section, or null when it has no floor
// machines. `bay` is the standard storey's hall: { halfWidth, depth }.
export function layoutLine(machines, bay, { bandGap = 0 } = {}) {
  const entries = (machines ?? [])
    // A machine, or a piece of the section's handling equipment (a rack, a
    // pallet, a table), each at its own footprint.
    .map(([name, count, section, sort]) => ({
      name,
      count,
      f: sort === "equipment" ? equipmentFootprintOf(name) : footprintOf(name),
      ...(section !== undefined ? { section } : {}),
      ...(sort === "equipment" ? { equipment: true } : {}),
    }))
    .filter(({ count, f }) => count > 0 && f.length > 0);
  if (!entries.length) return null;
  const H = LINE_HALL,
    minWidth = 2 * bay.halfWidth;
  const tried = [];
  for (let width = minWidth; width <= H.maxWidth; width += H.widthStep) {
    const laid = pack(entries, width, bay.depth, bandGap);
    if (!laid) continue;
    // The least floor under the whole roof, kept from running out into a
    // long corridor.
    const stretch = Math.max(1, laid.depth / width / 1.5);
    tried.push({ ...laid, score: width * (bay.depth + laid.depth) * stretch });
  }
  const least = Math.min(...tried.map((t) => t.score)),
    best = tried.find((t) => t.score <= least * (1 + H.widthSlack));
  if (!best)
    throw Error(
      `no line hall up to ${H.maxWidth} m wide holds ${
        entries.reduce((a, b) => (b.length > a.length ? b : a)).name
      }`,
    );
  const { score: _score, spare: _spare, ...line } = best;
  return Object.freeze({
    ...line,
    area: Math.round(line.width * line.depth),
    // Whether the standard storey alone holds it with room to spare. Such a
    // section is still drawn from its floor template, for now.
    fitsBay:
      (pack(entries, minWidth, bay.depth, bandGap)?.spare ?? 0) >= H.spare,
    basis: "design",
  });
}

// Where a section's band begins, seen from the floor door: the front edge
// of its frontmost machine or piece of equipment, in the hall's frame; null
// for a section with nothing on the floor.
export function bandFrontOf(hall, section) {
  const rows = hall.groups
    .filter((g) => g.section === section)
    .flatMap((g) =>
      g.items.map((i) => i.z + (i.along === "x" ? g.width : g.length) / 2),
    );
  return rows.length ? Math.max(...rows) : null;
}

// A building's production hall in the building's own frame (x east of its
// centre, z south of it), the one place walking, drawing, walls and the
// floor test take it from: the hall's extent, and every machine with its z
// moved from the hall's frame to the building's. `back` and `bayHalf` are
// where the standard storey's slab ends inside the hall; nothing stands
// there.
const halls = new WeakMap();
export function lineHallOf(building, floor) {
  if (!building?.shell) return null;
  const { shell, stackedLine } = building,
    line = floor?.line ?? building.line,
    owner = floor?.line ? floor : building;
  if (!line && !stackedLine) return null;
  if (!halls.has(owner)) {
    const back = -shell.hallHalfDepth;
    halls.set(
      owner,
      Object.freeze({
        back,
        north: -shell.hallNorth,
        half: Math.max(shell.hallHalfWidth, shell.lineHalfWidth),
        bayHalf: shell.hallHalfWidth,
        front: shell.hallHalfDepth,
        ...(line?.visitor ? { visitor: true } : {}),
        ...(line?.partitions ? { partitions: line.partitions } : {}),
        ...(line?.roomDoors ? { roomDoors: line.roomDoors } : {}),
        ...(line?.rolePosts ? { rolePosts: line.rolePosts } : {}),
        ...(line?.rooms
          ? {
              rooms: line.rooms,
              visitorAisle: line.visitorAisle,
            }
          : {}),
        groups: (line?.groups ?? []).map((g) =>
          Object.freeze({
            ...g,
            items: g.items.map((i) => Object.freeze({ ...i, z: back + i.z })),
          }),
        ),
      }),
    );
  }
  return halls.get(owner);
}
