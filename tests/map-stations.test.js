import assert from "node:assert/strict";
import test from "node:test";
import { SHELL } from "../core/world.js";
import { FLOORS } from "../shared/campus.js";
import { gradingBenches } from "../shared/jute-grading.js";
import { mapStationData } from "../tools/map-stations.mjs";

test("cutaways use installed station envelopes and keep model-specific floor overrides", () => {
  const { byTemplate, programmes } = mapStationData();
  assert.equal(Object.keys(byTemplate).length, 64);
  for (const stations of Object.values(byTemplate)) {
    assert.ok(stations.length > 0);
    assert.equal(new Set(stations.map(({ id }) => id)).size, stations.length);
    for (const { x, z, width, depth, title } of stations) {
      assert.ok(title);
      assert.ok(Math.abs(x) + width / 2 <= SHELL.hallHalfWidth);
      assert.ok(Math.abs(z) + depth / 2 <= SHELL.hallHalfDepth);
    }
  }
  const floor = FLOORS.find(
    ({ section }) => section === "Raw jute grading and moisture check",
  );
  assert.ok(floor);
  const override = programmes[floor.id];
  assert.equal(override.name, "jute-grading");
  assert.equal(override.equipment.length, gradingBenches.length);
  assert.equal(
    programmes[floor.template],
    undefined,
    "another floor reusing this template remains generic",
  );
});
