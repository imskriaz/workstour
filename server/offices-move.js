// The released Offices map carries the old campus scopes and saved-place
// destinations, so rerunning this step on an older database uses the same plan.
import { readFileSync } from "node:fs";
import { floorsFrom } from "../core/floor-grants.js";
import {
  FLOOR_MOVE_OFFICES,
  floorMove,
  moveStoredFloors,
} from "./floor-move.js";

let snapshot;
const officesMove = () =>
  (snapshot ??= JSON.parse(readFileSync(FLOOR_MOVE_OFFICES, "utf8")));

export const formerOfficeName = (id) =>
  officesMove().campuses.find(({ from }) => from === id)?.name;

export function movedOfficePayment(payment) {
  const moved = officesMove().campuses.find(
    ({ from }) => from === payment.campus,
  );
  return moved
    ? {
        ...payment,
        campus: moved.to,
        ...(payment.plan === "campus" ? { sourceCampus: moved.from } : {}),
      }
    : payment;
}

export function moveOfficesFreeFloors(
  value,
  move = floorMove(FLOOR_MOVE_OFFICES),
) {
  if (!value.trim() || /^\s*(all|none)\s*$/i.test(value)) return value;
  const { campuses, floors } = officesMove();
  const restricted = new Set(
    campuses
      .filter(({ freeRequiresAll }) => freeRequiresAll)
      .flatMap(({ from }) =>
        floors
          .filter(([, , , code]) => code.startsWith(`C${from}F`))
          .map(([, to]) => to),
      ),
  );
  const selected = new Set(floorsFrom(value, move.size));
  const free = new Set([...selected].map((id) => move.get(id)));
  // A teaching gate was once a floor on its own. Its old free setting only
  // opens the merged floor when every former floor on that storey was free.
  for (const [from, to] of move)
    if (restricted.has(to) && !selected.has(from)) free.delete(to);
  return [...free].sort((a, b) => a - b).join(",") || "none";
}

export async function moveStoredOffices(query) {
  await query("alter table payment_requests add column source_campus integer");
  await moveStoredFloors(
    query,
    floorMove(FLOOR_MOVE_OFFICES),
    moveOfficesFreeFloors,
  );
  for (const { from, to, place } of officesMove().campuses) {
    await query(
      `update payment_requests
       set campus = $2, source_campus = case when plan = 'campus' then $1::integer end
       where campus = $1 and source_campus is null`,
      [from, to],
    );
    if (from === to) continue;
    await query("update activity set campus = $2 where campus = $1", [
      from,
      to,
    ]);
    await query(
      "update visitor_places set campus = $2, x = $3, z = $4, yaw = $5 where campus = $1",
      [from, to, place.x, place.z, place.yaw],
    );
  }
}
