// The flat views most of the code reads. They are built from the world model
// in world.js; nothing here decides where a building stands or what a floor is.
// A floor id is one installed floor, NOT a storey number. Metres; Y up, north = -Z.
import { STOREY_HEIGHT, WORLD } from "../core/world.js";
import { readCode } from "../core/codes.js";
export { linkCode } from "../core/codes.js";
export const floorCode = (n) =>
  FLOORS[n - 1]?.code ?? `F${String(n).padStart(2, "0")}`;
export const divCode = (n) =>
  DIVISIONS[n - 1]?.code ?? `D${String(n).padStart(2, "0")}`;
export const CAMPUSES = WORLD.campuses;
export const campusById = WORLD.campusById;
// The compact park remains the regression fixture. These are the public
// destinations created from the campus registers.
export const PUBLIC_CAMPUSES = CAMPUSES.slice(1);
// Buildings and floors of every campus, looked up by id. A building's x and
// z are in its own campus's coordinates. What depends on one campus's layout
// - walking, roads, carts, trucks - comes from its site (site.js).
export const DIVISIONS = WORLD.buildings;
export const FLOORS = WORLD.floors;
export const H = STOREY_HEIGHT;
export const divisionOf = (id) => DIVISIONS[FLOORS[id - 1].division - 1];

export function buildingFloorCodes({ first, last }) {
  const codes = FLOORS.slice(first - 1, last).map(({ code }) => code);
  const start = readCode(codes[0]).floor;
  return codes.length > 1 &&
    codes.every((code, index) => readCode(code).floor === start + index)
    ? `${codes[0]}–${codes.at(-1)}`
    : codes.join(" / ");
}
