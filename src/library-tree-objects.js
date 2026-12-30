// Lazy loader & cache for Floor → Object leaf nodes in the Library 5-level
// sidebar file-tree (Cluster → Campus → Building → Floor → Object).
import { el } from "./library-home.js";

const floorObjectsCache = new Map();

export async function loadFloorObjects(floorCode, targetBox, currentRoute) {
  if (!targetBox || targetBox.dataset.loaded === "1") return;
  targetBox.dataset.loaded = "1";
  const wait = el("p", "lib-muted lib-tree-empty", "Loading objects…");
  targetBox.append(wait);
  try {
    let objects = floorObjectsCache.get(floorCode);
    if (!objects) {
      const res = await fetch(
        `/api/library/item/floor/${encodeURIComponent(floorCode)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("Unavailable");
      const json = await res.json();
      objects = json?.item?.objects ?? [];
      floorObjectsCache.set(floorCode, objects);
    }
    wait.remove();
    const activeCat =
      document.querySelector('#lib-cat-filters button[aria-pressed="true"]')
        ?.dataset?.cat || "all";
    const list =
      activeCat === "all"
        ? objects
        : objects.filter((o) => o.category === activeCat);
    if (!list.length) {
      targetBox.append(
        el("p", "lib-muted lib-tree-empty", "No matching objects."),
      );
      return;
    }
    for (const o of list) {
      const a = el("a", "t-leaf t-object");
      a.href = `/library/object/${encodeURIComponent(o.id)}`;
      const code = o.objectCode || o.category.slice(0, 3).toUpperCase();
      a.title = `${code} · ${o.title} (${o.category}, ×${o.count})`;
      a.append(el("span", "t-code", code), el("span", "t-label", o.title));
      if (currentRoute?.type === "object" && currentRoute.id === o.id) {
        a.setAttribute("aria-current", "page");
        a.style.order = "-1";
      }
      targetBox.append(a);
    }
  } catch {
    wait.textContent = "Could not load objects.";
    targetBox.dataset.loaded = "";
  }
}
