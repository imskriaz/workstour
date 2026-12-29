import { test } from "node:test";
import assert from "node:assert/strict";
import {
  floorCodeOf,
  objectCode,
  linkCode,
  readCode,
  stationCode,
} from "../core/codes.js";
import { WORLD } from "../core/world.js";
import { lineHallOf } from "../core/line-layout.js";
import { buildingFloorCodes } from "../shared/campus.js";

test("a floor is named by its campus and its place there", () => {
  assert.equal(floorCodeOf(1, 1), "C1F1");
  assert.equal(objectCode("C1F1", 1), "C1F1E1");
  assert.equal(stationCode("C1F1", "03"), "C1F1E3");
  assert.equal(stationCode("C1F1", "03b"), "C1F1E3b");
  assert.deepEqual(readCode("c9f31e12"), { campus: 9, floor: 31, object: 12 });
  assert.deepEqual(readCode("C9F31"), { campus: 9, floor: 31, object: null });
  assert.equal(readCode("F31"), null);
  assert.equal(linkCode(" f02 ", 2), "C2F2");
  assert.equal(linkCode("c0f64", 2), "C0F64");
  assert.equal(linkCode(null, 2), undefined);
  const seen = new Set();
  for (const campus of WORLD.campuses) {
    const publicCodes = campus.floors.map((_, index) =>
      floorCodeOf(campus.id, index + 1),
    );
    const installed = [];
    campus.floors.forEach((id) => {
      const floor = WORLD.floors[id - 1];
      installed.push(floor.code);
      assert.ok(!seen.has(floor.code), floor.code);
      seen.add(floor.code);
    });
    assert.deepEqual(installed.sort(), publicCodes.sort());
  }
  const [, office, teaching] = WORLD.arrival.buildings.map(
    (id) => WORLD.buildings[id - 1],
  );
  assert.equal(buildingFloorCodes(office), "C23F2 / C23F6");
  assert.equal(buildingFloorCodes(teaching), "C23F3–C23F5");
});

test("every object in a line hall has its own number, in layout order", () => {
  let halls = 0;
  for (const floor of WORLD.floors) {
    const hall = lineHallOf(WORLD.buildings[floor.division - 1], floor);
    if (!hall) continue;
    halls++;
    const numbers = hall.groups
      .filter((g) => g.coded !== false)
      .flatMap((g) => g.items.map((item) => item.n));
    assert.deepEqual(
      numbers,
      numbers.map((_, i) => i + 1),
      floor.code,
    );
  }
  assert.ok(halls > 0);
});
