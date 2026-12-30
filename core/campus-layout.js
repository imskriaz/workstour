import { parkOrigins } from "./park-region.js";
import { formsFor } from "./building-forms.js";
import { planBuildings } from "./section-fit.js";
import { layoutLine, LINE_HALL } from "./line-layout.js";

// The register is the source of the section order for the planned campuses.
// Their positions, shell sizes and road grids are design values until each
// structure review replaces them with a measured plan. Keeping these plans
// as data lets the browser load one site without special-case engine code.

// The open joint between neighbouring buildings in a planned row, in metres:
// a service passage between sheds. Design value.
const BAY_JOINT = 3;
// Centre to centre across a north-south road between two buildings.
const CROSS_PITCH = 60;
// Centre to centre between rows of standard buildings, and the clear ground
// kept between a row's back wall and the road behind it.
const ROW_PITCH = 62;
// From the back wall to the cart road centre on a one-row plot. Design value.
const REAR_ROAD_CLEARANCE = 10;

// The working line of a single-storey section that does not fit the standard
// storey, and the shell of the one open hall that holds it: the front wall
// keeps its place, and the hall is as wide and as deep as the line needs.
function lineShell(block, form, SHELL, shares) {
  if (!block.ground || block.sections.length !== 1 || form.inherited)
    return { shell: SHELL, line: null };
  const storey = block.sections[0];
  const bay = {
    halfWidth: SHELL.hallHalfWidth,
    depth: 2 * SHELL.hallHalfDepth,
  };
  const packed = layoutLine(storey.machines, bay);
  // A floor several sections share shows all of them, each in its band,
  // even when the standard storey holds them: no one section's template
  // stands for the rest.
  const shared = !!storey.share || !!storey.hall;
  if (!packed || (packed.fitsBay && !shared))
    return { shell: SHELL, line: null };
  const line =
    shares?.[storey.share]?.fitLine?.(packed, bay, storey.sections) ?? packed;
  const lineHalfWidth = line.width / 2,
    hallNorth = SHELL.hallHalfDepth + line.depth;
  return {
    line,
    shell: Object.freeze({
      ...SHELL,
      halfWidth: Math.max(SHELL.halfWidth, lineHalfWidth + LINE_HALL.wall),
      north: hallNorth + LINE_HALL.wall,
      lineHalfWidth,
      hallNorth,
    }),
  };
}

// Row and column of each building, in process order. A run of single-storey
// bays of one kind starts a fresh row when that spans fewer rows, so a
// washing plant or a spinning shed is not split for no reason.
function placeRuns(blocks, columns) {
  const cells = [];
  let row = 0,
    col = 0;
  blocks.forEach((block, i) => {
    const prev = blocks[i - 1],
      starts = !prev || !block.ground || prev.profile !== block.profile;
    if (starts && block.ground) {
      let length = 1;
      while (
        blocks[i + length]?.ground &&
        blocks[i + length].profile === block.profile
      )
        length++;
      const rowsNow = Math.ceil((col + length) / columns),
        rowsFresh = Math.ceil(length / columns);
      if (col > 0 && rowsFresh < rowsNow) {
        row++;
        col = 0;
      }
    }
    if (col === columns) {
      row++;
      col = 0;
    }
    cells.push([row, col++]);
  });
  return cells;
}

export function planCampus(plan, SHELL) {
  const sections = plan.sections ?? [];
  if (!sections.length) throw Error(`${plan.slug} has no register sections`);
  const posts = sections.filter((section) => section.perFloor);
  if (posts.length > 1)
    throw Error(`${plan.slug} has more than one security section per floor`);
  const doorPost = posts[0];
  const blocks = planBuildings(sections, plan.slug, plan.shares),
    count = blocks.length;
  if (!count) throw Error(`${plan.slug} has no occupiable register sections`);
  const lines = blocks.map((b) =>
    lineShell(
      b,
      formsFor(plan.slug, [b.profile], SHELL)[0],
      SHELL,
      plan.shares,
    ),
  );
  const forms = blocks.map(
    (b, i) => formsFor(plan.slug, [b.profile], lines[i].shell)[0],
  );
  // Buildings stand side by side in process order, a joint apart, so a run
  // of single-storey bays reads as one shed (Status campus scope §2). A cross road
  // splits each row into two runs: one-way cart lanes need it to reach doors
  // on both sides of the row. Every door faces an east-west road.
  const pitch = 2 * SHELL.halfWidth + BAY_JOINT,
    columns = Math.max(
      2,
      Math.min(10, Math.ceil(Math.sqrt((count * 62) / pitch))),
    ),
    cells = placeRuns(blocks, columns),
    rows = cells.at(-1)[0] + 1,
    half = Math.ceil(columns / 2),
    // The cross road takes the old 60 m pitch between the two runs.
    run = (i) => i * pitch + (i >= half ? CROSS_PITCH - pitch : 0),
    span = run(columns - 1),
    // How much wider than standard each column's widest building is, and
    // how much deeper each row's deepest. A wide column pushes the columns
    // beyond it away from the cross road; a deep row pushes the rows south.
    wider = Array.from({ length: columns }, (_, col) =>
      Math.max(
        0,
        ...cells.map(([, c], i) =>
          c === col ? lines[i].shell.halfWidth - SHELL.halfWidth : 0,
        ),
      ),
    ),
    deeper = Array.from({ length: rows }, (_, row) =>
      Math.max(
        0,
        ...cells.map(([r], i) =>
          r === row ? lines[i].shell.north - SHELL.north : 0,
        ),
      ),
    ),
    shift = (col) => {
      const side = col < half ? -1 : 1,
        between =
          side < 0 ? wider.slice(col + 1, half) : wider.slice(half, col);
      return side * (wider[col] + 2 * between.reduce((a, b) => a + b, 0));
    },
    xs = Array.from(
      { length: columns },
      (_, i) => +(run(i) - span / 2 + shift(i)).toFixed(2),
    ),
    // Rounded like the columns, so a gate or stop derived from a road is the
    // same number wherever it is computed.
    roadXs = [
      xs[0] - CROSS_PITCH / 2 - wider[0],
      (run(half - 1) + run(half)) / 2 - span / 2,
      xs.at(-1) + CROSS_PITCH / 2 + wider.at(-1),
    ].map((x) => +x.toFixed(2)),
    grown = deeper.reduce(
      (list, extra, r) => [
        ...list,
        r ? list[r - 1] + ROW_PITCH + extra : -ROW_PITCH,
      ],
      [],
    ),
    // A line hall stands north of its building, so the campus grows north:
    // the last row, its road and the gate stay where they would be without
    // line halls, and the park's roads and gate joins are untouched.
    northward = grown.at(-1) - ROW_PITCH * (grown.length - 2),
    rowZ = grown.map((z) => +(z - northward).toFixed(2)),
    roadZ = rowZ.map((z) => z + SHELL.road),
    buildings = blocks.map((block, i) => {
      const [row, col] = cells[i],
        entries = block.sections;
      const label = entries[0].name;
      return {
        name: `${plan.name} — ${label}`,
        short: label,
        registerSlug: plan.slug,
        registerId: plan.campus,
        bn: "প্রক্রিয়া ভবন",
        color: ["#54879a", "#bc8b4e", "#408979", "#9376a4"][i % 4],
        form: forms[i],
        style: forms[i].inherited ? forms[i].profile : undefined,
        shell: lines[i].shell,
        ...(plan.groundOnly ? { groundOnly: true } : {}),
        ...(lines[i].line ? { line: lines[i].line } : {}),
        ...(doorPost ? { doorPost } : {}),
        // Against the column's road-side edge: only a wider building moves
        // out, so its neighbours keep their joints and footbridges.
        x: +(
          xs[col] -
          (col < half ? -1 : 1) *
            (wider[col] - (lines[i].shell.halfWidth - SHELL.halfWidth))
        ).toFixed(2),
        z: rowZ[row],
        storeys: entries,
      };
    }),
    position = parkOrigins[plan.slug],
    gate = { x: +(roadXs[0] + 12).toFixed(2), y: 0, z: roadZ.at(-1) + 28 },
    yards = [
      ["power", "Electrical yard", "#f1c36c"],
      ["water", "Water and effluent plant", "#85c8c2"],
      ["fire", "Fire pump house", "#e59679"],
      ["welfare", "Health centre and amenities", "#a5cc9f"],
      ["logistics", "Loading docks", "#d6b197"],
    ],
    facilities = (plan.serviceYards === false ? [] : yards).map(
      ([id, en, accent], i) => {
        // Five fenced service plots share the south apron, clear of the visitor
        // lane, reception, building footprints and east-west delivery road.
        const first = gate.x + 20,
          last = roadXs.at(-1) - 9;
        return Object.freeze({
          id,
          en,
          bn: "সেবা",
          accent,
          x: first + (i * (last - first)) / (yards.length - 1),
          z: gate.z - 6,
          floor: null,
        });
      },
    );
  if (!position) throw Error(`${plan.slug} needs a park map position`);
  return {
    slug: plan.slug,
    name: plan.name,
    campusId: plan.campus,
    origin: { x: position[0], z: position[1] },
    gate,
    roads: {
      eastWest: plan.rearCartRoad
        ? [
            +(rowZ[0] - SHELL.north - deeper[0] - REAR_ROAD_CLEARANCE).toFixed(
              2,
            ),
            ...roadZ,
          ]
        : roadZ,
      northSouth: roadXs,
      edgeInset: 1.3,
      reach: Math.max(Math.abs(roadXs[0]), Math.abs(roadXs.at(-1))) + 2.5,
    },
    buildings,
    facilities,
    boards: [
      { x: gate.x - 4.2, z: gate.z - 1.1, name: "South gate" },
      {
        x: xs[0] + 12,
        z: roadZ[Math.floor(rows / 2)] + 5.5,
        name: "Central junction",
      },
    ],
    garden: false,
    ...(plan.serviceYards === false ? {} : { service: buildings.length }),
    ...(plan.deliveryTraffic === false ? { deliveryTraffic: false } : {}),
    ...(plan.arrival ? { arrival: true } : {}),
  };
}
