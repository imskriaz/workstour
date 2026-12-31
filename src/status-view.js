import { lanes, laneByStatus } from "./status-lanes.js";
import { projectRecords } from "./status-records.js";
import { setFilterBadge } from "./status-filters.js";
import { makeCollapsibleHeading } from "./status-columns.js";
import {
  element,
  openStatusDetail,
  renderDescription,
} from "./status-detail.js";

const byId = (id) => document.getElementById(id);
const notice = byId("status-notice");
const sourceState = byId("source-state");
const board = byId("task-board");
const search = byId("task-search");
const filterToggle = byId("filter-toggle");
const latestProgress = byId("latest-progress");
const latestProgressTitle = byId("latest-progress-title");
const latestProgressResult = byId("latest-progress-result");
const filter = byId("task-filter");
const workType = byId("task-type");
const campusBoard = byId("campus-board-root");

let noticeTimer;
let snapshot;
let latestCheck;
let milestoneTitles = new Map();

export const getSnapshot = () => snapshot;

const empty = (message) => element("p", "empty-state", message);
const isText = (value) => typeof value === "string";
const taskLabel = (task) =>
  task.reference ??
  task.label ??
  (task.kind === "plan" ? (task.milestone ?? "Plan") : "#" + task.request);
function plain(value) {
  return String(value ?? "")
    .replace(/!?\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
    .replace(/^\s*([-*]|\d+\.)\s+/, "")
    .replace(/^>\s?/, "")
    .replace(/(\*\*|__|~~)(.+?)\1/g, "$2")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\x60([^\x60]+)\x60/g, "$1");
}

function sourceLabel(source) {
  if (isText(source)) return source;
  if (source && isText(source.path))
    return (
      source.path + (Number.isInteger(source.line) ? ":" + source.line : "")
    );
  return "";
}

function setState(state, label, message = "") {
  sourceState.dataset.state = state;
  sourceState.textContent = label;
  // Repeated polls must not restart a warning or announce it again.
  if (notice.textContent === message) return;
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.toggle("sr-only", !message);
  if (message)
    noticeTimer = setTimeout(() => notice.classList.add("sr-only"), 6000);
}

export function displayUnavailable(message) {
  if (snapshot) {
    setState("stale", "Showing last update", message);
    return;
  }
  setState("error", "Status unavailable", message);
  for (const panel of [board, campusBoard])
    panel.replaceChildren(
      empty("Waiting for a connection to the status feed."),
    );
}

function taskCard(task) {
  const card = element("button", "task-card compact-card");
  card.type = "button";
  card.setAttribute("aria-haspopup", "dialog");
  card.dataset.taskId = task.id;
  card.dataset.taskKind = task.kind ?? "request";
  const lane = laneByStatus.get(task.status);
  if (lane) card.dataset.lane = lane;
  const title = plain(task.title);
  card.title = title;
  const dot = element("span", "task-dot");
  dot.setAttribute("aria-hidden", "true");
  const mText = String(task.milestoneId ?? "").trim();
  const isoDate = /^\d{4}-\d{2}-\d{2}/.test(String(task.date ?? ""))
    ? String(task.date).slice(5, 10)
    : "";
  const shortMeta = /^M\d+/i.test(mText) ? mText.toUpperCase() : isoDate;
  card.append(
    dot,
    element("span", "card-id", taskLabel(task)),
    element("span", "card-title", title),
  );
  if (shortMeta) card.append(element("span", "card-date", shortMeta));
  if (task.reference) card.dataset.taskReference = task.reference;
  card.addEventListener("click", () => {
    const description = plain(
      task.detail ?? task.description ?? task.statusText,
    );
    openStatusDetail({
      kind: "task",
      title,
      rows: [
        ["Reference", taskLabel(task)],
        ["Status", lanes.get(lane)],
        [
          "Milestone",
          plain(milestoneTitles.get(task.milestoneId) ?? task.milestone),
        ],
        ["Date", task.date],
        ["Source", sourceLabel(task.source)],
      ],
      description: description === title ? undefined : description,
      returnTo: () =>
        findTaskCard(task.id, card.dataset.taskKind) ?? filterToggle,
    });
  });
  return card;
}

function findTaskCard(id, kind) {
  return [...board.querySelectorAll("[data-task-id]")].find(
    (card) => card.dataset.taskId === id && card.dataset.taskKind === kind,
  );
}

export function renderTasks() {
  if (!snapshot) return;
  const type = workType.value;
  const headings = {
    plan: "Project tasks",
    current: "Current owner requests",
    archive: "Archived owner requests",
    requests: "All owner requests",
    all: "All work",
  };
  const includesTask = {
    requests: ({ kind }) => kind === "request" || kind === "archive",
    current: ({ kind }) => kind === "request",
    archive: ({ kind }) => kind === "archive",
    plan: ({ kind, milestoneId }) =>
      kind !== "archive" && milestoneTitles.has(milestoneId),
    all: () => true,
  };
  const taskHeading = byId("task-heading");
  const heading = headings[type];
  const tasksBySelectedType = snapshot.tasks.filter(
    (task) => includesTask[type](task) && laneByStatus.has(task.status),
  );
  if (taskHeading.textContent !== heading) taskHeading.textContent = heading;
  const query = search.value.trim().toLowerCase();
  const selected = filter.value;
  const activeFilters = Number(type !== "all") + Number(selected !== "all");
  setFilterBadge("filter-toggle", activeFilters);
  const focused = document.activeElement;
  const focusedTask = board.contains(focused)
    ? focused.dataset.taskId
    : undefined;
  const focusedLane = board.contains(focused)
    ? focused.closest("[data-state]")?.dataset.state
    : undefined;
  const groups = new Map([...lanes.keys()].map((key) => [key, []]));
  let matches = 0;
  for (const task of tasksBySelectedType) {
    const key = laneByStatus.get(task.status);
    if (selected !== "all" && selected !== key) continue;
    const title = milestoneTitles.get(task.milestoneId) ?? task.milestone;
    const keywords = [
      taskLabel(task),
      task.kind === "plan" ? task.id : "",
      task.title,
      task.detail,
      task.description,
      task.statusText,
      title,
    ]
      .join(" ")
      .toLowerCase();
    if (!keywords.includes(query)) continue;
    groups.get(key).push(task);
    matches += 1;
  }
  const count = byId("task-count");
  const countText = matches + " of " + tasksBySelectedType.length + " tasks";
  if (count.textContent !== countText) count.textContent = countText;
  board.classList.toggle("is-filtered", selected !== "all");
  if (!matches) {
    board.replaceChildren(
      empty(
        tasksBySelectedType.length
          ? "No tasks match your filters."
          : "No tasks are available for this work type.",
      ),
    );
    if (focusedLane) filterToggle.focus({ preventScroll: true });
    return;
  }

  const columns = document.createDocumentFragment();
  const scrollPositions = new Map(
    [...board.children].map((column) => [
      column.dataset.state,
      column.scrollTop,
    ]),
  );
  let replacement;
  for (const [key, label] of lanes) {
    if (selected !== "all" && selected !== key) continue;
    const tasks = groups.get(key);
    const column = element("section", "kanban-column");
    column.dataset.state = key;
    column.tabIndex = 0;
    if (focusedLane === key) replacement = column;
    const doneInLane = key === "completed" ? tasks.length : 0;
    const heading = makeCollapsibleHeading(
      column,
      `task:${key}`,
      label,
      `${doneInLane}/${tasks.length}`,
      "status-lane-" + key,
      `${doneInLane} completed of ${tasks.length} tasks in ${label}`,
    );
    const stack = element("div", "task-stack");
    if (!tasks.length) stack.append(element("p", "column-empty", "No tasks"));
    for (const task of tasks) stack.append(taskCard(task));
    column.append(heading, stack);
    columns.append(column);
  }
  board.replaceChildren(columns);
  for (const column of board.children)
    column.scrollTop = scrollPositions.get(column.dataset.state) ?? 0;
  const taskReplacement = focusedTask
    ? findTaskCard(focusedTask, focused.dataset.taskKind)
    : undefined;
  if (focusedLane)
    (taskReplacement ?? replacement ?? filterToggle).focus({
      preventScroll: true,
    });
}

const changed = (before, after) =>
  JSON.stringify(before) !== JSON.stringify(after);

function progressFocusTarget() {
  return latestProgress.hidden
    ? document.querySelector('[role="tab"][aria-selected="true"]')
    : latestProgress;
}

let records;
export function openCheckDetail(
  check,
  returnTo = progressFocusTarget,
  initialSource = "Results",
) {
  if (!check || !snapshot) return;
  const body = openStatusDetail({
    kind: "progress",
    title: check.check,
    rows: [["Date", check.date]],
    description: check.result,
    returnTo,
  });
  records = projectRecords(snapshot, initialSource, {
    currentTitle: check.check,
  });
  body.append(records.section);
}

export function openRecordsDialog(
  initialSource = "Results",
  returnTo = progressFocusTarget,
) {
  if (!snapshot) return;
  const fallback = latestCheck ?? {
    check: "Project records",
    date: snapshot.latestSourceAt?.slice(0, 10) ?? "",
    result: `Source revision ${snapshot.revision ?? "unavailable"}.`,
  };
  openCheckDetail(fallback, returnTo, initialSource);
}

function openLatestProgress() {
  if (!latestCheck) return;
  openCheckDetail(latestCheck, progressFocusTarget, "Results");
}

latestProgress.addEventListener("click", openLatestProgress);

function renderLatestProgress(check, previous) {
  const changedCheck = changed(check, latestCheck);
  latestCheck = check;
  const focused = document.activeElement === latestProgress;
  if (changedCheck) {
    latestProgress.hidden = !check;
    latestProgress.title = check ? `${check.check} · ${check.result}` : "";
    latestProgressTitle.textContent = check?.check ?? "";
    latestProgressResult.textContent = check?.result
      ? " \u00b7 " + check.result
      : "";
  }
  const dialog = byId("status-detail");
  if (dialog?.open && dialog.dataset.detailKind === "progress") {
    if (!check) {
      dialog.close();
      return;
    }
    if (changedCheck) {
      byId("status-detail-title").textContent = check.check;
      dialog.querySelector("dd").textContent = check.date ?? "";
      const desc = dialog.querySelector(".status-detail-description");
      if (desc) renderDescription(desc, check.result);
    }
    if (changedCheck || previous?.revision !== snapshot.revision)
      records.update(snapshot, check.check);
  } else if (!check && focused)
    progressFocusTarget()?.focus({ preventScroll: true });
}

export function renderSnapshot(next) {
  const previous = snapshot;
  snapshot = next;
  const tasksChanged = changed(previous?.tasks, next.tasks);
  const milestonesChanged = changed(previous?.milestones, next.milestones);

  if (milestonesChanged) {
    milestoneTitles = new Map(
      next.milestones.map(({ id, title }) => [id, title]),
    );
  }
  if (tasksChanged || milestonesChanged) renderTasks();
  if (next.sourceState === "current")
    renderLatestProgress(next.checks[0], previous);

  byId("source-revision").textContent = next.revision ?? "Unavailable";
  if (next.sourceState === "incomplete")
    setState(
      "incomplete",
      "Source incomplete",
      "Some project records are unavailable. Available records are shown.",
    );
  else setState("current", "Source current");
}
