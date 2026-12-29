import assert from "node:assert/strict";
import test from "node:test";
import { floorObjectsOf, workObjectEntries } from "../core/floor-objects.js";
import { statusInventory } from "../server/status-inventory.js";
import { siteOf } from "../shared/site.js";
import { objectInteractions } from "../src/status-object.js";

test("status derives every work object card and its scene code from the installed work", async () => {
  const { inventory, errors } = await statusInventory(process.cwd());
  assert.deepEqual(errors, []);
  const campus = inventory.campuses.find(({ code }) => code === "C23");
  const site = siteOf("visitor-centre");
  const counts = new Map([
    ["C23F2", 106],
    ["C23F4", 30],
    ["C23F5", 14],
    ["C23F6", 27],
  ]);
  for (const [code, count] of counts) {
    const floor = campus.floors.find((floor) => floor.code === code);
    const model = site.floors.find(({ code }) => code === floor.code);
    const { work } = floorObjectsOf(model, site.building(model.division));
    const entries = floor.objects.filter(
      ({ target, objectCode }) => target === "panel" && objectCode,
    );
    assert.equal(entries.length, count);
    assert.equal(
      floor.objects.filter(({ target }) => target === "register").length,
      0,
      code,
    );
    for (const { section, category, name, count, code } of workObjectEntries(
      work,
    )) {
      const object = entries.find(
        (entry) =>
          entry.id.startsWith(`${floor.code}-${section}-${category}-`) &&
          entry.title === name,
      );
      assert.deepEqual(
        [object?.count, object?.objectCode],
        [count, code],
        name,
      );
      assert.match(objectInteractions(object).label, new RegExp(code));
      assert.equal(
        objectInteractions(object).actions.some((action) =>
          action.includes("practice page"),
        ),
        category === "record",
      );
      assert.equal(object.review, undefined);
      assert.equal(object.acceptance, undefined);
    }
  }
  for (const other of inventory.campuses.flatMap((c) => c.floors))
    if (
      other !== campus.floors.find((floor) => floor.code === other.code) ||
      !counts.has(other.code)
    )
      assert.ok(
        other.objects.every(({ objectCode }) => !objectCode),
        other.code,
      );
});
