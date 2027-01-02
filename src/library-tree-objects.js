// Lazy loader & cache for Floor → Object leaf nodes in the Library 5-level
// sidebar file-tree (Cluster → Campus → Building → Floor → Object).
import { withProductModels } from "../core/product-models.js";
import { el } from "./library-home.js";
import { viewerModels } from "./status-installations.js";
import { viewBadge } from "./status-object-card.js";

const floorObjectsCache = new Map();
// The Library has changed: what was read of it is read again when needed.
export const forgetFloorObjects = () => floorObjectsCache.clear();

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
  let cached = floorObjectsCache.get(floorCode);
  if (!cached) {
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
      cached = {
        objects: json?.item?.objects ?? [],
        floorDescriptor: json?.item?.floorDescriptor ?? null,
      };
      floorObjectsCache.set(floorCode, cached);
    } catch {
      targetBox.replaceChildren(
        el("p", "lib-muted lib-tree-empty", "Could not load objects."),
      );
      targetBox.dataset.loaded = "";
      targetBox.dataset.loading = "";
      return;
    }
  }
  const { objects, floorDescriptor } = cached;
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
    const hasModel =
      viewerModels(withProductModels(o), floorDescriptor).length > 0;
    a.title = `${code} · ${o.title} (${o.category}, ×${o.count})${hasModel ? " · 3D preview available" : ""}`;
    a.append(el("span", "t-code", code), el("span", "t-label", o.title));
    if (hasModel) a.append(viewBadge("t-view-icon"));
    if (currentRoute?.type === "object" && currentRoute.id === o.id) {
      a.setAttribute("aria-current", "page");
    }
    targetBox.append(a);
  }
}
