import assert from "node:assert/strict";
import test from "node:test";
import { FLOORS } from "../shared/campus.js";
import { buildProcessIndex } from "../server/library-processes.js";
import { ACADEMY } from "../core/academy.js";

test("every registered Library process has academic route content", () => {
  const index = buildProcessIndex(
    new Map(
      FLOORS.map((floor) => [
        floor.id,
        { ...floor, title: floor.name, sections: [floor.name], objects: [] },
      ]),
    ),
  );
  assert.equal(index.processes.length, 960);
  for (const process of index.processes) {
    assert.ok(process.content?.lesson, process.id);
    assert.ok(process.content?.category, process.id);
    assert.ok(process.content?.inputs, process.id);
    assert.ok(process.content?.outputs, process.id);
    assert.ok(process.content?.steps?.length >= 3, process.id);
    assert.ok(process.content?.references?.length >= 1, process.id);
  }
});

test("academic catalogue stays independent and links only named operations", () => {
  assert.ok(ACADEMY.length >= 20);
  assert.ok(
    ACADEMY.every((lesson) =>
      lesson.references?.every((ref) => /^https?:\/\//.test(ref.url)),
    ),
  );
  assert.ok(ACADEMY.some((lesson) => lesson.id === "weaving"));
  assert.ok(ACADEMY.some((lesson) => lesson.id === "fibre-preparation"));
  assert.ok(
    indexForNamedFloor("Carding").lessons.find(
      (lesson) => lesson.id === "fibre-preparation",
    ).linkedFloors.length > 0,
  );
});

test("compact park process links do not inherit a public campus", () => {
  const publicFloors = FLOORS.filter((floor) => floor.campus > 0).map(
    (floor) => [
      floor.id,
      { ...floor, title: floor.name, sections: [floor.name], objects: [] },
    ],
  );
  const index = buildProcessIndex(new Map(publicFloors));
  const first = index.processes.find((process) => process.id === "P0001");
  assert.equal(first.fromFloor.clusterCode, "GLOBAL");
  assert.equal(first.fromFloor.clusterSlug, "commons");
});

function indexForNamedFloor(name) {
  return buildProcessIndex(
    new Map([[1, { id: 1, title: name, sections: [name], objects: [] }]]),
  );
}
