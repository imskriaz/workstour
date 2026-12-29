import test from "node:test";
import assert from "node:assert/strict";
import { WORLD } from "../core/world.js";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { footprintOf } from "../core/machine-footprints.js";
import { equipmentClassOf } from "../core/equipment-footprints.js";
import { floorDetail } from "../server/floors.js";
import { lineCrewPosts } from "../shared/line-crew.js";

// Requests 202 and 211: sections a real mill keeps under one roof share a
// floor. These are the rules a shared floor keeps (docs/evidence/
// campus-layout-findings.md#grouping-criteria).

const sharedFloors = WORLD.floors.filter((f) => f.sections?.length > 1);
const onFloor = (s) => s.count > 0 && footprintOf(s.name).length > 0;

test("every shared floor is named, sourced, on the ground and of real machines or equipment", () => {
  assert.ok(sharedFloors.length >= 40, `${sharedFloors.length} shared floors`);
  for (const plan of CAMPUS_PLANS)
    for (const [key, about] of Object.entries(plan.shares ?? {})) {
      assert.ok(about.name, `${plan.slug} ${key}`);
      assert.match(about.basis, /Design value|source/i, `${plan.slug} ${key}`);
      const members = plan.sections.filter((s) => s.share === key);
      assert.ok(members.length >= 2, `${plan.slug} ${key} shares nothing`);
      const [floor, ...others] = members.map((s) =>
        WORLD.floorAtSection(`${plan.slug}/${s.id}`),
      );
      assert.equal(floor?.level, 0, `${plan.slug} ${key} is stacked`);
      assert.ok(
        others.every((other) => other === floor),
        `${plan.slug} ${key} is split`,
      );
      for (const s of members) {
        // A store's band is its racks and pallets, a line's its machines.
        assert.ok(
          (s.machines ?? []).some(([name, count]) =>
            onFloor({ name, count }),
          ) ||
            (s.equipment ?? []).some(
              ([name]) => equipmentClassOf(name)?.length > 0,
            ),
          `${plan.slug}: ${s.name} has nothing on the floor to stand in its band`,
        );
      }
    }
});

test("a shared floor keeps every section's machines at the register count", () => {
  for (const floor of sharedFloors) {
    const building = WORLD.buildings[floor.division - 1],
      line = floor.line ?? building.line,
      plan = CAMPUS_PLANS.find((p) => p.slug === floor.registerSlug);
    if (building.stackedLine) assert.ok(floor.line);
    else
      assert.equal(
        building.first,
        building.last,
        `${floor.address} is one storey`,
      );
    const bands = [];
    for (const { id, name } of floor.sections) {
      const section = plan.sections.find((s) => s.id === id),
        groups = line.groups.filter((g) => g.section === id);
      for (const [machine, count] of section.machines ?? [])
        if (onFloor({ name: machine, count }))
          assert.equal(
            groups.find((g) => g.name === machine)?.count,
            count,
            `${floor.address} ${name}: ${machine}`,
          );
      const zs = groups
        .filter((g) => !g.overhead)
        .flatMap((g) => g.items.map((i) => i.z));
      bands.push([Math.min(...zs), Math.max(...zs), name]);
    }
    // Fitted rooms use their own circulation and footprints, checked by the
    // office layout test. Packed bands follow the line from the door back.
    if (line.rooms?.length) continue;
    for (let i = 1; i < bands.length; i++)
      assert.ok(
        bands[i][1] < bands[i - 1][0],
        `${floor.address}: ${bands[i][2]} reaches into ${bands[i - 1][2]}`,
      );
  }
});

test("a shared floor's crew are every section's, each working in their own band", () => {
  for (const floor of sharedFloors) {
    const detail = floorDetail(floor.id),
      posts = lineCrewPosts(detail),
      building = WORLD.buildings[floor.division - 1];
    assert.deepEqual(
      [...new Set(detail.crew.map((role) => role.section))],
      floor.sections.map((s) => s.id),
      floor.address,
    );
    assert.equal(
      posts.length,
      detail.crew.reduce((n, role) => n + role.count, 0),
      floor.address,
    );
    for (const post of posts) {
      const role = detail.crew[post.index];
      if (!role.section || !post.machine) continue;
      assert.ok(
        (floor.line ?? building.line).groups.some(
          (g) => g.section === role.section && g.name === post.machine,
        ),
        `${floor.address}: a ${post.role} works another section's machine`,
      );
    }
  }
});

test("despatch leaves from a godown, never from a building of its own", () => {
  // Owner, 12 December: "delivery for some campus not a building, add some
  // part of gowdown or bond". The jute mill's bale press house is its
  // finished goods godown; nonwovens packing prep is a packing room.
  const own = new Set(["jute-bale-press-despatch", "packing-despatch-prep"]);
  for (const floor of WORLD.floors)
    for (const s of floor.sections ?? [])
      if (/despatch|deliver|loading-bay/.test(s.id ?? "") && !own.has(s.id))
        assert.ok(
          floor.sections.length > 1,
          `${floor.address}: ${s.name} stands alone`,
        );
});
