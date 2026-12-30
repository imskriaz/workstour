// Two-column Overview renderers & related tags row for Cluster, Campus,
// Building, Floor, Object, Process, Curriculum, Lesson and Formula pages.
import { el, pctBar } from "./library-home.js";
import { drawProcessOverview } from "./library-process-view.js";
import { drawObjectOverview } from "./library-object-view.js";
import {
  drawCurriculumOverview,
  drawFormulaOverview,
  drawLessonOverview,
} from "./library-academy.js";
import { renderCompactProcessTree } from "./library-process-tree.js";
import { mountObjectViewer } from "./status-viewer.js";

function mountEntityViewer(viewCol, { type, item, access, onSetViewer }) {
  if (access?.canView3d === false) return;
  const stage = el("div", "lib-viewer-box is-entity-stage");
  viewCol.prepend(stage);
  const specimen = {
    entityType: type,
    code: item.shortId || item.code || item.id || type.toUpperCase(),
    title: item.title || item.name || item.code,
    campuses: item.campuses,
    buildings: item.buildings,
    floors: item.floors ?? item.linkedFloors,
    sections: item.sections,
  };
  onSetViewer?.(
    mountObjectViewer(
      stage,
      {
        object: {
          title: specimen.title,
          category: type,
          section: type.toUpperCase(),
        },
        status: "Schematic",
        lane: "software",
        models: [],
        specimen,
      },
      { enforceAccess: false },
    ),
  );
}

function sideSummary(heading, rows, link) {
  const card = el("aside", "lib-side-card");
  card.append(el("h3", "lib-section-title", heading));
  const dl = el("dl", "lib-side-dl");
  for (const [k, v] of rows)
    if (v != null && v !== "")
      dl.append(el("dt", "", k), el("dd", "", String(v)));
  card.append(dl);
  if (link) {
    const a = el("a", "lib-btn quiet", link.label);
    a.href = link.href;
    card.append(a);
  }
  return card;
}

export function buildRelatedTags(type, item) {
  const tags = [];
  const seen = new Set();
  const push = (kind, label, href) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    tags.push({ kind, label, href });
  };
  if (type !== "cluster")
    push(
      "Cluster",
      "CL-01 · Textile & Garment",
      "/library/cluster/textile-garment",
    );
  if (
    ["building", "floor", "object"].includes(type) &&
    item.clusterSlug &&
    item.clusterSlug !== "commons"
  )
    push(
      "Campus",
      `${item.clusterCode} · ${item.clusterTitle}`,
      `/library/campus/${item.clusterSlug}`,
    );
  if (
    ["floor", "object"].includes(type) &&
    item.buildingCode &&
    item.clusterSlug &&
    item.clusterSlug !== "commons"
  )
    push(
      "Building",
      `${item.buildingCode} · ${item.buildingName}`,
      `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
    );
  if (type === "object" && item.floorCode)
    push("Floor", item.floorCode, `/library/floor/${item.floorCode}`);
  if (type === "lesson" && item.curriculum)
    push(
      "Module",
      `${item.curriculum.code} · ${item.curriculum.title}`,
      `/library/curriculum/${encodeURIComponent(item.curriculum.id)}`,
    );
  if (["lesson", "curriculum", "process"].includes(type))
    for (const f of (item.formulas ?? []).slice(0, 5))
      if (f.id)
        push(
          "Formula",
          `${f.code ?? "F"} · ${f.name}`,
          `/library/formula/${encodeURIComponent(f.id)}`,
        );
  if (type === "formula") {
    for (const m of (item.modules ?? []).slice(0, 4))
      push(
        "Module",
        `${m.code} · ${m.title}`,
        `/library/curriculum/${encodeURIComponent(m.id)}`,
      );
    for (const l of (item.lessons ?? []).slice(0, 4))
      push(
        "Lesson",
        `${l.code} · ${l.title}`,
        `/library/lesson/${encodeURIComponent(l.id)}`,
      );
  }
  if (type === "curriculum")
    for (const l of (item.lessons ?? []).slice(0, 5))
      push(
        "Lesson",
        `${l.code} · ${l.title}`,
        `/library/lesson/${encodeURIComponent(l.id)}`,
      );
  if (type === "process") {
    for (const m of (item.modules ?? []).slice(0, 3))
      push(
        "Module",
        `${m.code} · ${m.title}`,
        `/library/curriculum/${encodeURIComponent(m.id)}`,
      );
    for (const l of (item.academicLessons ?? []).slice(0, 4))
      push(
        "Lesson",
        `${l.code ?? l.id} · ${l.title}`,
        `/library/lesson/${encodeURIComponent(l.id)}`,
      );
    if (item.fromFloor?.code)
      push(
        "From",
        item.fromFloor.code,
        `/library/floor/${item.fromFloor.code}`,
      );
    if (item.toFloor?.code)
      push("To", item.toFloor.code, `/library/floor/${item.toFloor.code}`);
  }
  if (type === "object")
    for (const loc of (item.otherLocations ?? []).slice(0, 6))
      push(
        "Related",
        `${loc.clusterCode} · ${loc.floorCode} (${loc.count})`,
        `/library/object/${encodeURIComponent(loc.id)}`,
      );
  if (["campus", "floor", "object", "lesson", "curriculum"].includes(type))
    for (const p of (item.processes ?? []).slice(0, 4))
      push(
        "Process",
        `${p.shortId ?? p.id} · ${p.title}`,
        `/library/process/${p.id}`,
      );
  if (type === "floor")
    for (const sec of (item.sections ?? []).slice(0, 5))
      tags.push({ kind: "Section", label: sec, href: "" });
  return tags;
}

export function drawOverview({
  type,
  item,
  access,
  activeCat,
  inlinePages,
  pageStops,
  onOpenContent,
  onSetViewer,
}) {
  const split = el("div", "lib-ov-split");
  const infoCol = el("div", "lib-ov-info");
  const viewCol = el("div", "lib-ov-view");

  if (type === "curriculum") {
    drawCurriculumOverview(item, sideSummary, infoCol, viewCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "lesson") {
    drawLessonOverview(item, sideSummary, infoCol, viewCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "formula") {
    drawFormulaOverview(item, sideSummary, infoCol, viewCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "cluster" && item.campuses) {
    const stats = el("div", "lib-stats-row");
    for (const [v, l] of [
      [item.campusCount, "Campuses"],
      [item.buildingCount, "Buildings"],
      [item.floorCount, "Floors"],
      [item.objectCount.toLocaleString("en"), "Objects"],
    ]) {
      const s = el("div", "lib-stat");
      s.append(el("b", "", String(v)), el("span", "", l));
      stats.append(s);
    }
    const grid = el("div", "lib-grid");
    for (const c of item.campuses) {
      const card = el("a", "lib-card");
      card.href = `/library/campus/${c.slug}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", c.code),
        el("span", "lib-status-tag", `${c.floorCount} floors`),
      );
      card.append(
        h,
        el("h3", "", c.title),
        el("p", "", `${c.buildingCount} bldg · ${c.stats.total} obj`),
        pctBar(c.stats.software + c.stats.accepted, c.stats.total),
      );
      grid.append(card);
    }
    infoCol.append(
      stats,
      el("h2", "lib-section-title", "Campuses in this cluster"),
      grid,
    );
    const snap = sideSummary(
      "Cluster snapshot",
      [
        ["Code", item.code],
        ["Campuses", item.campusCount],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.objectCount.toLocaleString("en")],
        ["Processes", item.processCount ?? 0],
        ["Modules", item.curriculumCount ?? 0],
      ],
      { label: "Open live map", href: "/" },
    );
    if (access.signedIn || access.isAdmin) {
      const btn = el("button", "lib-btn", "Edit content");
      btn.type = "button";
      btn.onclick = onOpenContent;
      snap.append(btn);
    }
    viewCol.append(snap);
    mountEntityViewer(viewCol, { type: "cluster", item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "campus" || type === "cluster") {
    const stats = el("div", "lib-stats-row");
    for (const [v, l] of [
      [item.buildingCount, "Buildings"],
      [item.floorCount, "Floors"],
      [item.stats.total, "Objects"],
      [item.stats.software + item.stats.accepted, "Reviewed"],
    ]) {
      const s = el("div", "lib-stat");
      s.append(el("b", "", String(v)), el("span", "", l));
      stats.append(s);
    }
    const grid = el("div", "lib-grid");
    for (const b of item.buildings) {
      const bKey = b.key || `${item.slug}--${b.code}`;
      const card = el("a", "lib-card");
      card.href = `/library/building/${encodeURIComponent(bKey)}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", b.code),
        el(
          "span",
          "lib-status-tag",
          `${b.floorCount} ${b.floorCount === 1 ? "floor" : "floors"}`,
        ),
      );
      card.append(
        h,
        el("h3", "", b.name),
        el("p", "", `${b.stats.total} object groups`),
        pctBar(b.stats.software + b.stats.accepted, b.stats.total),
      );
      grid.append(card);
    }
    infoCol.append(stats, el("h2", "lib-section-title", "Buildings"), grid);
    if (item.processes?.length)
      infoCol.append(renderCompactProcessTree("Process tree", item.processes));
    const snap = sideSummary(
      "Campus overview",
      [
        ["Code", item.code],
        ["Cluster", "CL-01 Textile & Garment"],
        ["Buildings", item.buildingCount],
        ["Floors", item.floorCount],
        ["Objects", item.stats.total],
        ["Processes", item.processCount ?? item.processes?.length ?? 0],
        ["Reviewed", item.stats.software + item.stats.accepted],
      ],
      { label: "↑ Cluster CL-01", href: "/library/cluster/textile-garment" },
    );
    snap.append(
      pctBar(item.stats.software + item.stats.accepted, item.stats.total),
    );
    viewCol.append(snap);
    mountEntityViewer(viewCol, { type: "campus", item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "building") {
    const grid = el("div", "lib-grid");
    for (const f of item.floors) {
      const card = el("a", "lib-card");
      card.href = `/library/floor/${f.code}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", f.code),
        el(
          "span",
          "lib-status-tag",
          f.access.canView3d
            ? "3D open"
            : f.access.isFreeFloor
              ? "Free on login"
              : "Pass",
        ),
      );
      card.append(
        h,
        el("h3", "", f.title),
        el("p", "", `${f.setup} · ${f.stats.total} objects`),
      );
      grid.append(card);
    }
    infoCol.append(el("h2", "lib-section-title", "Floors"), grid);
    viewCol.append(
      sideSummary(
        "Building overview",
        [
          ["Building", `${item.code} · ${item.name}`],
          ["Campus", `${item.clusterCode} · ${item.clusterTitle}`],
          ["Floors", item.floors.length],
          ["Objects", item.stats.total],
          ["Reviewed", item.stats.software + item.stats.accepted],
        ],
        {
          label: `↑ Campus ${item.clusterCode}`,
          href: `/library/campus/${item.clusterSlug}`,
        },
      ),
    );
    mountEntityViewer(viewCol, { type: "building", item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "floor") {
    const table = el("table", "lib-table");
    table.innerHTML =
      "<thead><tr><th>Code</th><th>Object</th><th>Category</th><th>Section</th><th>Qty</th><th>Status</th></tr></thead>";
    const tbody = el("tbody");
    for (const o of item.objects) {
      if (activeCat !== "all" && o.category !== activeCat) continue;
      const tr = el("tr");
      const codeTd = el("td");
      codeTd.append(el("span", "lib-code-tag", o.objectCode || "—"));
      const nameTd = el("td");
      const link = el("a", "", o.title);
      link.href = `/library/object/${encodeURIComponent(o.id)}`;
      nameTd.append(link);
      const stTd = el("td");
      const st = el("span", "lib-status-tag", o.status);
      st.dataset.lane = o.lane;
      stTd.append(st);
      tr.append(
        codeTd,
        nameTd,
        el("td", "", o.category),
        el("td", "", o.section),
        el("td", "", String(o.count)),
        stTd,
      );
      tbody.append(tr);
    }
    table.append(tbody);
    const wrap = el("div", "lib-table-scroll");
    wrap.append(table);
    infoCol.append(el("h2", "lib-section-title", "Floor register"), wrap);
    if (item.processes?.length)
      infoCol.append(renderCompactProcessTree("Process tree", item.processes));
    viewCol.append(
      sideSummary(
        "Floor summary",
        [
          ["Floor", item.code],
          ["Setup", item.setup],
          ["Sections", item.sections.length],
          ["Objects", item.stats.total],
          ["Processes", item.processes?.length ?? 0],
          [
            "3D Access",
            access.canView3d
              ? access.accessReason === "public"
                ? "Public"
                : "Unlocked"
              : access.isFreeFloor
                ? "Free on login"
                : "Pass required",
          ],
        ],
        access.canView3d
          ? {
              label: `↑ ${item.buildingCode}`,
              href: `/library/building/${encodeURIComponent(`${item.clusterSlug}--${item.buildingCode}`)}`,
            }
          : { label: "Log in / Sign up", href: "/#signin" },
      ),
    );
    mountEntityViewer(viewCol, { type: "floor", item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "process") {
    const out = drawProcessOverview(item, sideSummary, split, infoCol, viewCol);
    mountEntityViewer(viewCol, { type: "process", item, access, onSetViewer });
    return out;
  }
  return drawObjectOverview({
    item,
    access,
    inlinePages,
    pageStops,
    onSetViewer,
    split,
    infoCol,
    viewCol,
  });
}
