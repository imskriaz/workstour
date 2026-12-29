import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  copyFile,
  cp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { app } from "../server/http.js";
import { loadConfig } from "../server/config.js";
import { parsePlan } from "../server/status-plan.js";
import { statusSnapshot } from "../server/status.js";
import { objectInteractions, otherLocations } from "../src/status-object.js";
import { floorReviewLane } from "../src/status-campus.js";
import {
  computeOverviewStats,
  formatMemory,
  formatUptime,
} from "../src/status-figures.js";
import { AUDITS } from "../tools/audit-catalog.mjs";

const names = [
  "OWNER-REQUESTS.md",
  "REQUEST-HISTORY.md",
  "PLAN.md",
  "STATUS.md",
  "HANDOVER.md",
];
const docs = new URL("../docs/", import.meta.url);
const current = [
  "| # | Date | The owner's words | Status | Milestone | Public task | State |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  '| 1 | 4 Dec | "PRIVATE_OWNER_SENTINEL" | PRIVATE_NOTE_SENTINEL | phase-0 | First \\| baseline | partly |',
  '| 2 | 4 Dec | "Second" | Built later | phase-1 | Second public task | queued |',
].join("\r\n");
const publicChecks = [
  "| Check | Date | Result | Local report |",
  "| --- | --- | --- | --- |",
  "| Baseline | 22 January 2025 | Passed | first.json |",
  "| Next check | 3 December 2026 | Pending | second.log |",
  "",
  "| Audit | Command | Covers |",
  "| --- | --- | --- |",
  "| Status | npm run audits status | Public page |",
  "",
  "### Historical baseline",
  "| Check | Command | Result |",
  "| --- | --- | --- |",
  "| Old fixture | ignored | OLD_RESULT_SENTINEL |",
].join("\n");

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "tour-status-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "docs"));
  await cp(
    new URL("campus-register/", docs),
    join(root, "docs", "campus-register"),
    { recursive: true },
  );
  await Promise.all(
    names.map((name) =>
      copyFile(new URL(name, docs), join(root, "docs", name)),
    ),
  );
  const set = (name, text) => writeFile(join(root, "docs", name), text);
  await Promise.all([
    set(names[0], current),
    set("STATUS.md", publicChecks),
    set(
      "HANDOVER.md",
      "# Handover\nPRIVATE_HANDOVER_SENTINEL\n## Queue, in order\n1. **First public priority.** PRIVATE_QUEUE_SENTINEL\n## Operations\nPrivate.\n",
    ),
  ]);
  return { root, set };
}

let snapshotPromise;
function repositorySnapshot() {
  return (snapshotPromise ??= statusSnapshot());
}

test("the repository board covers the request registers, roadmap and testing records", async () => {
  const snapshot = await repositorySnapshot();
  assert.deepEqual(snapshot.errors, []);
  assert.equal(snapshot.sourceState, "current");
  const [owner, history, plan] = await Promise.all(
    names.slice(0, 3).map((name) => readFile(new URL(name, docs), "utf8")),
  );
  const numbered = (source) =>
    Array.from(source.matchAll(/^\|\s*(\d+)\s*\|/gm), (match) =>
      Number(match[1]),
    );
  const ids = numbered(owner);
  const retired = /^Retired numbers: ([\d, ]+)\./m
    .exec(owner)[1]
    .split(",")
    .map(Number);
  assert.ok(retired.length > 0);
  const all = [...ids, ...retired].sort((a, b) => a - b);
  assert.ok(
    all.every((n, i) => n === i + 1),
    "Live and retired numbers must cover every request exactly once",
  );
  assert.deepEqual(
    snapshot.tasks
      .filter((task) => task.kind === "request")
      .map((task) => task.request),
    ids,
  );
  const [transcript, moved] = history.split(/^## Rows archived/m);
  const movedIds = numbered(moved);
  assert.ok(movedIds.length && movedIds.every((id) => retired.includes(id)));
  assert.equal(new Set(movedIds).size, movedIds.length);
  assert.deepEqual(
    numbered(transcript),
    Array.from({ length: 92 }, (_, i) => i + 1),
  );
  assert.deepEqual(
    snapshot.tasks
      .filter((task) => task.kind === "archive")
      .map((task) => task.request),
    numbered(transcript),
  );
  assert.equal(
    new Set(snapshot.tasks.map((task) => task.id)).size,
    snapshot.tasks.length,
  );
  assert.equal(snapshot.summary.tasks, ids.length + 92);
  const groups = new Map(snapshot.milestones.map((m) => [m.id, m]));
  for (const task of snapshot.tasks)
    assert.ok(groups.has(task.milestoneId), task.id);
  for (const milestone of snapshot.milestones) {
    assert.ok(milestone.gate && milestone.tasks.length, milestone.id);
    for (const task of milestone.tasks)
      assert.ok(task.id && task.status && task.source.line > 0, task.title);
  }
  const kids = snapshot.milestones.flatMap((m) => m.tasks);
  assert.equal(new Set(kids.map((t) => t.id)).size, kids.length);
  assert.equal(new Set(kids.map((t) => t.reference)).size, kids.length);
  const scheduled = kids.toSorted((a, b) => a.sequence - b.sequence);
  assert.deepEqual(
    scheduled.map(({ sequence }) => sequence),
    Array.from({ length: kids.length }, (_, index) => index + 1),
  );
  assert.deepEqual(
    scheduled.slice(0, 8).map(({ id, reference }) => [id, reference]),
    [
      ["campus-visitor-centre-route", "PT-001"],
      ["first-visit", "PT-002"],
      ["single-park-entrance", "PT-003"],
      ["road-car", "PT-004"],
      ["regional-scenery", "PT-005"],
      ["arrive-at-gate", "PT-006"],
      ["campus-jute-mill-route", "PT-007"],
      ["site-structure-review", "PT-008"],
    ],
  );
  assert.equal(snapshot.summary.planTasks, kids.length);
  const sections = plan
    .split(/\r?\n/)
    .filter((line) => /^#{2,3}\s/.test(line)).length;
  assert.ok(
    snapshot.planOutline.length >= sections,
    "every plan section reaches the page",
  );
  assert.ok(
    snapshot.checks.every((row) => row.date && row.result && row.report),
  );
  assert.deepEqual(
    snapshot.testCatalog.map(({ name, command }) => [name, command]).sort(),
    Object.entries(AUDITS)
      .map(([name, args]) => [name, ["node", ...args].join(" ")])
      .sort(),
    "the Testing view covers every configured browser audit and its command",
  );
});

test("only the Offices visitor-centre route and floor are under active campus review", async () => {
  const { milestones, inventory } = await repositorySnapshot();
  const tasks = new Map(
    milestones.flatMap(({ tasks }) => tasks.map((task) => [task.id, task])),
  );
  const runningFloors = [];
  for (const campus of inventory.campuses) {
    const { id, slug } = campus;
    const status = tasks.get(`campus-${slug}-route`)?.status;
    assert.equal(status, id === "23" ? "in-progress" : "queued", slug);
    for (const floor of campus.floors)
      if (
        floorReviewLane(campus, floor, tasks.get(floor.routeTask).status) ===
        "running"
      )
        runningFloors.push(floor.code);
  }
  assert.deepEqual(runningFloors, ["C23F1"]);
  const office = inventory.campuses.find(
    ({ slug }) => slug === "visitor-centre",
  );
  assert.equal(office.title, "Offices");
  assert.equal(office.buildings, 3);
  assert.deepEqual(
    office.floors.map(({ code, building, routeTask }) => [
      code,
      building,
      routeTask,
      tasks.get(routeTask).reference,
    ]),
    [
      [
        "C23F1",
        "D01 · Visitor centre",
        "campus-visitor-centre-route",
        "PT-001",
      ],
      ["C23F2", "D02 · Buying office", "campus-buying-office-route", "PT-066"],
      ["C23F6", "D02 · Buying office", "campus-buying-office-route", "PT-066"],
      [
        "C23F3",
        "D03 · Teaching block",
        "campus-teaching-block-route",
        "PT-054",
      ],
      [
        "C23F4",
        "D03 · Teaching block",
        "campus-teaching-block-route",
        "PT-054",
      ],
      [
        "C23F5",
        "D03 · Teaching block",
        "campus-teaching-block-route",
        "PT-054",
      ],
    ],
  );
  assert.ok(!inventory.campuses.some(({ id }) => id === "13" || id === "22"));
  const depot = inventory.campuses.find(({ id }) => id === "14");
  assert.equal(depot.slug, "container-depot");
  assert.equal(tasks.get(depot.floors[0].routeTask).reference, "PT-067");
  assert.equal(tasks.get("all-campus-visitor-route").status, "queued");
  assert.equal(tasks.get("campus-park-route").status, "queued");
});

test("status inventory drills from Commons to every campus floor and object", async () => {
  const { inventory, inventoryRevision } = await repositorySnapshot();
  const groups = [
    ...inventory.commons,
    ...inventory.campuses.flatMap((campus) => campus.floors),
  ].flatMap((entry) => entry.objects);
  for (const group of groups) {
    const { label, actions } = objectInteractions(group);
    assert.ok(
      label.trim() &&
        actions.length &&
        actions.every((action) => action.trim()),
      group.id,
    );
    assert.equal(new Set(actions).size, actions.length, group.id);
  }
  const radio = groups.find(
    (group) => group.title === "Two-way radio handset" && group.review,
  );
  const local = objectInteractions(radio);
  assert.match(local.actions.join(" "), /call|radio/i);
  const other = groups.filter(
    (group) => group.title === radio.title && group.id !== radio.id,
  );
  assert.ok(other.length);
  for (const sibling of other)
    assert.notDeepEqual(objectInteractions(sibling), local, sibling.id);
  const arrival = groups.filter(({ id }) => id.startsWith("C23F1-"));
  assert.equal(arrival.length, 70);
  for (const group of arrival) {
    assert.ok(group.target || group.review, group.id);
    const { actions } = objectInteractions(group);
    assert.match(actions.join(" "), /Atlas/, group.id);
    if (group.category === "role")
      assert.match(actions.join(" "), /conversation/i, group.id);
  }
  const arrivalRecords = arrival.filter(
    ({ category }) => category === "record",
  );
  assert.equal(arrivalRecords.length, 20);
  // Three of the post records are now papers at the door.
  assert.equal(
    arrivalRecords.filter(
      (group) => objectInteractions(group).actions.length === 1,
    ).length,
    11,
  );
  for (const title of ["Vehicle movement register", "Vehicle log book"]) {
    const pair = arrival.filter((group) => group.title === title);
    assert.equal(pair.length, 2);
    assert.equal(pair.find((g) => g.category === "equipment").target, "panel");
    assert.equal(pair.find((g) => g.category === "record").target, "register");
  }
  for (const group of inventory.commons[0].objects)
    assert.equal(group.target, undefined, group.id);
  assert.equal(inventory.commons.length, 1);
  assert.equal(inventory.commons[0].id, "commons");
  assert.ok(inventory.commons[0].objects.length > 0);
  assert.match(inventoryRevision, /^[a-f0-9]{16}$/);
  assert.equal(
    new Set(inventory.commons[0].objects.map(({ id }) => id)).size,
    inventory.commons[0].objects.length,
  );
  assert.equal(inventory.campuses.length, PUBLIC_CAMPUSES.length);
  const campusIds = new Set(inventory.campuses.map(({ id }) => id));
  assert.equal(campusIds.size, PUBLIC_CAMPUSES.length);
  const objectIds = new Set();
  for (const campus of inventory.campuses) {
    assert.equal(campus.code, `C${campus.id}`);
    for (const floor of campus.floors) {
      assert.ok(floor.code.startsWith(`C${campus.id}F`));
      assert.ok(floor.objects.length > 0, floor.code);
      for (const [category, title, standardTarget, direct] of [
        ["role", "Floor security guard", "door-guard", /conversation/i],
        ["machine", "Door access card reader", "door-reader", /card/i],
      ]) {
        const door = floor.objects.find(
          (g) =>
            g.id.includes("-floor-security-") &&
            g.category === category &&
            g.title === title,
        );
        assert.ok(door?.target, floor.code);
        const actions = objectInteractions(door).actions.join(" ");
        assert.match(actions, direct, door.id);
        if (door.target === standardTarget)
          assert.doesNotMatch(actions, /Atlas/, door.id);
      }
      for (const object of floor.objects) {
        assert.ok(!objectIds.has(object.id), object.id);
        objectIds.add(object.id);
        assert.ok(
          object.title && object.category && object.section && object.detail,
        );
        assert.ok(Number.isSafeInteger(object.count) && object.count > 0);
        assert.equal("status" in object, false);
      }
    }
  }
});

test("inventory reports actual floor layouts and detects missing or changed registers", async (t) => {
  const { root, set } = await fixture(t);
  const first = await statusSnapshot(root);
  const floors = first.inventory.campuses.flatMap((c) => c.floors);
  const setup = (code) => floors.find((f) => f.code === code).setup;
  assert.equal(setup("C23F1"), "Line layout");
  assert.equal(setup("C23F2"), "Line layout");
  assert.equal(setup("C23F6"), "Line layout");
  assert.equal(setup("C23F3"), "Line layout");
  const roomReaders = floors
    .find((f) => f.code === "C23F3")
    .objects.filter((g) => g.target === "room-reader");
  assert.equal(roomReaders.length, 2);
  for (const door of roomReaders) {
    assert.equal(door.count, 2);
    assert.match(
      objectInteractions(door).actions.join(" "),
      /staff card.*Exit/,
    );
  }
  assert.equal(setup("C8F21"), "Dedicated fit-out");
  assert.equal(setup("C2F1"), "Jute grading lesson");
  assert.match(setup("C8F20"), /^Teaching template \d+ · (?!undefined).+/);
  const file = "campus-register/23-visitor-centre.json";
  const register = JSON.parse(await readFile(new URL(file, docs), "utf8"));
  register.sections[0].machines[0].count++;
  await set(file, JSON.stringify(register));
  const updated = await statusSnapshot(root);
  const gateCamera = (snapshot) =>
    snapshot.inventory.campuses
      .flatMap((c) => c.floors)
      .find((f) => f.code === "C23F1")
      .objects.find((g) => g.title === "CCTV camera");
  assert.equal(gateCamera(first).target, "panel");
  assert.equal(gateCamera(updated).target, undefined);
  assert.doesNotMatch(
    objectInteractions(gateCamera(updated)).actions.join(" "),
    /Select|Atlas/i,
  );
  assert.notEqual(updated.inventoryRevision, first.inventoryRevision);
  assert.equal(updated.revision, first.revision);
  const teachingFile = "campus-register/22-teaching-block.json";
  const teaching = JSON.parse(
    await readFile(new URL(teachingFile, docs), "utf8"),
  );
  teaching.sections[0].machines[0].count++;
  await set(teachingFile, JSON.stringify(teaching));
  const updatedTeaching = await statusSnapshot(root);
  assert.notEqual(updatedTeaching.inventoryRevision, updated.inventoryRevision);
  const officeFloors = updatedTeaching.inventory.campuses.find(
    ({ id }) => id === "23",
  ).floors;
  const camera = ({ title }) => title === teaching.sections[0].machines[0].name;
  assert.equal(
    officeFloors.find((f) => f.code === "C23F3").objects.find(camera).count,
    teaching.sections[0].machines[0].count,
  );
  assert.notEqual(
    officeFloors.find((f) => f.code === "C23F1").objects.find(camera).count,
    teaching.sections[0].machines[0].count,
  );
  register.sections[0].machines = [
    null,
    { name: "Bad count", count: "unknown" },
  ];
  register.sections.push(null, { id: "invalid", name: "Invalid", records: {} });
  await set(file, JSON.stringify(register));
  const broken = await statusSnapshot(root);
  assert.equal(broken.sourceState, "incomplete");
  assert.ok(broken.errors.some((error) => error.includes("invalid entry")));
  assert.ok(broken.errors.some((error) => error.includes("malformed section")));
  assert.ok(
    !broken.inventory.campuses
      .flatMap((c) => c.floors)
      .flatMap((f) => f.objects)
      .some((object) => object.title === "Bad count"),
  );
  await set(file, "null");
  const malformed = await statusSnapshot(root);
  assert.equal(malformed.sourceState, "incomplete");
  assert.ok(malformed.errors.some((error) => error.includes(file)));
  await rm(join(root, "docs", "campus-register"), { recursive: true });
  const missing = await statusSnapshot(root);
  assert.equal(missing.sourceState, "incomplete");
  assert.ok(
    missing.errors.some((error) => error.includes("site-standard.json")),
  );
  assert.ok(missing.errors.every((error) => !error.includes(root)));
  assert.ok(
    missing.inventory.campuses.every((campus) =>
      campus.floors.every((floor) => floor.objects.length === 0),
    ),
  );
});

test("a running route applies to a sole floor without implying floor acceptance", () => {
  const visitor = { routeTask: "visitor" };
  const other = { routeTask: "other" };
  const single = { floors: [visitor] };
  const combined = { floors: [visitor, other, other] };
  for (const status of ["in-progress", "partly"]) {
    assert.equal(floorReviewLane(single, visitor, status), "running");
    assert.equal(floorReviewLane(combined, visitor, status), "running");
    assert.equal(floorReviewLane(combined, other, status), "plan");
  }
  for (const status of ["queued", "built", undefined])
    assert.equal(floorReviewLane(single, visitor, status), "plan");
});

test("reads current work and dated evidence on each request, while keeping private fields out", async (t) => {
  const { root, set } = await fixture(t);
  const first = await statusSnapshot(root);
  assert.deepEqual(first.errors, []);
  assert.equal(first.tasks[0].title, "First | baseline");
  assert.equal(first.tasks[0].source.line, 3);
  assert.equal(first.tasks[1].status, "queued");
  assert.deepEqual(first.handover.queue, ["First public priority"]);
  assert.deepEqual(
    first.checks.map((r) => r.date),
    ["22 January 2025", "3 December 2026"],
  );
  assert.doesNotMatch(
    JSON.stringify(first),
    /PRIVATE_(?:OWNER|NOTE|QUEUE|HANDOVER)_SENTINEL|OLD_RESULT_SENTINEL/,
  );
  assert.match(first.revision, /^[a-f0-9]{16}$/);
  assert.equal((await statusSnapshot(root)).revision, first.revision);
  await set(
    names[0],
    current.replace("Second public task", "Changed public task"),
  );
  const next = await statusSnapshot(root);
  assert.notEqual(next.revision, first.revision);
  assert.equal(next.tasks[1].title, "Changed public task");
});

test("flags duplicate, missing, incomplete and invalid records and recovers from missing files", async (t) => {
  const { root, set } = await fixture(t);
  await set(
    names[0],
    current +
      "\n| 2 | 4 Dec | private | note | phase-1 | Duplicate | built |\n| 4 | 4 Dec | private | note | bad-phase | Broken | unknown |\n| 5 | 4 Dec | private |\n",
  );
  await rm(join(root, "docs", "HANDOVER.md"));
  await set("STATUS.md", "");
  const broken = await statusSnapshot(root);
  assert.equal(broken.sourceState, "incomplete");
  assert.equal(broken.tasks.filter((r) => r.id === "request-2").length, 1);
  for (const issue of [
    "duplicate",
    "missing request numbers",
    "incomplete row",
    "valid milestone",
    "HANDOVER.md is missing",
    "STATUS.md is empty",
  ])
    assert.ok(
      broken.errors.some((s) => s.includes(issue)),
      issue,
    );
  await set(names[0], current);
  await set("STATUS.md", publicChecks);
  await set("HANDOVER.md", "## Queue, in order\n1. **Recovered**\n");
  assert.equal((await statusSnapshot(root)).sourceState, "current");
  await set(
    "REQUEST-HISTORY.md",
    (await readFile(new URL("REQUEST-HISTORY.md", docs), "utf8")).replace(
      /^\|\s*92\s*\|.*$/m,
      "",
    ),
  );
  assert.equal((await statusSnapshot(root)).sourceState, "incomplete");
});

test("invalid roadmap records do not manufacture completed milestones", () => {
  const errors = [];
  const { milestones } = parsePlan(["# Incomplete plan"], errors);
  assert.ok(errors.length);
  assert.equal(milestones.length, 0);
});

test("moving and inserting roadmap rows changes sequence while references remain stable", async (t) => {
  const { root, set } = await fixture(t);
  const plan = await readFile(new URL("PLAN.md", docs), "utf8");
  const first = "| PT-001 | campus-visitor-centre-route |";
  const second = "| PT-002 | first-visit |";
  const replacement = [
    second,
    "| PT-999 | visitor-regression-fixture |",
    first,
  ].join("\n");
  await set(
    "PLAN.md",
    plan
      .replace(/\r\n/g, "\n")
      .replace(first + "\n" + second, replacement)
      .replace(
        "<!-- task: first-visit partly -->",
        "<!-- task: first-visit partly -->\n" +
          "- **Inserted task.** Confirm its independent reference. <!-- task: visitor-regression-fixture queued -->",
      ),
  );
  const snapshot = await statusSnapshot(root);
  assert.deepEqual(snapshot.errors, []);
  const tasks = snapshot.milestones.flatMap(({ tasks }) => tasks);
  assert.deepEqual(
    tasks
      .toSorted((a, b) => a.sequence - b.sequence)
      .slice(0, 4)
      .map(({ id, reference, sequence }) => [id, reference, sequence]),
    [
      ["first-visit", "PT-002", 1],
      ["visitor-regression-fixture", "PT-999", 2],
      ["campus-visitor-centre-route", "PT-001", 3],
      ["single-park-entrance", "PT-003", 4],
    ],
  );
});

test("rejects duplicate or missing project task references", async (t) => {
  const { root, set } = await fixture(t);
  const plan = await readFile(new URL("PLAN.md", docs), "utf8");
  await set(
    "PLAN.md",
    plan
      .replace("| PT-002 | first-visit |", "| PT-001 | first-visit |")
      .replace("| PT-003 | single-park-entrance |", "| PT-003 | road-car |")
      .replace("| PT-005 | regional-scenery |", "| PT-005 | missing-task |"),
  );
  const snapshot = await statusSnapshot(root);
  assert.equal(snapshot.sourceState, "incomplete");
  for (const issue of [
    "repeats project task ID PT-001",
    "orders roadmap task road-car more than once",
    "orders unknown roadmap task missing-task",
    "missing project task order for",
  ])
    assert.ok(
      snapshot.errors.some((message) => message.includes(issue)),
      issue,
    );
});

test("keeps public phase heading titles while validating added headings", async (t) => {
  const { root, set } = await fixture(t);
  const currentSnapshot = await statusSnapshot(root);
  const phases = currentSnapshot.planOutline.find(
    ({ title }) => title === "Phases",
  );
  assert.equal(phases?.title, "Phases");
  assert.ok(
    currentSnapshot.planOutline.every(({ title }) => !/^\d+\.\s/.test(title)),
  );

  const plan = await readFile(new URL("PLAN.md", docs), "utf8");
  await set(
    names[2],
    plan.replace("## 3. Phases", "## 3. Phases\n\n### 3. Added milestone"),
  );
  const changedSnapshot = await statusSnapshot(root);
  const added = changedSnapshot.planOutline.find(
    ({ title }) => title === "Added milestone",
  );
  assert.equal(added?.title, "Added milestone");
  assert.ok(
    changedSnapshot.errors.some((error) =>
      error.includes("unannotated phase milestone heading"),
    ),
  );
});

test("flags roadmap drift while keeping the remaining public plan data", async (t) => {
  const { root, set } = await fixture(t);
  const plan = await readFile(new URL("PLAN.md", docs), "utf8");
  await set(
    names[2],
    plan
      .replace("task: cart-and-traffic built", "")
      .replace("task: jute-mill queued @phase-3", ""),
  );
  const snapshot = await statusSnapshot(root);
  assert.equal(snapshot.sourceState, "incomplete");
  assert.equal(snapshot.milestones.length, 10);
  assert.ok(snapshot.summary.planTasks > 100);
  assert.ok(
    snapshot.errors.some((error) =>
      error.includes("unannotated roadmap task bullet"),
    ),
  );
  assert.ok(
    snapshot.errors.some((error) =>
      error.includes("unannotated task table row"),
    ),
  );
});

test("public route, nested static directories, HEAD, and the feature switch", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "tour-status-http-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "nested", "build");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "status.html"), "<h1>Project status</h1>");
  async function listen(features) {
    const server = app(
      { get: () => null },
      dir,
      loadConfig({ PARK_FEATURES: features }),
    );
    await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
    t.after(() => new Promise((done) => server.close(done)));
    return "http://127.0.0.1:" + server.address().port;
  }
  const url = await listen("");
  const res = await fetch(url + "/api/status");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal((await res.json()).sourceState, "current");
  for (const path of ["/status", "/status/", "/status.html"]) {
    assert.equal(
      await (await fetch(url + path)).text(),
      "<h1>Project status</h1>",
    );
  }
  assert.equal(
    await (await fetch(url + "/api/status", { method: "HEAD" })).text(),
    "",
  );
  assert.equal(
    (await fetch(url + "/api/status", { method: "POST" })).status,
    404,
  );
  const off = await listen("-status");
  for (const path of ["/status", "/status/", "/status.html", "/api/status"]) {
    assert.equal((await fetch(off + path)).status, 404);
  }
});

test("register locations separate categories, exclude the chosen floor and count a floor once", () => {
  const entry = { title: "Sample tag", category: "equipment" };
  const data = {
    commons: [{ objects: [entry] }],
    campuses: [
      {
        code: "C23",
        title: "Offices",
        floors: ["C23F2", "C23F6", "C23F3"].map((code, i) => ({
          code,
          building: "D02",
          objects:
            i === 2 ? [{ ...entry, category: "record" }] : [entry, entry],
        })),
      },
    ],
  };
  const global = "Commons / global register";
  const office = "C23 Offices · D02 · C23F2",
    sample = "C23 Offices · D02 · C23F6";
  assert.deepEqual(otherLocations(data, entry, office), [global, sample]);
  assert.deepEqual(otherLocations(data, entry, global), [office, sample]);
});

test("sample room installed representation retains register quantity", async () => {
  const snapshot = await repositorySnapshot();
  const campus = snapshot.inventory.campuses.find(({ code }) => code === "C23");
  const floor = campus.floors.find(({ code }) => code === "C23F6");
  const tag = floor.objects.find(
    ({ title, category }) => title === "Sample tag" && category === "equipment",
  );
  assert.equal(tag.count, 300);
  assert.deepEqual([tag.target, tag.objectCode], ["panel", "C23F6E76"]);
  const record = floor.objects.find(
    ({ title, category }) => title === tag.title && category === "record",
  );
  assert.deepEqual(
    [record.count, record.target, record.objectCode],
    [1, "panel", tag.objectCode],
  );
});

test("status page puts the Status overview tab first and computes live rollups", async () => {
  const html = await readFile(
    new URL("../status.html", import.meta.url),
    "utf8",
  );
  const tabs = [
    ...html.matchAll(/role="tab"[\s\S]*?data-view="([a-z]+)"/g),
  ].map((match) => match[1]);
  assert.deepEqual(tabs, ["overview", "tasks", "campuses"]);
  assert.match(
    html,
    /id="tab-overview"[\s\S]*?aria-selected="true"[\s\S]*?>\s*Status\s*<\/button>/,
  );
  assert.match(
    html,
    /id="view-overview"[\s\S]*?aria-labelledby="tab-overview"/,
  );
  assert.match(html, /id="view-tasks"[\s\S]*?hidden/);
  assert.match(html, /id="view-campuses"[\s\S]*?hidden/);

  assert.equal(formatUptime(42), "42s");
  assert.equal(formatUptime(180), "3m");
  assert.equal(formatUptime(3900), "1h 5m");
  assert.equal(formatUptime(90_000), "1d 1h");
  assert.equal(formatUptime(-1), "—");
  assert.equal(formatMemory(445), "445 MB");
  assert.equal(formatMemory(8076), "7.9 GB");
  assert.equal(formatMemory(NaN), "—");

  const snapshot = await repositorySnapshot();
  const stats = computeOverviewStats(snapshot);
  assert.equal(stats.tasks.total, snapshot.summary.planTasks);
  assert.equal(
    stats.tasks.plan + stats.tasks.running + stats.tasks.completed,
    stats.tasks.total,
  );
  assert.equal(stats.inventory.campuses, PUBLIC_CAMPUSES.length);
  assert.equal(stats.inventory.activeCampus?.code, "C23");
  assert.equal(stats.milestones.length, snapshot.milestones.length);
  for (const { title, lane, completed, total } of stats.milestones)
    assert.ok(
      lane !== "completed" || completed === total,
      `${title} is shown as completed with ${total - completed} tasks open`,
    );
  assert.ok(stats.inventory.groups > 0);
  assert.ok(stats.inventory.software > 0);
  assert.equal(stats.requests.total, snapshot.summary.tasks);
});
