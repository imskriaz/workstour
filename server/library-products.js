import { withProductModels } from "../core/product-models.js";

const productIndexCache = new WeakMap();
export function buildProductIndex(lib) {
  let cached = productIndexCache.get(lib);
  if (cached) return cached;
  const byId = new Map();
  const seenTitles = new Map();
  for (const e of lib.objectById.values()) {
    const titleKey = `${e.object.category}::${e.object.title}`;
    let variants = seenTitles.get(titleKey);
    if (!variants) {
      variants = withProductModels(e.object).variants ?? [];
      seenTitles.set(titleKey, variants);
    }
    for (const v of variants) {
      if (!v?.id) continue;
      let rec = byId.get(v.id);
      if (!rec) {
        rec = {
          product: {
            id: v.id,
            name: v.name,
            source: v.source || "",
            url: v.url || "",
            note: v.note || "",
            match: v.match || "alternative",
            level: v.level || "reference",
            has3d: Boolean(v.renderKind),
            subjectTitle: e.object.title,
            category: e.object.category,
          },
          siblingIds: new Set(),
          linkedObjects: [],
        };
        byId.set(v.id, rec);
      }

      for (const sibling of variants)
        if (sibling.id && sibling.id !== v.id) rec.siblingIds.add(sibling.id);
      rec.linkedObjects.push({
        id: e.object.id,
        title: e.object.title,
        code: e.object.objectCode || e.floorCode || e.clusterCode || "",
        location: [e.clusterCode, e.floorCode].filter(Boolean).join(" · "),
      });
    }
  }
  cached = byId;
  productIndexCache.set(lib, cached);
  return cached;
}
