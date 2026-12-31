import assert from "node:assert/strict";
import test from "node:test";
import { floorObjectsOf, workObjectEntries } from "../core/floor-objects.js";
import { statusInventory } from "../server/status-inventory.js";
import { siteOf } from "../shared/site.js";
import { objectInteractions } from "../src/status-object.js";
import { installations, shortCode } from "../src/status-installations.js";

test("status derives every work object card and its scene code from the installed work", async () => {
  const { inventory, errors } = await statusInventory(process.cwd());
  assert.deepEqual(errors, []);
  const campus = inventory.campuses.find(({ code }) => code === "C23");
  const floorFor = (code) =>
    inventory.campuses.flatMap((c) => c.floors).find((f) => f.code === code);
  const match = (floor, name) => floor.objects.find((o) => o.title === name);
  const entrance = floorFor("C23F1");
  const camera = match(entrance, "CCTV camera");
  assert.equal(shortCode(camera, entrance), "E107");
  assert.deepEqual(
    installations(camera, entrance).map((m) => m.code),
    Array.from({ length: 6 }, (_, i) => "C23F1E" + (107 + i)),
  );
  assert.deepEqual(installations({ ...camera, count: 5 }, entrance), []);
  assert.deepEqual(installations(camera, floorFor("C23F2")), []);
  const guard = installations(
    match(entrance, "Floor security guard"),
    entrance,
  );
  assert.equal(guard.length, 1);
  assert.equal(guard[0].code, "C23F1-GUARD");
  assert.deepEqual(
    guard[0].pieces.map((p) => p.form),
    ["person"],
  );
  const registerOnly = match(entrance, "Floor entry and exit log");
  assert.equal(shortCode(registerOnly, entrance, inventory), "E121");
  assert.equal(shortCode(match(entrance, "Security desk"), entrance), "E002");
  for (const [code, seat] of [
    ["C23F1", "chair"],
    ["C1F1", "stool"],
  ]) {
    const floor = floorFor(code);
    const desk = floor.objects.find((o) =>
      o.title.startsWith("Guard desk and"),
    );
    assert.deepEqual(
      installations(desk, floor)[0].pieces.map((p) => p.form),
      ["desk", seat],
    );
  }
  const sewing = floorFor("C23F3");
  assert.equal(
    installations(
      match(sewing, "Single-needle lockstitch machine, teaching"),
      sewing,
    ).length,
    10,
  );
  const unplaced = floorFor("C8F31");
  assert.deepEqual(
    installations(match(unplaced, "Overlock, 5-thread"), unplaced),
    [],
  );
  for (const o of inventory.commons[0].objects)
    assert.deepEqual(installations(o), []);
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
      const placed = installations(object, floor);
      assert.equal(placed[0]?.code, code, name);
      assert.equal(placed.length, new Set(placed.map((row) => row.code)).size);
      assert.equal(
        objectInteractions(object).actions.some((action) =>
          action.includes("practice page"),
        ),
        category === "record",
      );
      assert.ok(object.review);
      assert.match(object.review.evidence, /^docs\/evidence\/.+#/);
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
