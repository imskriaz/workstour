// Search helper across all Library types (campuses, buildings, floors,
// objects, processes, curriculum modules, lessons and formulas).
import { objectStatusOf } from "./library-cache.js";
import { processSummary } from "./library-processes.js";

export function searchLibraryEntries(lib, url) {
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const cluster = url.searchParams.get("cluster") || "all";
  const category = url.searchParams.get("category") || "all";
  const status = url.searchParams.get("status") || "all";
  const limit = Math.min(
    80,
    Math.max(1, Number(url.searchParams.get("limit")) || 30),
  );
  const results = [];
  if (q && category === "all") {
    for (const c of lib.clusters)
      if (`${c.code} ${c.title} ${c.slug}`.toLowerCase().includes(q))
        results.push({
          type: "campus",
          id: c.slug,
          code: c.code,
          title: c.title,
          meta: `${c.buildingCount} buildings · ${c.floorCount} floors`,
        });
    for (const b of lib.buildingByCode.values())
      if (`${b.code} ${b.name}`.toLowerCase().includes(q))
        results.push({
          type: "building",
          id: b.key,
          code: b.code,
          title: b.name,
          meta: `${b.clusterCode} ${b.clusterTitle}`,
        });
    for (const f of lib.floorByCode.values())
      if (`${f.code} ${f.title}`.toLowerCase().includes(q))
        results.push({
          type: "floor",
          id: f.code,
          code: f.code,
          title: f.title,
          meta: `${f.clusterCode} ${f.clusterTitle} · ${f.buildingCode}`,
        });
  }
  if (
    (q || category === "curriculum" || category === "teaching") &&
    ["all", "curriculum", "teaching"].includes(category)
  ) {
    for (const m of lib.curriculumModules ?? []) {
      const hay =
        `${m.code} ${m.id} ${m.title} ${m.roleTrack} ${(m.topics ?? []).map((t) => t.title).join(" ")}`.toLowerCase();
      if (!q || hay.includes(q))
        results.push({
          type: "curriculum",
          id: m.id,
          code: m.code,
          title: m.title,
          meta: `${m.chapterCount} chapters · ${m.lessonIds.length} lessons`,
        });
    }
  }
  if (
    (q || category === "formula" || category === "teaching") &&
    ["all", "formula", "teaching"].includes(category)
  ) {
    for (const f of lib.formulaRegistry ?? []) {
      const hay =
        `${f.code} ${f.id} ${f.name} ${f.expression} ${f.units}`.toLowerCase();
      if (!q || hay.includes(q))
        results.push({
          type: "formula",
          id: f.id,
          code: f.code,
          title: f.name,
          meta: `${f.expression} (${f.units})`,
        });
    }
  }
  if (
    (q || category === "lesson" || category === "teaching") &&
    ["all", "lesson", "teaching"].includes(category)
  ) {
    for (const [index, l] of lib.lessons.entries()) {
      const code = `L${index + 1}`;
      if (
        (cluster === "all" ||
          l.linkedFloors.some((f) => f.clusterSlug === cluster)) &&
        [code, l.id, l.title, l.category, l.inputs, l.outputs]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
        results.push({
          type: "lesson",
          id: l.id,
          code,
          title: l.title,
          meta: l.category,
        });
    }
  }
  if ((q || category === "process") && ["all", "process"].includes(category)) {
    for (const p of lib.processes) {
      const code = processSummary(p).shortId;
      if (cluster === "all" || p.campuses.some((c) => c.slug === cluster))
        if (
          `${code} ${p.id} ${p.title} ${p.type} ${p.fromFloor?.code ?? p.from} ${p.toFloor?.code ?? p.to} ${p.fromFloor?.title ?? ""} ${p.toFloor?.title ?? ""}`
            .toLowerCase()
            .includes(q)
        )
          results.push({
            type: "process",
            id: p.id,
            code,
            title: p.title,
            meta: `${p.fromFloor?.code ?? p.from} → ${p.toFloor?.code ?? p.to} · ${p.type}`,
          });
    }
  }
  let objectResults = 0;
  if (
    !["lesson", "process", "curriculum", "formula", "teaching"].includes(
      category,
    )
  )
    for (const item of lib.objectById.values()) {
      const obj = item.object;
      if (cluster !== "all" && item.clusterSlug !== cluster) continue;
      if (category !== "all" && obj.category !== category) continue;
      const st = objectStatusOf(obj);
      if (status !== "all" && st.lane !== status) continue;
      if (
        q &&
        !`${obj.id} ${obj.objectCode ?? ""} ${obj.title} ${obj.section} ${item.floorCode ?? ""} ${item.clusterTitle}`
          .toLowerCase()
          .includes(q)
      )
        continue;
      results.push({
        type: "object",
        id: obj.id,
        code: obj.objectCode || item.floorCode || "GLOBAL",
        title: obj.title,
        category: obj.category,
        lane: st.lane,
        status: st.status,
        count: obj.count,
        meta: item.location,
        clusterSlug: item.clusterSlug,
        floorCode: item.floorCode,
      });
      objectResults++;
      if (objectResults >= limit) break;
    }
  return {
    query: q,
    count: Math.min(limit, results.length),
    results: results
      .sort(
        (a, b) =>
          Number(b.type === "object") - Number(a.type === "object") ||
          Number((a.code || "").toLowerCase() !== q) -
            Number((b.code || "").toLowerCase() !== q),
      )
      .slice(0, limit),
  };
}
