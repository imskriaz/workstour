// Moves stored floor numbers to the floor that holds the same register
// sections. Each dated history captures the numbering before a regrouping.
// The park's original floors are identified by address.
import { readFileSync } from "node:fs";
import { WORLD } from "../core/world.js";
import { floorsFrom } from "../core/floor-grants.js";
import { floorCodeOf } from "../core/codes.js";

export const FLOOR_HISTORY = new URL(
  "./floor-history/2026-12-12.json",
  import.meta.url,
);
// The map the step applies, fixed when it was released, so a later
// renumbering never moves a floor twice (tools/write-floor-move.mjs).
export const FLOOR_MOVE = new URL(
  "./floor-history/2026-12-12-move.json",
  import.meta.url,
);
export const FLOOR_MOVE_STAGE_1B = new URL(
  "./floor-history/2026-12-14-move.json",
  import.meta.url,
);
export const FLOOR_MOVE_VISITOR_CENTRE = new URL(
  "./floor-history/2026-12-17-move.json",
  import.meta.url,
);
export const FLOOR_MOVE_OFFICES = new URL(
  "./floor-history/2026-12-20-move.json",
  import.meta.url,
);
export const FLOOR_MOVE_BUYING_OFFICE = new URL(
  "./floor-history/2026-12-21-move.json",
  import.meta.url,
);

// Each floor of the old park, with its campus named: old number, new number,
// campus name, old code, new code, old address, new address. Older histories
// used each floor's place in its campus as its public floor number.
// An intentional campus move is supplied explicitly by old and new campus ID.
export function floorMoveRows(
  history,
  campusMoves = new Map(),
  splitAddresses = new Set(),
) {
  const campuses = new Map(history.campuses.map(([i, slug]) => [slug, i]));
  const place = new Map();
  const perFloor = new Set(history.perFloor);
  return history.floors.map(
    ([id, slug, address, sections, , registerSlug, code]) => {
      place.set(slug, (place.get(slug) ?? 0) + 1);
      const previous = campuses.get(slug);
      const movedTo = campusMoves.get(previous);
      const campus = WORLD.campusById(movedTo ?? previous);
      if (!campus || (movedTo === undefined && campus.slug !== slug))
        throw Error(`Floor history: campus ${slug} is not where it was`);
      // The first history recorded a single section or null.
      const sectionIds = [sections].flat().filter(Boolean);
      const destinations = new Set();
      for (const section of sectionIds) {
        const key = `${registerSlug ?? slug}/${section}`;
        const floor = WORLD.floorAtSection(key);
        if (floor) destinations.add(floor);
        else if (!perFloor.has(key))
          throw Error(`Floor history: ${address} lost section ${section}`);
      }
      const retained = WORLD.floorAt(address);
      if (destinations.size > 1) {
        if (!splitAddresses.has(address) || !destinations.has(retained))
          throw Error(
            `Floor history: sections from ${address} split across floors`,
          );
        // Single-floor history and references keep the original address.
        destinations.clear();
        destinations.add(retained);
      }
      // A retired standalone guard post is represented at the campus's first
      // floor. When it shared a floor, the surviving sections take precedence.
      const now = sectionIds.length
        ? ([...destinations][0] ?? WORLD.floors[campus.floors[0] - 1])
        : retained;
      if (!now || now.campus !== campus.id)
        throw Error(`Floor history: floor ${id} would leave ${campus.name}`);
      return [
        id,
        now.id,
        campus.name,
        code ?? floorCodeOf(previous, place.get(slug)),
        now.code,
        address,
        now.address,
      ];
    },
  );
}

// Old floor number → new floor number, for every floor of the old park.
export const floorMove = (file = FLOOR_MOVE) =>
  new Map(
    JSON.parse(readFileSync(file, "utf8")).floors.map(([from, to]) => [
      from,
      to,
    ]),
  );

// The data folder predates step 3. Import straight into the current numbering
// after the database has run the renumbering steps.
export function legacyFloorMove(through = FLOOR_MOVE_BUYING_OFFICE) {
  let move = floorMove();
  for (const file of [
    FLOOR_MOVE_STAGE_1B,
    FLOOR_MOVE_VISITOR_CENTRE,
    FLOOR_MOVE_OFFICES,
    FLOOR_MOVE_BUYING_OFFICE,
  ]) {
    const next = floorMove(file);
    move = new Map(
      [...move].map(([from, previous]) => {
        if (!next.has(previous))
          throw Error(
            `Floor history: no mapping for floor ${previous} in ${file.pathname}`,
          );
        return [from, next.get(previous)];
      }),
    );
    if (file === through) break;
  }
  return move;
}

// A grant written in the old numbering, a number or an address, as the
// floor that holds its section now.
export function movedGrant(
  grant,
  move = legacyFloorMove(),
  history = oldFloors(),
) {
  const old =
    typeof grant === "number"
      ? grant
      : history.floors.find(([, , address]) => address === grant)?.[0];
  if (!move.has(old)) throw Error(`No floor ${grant} in the old numbering`);
  return move.get(old);
}
// Read once: an import of old data asks for every grant in turn.
let history;
const oldFloors = () =>
  (history ??= JSON.parse(readFileSync(FLOOR_HISTORY, "utf8")));

// A free-floor setting written in the old numbering, in the new one.
export function movedFloorList(text, move, oldCount) {
  if (/^\s*(all|none)\s*$/i.test(text)) return text;
  return [...new Set(floorsFrom(text, oldCount).map((id) => move.get(id)))]
    .sort((a, b) => a - b)
    .join(",");
}

// The database step: grants, payments, the visitor log and the free-floor
// setting, all in the transaction the schema steps run in.
export async function moveStoredFloors(
  query,
  move = floorMove(),
  freeFloors = (value) => movedFloorList(value, move, move.size),
) {
  const pairs = [...move].filter(([from, to]) => from !== to);
  if (!pairs.length) return;
  // The application role can update its own records without database-wide
  // permission to create temporary tables. Apply each map in a single pass.
  const mapping =
    "with floor_move(old, new) as (select * from unnest($1::integer[], $2::integer[]))";
  const ids = [pairs.map(([from]) => from), pairs.map(([, to]) => to)];
  await query(
    `${mapping} update accounts set grants = coalesce((
      select array_agg(distinct coalesce(m.new, g) order by coalesce(m.new, g))
      from unnest(grants) g left join floor_move m on m.old = g), '{}')
    where grants <> '{}'`,
    ids,
  );
  for (const table of ["payment_requests", "activity"])
    await query(
      `${mapping} update ${table} t set floor = m.new from floor_move m where t.floor = m.old`,
      ids,
    );
  const { rows } = await query(
    "select value from park_settings where name = 'PARK_FREE_FLOORS'",
  );
  if (rows[0])
    await query(
      "update park_settings set value = $1 where name = 'PARK_FREE_FLOORS'",
      [freeFloors(rows[0].value)],
    );
}
