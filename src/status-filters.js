import { objectProgress } from "./status-object.js";
import { installations } from "./status-installations.js";

const byId = (id) => document.getElementById(id);

export function showCampusFilters(show) {
  if (!show && byId("campus-filters")?.matches(":popover-open"))
    byId("campus-filters").hidePopover();
  byId("status-app").classList.toggle("campus-tools-active", show);
  const toggle = byId("campus-filter-toggle");
  if (toggle) toggle.hidden = !show;
}

export function setFilterBadge(buttonId, count) {
  const btn = byId(buttonId);
  if (!btn) return;
  const badge = btn.querySelector("[data-filter-badge]");
  btn.classList.toggle("has-filters", count > 0);
  if (badge) {
    badge.textContent = count > 0 ? String(count) : "";
    badge.hidden = count <= 0;
  }
}

export function syncPillsForSelect(selectId) {
  const select = byId(selectId);
  if (!select) return;
  for (const group of document.querySelectorAll(
    `[data-bind-select="${selectId}"]`,
  )) {
    for (const btn of group.querySelectorAll("button[data-value]")) {
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.value === select.value),
      );
    }
  }
}

export function bindFilterPillGroups() {
  for (const group of document.querySelectorAll("[data-bind-select]")) {
    const selectId = group.dataset.bindSelect;
    const select = byId(selectId);
    if (!select) continue;
    for (const btn of group.querySelectorAll("button[data-value]")) {
      btn.addEventListener("click", () => {
        if (select.value === btn.dataset.value) return;
        select.value = btn.dataset.value;
        syncPillsForSelect(selectId);
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
    select.addEventListener("change", () => syncPillsForSelect(selectId));
    syncPillsForSelect(selectId);
  }
}

export function watchCampusFilters(update) {
  const search = byId("campus-object-search");
  const category = byId("campus-category");
  const status = byId("campus-status");
  search?.addEventListener("input", update);
  category?.addEventListener("change", update);
  status?.addEventListener("change", update);
  byId("campus-filter-clear")?.addEventListener("click", () => {
    if (search) search.value = "";
    if (category) category.value = "all";
    if (status) status.value = "all";
    const global = byId("status-global-search");
    if (
      global &&
      byId("tab-campuses")?.getAttribute("aria-selected") === "true"
    ) {
      global.value = "";
      byId("status-search-clear").hidden = true;
    }
    syncPillsForSelect("campus-category");
    syncPillsForSelect("campus-status");
    byId("campus-filters")?.hidePopover();
    update();
    global?.focus();
  });
}

export function filterCampusObjects(objects, floor) {
  const query = (byId("campus-object-search")?.value ?? "")
    .trim()
    .toLowerCase();
  const category = byId("campus-category");
  const lane = byId("campus-status")?.value ?? "all";
  const count =
    Number(category && category.value !== "all") + Number(lane !== "all");
  setFilterBadge("campus-filter-toggle", count);
  const live = byId("campus-filter-result");
  if (!query && !count) {
    if (live) live.textContent = "";
    return objects;
  }
  const words = query ? query.split(/\s+/) : [];
  const categoryNames = category
    ? Object.fromEntries(
        [...category.options].map(({ value, text }) => [value, text]),
      )
    : {};
  const matches = objects.filter((object) => {
    if (
      category &&
      category.value !== "all" &&
      category.value !== object.category
    )
      return false;
    const progress = objectProgress(object);
    if (lane !== "all" && lane !== progress.lane) return false;
    if (!words.length) return true;
    const text = [
      object.title,
      floor?.code ?? "GLOBAL",
      ...installations(object, floor).map(({ code }) => code),
      object.category,
      categoryNames[object.category] ?? "",
      progress.status,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const result = `${matches.length} of ${objects.length} object groups match`;
  if (live && live.textContent !== result) live.textContent = result;
  return matches;
}

// Live DOM filter for the Status Overview tab (milestones, queue, checks, features).
export function applyOverviewFilter({
  query = "",
  section = "all",
  lane = "all",
} = {}) {
  const root = byId("overview-root");
  if (!root) return 0;
  const q = query.trim().toLowerCase();
  const words = q ? q.split(/\s+/) : [];
  const matchText = (el) => {
    if (!words.length) return true;
    const text = (el.textContent ?? "").toLowerCase();
    return words.every((w) => text.includes(w));
  };

  let visibleTotal = 0;
  const sections = [
    {
      key: "milestones",
      selector: ".ov-ms-row",
      cardMatch: ".ov-card:has(.ov-ms-row)",
    },
    {
      key: "queue",
      selector: ".ov-queue-item",
      cardMatch: ".ov-card:has(.ov-queue)",
    },
    {
      key: "checks",
      selector: ".ov-check-row",
      cardMatch: ".ov-card:has(.ov-check-row)",
    },
    {
      key: "features",
      selector: ".ov-feat",
      cardMatch: ".ov-card:has(.ov-features)",
    },
  ];

  for (const spec of sections) {
    const card = root.querySelector(spec.cardMatch);
    if (!card) continue;
    const sectionAllowed = section === "all" || section === spec.key;
    let shown = 0;
    for (const item of card.querySelectorAll(spec.selector)) {
      let ok = sectionAllowed && matchText(item);
      if (ok && spec.key === "milestones" && lane !== "all") {
        const pill = item.querySelector(".ov-pill");
        ok = Boolean(pill?.classList.contains(`ov-pill-${lane}`));
      }
      item.hidden = !ok;
      if (ok) shown++;
    }
    const hideCard =
      !sectionAllowed ||
      ((words.length > 0 || (spec.key === "milestones" && lane !== "all")) &&
        shown === 0);
    card.hidden = hideCard;
    if (!hideCard) visibleTotal += shown;
  }

  let empty = root.querySelector("#ov-filter-empty");
  const filtering = words.length > 0 || section !== "all" || lane !== "all";
  if (filtering && visibleTotal === 0) {
    if (!empty) {
      empty = document.createElement("p");
      empty.id = "ov-filter-empty";
      empty.className = "empty-state";
      empty.textContent = "No status entries match your search or filters.";
      root.append(empty);
    }
  } else {
    empty?.remove();
  }

  const live = byId("overview-filter-result");
  if (live)
    live.textContent = filtering
      ? `${visibleTotal} matching status entries shown`
      : "";
  setFilterBadge(
    "overview-filter-toggle",
    Number(section !== "all") + Number(lane !== "all"),
  );
  return visibleTotal;
}
