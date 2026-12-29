import { refreshCampusObjects, renderCampusBoards } from "./status-campus.js";
import { showCampusFilters, watchCampusFilters } from "./status-filters.js";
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
const tabs = [...document.querySelectorAll("[role=tab]")];

let activeRequest;
let health;
let healthState = "loading";
let connectionState = "loading";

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
}

function setBarDot(state) {
  const dot = document.querySelector("#latest-progress .latest-dot");
  if (dot) dot.dataset.state = state;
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

async function loadStatus() {
  if (activeRequest) return;
  if (!navigator.onLine) {
    connectionState = "offline";
    setBarDot("offline");
    displayUnavailable(
      "You are offline. The board will retry when the connection returns.",
    );
    refreshOverview();
    return;
  }

  const request = new AbortController();
  activeRequest = request;
  const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT);
  const healthPromise = fetchHealth(request.signal);
  try {
    const response = await fetch("/api/status", {
      cache: "no-store",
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
    }
  } catch {
    await healthPromise;
    if (activeRequest === request) {
      connectionState = getSnapshot() ? "stale" : "error";
      setBarDot(getSnapshot() ? "warn" : "bad");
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

function selectTab(selected) {
  if (!selected) return;
  if (
    selected.id !== "tab-tasks" &&
    byId("task-filters").matches(":popover-open")
  )
    byId("task-filters").hidePopover();
  byId("filter-toggle").hidden = selected.id !== "tab-tasks";
  showCampusFilters(selected.id === "tab-campuses");
  for (const tab of tabs) {
    const active = tab === selected;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute("aria-controls")).hidden = !active;
  }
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
  const view = location.hash.slice(1);
  const target =
    view === "tasks" || view === "campuses"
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

search.addEventListener("input", renderTasks);
watchCampusFilters(refreshCampusObjects);
filter.addEventListener("change", renderTasks);
workType.addEventListener("change", renderTasks);
filterClear?.addEventListener("click", () => {
  search.value = "";
  workType.value = "plan";
  filter.value = "all";
  renderTasks();
  search.focus();
});
window.addEventListener("online", loadStatus);
window.addEventListener("offline", () => {
  const request = activeRequest;
  activeRequest = undefined;
  request?.abort();
  connectionState = "offline";
  setBarDot("offline");
  displayUnavailable(
    "You are offline. The board will retry when the connection returns.",
  );
  refreshOverview();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadStatus();
});
loadStatus();
selectLinkedTab();
window.addEventListener("hashchange", selectLinkedTab);
setInterval(() => {
  if (!document.hidden) loadStatus();
}, REFRESH_INTERVAL);
