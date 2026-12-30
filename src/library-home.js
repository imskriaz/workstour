// Polished, ultra-compact Library home dashboard & shared DOM helpers.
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

export function kpiStrip(pairs, className = "") {
  const strip = el("div", `lib-kpi-strip${className ? ` ${className}` : ""}`);
  for (const [val, label] of pairs) {
    const cell = el("div", "lib-kpi-cell");
    const b = el("b", "", String(val));
    b.title = String(val);
    const span = el("span", "", label);
    span.title = label;
    cell.append(b, span);
    strip.append(cell);
  }
  return strip;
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

  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", "PUBLIC REGISTRY & TEACHING LIBRARY"),
    el("h1", "", "Industrial Cluster Library"),
    el(
      "p",
      "",
      "Clusters, campuses, buildings, floors, objects, merged process flows, LMS curriculum, lessons and formulas.",
    ),
  );
  hero.append(copy);

  const stats = kpiStrip(
    [
      [totals.campuses ?? totals.clusters, "Campuses"],
      [totals.buildings, "Buildings"],
      [totals.floors, "Floors"],
      [totals.objects.toLocaleString("en"), "Objects"],
      [totals.processes ?? processes.length, "Processes"],
      [totals.curriculum ?? curriculum.length, "Modules"],
      [totals.lessons ?? academy.length, "Lessons"],
      [totals.formulas ?? formulas.length, "Formulas"],
      [totals.checked + totals.accepted, "Reviewed"],
    ],
    "lib-home-stats",
  );

  const clusterRow = el("div", "lib-cluster-banners");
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
    const banner = el("a", "lib-cluster-banner");
    banner.href = `/library/cluster/${sc.slug}`;
    const left = el("div", "lib-cb-left");
    const tags = el("div", "lib-cb-tags");
    tags.append(
      el("span", "lib-code-tag", sc.code),
      el("span", "lib-status-tag is-live", `Live · ${sc.campusCount} campuses`),
    );
    left.append(
      tags,
      el("strong", "", sc.title),
      el(
        "span",
        "lib-muted",
        `${sc.campusCount} campuses · ${sc.buildingCount} buildings · ${sc.floorCount} floors · ${(totals.objects ?? 0).toLocaleString("en")} objects`,
      ),
    );
    banner.append(left, el("span", "lib-cb-cta", "Open cluster →"));
    clusterRow.append(banner);
  }

  const grid = el("div", "lib-grid lib-campus-grid");
  for (const c of clusters) {
    const card = el("a", "lib-card lib-campus-card");
    card.href = `/library/campus/${c.slug}`;
    card.title = `${c.code} · ${c.title}`;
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
    clusterRow,
    Object.assign(el("div", "lib-sec-head")),
  );
  const campHead = main.lastChild;
  campHead.append(
    el("h2", "lib-section-title", "Campuses · CL-01 Textile & Garment"),
    Object.assign(el("span", "lib-muted lib-sec-note", CAMPUS_SCOPE_NOTE), {
      id: "campus-scope-note",
    }),
  );
  main.append(grid);

  if (curriculum.length) main.append(renderCurriculumDirectory(curriculum));
  if (formulas.length) main.append(renderFormulaStrip(formulas));

  const folds = el("div", "lib-ov-folds lib-home-folds");
  if (academy.length) {
    const det = el("details", "lib-ov-fold");
    det.id = "academy";
    det.append(
      el(
        "summary",
        "lib-ov-fold-head",
        `Lessons catalogue (${academy.length})`,
      ),
    );
    const body = el("div", "lib-ov-fold-body");
    body.append(renderAcademyCatalogue(academy, false));
    det.append(body);
    folds.append(det);
  }
  if (processes.length) {
    const det = el("details", "lib-ov-fold");
    det.id = "processes";
    det.append(
      el(
        "summary",
        "lib-ov-fold-head",
        `Process tree (${processes.length} flows)`,
      ),
    );
    const body = el("div", "lib-ov-fold-body");
    body.append(renderProcessTree({ processes, title: "Process tree" }));
    det.append(body);
    folds.append(det);
  }
  if (commons?.[0]?.objects?.length) {
    const det = el("details", "lib-ov-fold");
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
    folds.append(det);
  }
  if (folds.children.length) main.append(folds);
}
