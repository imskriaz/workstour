import assert from "node:assert/strict";
import test from "node:test";
import { FLOORS } from "../shared/campus.js";
import { buildProcessIndex } from "../server/library-processes.js";
import { ACADEMY } from "../core/academy.js";
import { MASTER_LMS_DIRECTORY } from "../core/lms-master-directory.js";
import {
  buildFormulaRegistry,
  enrichSourceDirectory,
} from "../core/teaching-map.js";
import {
  CURRICULUM,
  FOLDERS,
  LEARNING_LOOP,
  PILLARS,
  formulas,
  tags,
} from "../core/curriculum-directory.js";
import { TEXTILE_TOOLS } from "../core/textile-tools.js";
import { TEXTILE_CALCULATORS } from "../core/textileschool-calculators.js";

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

test("academic catalogue includes supporting factory disciplines", () => {
  assert.ok(ACADEMY.length >= 44);
  for (const id of [
    "fibre-quality-testing",
    "textile-quality-management",
    "textile-worker-safety",
    "textile-wastewater-treatment",
    "circular-textile-recycling",
    "factory-fire-emergency-response",
  ]) {
    const lesson = ACADEMY.find((item) => item.id === id);
    assert.ok(lesson, id);
    assert.ok(lesson.steps.length >= 4, id);
    assert.ok(lesson.references.length >= 2, id);
  }
});

test("curriculum directory covers the complete LMS blueprint shape", () => {
  assert.equal(CURRICULUM.length, 9);
  assert.deepEqual(FOLDERS, [
    "00_3D_Scenes_and_Assets",
    "01_Videos",
    "02_Process_Flow_Diagrams",
    "03_SOP_and_Checklists",
    "04_Calculations",
    "05_Defects_and_Fixes",
    "06_Case_Studies",
    "07_Make_See_Remake_Tasks",
    "08_Assessments",
  ]);
  assert.ok(CURRICULUM.every((item) => item.topics.length >= 4));
  assert.ok(
    CURRICULUM.every((item) => item.assignment && item.folders === FOLDERS),
  );
  assert.ok(formulas.some((formula) => formula.id === "dhu"));
  assert.ok(tags.roleTrack.includes("Quality Assurance"));
  assert.deepEqual(
    PILLARS.map((pillar) => pillar.tag),
    ["Proc", "Mach", "Equip", "Role", "Rec", "Lessons"],
  );
  assert.ok(LEARNING_LOOP.see && LEARNING_LOOP.make && LEARNING_LOOP.remake);
  assert.ok(CURRICULUM.every((item) => item.pillars.length >= 5));
});

test("the uploaded LMS master directory keeps every source chapter and task", () => {
  const chapters = MASTER_LMS_DIRECTORY.flatMap((module) => module.submodules);
  assert.equal(MASTER_LMS_DIRECTORY.length, 9);
  assert.equal(chapters.length, 49);
  assert.ok(chapters.every((chapter) => chapter.id && chapter.task));
  const linked = enrichSourceDirectory(MASTER_LMS_DIRECTORY, ACADEMY);
  const linkedChapters = linked.flatMap((module) => module.submodules);
  assert.ok(linkedChapters.every((chapter) => chapter.lessonIds.length > 0));
  assert.ok(linkedChapters.some((chapter) => chapter.id === "04.4"));
});

test("canonical formula registry links formulas into lessons and modules", () => {
  const registry = buildFormulaRegistry(ACADEMY);
  assert.ok(registry.length >= 30);
  assert.ok(registry.every((formula) => formula.curriculumIds.length > 0));
  assert.ok(registry.every((formula) => formula.source && formula.sourceUrl));
  assert.ok(registry.some((formula) => formula.lessonIds.includes("weaving")));
  assert.ok(
    registry
      .find((formula) => formula.id === "titration-concentration")
      ?.lessonIds.includes("textile-chemical-management"),
  );
});

test("textile tools have usable source links and resolve internal formula links", () => {
  assert.ok(TEXTILE_TOOLS.length >= 8);
  assert.ok(TEXTILE_TOOLS.some((tool) => tool.id === "waste-cascade"));
  assert.ok(
    TEXTILE_TOOLS.filter((tool) => tool.kind === "ai-assistant").length >= 2,
  );
  assert.ok(
    TEXTILE_TOOLS.every(
      (tool) => tool.id && tool.title && tool.description && tool.sourceUrl,
    ),
  );
  for (const tool of TEXTILE_TOOLS.filter((item) =>
    item.sourceUrl.startsWith("/library/formula/"),
  )) {
    const id = tool.sourceUrl.slice("/library/formula/".length);
    assert.ok(
      formulas.some((formula) => formula.id === id),
      tool.id,
    );
  }
});

test("the external calculator index keeps the full linked source catalogue", () => {
  assert.ok(TEXTILE_CALCULATORS.length >= 500);
  assert.ok(
    TEXTILE_CALCULATORS.every(
      (calculator) =>
        calculator.id &&
        calculator.title &&
        calculator.url.startsWith("https://www.textileschool.com/calculators/"),
    ),
  );
  assert.ok(
    TEXTILE_CALCULATORS.some((calculator) =>
      /fabric consumption/i.test(calculator.title),
    ),
  );
});

test("chemistry teaching links its lesson and equipment to C23F3", async () => {
  const { buildAcademyIndex } = await import("../core/academy.js");
  const floor = {
    id: 3,
    code: "C23F3",
    title: "Chemistry laboratory",
    sections: ["Chemistry lab"],
    objects: [
      { id: "burette", category: "equipment", title: "Burette and stand" },
    ],
  };
  const { lessons, lessonIdsByFloor } = buildAcademyIndex(
    new Map([[floor.id, floor]]),
  );
  const lesson = lessons.find(
    (item) => item.id === "textile-chemical-management",
  );
  assert.ok(lesson?.linkedFloors.some((item) => item.code === "C23F3"));
  assert.ok(lesson?.linkedObjects.some((item) => item.id === "burette"));
  assert.ok(lessonIdsByFloor.get(3)?.includes("textile-chemical-management"));
});

test("public lesson and process summaries have compact stable codes", async () => {
  const { lessonSummary } = await import("../core/academy.js");
  const { processSummary } = await import("../server/library-processes.js");
  assert.equal(
    lessonSummary(
      {
        id: "fibre-preparation",
        title: "Fibre",
        category: "x",
        steps: [],
        linkedFloors: [],
      },
      0,
    ).code,
    "L1",
  );
  assert.equal(
    processSummary({
      id: "P0007",
      title: "Flow",
      type: "material",
      from: 1,
      to: 2,
    }).shortId,
    "P7",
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
