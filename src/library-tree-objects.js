// Lazy loader & cache for Floor → Object leaf nodes in the Library 5-level
// sidebar file-tree (Cluster → Campus → Building → Floor → Object).
import { el } from "./library-home.js";

const floorObjectsCache = new Map();

export async function loadFloorObjects(
  floorCode,
  targetBox,
  currentRoute,
  category,
) {
  if (!targetBox) return;
  const activeCat =
    category || document.querySelector("#lib-cat-filters")?.value || "all";
  if (targetBox.dataset.loaded === "1" && targetBox.dataset.cat === activeCat)
    return;
  if (targetBox.dataset.loading === "1") return;
  targetBox.dataset.loading = "1";
  let objects = floorObjectsCache.get(floorCode);
  if (!objects) {
    targetBox.replaceChildren(
      el("p", "lib-muted lib-tree-empty", "Loading objects…"),
    );
    try {
      const res = await fetch(
        `/api/library/item/floor/${encodeURIComponent(floorCode)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("Unavailable");
      const json = await res.json();
      objects = json?.item?.objects ?? [];
      floorObjectsCache.set(floorCode, objects);
    } catch {
      targetBox.replaceChildren(
        el("p", "lib-muted lib-tree-empty", "Could not load objects."),
      );
      targetBox.dataset.loaded = "";
      targetBox.dataset.loading = "";
      return;
    }
  }
  targetBox.dataset.loading = "";
  targetBox.dataset.loaded = "1";
  targetBox.dataset.cat = activeCat;
  targetBox.replaceChildren();
  const list =
    activeCat === "all"
      ? objects
      : objects.filter((o) => o.category === activeCat);
  if (!list.length) {
    targetBox.append(
      el(
        "p",
        "lib-muted lib-tree-empty",
        activeCat === "all"
          ? "No objects registered."
          : `No ${activeCat} items on this floor.`,
      ),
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
    }
    targetBox.append(a);
  }
}
