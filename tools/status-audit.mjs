import { shortCode } from "../src/status-installations.js";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { audit, checkReleaseFooter, origin, results } from "./kit.mjs";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import { divisionOf, FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";

const touch = process.argv.includes("--finger");
const name = touch ? "status-touch" : "status";
const api = "**/api/status";
const board = "#task-board";
const cards = board + " [data-task-id]";
const lanes = [
  ["plan", "Plan"],
  ["running", "Running"],
  ["completed", "Completed"],
];
const laneOf = (status) =>
  ({
    queued: "plan",
    "in-progress": "running",
    partly: "running",
    built: "completed",
  })[status];
const campusRoot = "#campus-board-root";
const visitorCentre = '[data-campus-select="visitor-centre"]';
const detail = "#status-detail[open]";
const closeDetail = detail + " [data-detail-close]";
const column = (name) => `[data-campus-column="${name}"]`;
const commonsCard = '[data-common-select="commons"]';
const latestProgress = "#latest-progress";
const overviewRoot = "#overview-root";
const progress = (row) => `[data-progress]:has(+ ${row})`;
const progressLabel = (page, row) =>
  page.locator(progress(row) + " .completion-icon").getAttribute("aria-label");
const objectCards = `${campusRoot} [data-object-id]`;
const iconLabels = new Map(lanes);
const paths = [
  "docs/OWNER-REQUESTS.md",
  "docs/REQUEST-HISTORY.md",
  "docs/PLAN.md",
  "docs/HANDOVER.md",
  "docs/STATUS.md",
];
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const plain = (value) =>
  value
    .replace(/<!--.*?-->/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*|~~/g, "")
    .replace(/\x60/g, "")
    .replace(/^\*([^*]+)\*$/, "$1")
    .trim();

function requestRows(text, path, historical) {
  return text.split("\n").flatMap((line, index) => {
    const row = line.match(/^\|\s*(\d+)\s*\|(.+)\|\s*$/);
    if (!row) return [];
    const number = Number(row[1]);
    const [milestone, title, status] = row[2]
      .split(/(?<!\\)\|/)
      .slice(-3)
      .map((cell) => cell.trim().replace(/\\\|/g, "|"));
    return [
      {
        id: (historical ? "archive-" : "request-") + number,
        label: historical
          ? "A" + String(number).padStart(3, "0")
          : "#" + number,
        milestoneId: milestone,
        title: plain(title),
        status: plain(status),
        source: { path, line: index + 1 },
      },
    ];
  });
}

async function checkSources(snapshot) {
  const sourceTexts = await Promise.all(
    paths.map((path) =>
      readFile(new URL("../" + path, import.meta.url), "utf8").then((text) =>
        text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"),
      ),
    ),
  );
  const [owner, archive, plan, , checks] = sourceTexts;
  const sourceRevision = sha256(sourceTexts.map(sha256).join("|")).slice(0, 16);
  assert.equal(
    snapshot.revision,
    sourceRevision,
    "the board uses the canonical source revision",
  );
  const current = requestRows(owner, paths[0], false);
  const historical = requestRows(
    archive.split(/^## Rows archived/m)[0],
    paths[1],
    true,
  );
  assert.equal(historical.length, 92);
  assert.ok(current.length > 0, "the current register is populated");
  // The archive runs 1 to 92 without a gap. The current register keeps the
  // owner's message numbers, and rows that only said "continue" were retired
  // on 9 December, so its numbers rise but may skip.
  assert.deepEqual(
    historical.map(({ id }) => id),
    historical.map((_, index) => "archive-" + (index + 1)),
  );
  const numbers = current.map(({ id }) => Number(id.slice("request-".length)));
  assert.ok(
    numbers.every((n, i) => Number.isInteger(n) && (!i || n > numbers[i - 1])),
    "current request numbers rise",
  );
  const expected = [...current, ...historical];
  assert.equal(
    new Set(expected.map(({ label }) => label)).size,
    expected.length,
  );
  assert.equal(snapshot.summary.current, current.length);
  assert.equal(snapshot.summary.archived, historical.length);
  assert.equal(snapshot.summary.tasks, expected.length);
  const actual = snapshot.tasks.map(
    ({ id, label, milestoneId, title, status, source }) => ({
      id,
      label,
      milestoneId,
      title,
      status,
      source,
    }),
  );
  assert.deepEqual(actual, expected);
  assert.deepEqual(
    snapshot.sources.map(({ path }) => path),
    paths,
  );

  const planLines = plan.split("\n");
  const milestoneMarkers = [
    ...plan.matchAll(/<!-- milestone: (\S+) (\S+) -->/g),
  ];
  const taskMarkers = [
    ...plan.matchAll(/<!-- task: (\S+) (\S+)(?: @(\S+))? -->/g),
  ];
  const orderRows = [
    ...plan.matchAll(/^\|\s*(PT-\d+)\s*\|\s*([a-z0-9-]+)\s*\|\s*$/gm),
  ];
  const order = new Map(
    orderRows.map(([, reference, key], index) => [
      key,
      { reference, sequence: index + 1 },
    ]),
  );
  assert.ok(
    milestoneMarkers.length && taskMarkers.length,
    "the plan has explicit milestone and work records",
  );
  assert.deepEqual(
    snapshot.milestones.map(({ id, status }) => [id, status]),
    milestoneMarkers.map(([, id, state]) => [id, state]),
  );
  const mappedTasks = snapshot.milestones.flatMap(({ id, tasks }) =>
    tasks.map((task) => ({ ...task, parent: id })),
  );
  assert.equal(
    new Set(mappedTasks.map(({ id }) => id)).size,
    mappedTasks.length,
  );
  assert.equal(mappedTasks.length, taskMarkers.length);
  assert.equal(orderRows.length, mappedTasks.length);
  assert.equal(order.size, orderRows.length);
  assert.equal(
    new Set(orderRows.map(([, reference]) => reference)).size,
    orderRows.length,
  );
  for (const marker of taskMarkers) {
    const [, id, state, parent] = marker;
    const task = mappedTasks.find((entry) => entry.id === id);
    const line = plan.slice(0, marker.index).split("\n").length;
    const preceding = milestoneMarkers.findLast(
      (entry) => entry.index < marker.index,
    );
    assert.ok(task?.title, "plan work item " + id + " has a public title");
    assert.equal(task.status, state);
    assert.equal(task.parent, parent ?? preceding?.[1]);
    assert.deepEqual(task.source, { path: paths[2], line });
    assert.ok(order.has(id), "plan work item " + id + " has an order row");
    assert.deepEqual(
      { reference: task.reference, sequence: task.sequence },
      order.get(id),
    );
  }
  for (const milestone of snapshot.milestones) {
    assert.ok(
      milestone.gate?.length && milestone.tasks.length,
      milestone.title,
    );
    assert.equal(milestone.source.path, paths[2]);
    assert.ok(planLines[milestone.source.line - 1]?.startsWith("#"));
  }
  assert.ok(
    expected.every(({ milestoneId }) =>
      snapshot.milestones.some(({ id }) => id === milestoneId),
    ),
  );
  assert.ok(snapshot.planOutline.length > snapshot.milestones.length);
  for (const { title, source } of snapshot.planOutline) {
    assert.equal(source.path, paths[2]);
    assert.ok(planLines[source.line - 1]?.startsWith("#"), title);
  }
  assert.ok(snapshot.checks.length && snapshot.testCatalog.length);
  for (const check of snapshot.checks) {
    assert.equal(check.source.path, paths[4]);
    const row = checks.split("\n")[check.source.line - 1];
    assert.ok(check.date && row?.includes(check.date), check.check);
    assert.ok(check.result, check.check);
  }
  assert.doesNotMatch(JSON.stringify(snapshot), /loom-pass|butex/i);
  return {
    current: current.length,
    archived: historical.length,
    project: mappedTasks.length,
  };
}

const screenshot = (page, label) =>
  page.screenshot({ path: resolve(results, name + "-" + label + ".png") });

function controls(page) {
  return {
    press: (selector) =>
      touch
        ? page.locator(selector).tap()
        : page.locator(selector).click({ position: { x: 12, y: 20 } }),
    state: (value) =>
      page
        .locator(`#source-state[data-state="${value}"]`)
        .waitFor({ state: "attached", timeout: 8_000 }),
    ids: () =>
      page
        .locator(cards)
        .evaluateAll((nodes) =>
          nodes.map((node) => node.dataset.taskId).sort(),
        ),
  };
}

const focused = (locator) =>
  locator.evaluate((node) => node === document.activeElement);

async function checkDetail(page, kind, title, fields) {
  const dialog = page.locator(detail);
  await dialog.waitFor({ state: "visible" });
  assert.equal(await dialog.getAttribute("data-detail-kind"), kind);
  assert.equal(
    await dialog.getAttribute("aria-labelledby"),
    "status-detail-title",
  );
  assert.equal(await dialog.locator("h2").textContent(), title);
  assert.ok(await focused(page.locator(closeDetail)));
  const rendered = await dialog
    .locator("dt")
    .evaluateAll((labels) =>
      Object.fromEntries(
        labels.map((label) => [
          label.textContent,
          label.nextElementSibling.textContent,
        ]),
      ),
    );
  for (const [label, value] of Object.entries(fields))
    assert.equal(rendered[label], String(value), label);
  return dialog;
}

async function checkClosedDetail(page, trigger) {
  await page.locator(detail).waitFor({ state: "hidden" });
  await page.waitForFunction(
    (selector) => document.activeElement?.matches(selector),
    trigger,
  );
}

async function waitForLatestProgress(page, { check }) {
  if (await page.locator("#view-campuses").isVisible()) {
    await page
      .locator("#latest-progress-title")
      .filter({ hasText: check })
      .waitFor({ state: "attached" });
    assert.ok(await page.locator(latestProgress).isHidden());
    await page.locator("#campus-object-search").waitFor();
    return;
  }
  return page
    .getByRole("button", { name: check })
    .and(page.locator(latestProgress))
    .waitFor({ state: "visible" });
}

async function checkProgressDetail(page, { check, date, result }) {
  const dialog = await checkDetail(page, "progress", check, { Date: date });
  assert.equal(
    await dialog.locator(".status-detail-description").textContent(),
    result,
  );
}

async function checkOverview(page, snapshot) {
  const { press } = controls(page);
  await press("#tab-overview");
  const overview = page.locator(overviewRoot);
  await overview.locator(".ov-hero").waitFor({ state: "visible" });
  assert.match(
    await overview.locator(".ov-headline").textContent(),
    /operational|incomplete|health/i,
  );
  // What is true now, as the server reads it from the project.
  const now = overview.locator(".ov-now-fact"),
    { live } = snapshot;
  assert.ok((await now.count()) >= 2);
  assert.match(await now.nth(0).textContent(), /changed.*(now|ago)/);
  const record = await now.nth(1).textContent();
  assert.match(record, /written.*(now|ago)/);
  assert.equal(/behind/.test(record), live.behind);
  if (live.published)
    assert.ok(
      (await overview.locator(".ov-now").textContent()).includes(
        live.published.subject,
      ),
    );
  const original = page.viewportSize();
  const trigger = '[data-ov-focus="now-checks"]';
  for (const [width, height] of [
    [1704, 720],
    [1152, 720],
    [390, 844],
    [844, 390],
    [620, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const fits = await overview
      .locator(".ov-now")
      .evaluate(
        (strip) =>
          strip.scrollWidth <= strip.clientWidth &&
          [...strip.children].every(
            (item) => item.getBoundingClientRect().right <= innerWidth + 1,
          ),
      );
    assert.ok(fits, "Live strip fits " + width);
    if (live.checks.active.length) {
      const button = page.locator(trigger);
      assert.ok((await button.boundingBox()).height >= 44);
      assert.ok(
        await button.evaluate((item) => {
          const mid = (node) => {
            const box = node.getBoundingClientRect();
            return box.top + box.height / 2;
          };
          return [...item.parentElement.children].every(
            (other) =>
              other.getBoundingClientRect().bottom <=
                item.getBoundingClientRect().top ||
              other.getBoundingClientRect().top >=
                item.getBoundingClientRect().bottom ||
              Math.abs(
                mid(other.querySelector(".ov-now-name")) -
                  mid(item.querySelector(".ov-now-name")),
              ) < 1,
          );
        }),
        "Live labels align at " + width,
      );
      await press(trigger);
      const dialog = await checkDetail(page, "checks", "Browser checks", {});
      assert.ok(
        (await dialog.innerText()).includes(live.checks.active[0].name),
      );
      await page.keyboard.press("Escape");
      await checkClosedDetail(page, trigger);
    }
  }
  await page.setViewportSize(original);
  assert.equal(await overview.locator(".ov-kpi").count(), 4);
  assert.equal(
    await overview.locator(".ov-ms-row").count(),
    snapshot.milestones.length,
  );
  assert.ok((await overview.locator(".ov-check-row").count()) >= 1);
  assert.ok((await overview.locator(".ov-queue-item").count()) >= 1);
  assert.equal(await page.locator("#filter-toggle").isVisible(), false);

  await screenshot(page, "overview");

  // Milestone dialog opens and restores focus, then its action jumps to Tasks.
  const firstMs = `[data-ov-focus="ms-${snapshot.milestones[0].id}"]`;
  await press(firstMs);
  const msDialog = page.locator(detail);
  await msDialog.waitFor({ state: "visible" });
  assert.equal(await msDialog.getAttribute("data-detail-kind"), "milestone");
  await page.keyboard.press("Escape");
  await checkClosedDetail(page, firstMs);

  // Clicking Queue "All" opens the Records dialog preselected to Queue.
  await press('[data-ov-focus="queue-all"]');
  await msDialog.waitFor({ state: "visible" });
  assert.equal(
    await msDialog.locator(".project-records select").inputValue(),
    "Queue",
  );
  await press(closeDetail);
  await checkClosedDetail(page, '[data-ov-focus="queue-all"]');

  // KPI tiles switch cleanly to Tasks and Campuses.
  await press('[data-ov-focus="kpi-tasks"]');
  assert.equal(
    await page.locator("#tab-tasks").getAttribute("aria-selected"),
    "true",
  );
  await press("#tab-overview");
  await press('[data-ov-focus="kpi-campuses"]');
  assert.equal(
    await page.locator("#tab-campuses").getAttribute("aria-selected"),
    "true",
  );
  await press("#tab-overview");
}

async function checkTasks(page, snapshot) {
  const { ids, press } = controls(page);
  await press("#tab-tasks");
  const expected = (tasks) => tasks.map(({ id }) => id).sort();
  const type = page.locator("#task-type");
  const search = page.locator("#task-search");
  const status = page.locator("#task-filter");
  const count = page.locator("#task-count");
  const toggle = "#filter-toggle";
  assert.equal(await page.locator("#task-filters").isVisible(), false);
  await press(toggle);
  const visible = snapshot.tasks.filter(({ status }) => laneOf(status));
  const current = visible.filter(({ kind }) => kind === "request");
  const nested = snapshot.milestones
    .flatMap(({ id, tasks }) =>
      tasks.map((task) => ({ ...task, milestoneId: id })),
    )
    .filter(({ status }) => laneOf(status));
  const assertCount = async (matches, total = matches) =>
    assert.equal(await count.innerText(), `${matches} of ${total} tasks`);
  const ordered = async (selected = "all") => {
    const rendered = await page
      .locator(board + " .kanban-column")
      .evaluateAll((columns) =>
        columns.map((column) => [
          column.dataset.state,
          [...column.querySelectorAll('[data-task-kind="plan"]')].map(
            (card) => [
              card.dataset.taskId,
              card.dataset.taskReference,
              Number(card.dataset.taskSequence),
              card.querySelector(".card-id").textContent,
              card.querySelector(".card-sequence").textContent,
            ],
          ),
        ]),
      );
    assert.deepEqual(
      rendered,
      lanes
        .filter(([lane]) => selected === "all" || lane === selected)
        .map(([lane]) => [
          lane,
          nested
            .filter(({ status }) => laneOf(status) === lane)
            .toSorted((a, b) => a.sequence - b.sequence)
            .map(({ id, reference, sequence }) => [
              id,
              reference,
              sequence,
              reference,
              "Order " + sequence,
            ]),
        ]),
    );
  };

  assert.equal(await type.inputValue(), "plan");
  assert.equal(
    await page.locator("#task-heading").innerText(),
    "Project tasks",
  );
  assert.deepEqual(await ids(), expected(nested));
  assert.equal(
    await page.locator(cards + '[data-task-kind="plan"]').count(),
    nested.length,
  );
  await assertCount(nested.length);
  await ordered();
  assert.deepEqual(
    await page
      .locator(board + " .kanban-column")
      .evaluateAll((columns) =>
        columns.map((column) => [
          column.dataset.state,
          column.querySelector(".column-heading h3").textContent,
          Number(column.querySelector(".column-count").textContent),
          column.querySelectorAll("[data-task-id]").length,
        ]),
      ),
    lanes.map(([lane, label]) => {
      const count = nested.filter(
        ({ status }) => laneOf(status) === lane,
      ).length;
      return [lane, label, count, count];
    }),
  );
  assert.deepEqual(
    await status
      .locator("option")
      .evaluateAll((nodes) => nodes.map(({ value }) => value).sort()),
    ["all", ...lanes.map(([lane]) => lane)].sort(),
  );
  const projectTask = nested.find(
    ({ id }) => id === "campus-visitor-centre-route",
  );
  const { id: taskId, reference, sequence } = projectTask;
  for (const query of [
    taskId,
    reference.toLowerCase(),
    String(sequence),
    "order " + sequence,
  ]) {
    await search.fill(query);
    assert.ok((await ids()).includes(taskId), query + " finds " + taskId);
    if (query !== taskId) {
      assert.deepEqual(await ids(), [taskId]);
      await assertCount(1, nested.length);
    }
  }
  const projectCard = `${cards}[data-task-id="${taskId}"]`;
  await press(toggle);
  assert.equal(await page.locator(toggle).textContent(), "Filters (1)");
  assert.equal(await page.locator("#filter-clear").isVisible(), false);
  await press(projectCard);
  await checkDetail(page, "task", projectTask.title, {
    Reference: reference,
    Order: sequence,
    Status: new Map(lanes).get(laneOf(projectTask.status)),
    Milestone: snapshot.milestones.find(
      ({ id }) => id === projectTask.milestoneId,
    ).title,
    "Roadmap key": taskId,
    Source: `${projectTask.source.path}:${projectTask.source.line}`,
  });
  await page.keyboard.press("Escape");
  await checkClosedDetail(page, projectCard);
  await press(toggle);
  await search.fill("");
  for (const [lane] of lanes) {
    await status.selectOption(lane);
    await ordered(lane);
  }
  await status.selectOption("all");
  await type.selectOption("requests");
  await assertCount(visible.length);

  const milestones = new Map(
    snapshot.milestones.map(({ id, title }) => [id, title]),
  );
  const rendered = await page.locator(cards).evaluateAll((nodes) =>
    nodes.map((node) => ({
      id: node.dataset.taskId,
      label: node.querySelector(".card-id").textContent,
      kind: node.dataset.taskKind,
      title: node.querySelector(".card-title").textContent,
      compact:
        node.children.length === 2 &&
        !node.querySelector(".card-source, .card-detail, .card-milestone"),
      icons: node.querySelectorAll(".completion-icon").length,
      status: node.closest(".kanban-column").dataset.state,
    })),
  );
  assert.deepEqual(
    rendered.sort((a, b) => a.id.localeCompare(b.id)),
    visible
      .map(({ id, label, kind, title, status }) => ({
        id,
        label,
        kind,
        title,
        compact: true,
        icons: 0,
        status: laneOf(status),
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );
  const request = current[0];
  const requestCard = `${cards}[data-task-id="${request.id}"]`;
  await press(toggle);
  await press(requestCard);
  await checkDetail(page, "task", request.title, {
    Reference: request.label,
    Date: request.date,
    Milestone: milestones.get(request.milestoneId),
  });
  await press(closeDetail);
  await checkClosedDetail(page, requestCard);
  await press(toggle);

  for (const value of ["  a001  ", "campus", "no-such-request-99999"]) {
    await search.fill(value);
    const query = value.trim().toLowerCase();
    const matches = visible.filter(
      ({ label, title, description, statusText, milestoneId }) =>
        [
          label,
          title,
          description,
          statusText,
          milestones.get(milestoneId),
        ].some((field) =>
          String(field ?? "")
            .toLowerCase()
            .includes(query),
        ),
    );
    if (query === "campus")
      assert.ok(matches.length > 0 && matches.length < visible.length);
    if (query === "a001") assert.equal(matches.length, 1);
    assert.deepEqual(await ids(), expected(matches));
    await assertCount(matches.length, visible.length);
  }
  assert.match(
    await page.locator(board + " .empty-state").innerText(),
    /no tasks match/i,
  );
  await search.fill("");
  for (const [lane] of lanes) {
    await status.selectOption(lane);
    const matches = visible.filter(({ status }) => laneOf(status) === lane);
    assert.deepEqual(await ids(), expected(matches));
    await assertCount(matches.length, visible.length);
  }
  await status.selectOption("all");

  await type.selectOption("current");
  assert.deepEqual(await ids(), expected(current));
  await assertCount(current.length);
  await type.selectOption("archive");
  const archive = visible.filter(({ kind }) => kind === "archive");
  assert.deepEqual(await ids(), expected(archive));
  await assertCount(archive.length);
  await type.selectOption("all");
  assert.deepEqual(await ids(), expected([...visible, ...nested]));
  await assertCount(visible.length + nested.length);
  await ordered();
  await type.selectOption("plan");
  await press(toggle);
  assert.equal(await page.locator(toggle).textContent(), "Filters");
}

function expectedSetup(floor, building) {
  if (floor.fitOut) return "Dedicated fit-out";
  if (floor.line || building.line) return "Line layout";
  if (floor.sectionId === "raw-jute-grading") return "Jute grading lesson";
  return `Teaching template ${floor.template} · ${TEMPLATE_NAMES[floor.template - 1]}`;
}

const objectSelector = (id) => `${objectCards}[data-object-id="${id}"]`;

async function checkObjectList(page, entry) {
  assert.ok(entry.objects.length > 0, entry.title + " has registered groups");
  assert.equal(
    await page.locator(column("objects") + " .column-count").textContent(),
    String(entry.objects.length),
  );
  assert.deepEqual(
    await page
      .locator(objectCards)
      .evaluateAll((nodes) =>
        nodes.map((node) => [
          node.dataset.objectId,
          node.querySelector(".card-id").textContent,
          node.querySelector(".card-title").textContent,
          node.querySelector(".completion-icon").getAttribute("aria-label"),
        ]),
      ),
    entry.objects.map((object) => {
      const { id, title, count, review, acceptance } = object;
      return [
        id,
        shortCode(object, entry.code ? entry : undefined),
        `${title} · ${count}`,
        acceptance
          ? "Fully accepted"
          : review
            ? "Software checked"
            : "Unverified",
      ];
    }),
  );
}

const commonsLocation = "Commons / global register";
const floorLocation = (campus, floor) =>
  `${campus.code} ${campus.title} · ${floor.building} · ${floor.code}`;

function otherObjectLocations(snapshot, object, location) {
  const matches = ({ title, category }) =>
    title === object.title && category === object.category;
  const locations = snapshot.inventory.campuses.flatMap((campus) =>
    campus.floors
      .filter(({ objects }) => objects.some(matches))
      .map((floor) => floorLocation(campus, floor)),
  );
  if (snapshot.inventory.commons.some(({ objects }) => objects.some(matches)))
    locations.unshift(commonsLocation);
  return [...new Set(locations)].filter((candidate) => candidate !== location);
}

async function openObject(page, snapshot, object, location) {
  const selector = objectSelector(object.id);
  await controls(page).press(selector);
  const locations = otherObjectLocations(snapshot, object, location);
  const dialog = await checkDetail(page, "object", object.title, {
    Status: object.acceptance
      ? "Fully accepted"
      : object.review
        ? "Software checked"
        : "Unverified",
    Category: object.category,
    Section: object.section,
    Count: `${object.count} (${object.basis})`,
    Location: location,
  });
  const open = async (title) =>
    controls(page).press(detail + ' [role=tab]:text-is("' + title + '")');
  await open("Notes");
  const panel = dialog.locator("[role=tabpanel]");
  const noteText = await panel.textContent();
  for (const item of [
    object.id,
    object.review?.software,
    object.acceptance?.finding ?? object.review?.comparison,
    object.acceptance?.source,
    object.review?.evidence,
  ])
    if (item) assert.ok(noteText.includes(item), item);
  await open("Locations");
  assert.deepEqual(await panel.locator("li").allTextContents(), locations);
  await open("Actions");
  const interactions = dialog.locator("ul.status-interactions");
  const actions = await interactions.locator("li").allTextContents();
  assert.ok(actions.length && actions.every((item) => item.trim()), object.id);
  if (object.review) {
    const expected = {
      "Two-way radio handset": /call|radio/i,
      "Floor entry register": /register|book/i,
      "Floor entry and exit log": /exit|leave|out/i,
      "Floor security guard": /talk|speak|conversation/i,
      "Guard desk and wooden chair at the floor entrance": /chair/i,
      "Door access card reader": /pass|card/i,
    };
    if (expected[object.title])
      assert.match(actions.join(" "), expected[object.title], object.id);
  }
  assert.equal(
    await dialog.getByText("Shared definition", { exact: true }).count(),
    0,
  );
  return dialog;
}

async function checkCommons(page, snapshot, common, scope, floorCount = 0) {
  const { press } = controls(page);
  const commons = column(scope) + " " + commonsCard;
  const icon = column(scope) + " " + progress(commonsCard);
  await press(icon);
  await checkDetail(page, "commons", common.title, {
    Status: "Unverified",
    Objects: common.objects.length,
  });
  await press(closeDetail);
  await checkClosedDetail(page, icon);
  await press(commons);
  await checkDetail(page, "commons", common.title, {
    Objects: common.objects.length,
  });
  await press(closeDetail);
  await checkClosedDetail(page, commons);
  await checkObjectList(page, common);
  assert.equal(
    await page.locator(commons).getAttribute("aria-pressed"),
    "true",
  );
  if (scope === "campuses") {
    assert.equal(await page.locator("[data-campus-floor]").count(), floorCount);
    await screenshot(page, "commons");
    const object = common.objects.at(-1);
    await openObject(page, snapshot, object, commonsLocation);
    await press(closeDetail);
    await checkClosedDetail(page, objectSelector(object.id));
  } else {
    assert.equal(
      await page.locator(visitorCentre).getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(await page.locator("[data-campus-floor]").count(), floorCount);
  }
}

function reviewCounts(objects) {
  return {
    "Software checked": `${objects.filter(({ review }) => review).length} of ${objects.length} object groups`,
    "Fully accepted": `${objects.filter((item) => item.acceptance).length} of ${objects.length} object groups`,
  };
}

async function checkCampusBoard(page, snapshot) {
  const { press } = controls(page);
  const campusBoard = page.locator(campusRoot);
  const common = snapshot.inventory.commons[0];
  const inventory = new Map(
    snapshot.inventory.campuses.map((campus) => [campus.slug, campus]),
  );
  const routes = new Map(
    snapshot.milestones.flatMap(({ tasks }) =>
      tasks.map((task) => [task.id, task]),
    ),
  );
  const routeKeys = (campus) =>
    [...new Set(campus.floors.map((id) => FLOORS[id - 1].registerSlug))].map(
      (slug) => `campus-${slug}-route`,
    );
  const campusLane = (campus) => {
    const states = routeKeys(campus).map((id) => laneOf(routes.get(id).status));
    if (states.includes("running")) return "running";
    return states.every((lane) => lane === "completed") ? "completed" : "plan";
  };
  const offices = inventory.get("visitor-centre");
  assert.equal(offices.title, "Offices");
  assert.equal(offices.buildings, 3);
  assert.equal(
    offices.floors[0].objects.filter(({ review }) => review).length,
    6,
  );
  assert.ok(
    !inventory.has("buying-office") && !inventory.has("teaching-block"),
  );
  assert.ok(inventory.has("container-depot"));
  await press("#tab-campuses");
  assert.deepEqual(
    await campusBoard.locator(".column-heading h3").allTextContents(),
    ["Campuses", "Buildings · Floors", "Objects"],
  );
  assert.equal(
    await campusBoard.locator("[data-campus-lane], [data-state]").count(),
    0,
  );
  assert.equal(
    await campusBoard.getAttribute("data-selected-campus"),
    "visitor-centre",
  );
  assert.equal(await campusBoard.getAttribute("data-selected-floor"), "C23F1");
  assert.equal(
    await page.locator(column("campuses") + " .column-count").textContent(),
    String(PUBLIC_CAMPUSES.length),
  );
  assert.deepEqual(
    (
      await campusBoard
        .locator("[data-campus-select]")
        .evaluateAll((buttons) =>
          buttons.map((button) => [
            button.dataset.campusSelect,
            button.querySelector(".card-id").textContent,
            button.querySelector(".card-title").textContent,
            button.previousElementSibling
              .querySelector(".completion-icon")
              .getAttribute("aria-label"),
          ]),
        )
    ).sort(([a], [b]) => a.localeCompare(b)),
    PUBLIC_CAMPUSES.map((campus) => [
      campus.slug,
      `C${campus.id}`,
      campus.name,
      iconLabels.get(campusLane(campus)),
    ]).sort(([a], [b]) => a.localeCompare(b)),
  );
  await checkObjectList(page, offices.floors[0]);
  await screenshot(page, "campuses");
  const grouped = column("building-floors");
  for (const scope of [column("campuses"), grouped])
    assert.equal(
      await page
        .locator(scope + " .task-stack > :first-child " + commonsCard)
        .count(),
      1,
    );
  await checkCommons(page, snapshot, common, "campuses");

  const spinning = PUBLIC_CAMPUSES.find(({ slug }) => slug === "spinning");
  const lineFloor = spinning.floors.find(
    (id) => divisionOf(id).line && !FLOORS[id - 1].fitOut,
  );
  assert.ok(lineFloor, "a production line floor is sampled");
  const sampleFloors = new Set([
    ...offices.floors.map(({ code }) => code),
    "C2F1",
    "C8F21",
    FLOORS[lineFloor - 1].code,
  ]);
  const seen = new Set();
  for (const campus of PUBLIC_CAMPUSES) {
    const isVisitorCentre = campus.slug === "visitor-centre";
    const button = '[data-campus-select="' + campus.slug + '"]';
    if (isVisitorCentre && !touch) {
      await page.locator(button).focus();
      await page.keyboard.press("Enter");
    } else await press(button);
    await checkDetail(page, "campus", campus.name, { Campus: "C" + campus.id });
    await press(closeDetail);
    await checkClosedDetail(page, button);
    assert.equal(
      await page.locator(button).getAttribute("aria-pressed"),
      "true",
    );
    const first = inventory.get(campus.slug).floors[0];
    assert.equal(
      await campusBoard.getAttribute("data-selected-floor"),
      first.code,
    );
    await checkObjectList(page, first);
    await press(progress(button));
    const keys = routeKeys(campus);
    const routeLabel = keys.length === 1 ? "Route task" : "Route tasks";
    const campusDialog = await checkDetail(page, "campus", campus.name, {
      Campus: `C${campus.id}`,
      "Route status": iconLabels.get(campusLane(campus)),
      [routeLabel]: keys.map((id) => routes.get(id).reference).join(", "),
      Buildings: campus.buildings.length,
      Floors: campus.floors.length,
      ...reviewCounts(
        inventory.get(campus.slug).floors.flatMap((floor) => floor.objects),
      ),
    });
    await campusDialog.locator(".status-pages").waitFor({ state: "visible" });
    assert.ok(
      (await campusDialog.locator("[role=tab]").allTextContents()).includes(
        "Notes",
      ),
      campus.slug + " documentation tab",
    );
    if (isVisitorCentre) await screenshot(page, "campus-detail");
    await press(closeDetail);
    await checkClosedDetail(page, progress(button));
    assert.equal(
      await campusBoard.getAttribute("data-selected-campus"),
      campus.slug,
    );
    const campusEntry = inventory.get(campus.slug);
    const buildingNames = [
      ...new Set(campusEntry.floors.map(({ building }) => building)),
    ];
    const expectedLane = (code) => (code === "C23F1" ? "running" : "plan");
    const buildings = campusBoard.locator("[data-building-select]");
    assert.deepEqual(
      await buildings.evaluateAll((nodes) =>
        nodes.map((b) => b.dataset.buildingSelect),
      ),
      buildingNames,
    );
    const selectBuilding = async (name) => {
      const selector = `[data-building-select="${name}"]`;
      const items = campusEntry.floors.filter((f) => f.building === name);
      if (
        (await page.locator(selector).getAttribute("aria-expanded")) !== "true"
      ) {
        await press(selector);
        const dlg = await checkDetail(page, "building", name, {
          Floors: items.length,
        });
        assert.ok(
          (await dlg.getByRole("tab").allTextContents()).includes("Notes"),
        );
        await press(closeDetail);
        await checkClosedDetail(page, selector);
        assert.equal(
          await campusBoard.getAttribute("data-selected-floor"),
          items[0].code,
        );
      }
      assert.equal(
        await campusBoard
          .locator("[data-building-select][aria-expanded=true]")
          .count(),
        1,
      );
      const rows = await campusBoard
        .locator("[data-campus-floor]")
        .evaluateAll((nodes) =>
          nodes.map((b) => [
            b.dataset.campusFloor,
            b.querySelector(".card-title").textContent,
            b.parentElement.classList.contains("nested-floor-card"),
            b.previousElementSibling
              .querySelector(".completion-icon")
              .getAttribute("aria-label"),
          ]),
        );
      assert.deepEqual(
        rows,
        items.map((f) => [
          f.code,
          f.title,
          true,
          iconLabels.get(expectedLane(f.code)),
        ]),
      );
      assert.equal(
        await campusBoard.locator(grouped + " .column-count").textContent(),
        String(buildingNames.length + items.length),
      );
      return items;
    };
    if (isVisitorCentre)
      await checkCommons(page, snapshot, common, "building-floors");
    for (const name of buildingNames) {
      for (const entry of await selectBuilding(name)) {
        assert.ok(!seen.has(entry.code));
        seen.add(entry.code);
      }
    }
    for (const id of campus.floors) {
      const floor = FLOORS[id - 1];
      if (!sampleFloors.delete(floor.code)) continue;
      const building = divisionOf(id);
      const entry = campusEntry.floors.find(({ code }) => code === floor.code);
      const floorCard = `[data-campus-floor="${floor.code}"]`;
      await selectBuilding(entry.building);
      if (!touch) await page.locator(floorCard).press("Enter");
      else await press(floorCard);
      assert.equal(
        await page.locator(floorCard).getAttribute("aria-pressed"),
        "true",
      );
      await checkObjectList(page, entry);
      await checkDetail(page, "floor", floor.name, { Floor: floor.code });
      await press(closeDetail);
      await checkClosedDetail(page, floorCard);
      await press(progress(floorCard));
      const dialog = await checkDetail(page, "floor", floor.name, {
        Floor: floor.code,
        Building: `${building.code} · ${building.short}`,
        Setup: expectedSetup(floor, building),
        "Review status": iconLabels.get(expectedLane(floor.code)),
        "Route task": routes.get(`campus-${floor.registerSlug}-route`)
          .reference,
        Objects: entry.objects.length,
        ...reviewCounts(entry.objects),
      });
      await dialog.locator(".status-pages").waitFor({ state: "visible" });
      assert.ok(
        (await dialog.locator("[role=tab]").allTextContents()).includes(
          "Notes",
        ),
        floor.code + " documentation tab",
      );
      assert.equal(
        await dialog
          .locator("[data-campus-building]")
          .getAttribute("data-campus-building"),
        building.code,
      );
      if (isVisitorCentre) await screenshot(page, "floor-detail");
      await press(closeDetail);
      await checkClosedDetail(page, progress(floorCard));
      if (isVisitorCentre) {
        await screenshot(page, "floor-objects");

        const reviewed = entry.objects.filter(({ review }) => review);
        const visitorRoom = entry.code === "C23F1";
        for (const checked of visitorRoom ? entry.objects : reviewed) {
          const selector = objectSelector(checked.id);
          const icon = page.locator(selector + " .completion-icon");
          if (checked.review)
            assert.equal(
              await icon.textContent(),
              checked.acceptance ? "✓" : "</>",
            );
          assert.equal(await icon.getAttribute("role"), "img");
          const dialog = await openObject(
            page,
            snapshot,
            checked,
            floorLocation(campusEntry, entry),
          );
          if (visitorRoom) {
            const list = dialog.locator(".status-interactions");
            const text = await dialog.getByRole("tabpanel").innerText();
            assert.ok(
              await list.evaluate(
                (node) => node.scrollWidth <= node.clientWidth + 1,
              ),
              checked.id,
            );
            if (
              checked.title === "Vehicle movement register" ||
              checked.title === "Vehicle log book"
            ) {
              if (checked.category === "record") assert.match(text, /Atlas/i);
              else
                assert.match(
                  text,
                  checked.target === "plaque" ? /plaque/i : /information/i,
                );
            }
            if (checked.title === "Visitor guide")
              assert.match(text, /talk|conversation/i);
            if (checked.title === "Vehicle boom barrier")
              assert.match(text, /shuttle/i);
            if (checked.title === "Trip requisition")
              assert.match(text, /dispatch/i);
          }
          if (checked === reviewed[0]) await screenshot(page, "software-check");
          await press(closeDetail);
          await checkClosedDetail(page, selector);
        }

        const location = floorLocation(campusEntry, entry);
        const object =
          entry.objects.find(
            (object) => otherObjectLocations(snapshot, object, location).length,
          ) ?? entry.objects.at(-1);
        await openObject(page, snapshot, object, location);
        await press(closeDetail);
        await checkClosedDetail(page, objectSelector(object.id));
      }
    }
  }
  assert.equal(sampleFloors.size, 0, "all sampled setup types were opened");
  assert.equal(
    seen.size,
    PUBLIC_CAMPUSES.reduce((sum, campus) => sum + campus.floors.length, 0),
  );
  return seen.size;
}

async function checkLayout(page, latestCheck) {
  const { press } = controls(page);
  const tabs = ["overview", "tasks", "campuses"];
  assert.equal(await page.getByRole("tablist").count(), 1);
  assert.deepEqual(
    (await page.getByRole("tab").allTextContents()).map((label) =>
      label.trim(),
    ),
    ["Status", "Tasks", "Campuses"],
  );
  await press("#tab-overview");
  await page.locator("#tab-overview").focus();
  for (const [key, selected] of [
    ["ArrowRight", "tasks"],
    ["ArrowRight", "campuses"],
    ["End", "campuses"],
    ["ArrowRight", "overview"],
    ["ArrowLeft", "campuses"],
    ["Home", "overview"],
  ]) {
    await page.keyboard.press(key);
    assert.deepEqual(
      await page
        .locator('[role="tab"]')
        .evaluateAll((nodes) =>
          nodes.map((tab) => [
            tab.dataset.view,
            tab.getAttribute("aria-selected"),
            tab.tabIndex,
            tab === document.activeElement,
          ]),
        ),
      tabs.map((view) => [
        view,
        String(view === selected),
        view === selected ? 0 : -1,
        view === selected,
      ]),
    );
    const panel = page.locator("#view-" + selected);
    assert.ok(await panel.isVisible());
    assert.equal(
      await panel.getAttribute("aria-labelledby"),
      "tab-" + selected,
    );
  }
  await press("#tab-tasks");
  await page.locator("#tab-tasks").focus();
  await page.keyboard.press("Tab");
  assert.ok(await focused(page.locator("#filter-toggle")));
  await page.keyboard.press("Enter");
  assert.equal(
    await page
      .locator("#task-search")
      .evaluate((node) => node === document.activeElement),
    true,
  );

  await page.keyboard.press("Escape");
  assert.ok(await focused(page.locator("#filter-toggle")));
  const latest = page.locator(latestProgress);
  assert.equal(
    await page
      .locator(".bar-actions > #filter-toggle + " + latestProgress)
      .count(),
    1,
  );
  assert.equal(await latest.getAttribute("aria-haspopup"), "dialog");
  await page.keyboard.press("Tab");
  assert.ok(await focused(latest));
  await page.keyboard.press("Enter");
  await checkProgressDetail(page, latestCheck);
  await page.keyboard.press("Escape");
  await checkClosedDetail(page, latestProgress);
  // Move focus before the browser delivers the queued close event.
  await latest.press("Enter");
  await page.locator(detail).evaluate(async (dialog) => {
    const closed = new Promise((resolve) =>
      dialog.addEventListener("close", resolve, { once: true }),
    );
    dialog.querySelector("[data-detail-close]").click();
    document.querySelector("#tab-tasks").focus();
    await closed;
  });
  assert.ok(await focused(page.locator("#tab-tasks")), "keep the next focus");
  const assertTargets = async (selector) => {
    const targets = await page.locator(selector).evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height } = node.getBoundingClientRect();
        return { label: node.id || node.textContent.trim(), width, height };
      }),
    );
    for (const { label, width, height } of targets)
      assert.ok(
        width >= 44 && height >= 44,
        label + " has a 44 × 44 CSS px target",
      );
  };
  const assertHeights = async (selector, expected, label) => {
    const heights = await page
      .locator(selector)
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().height),
      );
    for (const height of heights)
      assert.ok(
        Math.abs(height - expected) < 0.5,
        `${label} is ${expected}px high, got ${height}`,
      );
  };
  const assertIcons = async (selector) => {
    const issues = await page.locator(selector).evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const icons = (
          node.previousElementSibling?.matches("[data-progress]")
            ? node.previousElementSibling
            : node
        ).querySelectorAll(".completion-icon");
        const generated = getComputedStyle(node, "::before").content;
        const icon = icons[0]?.getBoundingClientRect();
        const title = node.querySelector(".card-title").getBoundingClientRect();
        return icons.length === 1 &&
          ["none", "normal"].includes(generated) &&
          icon.width > 0 &&
          icon.right < title.left &&
          icon.bottom > title.top &&
          icon.top < title.bottom
          ? []
          : [node.textContent];
      }),
    );
    assert.deepEqual(issues, [], "one completion icon aligns with each card");
  };
  for (const width of [320, 760, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const tab of tabs) {
      await press("#tab-" + tab);
      await checkReleaseFooter(page);
      await waitForLatestProgress(page, latestCheck);
      const target =
        tab === "campuses"
          ? "#campus-object-search, #campus-filter-toggle"
          : latestProgress;
      await assertTargets(target);
      assert.ok(
        await page.locator(target).evaluateAll((nodes) =>
          nodes.every((node) => {
            const { left, right, top, bottom } = node.getBoundingClientRect();
            const bar = node.closest(".board-bar").getBoundingClientRect();
            return (
              left >= bar.left &&
              right <= bar.right &&
              top >= bar.top &&
              bottom <= bar.bottom
            );
          }),
        ),
        `header tools fit the ${tab} bar at ${width}px`,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${tab} fits at ${width}px`,
      );
      if (tab !== "campuses" && (width === 320 || width === 1440)) {
        await press(latestProgress);
        await checkProgressDetail(page, latestCheck);
        const beforeScroll = await page.evaluate(() => window.scrollY);
        await page.mouse.move(1, 1);
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(200);
        assert.equal(
          await page.evaluate(() => window.scrollY),
          beforeScroll,
          `background stays fixed at ${width}px`,
        );
        if (width === 320) {
          const original = page.viewportSize();
          await page.setViewportSize({ width, height: 240 });
          const modal = page.locator(detail);
          const box = await modal.boundingBox();
          assert.ok(box);
          assert.ok(
            await modal.evaluate(
              (node) => node.scrollHeight > node.clientHeight,
            ),
            "short dialog overflows",
          );
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.wheel(0, 500);
          await page.waitForFunction(
            (selector) => document.querySelector(selector)?.scrollTop > 0,
            detail,
          );
          await page.setViewportSize(original);
        }

        await page.keyboard.press("Escape");
        await checkClosedDetail(page, latestProgress);
        await page.evaluate(() => window.scrollTo(0, 0));
        assert.notEqual(
          await page.evaluate(
            () => getComputedStyle(document.documentElement).overflowY,
          ),
          "hidden",
          `background unlocks at ${width}px`,
        );
        if (
          await page.evaluate(
            () =>
              document.documentElement.scrollHeight >
              document.documentElement.clientHeight,
          )
        ) {
          await page.mouse.move(1, 1);
          await page.mouse.wheel(0, 500);
          await page.waitForFunction(() => window.scrollY > 0);
        }
      }
      if (tab === "tasks") {
        await assertTargets("[role=tab], #filter-toggle");
        const invalid = await page.locator(cards).evaluateAll((nodes) =>
          nodes
            .filter((node) => {
              const title = node.querySelector(".card-title");
              const box = title.getBoundingClientRect();
              const mouse = matchMedia(
                "(hover:hover) and (pointer:fine)",
              ).matches;
              const height = node.getBoundingClientRect().height;
              return (
                node.querySelector(".completion-icon") ||
                box.width < 45 ||
                height !== (mouse ? 28 : 44) ||
                box.height >
                  parseFloat(getComputedStyle(title).lineHeight) + 1 ||
                [...node.children].some((child) => {
                  const rect = child.getBoundingClientRect();
                  return rect.bottom <= box.top || rect.top >= box.bottom;
                })
              );
            })
            .map((node) => node.dataset.taskId),
        );
        assert.deepEqual(
          invalid,
          [],
          "task cards have one line, an ID and title, and no icon",
        );
        await press("#filter-toggle");
        await assertTargets("#task-search, #task-type, #task-filter");
        assert.ok(
          await page.locator("#task-filters").evaluate((node) => {
            const { left, right } = node.getBoundingClientRect();
            return left >= 0 && right <= innerWidth;
          }),
        );
        await press("#filter-toggle");
      }
      if (tab === "campuses") {
        assert.equal(await page.locator("#filter-toggle").isVisible(), false);
        assert.equal(
          await page.locator(".commons-strip, .campus-board-heading").count(),
          0,
        );
        const mouse = await page.evaluate(
          () => matchMedia("(hover:hover) and (pointer:fine)").matches,
        );
        await assertHeights(
          objectCards,
          mouse ? 28 : 44,
          "inventory object rows",
        );
        await assertHeights(
          campusRoot + " .campus-row",
          mouse ? 28 : 46,
          "campus inventory rows",
        );
        const rows =
          "[data-campus-select], [data-building-select], [data-campus-floor], " +
          commonsCard +
          ", " +
          objectCards;
        if (!mouse) await assertTargets(rows + ", [data-progress]");
        await assertIcons(rows);
        const boxes = await page
          .locator("[data-campus-column]")
          .evaluateAll((nodes) =>
            nodes.map((n) => {
              const { x, y, width, height } = n.getBoundingClientRect();
              return { x, y, width, height };
            }),
          );
        assert.equal(boxes.length, 3);
        for (const [i, box] of boxes.entries()) {
          assert.ok(box.width > 0 && box.height > 0 && box.height <= 900);
          if (i)
            assert.ok(
              width <= 760
                ? box.y >= boxes[i - 1].y + boxes[i - 1].height - 1
                : box.x >= boxes[i - 1].x + boxes[i - 1].width - 1,
            );
        }
        await screenshot(page, "inventory-" + width);
        await press(progress(visitorCentre));
        await assertTargets(closeDetail);
        assert.ok(
          await page.locator(detail).evaluate((dialog) => {
            const { left, right, top, bottom } = dialog.getBoundingClientRect();
            return (
              left >= 0 &&
              top >= 0 &&
              right <= innerWidth &&
              bottom <= innerHeight
            );
          }),
          `campus dialog fits at ${width}px`,
        );
        await press(closeDetail);
        await checkClosedDetail(page, progress(visitorCentre));
      }
      assert.equal(await page.locator('[role="tabpanel"]:visible').count(), 1);
      assert.equal(await page.locator("#refresh-status").count(), 0);
      if (tab === "overview") {
        assert.equal(await page.locator("#filter-toggle").isVisible(), false);
        const mouse = await page.evaluate(
          () => matchMedia("(hover:hover) and (pointer:fine)").matches,
        );
        if (!mouse) await assertTargets("#overview-root button, [role=tab]");
        await screenshot(page, "overview-" + width);
      }
      if (tab === "tasks") {
        const first = await page.locator(cards).first().boundingBox();
        assert.ok(first.y <= 90, `First task at ${first.y} on ${width}px`);
      }
    }
    await press("#tab-tasks");
    const gridColumns = await page
      .locator(board)
      .evaluate(
        (node) => getComputedStyle(node).gridTemplateColumns.split(" ").length,
      );
    assert.equal(gridColumns, width <= 760 ? 1 : 3);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (width < 1440) await screenshot(page, String(width));
    if (width === 1440) await screenshot(page, "desktop");
  }
}

async function checkRecovery(page, snapshot) {
  const { press, state, ids } = controls(page);
  const revision = page.locator("#source-revision");
  const tick = () => page.clock.fastForward(60_000);
  const notice = page.locator("#status-notice");
  const latest = page.locator(latestProgress);
  const newestCheck = snapshot.checks[0];
  const inventoryUpdate = structuredClone(snapshot);
  inventoryUpdate.inventoryRevision = sha256(
    snapshot.inventoryRevision + " group update",
  ).slice(0, 16);
  const updatedCampus = inventoryUpdate.inventory.campuses.find(
    ({ slug }) => slug === "visitor-centre",
  );
  const updatedFloor = updatedCampus.floors[0];
  const location = floorLocation(updatedCampus, updatedFloor);
  const updatedObject = updatedFloor.objects.at(-1);
  const originalObject = { ...updatedObject };
  updatedObject.title += " (updated)";
  const alternative = structuredClone(inventoryUpdate);
  alternative.revision = sha256(snapshot.revision + " reconnect").slice(0, 16);
  alternative.milestones[0].tasks[0].title = "Status audit source update";
  const alternativeRoute = alternative.milestones
    .flatMap(({ tasks }) => tasks)
    .find(({ id }) => id === "campus-visitor-centre-route");
  const originalLane = laneOf(alternativeRoute.status);
  alternativeRoute.status = originalLane === "plan" ? "in-progress" : "queued";
  const milestone = snapshot.milestones[0];
  const task = milestone.tasks[0];
  const partial = {
    ...snapshot,
    sourceState: "incomplete",
    milestones: [{ ...milestone, tasks: [task] }],
    checks: [],
  };
  let response = 503;
  let requests = 0;
  let release;
  let started;
  await page.route(api, async (route) => {
    requests++;
    if (response === "pending") {
      await new Promise((resolvePending) => {
        release = resolvePending;
        started();
      });
      await route.abort().catch(() => {});
    } else if (typeof response === "number") {
      await route.fulfill({ status: response });
    } else {
      await route.fulfill({ json: response });
    }
  });

  await page.clock.install();
  await page.setViewportSize({ width: 640, height: 640 });
  await page.reload();
  await state("error");
  assert.deepEqual(await ids(), []);
  assert.match(await notice.innerText(), /refresh/i);
  assert.equal(await latest.isVisible(), false);
  await press("#tab-campuses");
  response = partial;
  await tick();
  await state("incomplete");
  assert.deepEqual(await ids(), [task.id]);
  assert.equal(await latest.isVisible(), false);
  response = snapshot;
  await tick();
  await state("current");
  await waitForLatestProgress(page, newestCheck);
  const original = await ids();
  await press(visitorCentre);
  await press(closeDetail);
  const selected = page.locator(campusRoot);
  assert.equal(
    await selected.getAttribute("data-selected-campus"),
    "visitor-centre",
  );
  await press(`[data-building-select="${updatedFloor.building}"]`);
  await press(closeDetail);
  await press(`[data-campus-floor="${updatedFloor.code}"]`);
  await press(closeDetail);
  await openObject(page, snapshot, originalObject, location);
  const objectScroll = () =>
    page.locator(column("objects")).evaluate((node) => node.scrollTop);
  const scrollY = await objectScroll();
  assert.ok(scrollY > 0, "the inventory has been scrolled");
  response = inventoryUpdate;
  await tick();
  const updatedCard = page.locator(objectSelector(updatedObject.id));
  await updatedCard.filter({ hasText: updatedObject.title }).waitFor();
  assert.equal(await revision.textContent(), snapshot.revision);
  assert.equal(
    await page.locator(detail + " h2").textContent(),
    originalObject.title,
  );
  assert.equal(await objectScroll(), scrollY);
  await press(closeDetail);
  await checkClosedDetail(page, objectSelector(updatedObject.id));
  await openObject(page, inventoryUpdate, updatedObject, location);
  await press(closeDetail);

  const boardTop = (await selected.boundingBox()).y;
  response = partial;
  await tick();
  await state("stale");
  assert.match(await notice.innerText(), /last complete update/i);
  assert.equal(
    await notice.evaluate((n) => getComputedStyle(n).position),
    "fixed",
  );
  assert.equal((await selected.boundingBox()).y, boardTop);
  await screenshot(page, "stale-toast");
  await page.clock.fastForward(6100);
  assert.ok(await notice.evaluate((n) => n.classList.contains("sr-only")));
  await tick();
  await state("stale");
  assert.ok(await notice.evaluate((n) => n.classList.contains("sr-only")));
  assert.equal(await revision.textContent(), snapshot.revision);
  assert.deepEqual(await ids(), original);
  await waitForLatestProgress(page, newestCheck);
  assert.equal(
    await selected.getAttribute("data-selected-campus"),
    "visitor-centre",
  );
  response = 503;
  await tick();
  await notice
    .filter({ hasText: /could not be refreshed/i })
    .waitFor({ timeout: 8_000 });
  assert.deepEqual(await ids(), original);
  assert.equal(await revision.textContent(), snapshot.revision);
  await waitForLatestProgress(page, newestCheck);

  await page.context().setOffline(true);
  await notice.filter({ hasText: /offline/i }).waitFor({ timeout: 8_000 });
  assert.deepEqual(await ids(), original);
  await waitForLatestProgress(page, newestCheck);
  await screenshot(page, "offline");
  response = alternative;
  await page.context().setOffline(false);
  await state("current");
  assert.equal(await notice.textContent(), "");
  assert.equal(await revision.textContent(), alternative.revision);
  assert.equal(
    await selected.getAttribute("data-selected-campus"),
    "visitor-centre",
  );
  assert.equal(
    await selected.getAttribute("data-selected-floor"),
    updatedFloor.code,
  );
  assert.ok(await focused(updatedCard));
  assert.equal(
    await selected.locator("[data-campus-floor]").count(),
    inventoryUpdate.inventory.campuses
      .find(({ slug }) => slug === "visitor-centre")
      .floors.filter((f) => f.building === updatedFloor.building).length,
  );
  assert.equal(
    await progressLabel(page, visitorCentre),
    iconLabels.get(laneOf(alternativeRoute.status)),
  );
  assert.equal(
    await page
      .locator(cards)
      .filter({ hasText: "Status audit source update" })
      .count(),
    1,
  );

  response = "pending";
  const nextRequest = new Promise((resolveStarted) => {
    started = resolveStarted;
  });
  await tick();
  await Promise.race([
    nextRequest,
    page.locator("[data-unreachable]").waitFor({ timeout: 8_000 }),
  ]);
  const inFlight = requests;
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await page.clock.fastForward(10_001);
  await state("stale");
  release?.();
  assert.equal(
    requests,
    inFlight,
    "a pending refresh suppresses duplicate requests",
  );
  assert.equal(await revision.textContent(), alternative.revision);

  response = snapshot;
  await page.clock.fastForward(60_000);
  await state("current");
  assert.equal(await revision.textContent(), snapshot.revision);
  assert.equal(requests, inFlight + 1);
  assert.equal(
    await progressLabel(page, visitorCentre),
    iconLabels.get(originalLane),
  );

  await page.setViewportSize({ width: 320, height: 640 });
  await press("#tab-tasks");
  await press(latestProgress);
  await checkProgressDetail(page, newestCheck);
  const updatedCheck = {
    ...newestCheck,
    check:
      "Desktop and touch verified the linked campus inventory and narrow project task layout after one automatic refresh",
    date: "1 December 2026",
    result:
      "The single check record changed. The project tasks and campus inventory were served with their previous contents.",
  };
  response = {
    ...snapshot,
    revision: sha256(snapshot.revision + " check update").slice(0, 16),
    checks: [updatedCheck, ...snapshot.checks],
  };
  await tick();
  await page.waitForFunction(
    (value) => document.getElementById("source-revision").textContent === value,
    response.revision,
  );
  await checkProgressDetail(page, updatedCheck);
  const records = page.locator(detail + " .project-records");
  const type = records.locator("select"),
    input = records.locator("input");
  for (const [option, size] of [
    ["Results", response.checks.length],
    ["Milestones", response.milestones.length],
    ["Queue", response.handover.queue.length],
    [
      "Plan",
      response.planOutline.reduce(
        (n, s) => n + Math.max(1, s.entries.length),
        0,
      ),
    ],
    ["Audits", response.testCatalog.length],
  ]) {
    await type.selectOption(option);
    assert.equal(await records.locator("li").count(), size, option);
    assert.ok(
      await records.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await press(detail + " .project-records input");
  await input.fill("updated catalog");
  assert.equal(await records.locator("output").innerText(), "No matches");
  response = {
    ...response,
    revision: sha256(response.revision + " catalog").slice(0, 16),
    testCatalog: [
      ...response.testCatalog,
      { name: "Updated catalog", command: "Test command", covers: "Live test" },
    ],
  };
  await tick();
  await records
    .getByText("Live test", { exact: true })
    .waitFor({ state: "visible" });
  assert.ok(await focused(input));
  assert.equal(await input.inputValue(), "updated catalog");
  assert.equal(await records.locator("li").count(), 1);
  await input.fill("TEACHING-DOORS");
  assert.equal(await records.locator("li").count(), 2);
  await screenshot(page, "records-320");
  await press(closeDetail);
  await checkClosedDetail(page, latestProgress);
  await waitForLatestProgress(page, updatedCheck);
  assert.deepEqual(await ids(), original);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "the updated headline fits the 320px layout",
  );
  await screenshot(page, "latest-progress-320");
  await press(latestProgress);
  await checkProgressDetail(page, updatedCheck);
  await press(closeDetail);
  await checkClosedDetail(page, latestProgress);
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const snapshotResponse = page.waitForResponse(api, { timeout: 15_000 });
    const pageResponse = await page.goto(origin + "/status");
    assert.equal(pageResponse.status(), 200);
    const response = await snapshotResponse;
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"], /no-store/);
    const snapshot = await response.json();
    assert.equal(snapshot.sourceState, "current", snapshot.errors.join("\n"));
    assert.match(snapshot.revision, /^[a-f0-9]{16}$/);
    await controls(page).state("current");
    assert.equal(
      await page.locator("#source-revision").textContent(),
      snapshot.revision,
    );
    const coverage = await checkSources(snapshot);
    report.revision = snapshot.revision;
    // Compare layout against the verified revision even during a long floor sweep.
    // checkRecovery replaces this route with changing records and failures.
    const body = JSON.stringify(snapshot);
    await page.route(api, (route) =>
      route.fulfill({ contentType: "application/json", body }),
    );
    await checkOverview(page, snapshot);
    await checkTasks(page, snapshot);
    mark(
      `The ${coverage.project} project references, sequence, search results and three lane counts matched the roadmap. The feed matched ${coverage.current} current and ${coverage.archived} archived owner requests.`,
    );
    const floors = await checkCampusBoard(page, snapshot);
    report.coverage = { ...coverage, campuses: PUBLIC_CAMPUSES.length, floors };
    mark(
      `All ${PUBLIC_CAMPUSES.length} campuses populated the linked inventory columns for ${floors} floors. Every visitor-centre object dialog and samples from other floors and Commons showed interactions and restored focus on return.`,
    );
    await checkLayout(page, snapshot.checks[0]);
    mark(
      "Keyboard navigation, completion icon alignment, compact desktop rows and 44 × 44 touch targets passed at 320, 760, 768 and 1440 CSS pixels. Latest progress opened the full check on both tabs.",
    );
    await checkRecovery(page, snapshot);
    mark(
      "First-load failure, partial data, offline reconnect, HTTP 503 and timeout recovered. Refresh preserved the last complete progress through errors and updated the headline on a check-only revision. All five record types were available. Search and focus survived a catalog change with the same headline. Inventory selection, scroll and dialog return focus survived refresh.",
    );
  },
  { touch },
);
