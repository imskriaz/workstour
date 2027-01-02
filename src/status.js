import { refreshCampusObjects, renderCampusBoards } from "./status-campus.js";
import {
  applyOverviewFilter,
  bindFilterPillGroups,
  showCampusFilters,
  syncPillsForSelect,
  watchCampusFilters,
} from "./status-filters.js";
import { renderOverview } from "./status-overview.js";
import { isSnapshot } from "./status-schema.js";
import {
  displayUnavailable,
  getSnapshot,
  openCheckDetail,
  openRecordsDialog,
  renderSnapshot,
  renderTasks,
} from "./status-view.js";
import { loadTeachingBoard, refreshTeachingBoard } from "./status-teaching.js";
import { loadProcessBoard } from "./status-processes.js";
import { mountSharedFooterLinks } from "./site-nav.js";
import { syncFooterYear } from "./site-footer.js";
import { openPage } from "./brand-mark.js";
import { watchRelease } from "./live-page.js";
import { offerInstall } from "./install-app.js";

// Keep the board current while a task is being checked or handed over. The
// endpoints are read-only and send no-store, so a short poll gives visitors a
// near-real-time view without requiring a long-lived connection.
const REFRESH_INTERVAL = 5_000;
const REQUEST_TIMEOUT = 10_000;
const byId = (id) => document.getElementById(id);
const search = byId("task-search");
const filter = byId("task-filter");
const workType = byId("task-type");
const filterClear = byId("filter-clear");
const globalSearch = byId("status-global-search");
const globalSearchClear = byId("status-search-clear");
const globalSearchLabel = byId("global-search-label");
const tabs = [...document.querySelectorAll("[role=tab]")];
mountSharedFooterLinks(document.querySelector("footer.park-version"));
syncFooterYear();
offerInstall();
watchRelease("/status");

const queries = {
  overview: "",
  tasks: "",
  campuses: "",
  processes: "",
  teaching: "",
};
const overviewState = { section: "all", lane: "all" };
const searchMeta = {
  overview: ["Search status", "Search milestones, queue, checks or features"],
  tasks: ["Search tasks", "Search tasks by ID, order or keyword"],
  campuses: ["Search objects", "Search floor objects by code or name"],
  processes: ["Search processes", "Search process codes, flows or campuses"],
  teaching: [
    "Search teaching",
    "Search curriculum, lessons, formulas or linked objects",
  ],
};

let activeView = "overview";
let activeRequest;
let health;
let healthState = "loading";
let connectionState = "loading";

function syncOverviewPills() {
  for (const [sel, val] of [
    ["[data-ov-section-pills] button", overviewState.section],
    ["[data-ov-lane-pills] button", overviewState.lane],
  ]) {
    for (const btn of document.querySelectorAll(sel)) {
      btn.setAttribute("aria-pressed", String(btn.dataset.value === val));
    }
  }
}

function updateOverviewFilter() {
  applyOverviewFilter({
    query: queries.overview,
    section: overviewState.section,
    lane: overviewState.lane,
  });
}

let scopeOpen = false;

function polishOverview() {
  const root = byId("overview-root");
  if (!root) return;
  const note = root.querySelector(":scope > p.ov-scope-note");
  if (note) {
    const details = document.createElement("details");
    details.className = "ov-scope-fold";
    details.open = scopeOpen;
    details.addEventListener("toggle", () => {
      scopeOpen = details.open;
    });
    const summary = document.createElement("summary");
    summary.textContent = "Scope & verification model";
    note.replaceWith(details);
    details.append(summary, note);
  }
  // Drop the hero "Updated ..." chip when "Record written" right below already says it.
  if (root.querySelector(".ov-now")) {
    for (const chip of root.querySelectorAll(".ov-hero-meta .ov-chip")) {
      if (chip.textContent.startsWith("Updated ")) chip.remove();
    }
  }
  const tasksSub = root.querySelector(
    '[data-ov-focus="kpi-tasks"] .ov-kpi-sub',
  );
  if (tasksSub) {
    tasksSub.textContent = tasksSub.textContent
      .replace(/^\d+%\s*done\s*·\s*/i, "")
      .replace(/\s*·\s*/g, ", ");
  }
}

function refreshOverview() {
  renderOverview({
    snapshot: getSnapshot(),
    health,
    healthState,
    connectionState,
    onNavigate: (view) => openTabByView(view),
    onOpenCheck: (check, returnTo) => openCheckDetail(check, returnTo),
    onOpenRecords: (source, returnTo) => openRecordsDialog(source, returnTo),
  });
  polishOverview();
  updateOverviewFilter();
}

function setBarDot(state) {
  const dot = document.querySelector("#latest-progress .latest-dot");
  if (dot) dot.dataset.state = state;
  const label = document.querySelector("#latest-progress [data-live-state]");
  if (label) {
    label.textContent =
      {
        good: "Live",
        warn: "Degraded",
        bad: "Error",
        offline: "Offline",
      }[state] ?? "Live";
  }
}

async function fetchHealth(signal) {
  try {
    const response = await fetch("/api/health", { cache: "no-store", signal });
    if (!response.ok) throw new Error("Health check unavailable.");
    const data = await response.json();
    if (!data || typeof data.ok !== "boolean")
      throw new Error("Invalid health payload.");
    health = data;
    healthState = "ok";
  } catch {
    if (!signal.aborted) healthState = health ? "ok" : "error";
  }
}

// The small state mark says it; nothing is laid over the board.
function showOffline() {
  connectionState = "offline";
  setBarDot("offline");
  refreshOverview();
}

async function loadStatus() {
  if (activeRequest) return;
  // Without a connection the board on screen stays; a board just opened shows
  // the last one kept on this device.
  if (!navigator.onLine && getSnapshot()) return showOffline();

  const request = new AbortController();
  activeRequest = request;
  const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT);
  const healthPromise = fetchHealth(request.signal);
  try {
    const response = await fetch("/api/status", {
      // Asks each time; the browser keeps its copy when nothing changed.
      cache: "no-cache",
      signal: request.signal,
    });
    if (!response.ok) throw new Error("The status feed is unavailable.");
    const next = await response.json();
    await healthPromise;
    if (activeRequest !== request) return;
    if (!isSnapshot(next)) throw new Error("Invalid status feed.");
    if (
      next.sourceState === "incomplete" &&
      getSnapshot()?.sourceState === "current"
    ) {
      connectionState = "stale";
      setBarDot("warn");
      displayUnavailable(
        "Some project records are unavailable. The last complete update is shown.",
      );
    } else {
      connectionState = "current";
      setBarDot(
        next.sourceState === "incomplete" || healthState === "error"
          ? "warn"
          : "good",
      );
      renderCampusBoards(next);
      renderSnapshot(next);
      if (!navigator.onLine) showOffline();
    }
  } catch {
    await healthPromise;
    if (activeRequest === request) {
      connectionState = getSnapshot() ? "stale" : "error";
      setBarDot(getSnapshot() ? "warn" : "bad");
      if (!navigator.onLine) showOffline();
      else
        displayUnavailable(
          "The status feed could not be refreshed. The board will retry automatically.",
        );
    }
  } finally {
    clearTimeout(timeout);
    if (activeRequest === request) {
      activeRequest = undefined;
      refreshOverview();
    }
  }
}

function hideAllPopovers() {
  for (const id of [
    "overview-filters",
    "task-filters",
    "campus-filters",
    "teaching-filters",
  ]) {
    const pop = byId(id);
    if (pop?.matches(":popover-open")) pop.hidePopover();
  }
}

function syncGlobalSearchUi() {
  const [placeholder, label] = searchMeta[activeView] ?? searchMeta.overview;
  if (globalSearch) {
    globalSearch.placeholder = placeholder;
    globalSearch.value = queries[activeView] ?? "";
  }
  if (globalSearchLabel) globalSearchLabel.textContent = label;
  if (globalSearchClear) globalSearchClear.hidden = !queries[activeView];
}

function applyGlobalSearch(value) {
  queries[activeView] = value;
  if (globalSearchClear) globalSearchClear.hidden = !value;
  if (activeView === "overview") {
    updateOverviewFilter();
  } else if (activeView === "tasks") {
    if (search) search.value = value;
    renderTasks();
  } else if (activeView === "campuses") {
    const campusSearch = byId("campus-object-search");
    if (campusSearch) campusSearch.value = value;
    refreshCampusObjects();
  } else if (activeView === "processes") {
    void loadProcessBoard(value);
  } else if (activeView === "teaching") {
    void loadTeachingBoard(value);
  }
}

function selectTab(selected) {
  if (!selected) return;
  activeView = selected.dataset.view || "overview";
  hideAllPopovers();
  const ovToggle = byId("overview-filter-toggle");
  if (ovToggle) ovToggle.hidden = activeView !== "overview";
  byId("filter-toggle").hidden = activeView !== "tasks";
  showCampusFilters(activeView === "campuses");
  const teachToggle = byId("teaching-filter-toggle");
  if (teachToggle) teachToggle.hidden = activeView !== "teaching";
  if (activeView === "processes") void loadProcessBoard(queries.processes);
  if (activeView === "teaching") void loadTeachingBoard(queries.teaching);
  for (const tab of tabs) {
    const active = tab === selected;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute("aria-controls")).hidden = !active;
  }
  syncGlobalSearchUi();
  selected.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}

function openTab(selected) {
  selectTab(selected);
  const view = selected.dataset.view;
  const hash = view === "overview" ? "" : "#" + view;
  if (location.hash !== hash)
    history.replaceState(null, "", location.pathname + location.search + hash);
}

function openTabByView(view) {
  const target = byId("tab-" + view) ?? byId("tab-overview");
  openTab(target);
  target.focus({ preventScroll: true });
}

function selectLinkedTab() {
  const raw = location.hash.slice(1);
  const view = raw === "lessons" ? "teaching" : raw;
  const target =
    view === "tasks" ||
    view === "campuses" ||
    view === "processes" ||
    view === "teaching"
      ? byId("tab-" + view)
      : byId("tab-overview");
  selectTab(target);
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => openTab(tab));
  tab.addEventListener("keydown", (event) => {
    const indexByKey = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(indexByKey, event.key)) return;
    event.preventDefault();
    const selected = tabs[indexByKey[event.key]];
    openTab(selected);
    selected.focus();
  });
}

globalSearch?.addEventListener("input", () =>
  applyGlobalSearch(globalSearch.value),
);
globalSearchClear?.addEventListener("click", () => {
  if (globalSearch) globalSearch.value = "";
  applyGlobalSearch("");
  globalSearch?.focus();
});

for (const btn of document.querySelectorAll("[data-ov-section-pills] button")) {
  btn.addEventListener("click", () => {
    overviewState.section = btn.dataset.value;
    syncOverviewPills();
    updateOverviewFilter();
  });
}
for (const btn of document.querySelectorAll("[data-ov-lane-pills] button")) {
  btn.addEventListener("click", () => {
    overviewState.lane = btn.dataset.value;
    syncOverviewPills();
    updateOverviewFilter();
  });
}
byId("overview-filter-clear")?.addEventListener("click", () => {
  overviewState.section = "all";
  overviewState.lane = "all";
  queries.overview = "";
  if (activeView === "overview" && globalSearch) {
    globalSearch.value = "";
    globalSearchClear.hidden = true;
  }
  syncOverviewPills();
  byId("overview-filters")?.hidePopover();
  updateOverviewFilter();
  globalSearch?.focus();
});

bindFilterPillGroups();
search.addEventListener("input", () => {
  queries.tasks = search.value;
  if (activeView === "tasks") syncGlobalSearchUi();
  renderTasks();
});
watchCampusFilters(refreshCampusObjects);
byId("teaching-object-type")?.addEventListener("change", refreshTeachingBoard);
byId("teaching-filter-clear")?.addEventListener("click", () => {
  const sel = byId("teaching-object-type");
  if (sel) sel.value = "all";
  queries.teaching = "";
  if (activeView === "teaching" && globalSearch) {
    globalSearch.value = "";
    globalSearchClear.hidden = true;
  }
  syncPillsForSelect("teaching-object-type");
  byId("teaching-filters")?.hidePopover();
  refreshTeachingBoard();
});
filter.addEventListener("change", renderTasks);
workType.addEventListener("change", renderTasks);
filterClear?.addEventListener("click", () => {
  search.value = "";
  queries.tasks = "";
  workType.value = "all";
  filter.value = "all";
  syncPillsForSelect("task-type");
  syncPillsForSelect("task-filter");
  if (activeView === "tasks") syncGlobalSearchUi();
  byId("task-filters")?.hidePopover();
  renderTasks();
  globalSearch?.focus();
});
window.addEventListener("online", loadStatus);
window.addEventListener("offline", () => {
  const request = activeRequest;
  activeRequest = undefined;
  request?.abort();
  showOffline();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadStatus();
});
openPage(loadStatus());
selectLinkedTab();
window.addEventListener("hashchange", selectLinkedTab);
setInterval(() => {
  if (!document.hidden) loadStatus();
}, REFRESH_INTERVAL);
