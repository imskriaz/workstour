import { objectProgress } from "./status-object.js";
import { installations } from "./status-installations.js";

const byId = (id) => document.getElementById(id);

export function showCampusFilters(show) {
  if (!show && byId("campus-filters").matches(":popover-open"))
    byId("campus-filters").hidePopover();
  byId("status-app").classList.toggle("campus-tools-active", show);
  byId("campus-object-tools").hidden = !show;
}

export function watchCampusFilters(update) {
  const search = byId("campus-object-search");
  const category = byId("campus-category");
  const status = byId("campus-status");
  search.addEventListener("input", update);
  category.addEventListener("change", update);
  status.addEventListener("change", update);
  byId("campus-filter-clear").addEventListener("click", () => {
    search.value = "";
    category.value = status.value = "all";
    byId("campus-filters").hidePopover();
    update();
    search.focus();
  });
}

export function filterCampusObjects(objects, floor) {
  const query = byId("campus-object-search").value.trim().toLowerCase();
  const category = byId("campus-category");
  const lane = byId("campus-status").value;
  const optionsActive = category.value !== "all" || lane !== "all";
  byId("campus-filter-toggle").classList.toggle("has-filters", optionsActive);
  const live = byId("campus-filter-result");
  if (!query && !optionsActive) {
    live.textContent = "";
    return objects;
  }
  const words = query ? query.split(/\s+/) : [];
  const categoryNames = Object.fromEntries(
    [...category.options].map(({ value, text }) => [value, text]),
  );
  const matches = objects.filter((object) => {
    if (category.value !== "all" && category.value !== object.category)
      return false;
    const progress = objectProgress(object);
    if (lane !== "all" && lane !== progress.lane) return false;
    if (!words.length) return true;
    const text = [
      object.title,
      floor?.code ?? "GLOBAL",
      ...installations(object, floor).map(({ code }) => code),
      object.category,
      categoryNames[object.category],
      progress.status,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const result = `${matches.length} of ${objects.length} object groups match`;
  if (live.textContent !== result) live.textContent = result;
  return matches;
}
