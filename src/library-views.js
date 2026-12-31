// Two-column Overview renderers & related tags row for every Library type.
// Authoritative metadata lives once in the right Infobox rail (no duplicates).
import { el, kpiStrip, pctBar } from "./library-home.js";
import { drawProcessOverview } from "./library-process-view.js";
import { drawObjectOverview } from "./library-object-view.js";
import {
  drawCurriculumOverview,
  drawFormulaOverview,
  drawLessonOverview,
} from "./library-academy.js";
import { renderCompactProcessTree } from "./library-process-tree.js";
import { drawFloorOverview } from "./library-floor-view.js";
import { mountObjectViewer } from "./status-viewer.js";
import { WORLD } from "../core/world.js";

function mountEntityViewer(viewCol, { type, item, access, onSetViewer }) {
  if (access?.canView3d === false) return;
  const stage = el("div", "lib-viewer-box is-entity-stage");
  viewCol.prepend(stage);
  // A floor overview uses the same measured/design hall renderer as the live
  // campus. Keeping one floor scene model here prevents Library from falling
  // back to the generic hierarchy specimen while Status shows the real line.
  const floor =
    type === "floor"
      ? WORLD.floors.find((entry) => entry.code === item.code)
      : null;
  const floorBuilding = floor && WORLD.buildings[floor.division - 1];
  const floorModels =
    floor &&
    floorBuilding?.shell &&
    (floorBuilding.line || floorBuilding.stackedLine)
      ? [{ code: floor.code, floorScene: { code: floor.code } }]
      : [];
  onSetViewer?.(
    mountObjectViewer(
      stage,
      {
        object: {
          title: item.title || item.name || item.code || type,
          category: type,
          section: type.toUpperCase(),
        },
        status: floorModels.length ? "Design floor model" : "3D pending",
        lane: "software",
        models: floorModels,
      },
      { enforceAccess: false },
    ),
  );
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
  models,
  modelKey,
  access,
  activeCat,
  inlinePages,
  pageStops,
  onSetViewer,
}) {
  const split = el("div", "lib-ov-split");
  const infoCol = el("div", "lib-ov-info");
  const viewCol = el("div", "lib-ov-view");

  if (type === "curriculum") {
    drawCurriculumOverview(item, infoCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "lesson") {
    drawLessonOverview(item, infoCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "formula") {
    drawFormulaOverview(item, infoCol);
    mountEntityViewer(viewCol, { type, item, access, onSetViewer });
    split.append(infoCol, viewCol);
    return split;
  }
  if (type === "cluster" && item.campuses) {
    const grid = el("div", "lib-grid lib-campus-grid");
    for (const c of item.campuses) {
      const card = el("a", "lib-card lib-campus-card");
      card.href = `/library/campus/${c.slug}`;
      card.title = `${c.code} · ${c.title}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", c.code),
        el("span", "lib-status-tag", `${c.floorCount}F`),
      );
      card.append(
        h,
        el("h3", "", c.title),
        el("p", "", `${c.buildingCount} bldg · ${c.stats.total} obj`),
        pctBar(c.stats.software + c.stats.accepted, c.stats.total),
      );
      grid.append(card);
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(
      el("h2", "lib-section-title", "Campuses in this cluster"),
      grid,
    );
    infoCol.append(
      kpiStrip([
        [item.campusCount, "Campuses"],
        [item.buildingCount, "Buildings"],
        [item.floorCount, "Floors"],
        [item.objectCount.toLocaleString("en"), "Objects"],
      ]),
      el(
        "p",
        "lib-summary-copy",
        `All ${item.campusCount} industrial campuses registered under ${item.code} · ${item.title}, spanning ${item.buildingCount} buildings and ${item.floorCount} floors.`,
      ),
    );
    mountEntityViewer(viewCol, { type: "cluster", item, access, onSetViewer });
    split.append(infoCol, viewCol, wide);
    return split;
  }
  if (type === "campus") {
    const grid = el("div", "lib-grid lib-campus-grid");
    for (const b of item.buildings) {
      const bKey = b.key || `${item.slug}--${b.code}`;
      const card = el("a", "lib-card");
      card.href = `/library/building/${encodeURIComponent(bKey)}`;
      card.title = `${b.code} · ${b.name}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", b.code),
        el("span", "lib-status-tag", `${b.floorCount}F`),
      );
      card.append(
        h,
        el("h3", "", b.name),
        el("p", "", `${b.stats.total} object groups`),
        pctBar(b.stats.software + b.stats.accepted, b.stats.total),
      );
      grid.append(card);
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(el("h2", "lib-section-title", "Buildings"), grid);
    if (item.processes?.length)
      wide.append(renderCompactProcessTree("Process tree", item.processes));
    infoCol.append(
      kpiStrip([
        [item.buildingCount, "Buildings"],
        [item.floorCount, "Floors"],
        [item.stats.total, "Objects"],
        [item.stats.software + item.stats.accepted, "Reviewed"],
      ]),
      el(
        "p",
        "lib-summary-copy",
        `${item.code} comprises ${item.buildingCount} buildings and ${item.floorCount} floors with ${item.stats.total} registered object groups${item.processes?.length ? ` and ${item.processes.length} linked process flows` : ""}.`,
      ),
    );
    mountEntityViewer(viewCol, { type: "campus", item, access, onSetViewer });
    split.append(infoCol, viewCol, wide);
    return split;
  }
  if (type === "building") {
    const grid = el("div", "lib-grid lib-campus-grid");
    for (const f of item.floors) {
      const card = el("a", "lib-card");
      card.href = `/library/floor/${f.code}`;
      card.title = `${f.code} · ${f.title}`;
      const h = el("div", "lib-card-head");
      h.append(
        el("span", "lib-code-tag", f.code),
        el(
          "span",
          "lib-status-tag",
          f.access.canView3d
            ? "3D open"
            : f.access.isFreeFloor
              ? "Free"
              : "Pass",
        ),
      );
      card.append(
        h,
        el("h3", "", f.title),
        el("p", "", `${f.setup} · ${f.stats.total} obj`),
      );
      grid.append(card);
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(el("h2", "lib-section-title", "Floors"), grid);
    infoCol.append(
      kpiStrip([
        [item.floors.length, "Floors"],
        [item.stats.total, "Objects"],
        [item.stats.software + item.stats.accepted, "Reviewed"],
      ]),
      el(
        "p",
        "lib-summary-copy",
        `Building ${item.code} houses ${item.floors.length} ${item.floors.length === 1 ? "floor" : "floors"} with ${item.stats.total} registered object groups.`,
      ),
    );
    mountEntityViewer(viewCol, { type: "building", item, access, onSetViewer });
    split.append(infoCol, viewCol, wide);
    return split;
  }
  if (type === "floor")
    return drawFloorOverview({
      item,
      activeCat,
      infoCol,
      viewCol,
      split,
      mountViewer: (col) =>
        mountEntityViewer(col, { type: "floor", item, access, onSetViewer }),
    });
  if (type === "process") {
    const out = drawProcessOverview(item, split, infoCol, viewCol);
    mountEntityViewer(viewCol, { type: "process", item, access, onSetViewer });
    return out;
  }
  return drawObjectOverview({
    item,
    models,
    modelKey,
    access,
    inlinePages,
    pageStops,
    onSetViewer,
    split,
    infoCol,
    viewCol,
  });
}
