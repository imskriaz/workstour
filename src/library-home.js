// Polished, ultra-compact Library home dashboard & shared DOM helpers.
import { renderProcessTree } from "./library-process-tree.js";
import { renderAcademyCatalogue } from "./library-academy.js";
import {
  renderCurriculumDirectory,
  renderFormulaStrip,
} from "./library-curriculum.js";
import { CAMPUS_SCOPE_NOTE } from "../core/campus-scope.js";
import { PLANNED_CLUSTERS } from "./cluster-picker.js";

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

function clusterList(indexData) {
  const { totals, clusters } = indexData;
  return (
    indexData.sectorClusters ?? [
      {
        slug: "textile-garment",
        code: "CL-01",
        title: "Textile & Garment",
        campusCount: clusters.length,
        buildingCount: totals.buildings,
        floorCount: totals.floors,
      },
    ]
  );
}

// /library shows the cluster level only; clicking a cluster opens all of its
// campuses, curriculum, formulas, lessons, processes and standards below.
export function renderLibraryHome(indexData, renderCrumbs, main, infobox) {
  document.title = "Library — Works Tour";
  renderCrumbs([{ label: "Library", href: "/library" }]);
  infobox.hidden = true;
  const {
    totals,
    processes = [],
    academy = [],
    curriculum = [],
    formulas = indexData.curriculumMeta?.formulas ?? [],
  } = indexData;
  const sectorClusters = clusterList(indexData);

  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", "PUBLIC REGISTRY & TEACHING LIBRARY"),
    el("h1", "", "Industrial Cluster Library"),
    el(
      "p",
      "",
      "Select an industrial cluster to browse its campuses, buildings, floors, objects, processes and teaching library.",
    ),
  );
  hero.append(copy);

  const stats = kpiStrip(
    [
      [sectorClusters.length, "Live clusters"],
      [PLANNED_CLUSTERS.length, "Planned"],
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

  const clusterGrid = el("div", "lib-cluster-grid");
  for (const sc of sectorClusters) {
    const reviewed = (totals.checked ?? 0) + (totals.accepted ?? 0);
    const totalObj = totals.objects ?? 0;
    const card = el("article", "lib-cl-card is-live");
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", sc.code),
      el("span", "lib-status-tag is-live", `Live · ${sc.campusCount} campuses`),
    );
    const title = el("a", "lib-cl-title", sc.title);
    title.href = `/library/cluster/${sc.slug}`;
    const desc = el(
      "p",
      "lib-cl-desc",
      sc.description ||
        "End-to-end spinning, weaving, knitting, dyeing, finishing, garmenting, laboratory, depot and office digital twin campuses.",
    );
    const counts = el("div", "lib-cl-counts");
    for (const [val, label] of [
      [sc.campusCount, "Campuses"],
      [sc.buildingCount, "Buildings"],
      [sc.floorCount, "Floors"],
      [totalObj.toLocaleString("en"), "Objects"],
      [totals.processes ?? processes.length, "Processes"],
      [totals.curriculum ?? curriculum.length, "Modules"],
      [totals.lessons ?? academy.length, "Lessons"],
      [totals.formulas ?? formulas.length, "Formulas"],
    ]) {
      const cell = el("div", "lib-cl-stat");
      cell.append(el("b", "", String(val)), el("span", "", label));
      counts.append(cell);
    }
    const progWrap = el("div", "lib-cl-prog");
    progWrap.append(
      el(
        "span",
        "lib-muted",
        `Review progress: ${reviewed} / ${totalObj.toLocaleString("en")} objects`,
      ),
      pctBar(reviewed, totalObj),
    );
    const actions = el("div", "lib-cl-actions");
    const open = el("a", "lib-btn", "Open cluster →");
    open.href = `/library/cluster/${sc.slug}`;
    const procs = el("a", "lib-btn quiet", "Processes");
    procs.href = `/library/cluster/${sc.slug}#processes`;
    const teach = el("a", "lib-btn quiet", "Teaching");
    teach.href = `/library/cluster/${sc.slug}#curriculum`;
    actions.append(open, procs, teach);
    card.append(head, title, desc, counts, progWrap, actions);
    clusterGrid.append(card);
  }
  for (const p of PLANNED_CLUSTERS) {
    if (sectorClusters.some((c) => c.slug === p.slug || c.code === p.code))
      continue;
    const card = el("article", "lib-cl-card is-planned");
    const head = el("div", "lib-card-head");
    head.append(
      el("span", "lib-code-tag", p.code),
      el("span", "lib-status-tag", "Planned"),
    );
    const actions = el("div", "lib-cl-actions");
    const req = el("a", "lib-btn quiet", "Request cluster");
    req.href = "/#contact";
    actions.append(req);
    card.append(
      head,
      el("h3", "lib-cl-title", p.title),
      el("p", "lib-cl-desc", p.desc),
      actions,
    );
    clusterGrid.append(card);
  }

  const secHead = el("div", "lib-sec-head");
  secHead.append(
    el(
      "h2",
      "lib-section-title",
      `Industrial clusters (${sectorClusters.length} live · ${PLANNED_CLUSTERS.length} planned)`,
    ),
    el(
      "span",
      "lib-muted lib-sec-note",
      "Cluster → Campus → Building → Floor → Object · linked with Processes & Teaching",
    ),
  );

  const levels = el("div", "lib-level-strip");
  for (const [lvl, count, hint] of [
    ["1 · Cluster", `${sectorClusters.length} live`, "Industry sector"],
    ["2 · Campus", totals.campuses ?? totals.clusters, "Factory sites"],
    ["3 · Building", totals.buildings, "Production halls"],
    ["4 · Floor", totals.floors, "Walkable storeys"],
    [
      "5 · Object",
      totals.objects.toLocaleString("en"),
      "Machines, roles, docs",
    ],
    ["Processes", totals.processes ?? processes.length, "End-to-end flows"],
    [
      "Teaching",
      `${totals.curriculum ?? curriculum.length}M · ${totals.lessons ?? academy.length}L · ${totals.formulas ?? formulas.length}F`,
      "LMS & formulas",
    ],
  ]) {
    const item = el("div", "lib-level-cell");
    item.append(
      el("small", "", lvl),
      el("b", "", String(count)),
      el("span", "", hint),
    );
    levels.append(item);
  }

  main.replaceChildren(hero, stats, secHead, clusterGrid, levels);
}

// /library/cluster/<slug> shows everything that belongs to the cluster.
export function renderClusterHome(
  indexData,
  slug,
  renderCrumbs,
  main,
  infobox,
) {
  const sectorClusters = clusterList(indexData);
  const sc = sectorClusters.find((c) => c.slug === slug) ?? sectorClusters[0];
  document.title = `${sc.code} ${sc.title} — Library — Works Tour`;
  renderCrumbs([
    { label: "Library", href: "/library" },
    { label: `${sc.code} · ${sc.title}`, href: `/library/cluster/${sc.slug}` },
  ]);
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
    el("span", "lib-kicker", `${sc.code} · LIVE CLUSTER`),
    el("h1", "", sc.title),
    el(
      "p",
      "",
      "Campuses, buildings, floors, objects, merged process flows, LMS curriculum, lessons and formulas.",
    ),
  );
  hero.append(copy);

  const stats = kpiStrip(
    [
      [sc.campusCount ?? clusters.length, "Campuses"],
      [sc.buildingCount ?? totals.buildings, "Buildings"],
      [sc.floorCount ?? totals.floors, "Floors"],
      [totals.objects.toLocaleString("en"), "Objects"],
      [totals.processes ?? processes.length, "Processes"],
      [totals.curriculum ?? curriculum.length, "Modules"],
      [totals.lessons ?? academy.length, "Lessons"],
      [totals.formulas ?? formulas.length, "Formulas"],
      [totals.checked + totals.accepted, "Reviewed"],
    ],
    "lib-home-stats",
  );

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

  main.replaceChildren(hero, stats, Object.assign(el("div", "lib-sec-head")));
  const campHead = main.lastChild;
  campHead.append(
    el("h2", "lib-section-title", `Campuses · ${sc.code} ${sc.title}`),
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
