import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import {
  EQUIPMENT_CLASSES,
  equipmentClassOf,
  equipmentFootprintOf,
} from "../core/equipment-footprints.js";
import { siteOf } from "../shared/site.js";

// Request 211: "we have a equipment plan, so proceed accordingly." Every
// piece of handling equipment in the registers has a size, and what stands
// on the floor takes its place in its section's band.

const registers = readdirSync("docs/campus-register")
  .filter((f) => /^\d\d-.*\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`docs/campus-register/${f}`, "utf8")));
const standing = (name) => equipmentClassOf(name)?.length > 0;

test("every register equipment name has a size class", () => {
  const missing = new Set();
  for (const r of registers)
    for (const s of r.sections)
      for (const e of s.equipment ?? [])
        if (!equipmentClassOf(e.name)) missing.add(e.name);
  assert.deepEqual([...missing], []);
  assert.throws(() => equipmentFootprintOf("Flux capacitor"), /Flux/);
  for (const c of EQUIPMENT_CLASSES) {
    assert.ok(c.basis, c.id);
    // Wall, hand and building items take no floor; the rest have a size.
    if (c.length) assert.ok(c.width > 0 && c.height > 0, c.id);
  }
});

test("the campus plans carry each register section's floor equipment", () => {
  for (const r of registers) {
    const plan = CAMPUS_PLANS.find((p) => p.slug === r.slug);
    assert.ok(plan, `no plan for ${r.slug}`);
    for (const s of r.sections) {
      const want = (s.equipment ?? [])
        .filter((e) => (e.count ?? 1) > 0 && standing(e.name))
        .map((e) => [e.name, e.count ?? 1]);
      const have = (plan.sections.find((p) => p.id === s.id)?.equipment ?? [])
        .filter(([name]) => standing(name, s.id))
        .map(([name, count]) => [name, count ?? 1]);
      assert.deepEqual(have, want, `${plan.slug} ${s.id}`);
    }
  }
});

test("a shared hall holds every piece of its sections' floor equipment", () => {
  const plan = CAMPUS_PLANS.find((p) => p.slug === "spinning");
  for (const building of siteOf("spinning").buildings.filter((b) => b.line)) {
    const sections = new Set(building.line.groups.map((g) => g.section));
    const want = plan.sections
      .filter((s) => sections.has(s.id))
      .flatMap((s) => s.equipment ?? [])
      .reduce((n, [, count]) => n + count, 0);
    const have = building.line.groups
      .filter((g) => g.equipment)
      .reduce((n, g) => n + g.items.length, 0);
    assert.equal(have, want, building.short);
  }
});

test("a name is sized as what it is, not by a word it shares", () => {
  const cases = {
    "Wool bale": "bale",
    "Staple fibre bale stack": "bale",
    "Bale tag": "hand",
    "Bale hook": "hand",
    "Bale tag and ticket book": "hand",
    "Fibre bale, sample": "hand",
    "Bale stacking pallet": "pallet",
    "Bale rack": "rack",
    "Bale weighing scale": "scale",
    Carton: "hand",
    "Carton stack": "pallet",
    "Carton stacking rack": "rack",
    "Light box (daylight and store lamps)": "booth",
    "Cone scale": "hand",
    "Tights board form": "form",
  };
  for (const [name, id] of Object.entries(cases))
    assert.equal(equipmentClassOf(name)?.id, id, name);
});
