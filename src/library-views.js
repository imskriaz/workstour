// Two-column Overview renderers & related tags row for every Library type.
// Authoritative metadata lives once in the right Infobox rail (no duplicates).
import { el, joinedRow, kpiStrip, pendingView } from "./library-home.js";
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
import { floorSceneModels } from "./status-installations.js";

function mountEntityViewer(viewCol, { type, item, access, onSetViewer }) {
  if (access?.canView3d === false) return;
  // A floor overview uses the same measured/design hall renderer as the live
  // campus. Keeping one floor scene model here prevents Library from falling
  // back to the generic hierarchy specimen while Status shows the real line.
  const floorModels = type === "floor" ? floorSceneModels(item.code) : [];
  if (!floorModels.length) {
    viewCol.append(pendingView());
    return;
  }
  const stage = el("div", "lib-viewer-box is-entity-stage");
  viewCol.prepend(stage);
  onSetViewer?.(
    mountObjectViewer(
      stage,
      {
        object: {
          title: item.title || item.name || item.code || type,
          category: type,
          section: type.toUpperCase(),
        },
        status: "Design floor model",
        lane: "software",
        models: floorModels,
      },
      { enforceAccess: false },
    ),
  );
}

// Lesson module lives in the breadcrumb; process modules sit inside its fold block.
export function buildRelatedTags() {
  return [];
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
    split.classList.add("is-single-col");
    split.append(infoCol);
    return split;
  }
  if (type === "lesson") {
    drawLessonOverview(item, infoCol);
    split.classList.add("is-single-col");
    split.append(infoCol);
    return split;
  }
  if (type === "formula") {
    drawFormulaOverview(item, infoCol);
    split.classList.add("is-single-col");
    split.append(infoCol);
    return split;
  }
  const joinPendingBlock = (pairs, summaryText) => {
    const block = el("div", "lib-entity-head-block");
    block.append(kpiStrip(pairs));
    const pendingEl = viewCol.querySelector(":scope > .lib-view-pending");
    if (summaryText || pendingEl) {
      const line = el("div", "lib-entity-meta-row");
      if (summaryText) line.append(el("span", "lib-entity-setup", summaryText));
      if (pendingEl) line.append(pendingEl);
      block.append(line);
    }
    return block;
  };
  if (type === "cluster" && item.campuses) {
    const grid = el("div", "lib-joined-grid");
    for (const c of item.campuses) {
      grid.append(
        joinedRow({
          href: `/library/campus/${c.slug}`,
          code: c.code,
          title: c.title,
          meta: `${c.buildingCount} bldg · ${c.floorCount} fl`,
          done: c.stats.software + c.stats.accepted,
          total: c.stats.total,
        }),
      );
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(
      el("h2", "lib-section-title", "Campuses in this cluster"),
      grid,
    );
    mountEntityViewer(viewCol, { type: "cluster", item, access, onSetViewer });
    infoCol.append(
      joinPendingBlock(
        [
          [item.campusCount, "Campuses"],
          [item.buildingCount, "Buildings"],
          [item.floorCount, "Floors"],
          [item.objectCount.toLocaleString("en"), "Objects"],
        ],
        `All ${item.campusCount} industrial campuses registered under ${item.code} · ${item.title}, spanning ${item.buildingCount} buildings and ${item.floorCount} floors.`,
      ),
    );
    split.append(infoCol, viewCol, wide);
    return split;
  }
  if (type === "campus") {
    const grid = el("div", "lib-joined-grid");
    for (const b of item.buildings) {
      const bKey = b.key || `${item.slug}--${b.code}`;
      grid.append(
        joinedRow({
          href: `/library/building/${encodeURIComponent(bKey)}`,
          code: b.code,
          title: b.name,
          meta: `${b.floorCount} fl · ${b.stats.total} obj`,
          done: b.stats.software + b.stats.accepted,
          total: b.stats.total,
        }),
      );
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(el("h2", "lib-section-title", "Buildings"), grid);
    if (item.processes?.length)
      wide.append(renderCompactProcessTree("Process tree", item.processes));
    mountEntityViewer(viewCol, { type: "campus", item, access, onSetViewer });
    infoCol.append(
      joinPendingBlock(
        [
          [item.buildingCount, "Buildings"],
          [item.floorCount, "Floors"],
          [item.stats.total, "Objects"],
          [item.stats.software + item.stats.accepted, "Reviewed"],
        ],
        `${item.code} comprises ${item.buildingCount} buildings and ${item.floorCount} floors with ${item.stats.total} registered object groups${item.processes?.length ? ` and ${item.processes.length} linked process flows` : ""}.`,
      ),
    );
    split.append(infoCol, viewCol, wide);
    return split;
  }
  if (type === "building") {
    const grid = el("div", "lib-joined-grid");
    for (const f of item.floors) {
      const state = f.access.canView3d
        ? "3D open"
        : f.access.isFreeFloor
          ? "Free"
          : "Pass";
      grid.append(
        joinedRow({
          href: `/library/floor/${f.code}`,
          code: f.code,
          title: f.title,
          meta: `${f.stats.total} obj · ${state}`,
          done: f.stats.software + f.stats.accepted,
          total: f.stats.total,
        }),
      );
    }
    const wide = el("div", "lib-ov-wide");
    wide.append(el("h2", "lib-section-title", "Floors"), grid);
    mountEntityViewer(viewCol, { type: "building", item, access, onSetViewer });
    infoCol.append(
      joinPendingBlock(
        [
          [item.floors.length, "Floors"],
          [item.stats.total, "Objects"],
          [item.stats.software + item.stats.accepted, "Reviewed"],
        ],
        `Building ${item.code} houses ${item.floors.length} ${item.floors.length === 1 ? "floor" : "floors"} with ${item.stats.total} registered object groups.`,
      ),
    );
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
    if (!viewCol.childElementCount) {
      viewCol.remove();
      split.classList.add("is-single-col");
    }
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
