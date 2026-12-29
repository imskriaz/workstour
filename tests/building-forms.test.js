import assert from "node:assert/strict";
import test from "node:test";
import { formsFor } from "../core/building-forms.js";
import { SHELL, WORLD } from "../core/world.js";

test("every public block has a documented form within the fixed access envelope", () => {
  const publicCampuses = WORLD.campuses.slice(1);
  assert.equal(publicCampuses.length, 21);
  assert.equal(WORLD.buildings[0].form, undefined);
  const roofs = new Set();
  for (const campus of publicCampuses) {
    for (const id of campus.buildings) {
      const building = WORLD.buildings[id - 1],
        { form } = building;
      assert.equal(form.basis, "design", building.name);
      assert.equal(new URL(form.reference.url).protocol, "https:");
      assert.ok(form.reference.name, building.name);
      // The front keeps its place; a production hall is only wider and
      // deeper than the standard storey, inside the building's shell.
      const { shell } = building;
      assert.equal(form.hall.z1, SHELL.hallHalfDepth);
      assert.ok(form.hall.x0 <= -SHELL.hallHalfWidth, building.name);
      assert.equal(shell.south, SHELL.south);
      assert.equal(shell.road, SHELL.road);
      assert.ok(form.eave.x0 <= form.hall.x0 && form.eave.x1 >= form.hall.x1);
      assert.ok(form.eave.z0 <= form.hall.z0 && form.eave.z1 >= form.hall.z1);
      for (const { x0, x1, z0, z1 } of form.footprint) {
        assert.ok([x0, x1, z0, z1].every(Number.isFinite));
        assert.ok(x0 < x1 && z0 < z1);
        assert.ok(x0 >= -shell.halfWidth && x1 <= shell.halfWidth);
        assert.ok(z0 >= -shell.north && z1 <= shell.south);
      }
      if (form.canopy) assert.equal(form.canopy.z0, form.eave.z1);
      if (campus.roads)
        assert.ok(campus.roads.eastWest.includes(building.z + SHELL.road));
      assert.equal(
        WORLD.floorAt(WORLD.floors[building.first - 1].address).division,
        id,
      );
      roofs.add(form.roof);
    }
  }
  assert.deepEqual([...roofs].sort(), [
    "barrel",
    "flat",
    "gable",
    "hip",
    "monitor",
    "sawtooth",
    "shed",
    "stepped",
  ]);
});

test("an unknown or incomplete campus roof schedule fails by campus name", () => {
  assert.throws(
    () => formsFor("missing", 1, SHELL),
    /missing needs a referenced building form/,
  );
  assert.throws(
    () => formsFor("silk", 1, SHELL),
    /silk needs a referenced building form/,
  );
});
