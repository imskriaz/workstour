import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { statusSnapshot } from "../server/status.js";
import {
  checkSheet,
  campusSubjects,
  reviewProblems,
  header,
  physicalTasks,
  inputProblems,
} from "../tools/real-world.mjs";
import { readRegister, registerFiles } from "../tools/check-register.mjs";
import { WORLD } from "../core/world.js";

test("each register has a route and completed factory work has passing evidence", async () => {
  const { milestones, errors } = await statusSnapshot();
  assert.deepEqual(errors, []);
  const campuses = registerFiles().map((file) => readRegister(file));
  assert.deepEqual(
    campuses.map((c) => c.slug),
    [
      ...new Set(
        WORLD.floors
          .filter(({ registerId }) => registerId !== undefined)
          .toSorted((a, b) => a.registerId - b.registerId)
          .map(({ registerSlug }) => registerSlug),
      ),
    ],
  );
  const tasks = milestones.flatMap((m) => m.tasks);
  for (const id of physicalTasks)
    assert.ok(
      tasks.some((t) => t.id === id),
      id,
    );
  const plan = readFileSync(
    new URL("../docs/PLAN.md", import.meta.url),
    "utf8",
  ).split(/\r?\n/);
  for (const item of tasks.filter((t) => t.status === "built")) {
    const number = plan[item.source.line - 1].match(/^\|\s*(\d+)\s*\|/)?.[1];
    const campus =
      item.id === "teaching-block"
        ? "teaching-block"
        : campuses[Number(number) - 1]?.slug;
    if (campus)
      assert.equal(
        tasks.find((t) => t.id === "campus-" + campus + "-route")?.status,
        "built",
        item.id + " needs its campus review",
      );
  }
  const dir = new URL("../docs/evidence/real-world/", import.meta.url);
  const sheets = new Map(
    readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .map((name) => [
        name.slice(0, -3),
        readFileSync(new URL(name, dir), "utf8"),
      ]),
  );
  assert.deepEqual(
    reviewProblems(
      milestones,
      [...campuses, { slug: "park", sections: [], siteStandard: false }],
      sheets,
    ),
    [],
  );
});

test("evidence for a relocated programme includes its Offices floors and shared layout inputs", () => {
  const options = [
    ["buying-office", "D02", ["C23F2", "C23F6"]],
    ["teaching-block", "D03", ["C23F3", "C23F4", "C23F5"]],
    ["visitor-centre", "D01", ["C23F1"]],
  ];
  for (const [slug, building, floors] of options) {
    const programme = { slug, siteStandard: false, sections: [] };
    const subjects = campusSubjects(programme, [], WORLD);
    assert.deepEqual(
      subjects.filter((value) => value.endsWith(":form")),
      [`${building}:form`],
    );
    assert.deepEqual(
      subjects.filter((value) => value.endsWith(":guard")),
      floors.map((code) => `${code}:guard`),
    );
    const problems = inputProblems(`campus-${slug}-route`, "", programme);
    for (const path of [
      "core/offices-layout.js",
      "core/teaching-layout.js",
      "docs/campus-register/13-buying-office.json",
      "docs/campus-register/22-teaching-block.json",
      "docs/campus-register/23-visitor-centre.json",
    ])
      assert.ok(
        problems.some((problem) => problem.endsWith(`needs ${path}`)),
        path,
      );
  }
});

const task = {
  id: "campus-example-route",
  title: "Example route",
  status: "built",
};
const row =
  "| Bay A | count | Line 1 | Bangladesh | Example plan p. 2 | 2 desks | 2 desks | 2026-01-01 | pass |";
const sheet = [
  "# Example route",
  "",
  "| " + header.join(" | ") + " |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  row,
].join("\n");

test("a boarding pass cannot cover the rest of an arrival", () => {
  const entrance = { ...task, id: "single-park-entrance" };
  const onlyBoarding = sheet.replace("| count |", "| boarding |");
  assert.deepEqual(
    checkSheet(entrance, onlyBoarding),
    ["gate", "reception", "briefing", "kit"].map(
      (step) => entrance.id + " lacks " + step,
    ),
  );
});

test("a moved building or revised reference invalidates an unchanged subject code", () => {
  const files = {
    "core/world.js": "D01 x=2\n",
    "docs/evidence/plan.md": "plan A",
  };
  const read = (path) => files[path];
  const source = Object.entries(files)
    .map(
      ([path, value]) =>
        "Input " +
        path +
        " " +
        createHash("sha256").update(value).digest("hex"),
    )
    .join("\n");
  assert.deepEqual(inputProblems(task.id, source, null, read), []);
  assert.match(
    inputProblems(
      task.id,
      source,
      { slug: "park", siteStandard: false },
      read,
    ).join(),
    /needs core\/park/,
  );
  assert.match(
    inputProblems(task.id, source + "\nInput ../secret x", null, read).join(),
    /invalid/,
  );
  files["core/world.js"] = "D01 x=4\n";
  files["docs/evidence/plan.md"] = "plan B";
  assert.equal(inputProblems(task.id, source, null, read).length, 2);
});

test("a pass requires a current, complete comparison for every row", () => {
  assert.deepEqual(checkSheet(task, sheet), []);
  for (const bad of [
    "",
    sheet.replace("Example route", "Old title"),
    sheet.replace("Bangladesh", " "),
    sheet.replace("Example plan p. 2", "**TBD**"),
    sheet.replace("2 desks", "design value"),
    sheet.replace("2026-01-01", "2026-02-30"),
    sheet.replace("2026", "2999"),
    sheet.replace("pass", "built"),
    sheet.replace("pass", "fail"),
    sheet.replace("pass", "open"),
    sheet + "\n" + row.replace("2 desks", "Two desks"),
    sheet + "\n\n" + row.replace("pass", "fail"),
    sheet + "\n" + row.replace("Bay A", "Bay B").replace("pass", "open"),
  ])
    assert.ok(checkSheet(task, bad).length, bad);
});

test("missing evidence keeps work open and unfinished work blocks milestone acceptance", () => {
  const review = (state, status, sheets = new Map()) =>
    reviewProblems(
      [{ id: "review", status: state, tasks: [{ ...task, status }] }],
      [],
      sheets,
    );
  assert.deepEqual(review("in-progress", "partly"), []);
  assert.deepEqual(
    review(
      "in-progress",
      "partly",
      new Map([[task.id, sheet.replace("pass", "fail")]]),
    ),
    [],
  );
  assert.match(
    review("built", "built", new Map([[task.id, sheet]])).join(),
    /needs a reference record/,
  );
  assert.match(review("built", "partly").join(), /closed before/);
  assert.match(review("in-progress", "built").join(), /lacks evidence/);
  assert.match(
    reviewProblems(
      [],
      [{ slug: "missing" }],
      new Map([[task.id, sheet]]),
    ).join(),
    /no route review.*no roadmap task/,
  );
});

test("a single observation cannot certify the buildings, shared staff and work on a campus", () => {
  const world = {
    campuses: [{ slug: "example", buildings: [1], floors: [1] }],
    buildings: [{ code: "D01" }],
    floors: [{ code: "C1F1" }],
  };
  const machine = { name: "Loom", count: 3, basis: "sourced" };
  const campus = {
    slug: "example",
    sections: [
      {
        id: "weaving",
        machines: [machine],
        equipment: [{ name: "Trolley", count: 1 }],
        records: ["Card"],
      },
    ],
  };
  const shared = [{ id: "gate", people: [{ role: "Guard", count: 2 }] }];
  const subjects = campusSubjects(campus, shared, world);
  for (const expected of [
    "layout:placement",
    "visitor journey:sequence",
    "D01:form",
    "C1F1:guard",
    "weaving:process",
    "weaving/machines/Loom x 3:movement",
    "weaving/equipment/Trolley x 1:count",
    "weaving/records/Card:process",
    "gate:process",
    "gate/people/Guard x 2:work",
  ])
    assert.ok(subjects.includes(expected), expected);
  assert.equal(checkSheet(task, sheet, subjects).length, subjects.length);
  const complete =
    sheet +
    subjects
      .map((s) => {
        const at = s.lastIndexOf(":");
        return (
          "\n" +
          row
            .replace("Bay A", s.slice(0, at))
            .replace("| count |", "| " + s.slice(at + 1) + " |")
        );
      })
      .join("");
  assert.deepEqual(checkSheet(task, complete, subjects), []);
  campus.siteStandard = false;
  assert.ok(!campusSubjects(campus, shared, world).includes("gate:process"));
  machine.count++;
  assert.match(
    checkSheet(task, complete, campusSubjects(campus, shared, world)).join(),
    /Loom x 4/,
  );
  machine.basis = "design";
  assert.throws(() => campusSubjects(campus, shared, world), /design count/);
});
