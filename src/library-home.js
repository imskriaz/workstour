// Compact Library home dashboard & shared small DOM helpers.
import { renderProcessTree } from "./library-process-tree.js";
import { renderAcademyCatalogue } from "./library-academy.js";
import {
  renderCurriculumDirectory,
  renderFormulaStrip,
} from "./library-curriculum.js";
import { CAMPUS_SCOPE_NOTE } from "../core/campus-scope.js";

export function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function pctBar(done, total) {
  const bar = el("div", "lib-progress");
  const fill = el("i");
  fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
  bar.append(fill);
  return bar;
}

export function renderLibraryHome(indexData, renderCrumbs, main, infobox) {
  document.title = "Library — Works Tour";
  renderCrumbs([{ label: "Library", href: "/library" }]);
  infobox.hidden = true;
  const {
    totals,
    clusters,
    commons,
    processes = [],
    academy = [],
    curriculum = [],
    formulas = indexData.curriculumMeta?.formulas ?? [],
  } = indexData;

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(el("span", "lib-kicker", "PUBLIC REGISTRY & TEACHING LIBRARY"));
  hero.append(
    top,
    el("h1", "", "Industrial Cluster Library"),
    el(
      "p",
      "",
      "Clusters, campuses, buildings, floors, objects, merged process flows, LMS curriculum, lessons and formulas.",
    ),
  );

  const stats = el("div", "lib-stats-row lib-home-stats");
  for (const [val, label] of [
    [totals.campuses ?? totals.clusters, "Campuses"],
    [totals.buildings, "Buildings"],
    [totals.floors, "Floors"],
    [totals.objects.toLocaleString("en"), "Objects"],
    [totals.processes ?? processes.length, "Processes"],
    [totals.curriculum ?? curriculum.length, "Modules"],
    [totals.lessons ?? academy.length, "Lessons"],
    [totals.formulas ?? formulas.length, "Formulas"],
    [totals.checked + totals.accepted, "Reviewed"],
  ]) {
    const box = el("div", "lib-stat");
    box.append(el("b", "", String(val)), el("span", "", label));
    stats.append(box);
  }

  const sectorGrid = el("div", "lib-grid");
  for (const sc of indexData.sectorClusters ?? [
    {
      slug: "textile-garment",
      code: "CL-01",
      title: "Textile & Garment",
      campusCount: clusters.length,
      buildingCount: totals.buildings,
      floorCount: totals.floors,
    },
  ]) {
    const card = el("a", "lib-card");
    card.href = `/library/cluster/${sc.slug}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", sc.code),
      el("span", "lib-status-tag", `Live · ${sc.campusCount} campuses`),
    );
    card.append(
      head,
      el("h3", "", sc.title),
      el(
        "p",
        "",
        `${sc.campusCount} campuses · ${sc.buildingCount} buildings · ${sc.floorCount} floors`,
      ),
    );
    sectorGrid.append(card);
  }

  const grid = el("div", "lib-grid");
  for (const c of clusters) {
    const card = el("a", "lib-card");
    card.href = `/library/campus/${c.slug}`;
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", c.code),
      el(
        "span",
        "lib-status-tag",
        `${c.stats.accepted + c.stats.software}/${c.stats.total}`,
      ),
    );
    card.append(
      head,
      el("h3", "", c.title),
      el(
        "p",
        "",
        `${c.buildingCount} bldg · ${c.floorCount} flr · ${c.stats.total} obj`,
      ),
      pctBar(c.stats.accepted + c.stats.software, c.stats.total),
    );
    grid.append(card);
  }

  main.replaceChildren(
    hero,
    stats,
    el("h2", "lib-section-title", "Industrial Clusters"),
    sectorGrid,
    el("h2", "lib-section-title", "Campuses · CL-01 Textile & Garment"),
    Object.assign(el("p", "lib-summary-copy lib-muted", CAMPUS_SCOPE_NOTE), {
      id: "campus-scope-note",
    }),
    grid,
  );

  if (curriculum.length) main.append(renderCurriculumDirectory(curriculum));
  if (formulas.length) main.append(renderFormulaStrip(formulas));
  if (academy.length) main.append(renderAcademyCatalogue(academy));
  if (processes.length)
    main.append(renderProcessTree({ processes, title: "Process tree" }));

  if (commons?.[0]?.objects?.length) {
    const det = el("details", "lib-ov-fold lib-home-fold");
    det.append(
      el(
        "summary",
        "lib-ov-fold-head",
        `Global Commons Standards (${commons[0].objects.length})`,
      ),
    );
    const body = el("div", "lib-ov-fold-body");
    const cg = el("div", "lib-grid");
    for (const obj of commons[0].objects.slice(0, 12)) {
      const card = el("a", "lib-card");
      card.href = `/library/object/${encodeURIComponent(obj.id)}`;
      const head = el("div", "lib-card-head");
      head.append(
        el("span", "lib-code-tag", obj.category.toUpperCase()),
        el("span", "lib-status-tag", obj.status),
      );
      card.append(head, el("h3", "", obj.title), el("small", "", obj.section));
      cg.append(card);
    }
    body.append(cg);
    det.append(body);
    main.append(det);
  }
}
