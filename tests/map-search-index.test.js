import assert from "node:assert/strict";
import test from "node:test";
import { DIVISIONS, FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { createMapSearch } from "../src/map-search-index.js";
import { mapName } from "../src/map-names.js";
import { mapStationData } from "../tools/map-stations.mjs";

const installed = mapStationData();
const search = createMapSearch(PUBLIC_CAMPUSES, installed);
const jute = PUBLIC_CAMPUSES.find(({ slug }) => slug === "jute-mill");
const receiving = FLOORS[jute.floors[0] - 1];

test("map search keeps the campus directory and ranks names, codes and real addresses", () => {
  assert.deepEqual(
    search("  ").map(({ campus }) => campus),
    PUBLIC_CAMPUSES,
  );
  assert.ok(search("").every(({ type }) => type === "campus"));
  assert.equal(search("jute")[0].campus, jute);
  assert.equal(search(" JU ")[0].type, "campus");
  assert.equal(search(jute.name)[0].campus, jute);
  assert.ok(
    new Set(
      search("mill")
        .slice(0, 8)
        .map(({ campus }) => campus),
    ).size > 1,
  );
  assert.equal(search("JU D01")[0].building, DIVISIONS[receiving.division - 1]);
  assert.equal(search("JU D01")[0].type, "building");
  // A result names itself briefly; its codes and campus say where it is.
  const building = DIVISIONS[receiving.division - 1];
  assert.equal(search("JU D01")[0].label, building.short);
  assert.equal(
    search("JU D01")[0].context,
    `${building.code} · ${mapName(jute)}`,
  );
  assert.equal(search(building.name)[0].building, building);
  assert.equal(search("  JUTE-MILL / d01 / 1  ")[0].floor, receiving);
  assert.equal(search("C2F1")[0].floor, receiving);
  assert.equal(
    search("raw jute grading and moisture check")[0].floor,
    receiving,
  );
  assert.deepEqual(search("no-such-factory"), []);
  assert.deepEqual(search("/"), []);
});

test("equipment search uses the correct floor and only names from the register", () => {
  const hits = search("Jute bale moisture meter");
  const [meter] = hits;
  assert.equal(meter.type, "equipment");
  assert.equal(meter.floor, receiving);
  assert.equal(meter.stationTitle, "Jute bale moisture meter");
  assert.ok(meter.context.startsWith(receiving.name + " · " + receiving.code));
  assert.equal(
    hits.filter(
      ({ floor, label }) => floor === receiving && label === meter.label,
    ).length,
    1,
  );
  assert.equal(search("moisture met C2F1")[0], meter);

  const hook = search("bale hook C2F1")[0];
  assert.equal(hook.label, "Bale hook");
  assert.equal(hook.floor, receiving);
  assert.match(hook.context, /Campus register/);
  assert.equal(hook.stationTitle, undefined);
  assert.ok(
    Object.values(installed.registerNames).every((names) =>
      names.every((name) => typeof name === "string"),
    ),
  );

  assert.equal(
    createMapSearch(PUBLIC_CAMPUSES, {})(receiving.address)[0].floor,
    receiving,
  );
});

test("a generic layout station on a reused template resolves its campus-qualified floor", () => {
  const campus = PUBLIC_CAMPUSES[0];
  const floor = FLOORS[campus.floors[0] - 1];
  const [{ title }] = installed.byTemplate[floor.template];
  const results = search(`${floor.address} ${title}`);
  assert.equal(results[0].floor, floor);
  assert.equal(results[0].stationTitle, title);
});

test("a shed several sections share is found by each section's name", () => {
  const shed = FLOORS.find((f) =>
    f.sections?.some((s) => s.id === "ring-spinning"),
  );
  for (const name of ["Ring spinning", "Carding"]) {
    const section = shed.sections.find((s) => s.name.startsWith(name));
    assert.ok(section, name);
    assert.ok(
      search(section.name).some((r) => r.floor === shed),
      `${section.name} does not find ${shed.address}`,
    );
  }
});
