import assert from "node:assert/strict";
import test from "node:test";
import { DIVISIONS, FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { MAP_PLACE_SCALE, placeAt } from "../src/map-place-at.js";

test("the map names the campus, hall and floor under the middle of the view", () => {
  const campus = PUBLIC_CAMPUSES[0],
    hall = DIVISIONS[campus.buildings[0] - 1],
    middle = [campus.origin.x + hall.x, campus.origin.z + hall.z];
  assert.deepEqual(
    placeAt(MAP_PLACE_SCALE.campus + 1, middle, PUBLIC_CAMPUSES),
    {},
  );
  assert.equal(placeAt(1, middle, PUBLIC_CAMPUSES).campus, campus);
  assert.equal(placeAt(0.5, middle, PUBLIC_CAMPUSES).building, hall);
  const close = placeAt(0.1, middle, PUBLIC_CAMPUSES);
  assert.equal(close.floor, FLOORS[hall.first - 1]);
  // An open floor of the same hall stays open as the view moves.
  const upper = FLOORS[hall.last - 1];
  assert.equal(
    placeAt(0.1, middle, PUBLIC_CAMPUSES, { building: hall, floor: upper })
      .floor,
    upper,
  );
  assert.deepEqual(placeAt(1, [1e7, 1e7], PUBLIC_CAMPUSES), { outside: true });
});
