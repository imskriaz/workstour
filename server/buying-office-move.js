// The pre-split office pass covered everything now on the two D02 floors.
// Preserve that scope separately from the original address used for history.
import { readFileSync } from "node:fs";
import { floorsFrom } from "../core/floor-grants.js";
import {
  FLOOR_MOVE_BUYING_OFFICE,
  floorMove,
  moveStoredFloors,
} from "./floor-move.js";

let snapshot;
const split = () =>
  (snapshot ??= JSON.parse(readFileSync(FLOOR_MOVE_BUYING_OFFICE, "utf8")))
    .split;

export const splitBuyingOfficeGrant = (floor) => {
  const { retained, added } = split();
  return floor === retained ? [floor, added] : [floor];
};

export const splitBuyingOfficePayment = (payment) => {
  const { retained, added } = split();
  return payment.plan === "floor" && payment.floor === retained
    ? { ...payment, pairedFloor: added }
    : payment;
};

export function moveBuyingOfficeFreeFloors(
  value,
  move = floorMove(FLOOR_MOVE_BUYING_OFFICE),
) {
  if (!value.trim() || /^\s*(all|none)\s*$/i.test(value)) return value;
  const current = floorsFrom(value, move.size).flatMap((old) =>
    splitBuyingOfficeGrant(move.get(old)),
  );
  return [...new Set(current)].sort((a, b) => a - b).join(",");
}

export async function moveStoredBuyingOffice(query) {
  const { retained, added } = split();
  const move = floorMove(FLOOR_MOVE_BUYING_OFFICE);
  // paired_floor stores the additional successor of a grandfathered floor
  // payment. It is a floor ID and must follow any future renumbering.
  await query("alter table payment_requests add column paired_floor integer");
  await moveStoredFloors(query, move, (value) =>
    moveBuyingOfficeFreeFloors(value, move),
  );
  await query(
    `update payment_requests set paired_floor = $2
     where plan = 'floor' and floor = $1`,
    [retained, added],
  );
  await query(
    `update accounts set grants = array(
       select floor from unnest(array_append(grants, $2)) floor order by floor)
     where $1 = any(grants) and not ($2 = any(grants))`,
    [retained, added],
  );
}
