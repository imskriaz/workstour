import assert from "node:assert/strict";
import test from "node:test";
import { floorDetail } from "../server/floors.js";
import { buildLibraryCache } from "../server/library-cache.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { registerSections } from "../server/register-sections.js";
import { readStatusTargets } from "../server/status-targets.js";
import { statusSnapshot } from "../server/status.js";
import { divisionOf } from "../shared/campus.js";
import { lineCrewPosts } from "../shared/line-crew.js";
import { FLOOR_GUARD } from "../shared/workspaces.js";
import { installations, viewerModels } from "../src/status-installations.js";

const snapshot = await statusSnapshot();
const floors = snapshot.inventory.campuses.flatMap(({ floors }) => floors);

test("Status covers every assigned line post once and keeps floor guards separate", () => {
  const jobs = new Set();
  for (const floor of floors) {
    const roles = floor.objects.filter((row) => row.category === "role");
    const guards = roles.filter((row) => row.title === FLOOR_GUARD);
    assert.equal(guards.length, 1, floor.code);
    const [guard] = guards;
    const models = viewerModels(guard, floor);
    assert.equal(models.length, 1, guard.id);
    const [model] = models;
    assert.equal(model.code, `${floor.code}-GUARD`);
    assert.equal(model.pieces[0].job, "guard");
    assert.equal(model.pieces[0].crewIndex, undefined);
    const detail = floorDetail(Number(floor.id));
    const crew = roles.filter((row) => row !== guard);
    if (detail.programme !== "line") {
      for (const row of crew) {
        assert.equal(row.crewIndices, undefined, row.id);
        assert.deepEqual(installations(row, floor), [], row.id);
      }
      continue;
    }
    const roster = lineCrewPosts(detail);
    const seen = new Set();
    assert.equal(crew.length, detail.crew.length, floor.code);
    for (const row of crew) {
      assert.equal(row.target, "crew", row.id);
      const models = viewerModels(row, floor);
      assert.equal(models.length, row.count, row.id);
      assert.equal(new Set(models.map((m) => m.code)).size, row.count);
      for (const [i, model] of models.entries()) {
        assert.match(model.code, /\(design\)$/);
        assert.equal(model.reference, undefined);
        assert.equal(model.pieces.length, 1);
        const [person] = model.pieces;
        assert.equal(person.form, "person");
        assert.equal(person.floorId, detail.id);
        assert.equal(person.crewIndex, row.crewIndices[i], row.id);
        if (i) assert.ok(person.crewIndex > row.crewIndices[i - 1], row.id);
        assert.ok(!seen.has(person.crewIndex), row.id);
        seen.add(person.crewIndex);
        const post = roster[person.crewIndex];
        assert.ok(post, row.id);
        assert.equal(post.role, row.title);
        assert.equal(post.card, person.job);
        const section = detail.crew[post.index].section ?? detail.sectionId;
        assert.ok(row.id.startsWith(`${floor.code}-${section}-role-`), row.id);
        jobs.add(person.job);
      }
    }
    assert.equal(seen.size, roster.length, floor.code);
  }
  assert.deepEqual(jobs, new Set(["operator", "helper", "desk"]));
});

test("Library and Status select the same workers on every floor", () => {
  const lib = buildLibraryCache(snapshot);
  for (const floor of floors) {
    for (const row of floor.objects) {
      if (row.category !== "role" || row.target === "register") continue;
      const { item } = buildLibraryItemPayload({
        type: "object",
        id: row.id,
        lib,
        posts: [],
        freeFloors: [],
        public3d: true,
      });
      // An API response cannot share the row's identity with its floor.
      const object = JSON.parse(JSON.stringify(item.object));
      const expected = installations(row, floor);
      assert.equal(expected.length, row.count, row.id);
      assert.deepEqual(viewerModels(row, floor), expected, row.id);
      assert.deepEqual(
        viewerModels(object, item.floorDescriptor),
        expected,
        row.id,
      );
    }
  }
});

test("a changed live register cannot reuse the installed section's post order", async () => {
  const floor = floors.find((entry) => entry.code === "C1F5");
  const detail = floorDetail(Number(floor.id));
  const targets = await readStatusTargets();
  const targetFor = targets(detail, divisionOf(detail.id));
  const section = registerSections(detail).find((s) => s.id === "bale-laydown");
  const row = floor.objects.find((entry) => entry.title === "Bale helper");
  const select = (people) =>
    targetFor({ ...section, people }, "role", row.title, row.count);
  const people = structuredClone(section.people);
  assert.deepEqual(select(people).crewIndices, row.crewIndices);
  assert.equal(select(people.toReversed()), "register");
  assert.equal(select([...people, people[0]]), "register");
  people.find((p) => p.role === row.title).level = "supervisor";
  assert.equal(select(people), "register");
  assert.deepEqual(select(section.people).crewIndices, row.crewIndices);
});

test("crew lookup rejects stale, duplicate and invalid roster indices", () => {
  const floor = floors.find((entry) => entry.code === "C1F5");
  const row = floor.objects.find((entry) => entry.title === "Bale helper");
  assert.deepEqual(
    installations(
      row,
      floors.find((entry) => entry.code === "C1F1"),
    ),
    [],
  );
  for (const changed of [
    { title: "Another helper" },
    { section: "Another section" },
    { count: row.count + 1 },
    { crewCard: "desk" },
    { crewIndices: row.crewIndices.toReversed() },
    { crewIndices: row.crewIndices.with(0, row.crewIndices[1]) },
    { crewIndices: row.crewIndices.with(0, -1) },
    { crewIndices: row.crewIndices.with(0, 0.5) },
    { crewIndices: row.crewIndices.with(0, Number.MAX_SAFE_INTEGER + 1) },
    { crewIndices: undefined },
    { target: "register" },
  ])
    assert.deepEqual(installations({ ...row, ...changed }, floor), []);
});
