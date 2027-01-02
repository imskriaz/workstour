// Polished, ultra-compact Library home dashboard & shared DOM helpers.
import { createRequestButton } from "./library-request.js";
import { createShareBar } from "./share-bar.js";
import { renderProcessTree } from "./library-process-tree.js";
import { objectStatusLabel } from "./status-object.js";
import { renderCurriculumDirectory } from "./library-curriculum.js";
import { CAMPUS_SCOPE_NOTE } from "../core/campus-scope.js";
import { SECTORS } from "../core/visit-clusters.js";

const PLANNED = SECTORS.filter((sector) => sector.planned);

export function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function libraryHero(
  title,
  { tags = [], request, link, shareTitle = document.title, home = false } = {},
) {
  const hero = el("section", home ? "lib-hero lib-home-hero" : "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(...tags);
  const titleRow = el("div", "lib-hero-title-row");
  titleRow.append(el("h1", "", title), top);
  const row = el("div", "lib-hero-row");
  const actions = el("div", "lib-cta-row");
  if (request) actions.append(createRequestButton({ defaultType: request }));
  if (link) actions.append(link);
  actions.append(createShareBar({ title: shareTitle }));
  row.append(actions);
  hero.append(titleRow, row);
  return hero;
}

export function pendingView(message, productsHref) {
  const line = el("p", "lib-viewer-box lib-view-pending");
  if (message) {
    line.textContent = message;
  } else if (productsHref) {
    line.append(el("strong", "", "3D view pending"), " ");
    const link = el("a", "", "Products & models");
    link.href = productsHref;
    line.append(link);
  } else {
    line.textContent = "3D view and installation evidence pending";
  }
  return line;
}

export function pctBar(done, total) {
  if (!done || !total) return null;
  const bar = el("div", "lib-progress");
  const fill = el("i");
  fill.style.width = `${Math.round((done / total) * 100)}%`;
  bar.append(fill);
  return bar;
}

export function joinedRow({ href, code, title, meta, done = 0, total = 0 }) {
  const row = el("a", "lib-joined-row");
  row.href = href;
  row.title = [code, title, meta].filter(Boolean).join(" · ");
  const head = el("span", "lib-joined-head");
  head.append(el("span", "lib-code-tag", code));
  if (meta) head.append(el("span", "lib-joined-meta", meta));
  row.append(head, el("span", "lib-joined-name", title));
  const bar = pctBar(done, total);
  if (bar) row.append(bar);
  return row;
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

  const hero = libraryHero("Industrial Cluster Library", { home: true });
  const clusterGrid = el("div", "lib-cluster-grid");
  for (const sc of sectorClusters) {
    const reviewed = (totals.checked ?? 0) + (totals.accepted ?? 0);
    const totalObj = sc.objectCount ?? totals.objects ?? 0;
    const card = el("article", "lib-cl-card is-live");
    const head = el("div", "lib-card-head");
    const titleGroup = el("div", "lib-cl-head-left");
    titleGroup.append(
      el("span", "lib-code-tag", sc.code),
      el("h3", "lib-cl-title", sc.title),
    );
    head.append(titleGroup, el("span", "lib-status-tag is-live", "Live"));
    const desc = el(
      "p",
      "lib-cl-desc",
      sc.description ||
        "End-to-end spinning, weaving, knitting, dyeing, finishing, garmenting, laboratory, depot and office digital twin campuses.",
    );
    const counts = kpiStrip(
      [
        [sc.campusCount, "Campuses"],
        [sc.buildingCount, "Buildings"],
        [sc.floorCount, "Floors"],
        [totalObj.toLocaleString("en"), "Objects"],
        [totals.processes ?? processes.length, "Processes"],
        [totals.curriculum ?? curriculum.length, "Modules"],
        [totals.lessons ?? academy.length, "Lessons"],
        [totals.formulas ?? formulas.length, "Formulas"],
        [reviewed, "Reviewed"],
      ],
      "lib-home-stats",
    );
    const actions = el("div", "lib-cl-actions");
    const open = el("a", "lib-btn", "Open cluster");
    open.href = `/library/cluster/${sc.slug}`;
    const procs = el("a", "lib-btn quiet", "Processes");
    procs.href = `/library/cluster/${sc.slug}#processes`;
    const teach = el("a", "lib-btn quiet", "Teaching");
    teach.href = `/library/cluster/${sc.slug}#curriculum`;
    const prods = el("a", "lib-btn quiet", "Products");
    prods.href = "/products";
    const tools = el("a", "lib-btn quiet", "Toolkit");
    tools.href = "/library/tools";
    const docs = el("a", "lib-btn quiet", "Docs");
    docs.href = "/docs";
    actions.append(open, procs, teach, prods, tools, docs);
    card.append(head, desc, counts, actions);
    clusterGrid.append(card);
  }
  for (const p of PLANNED) {
    if (sectorClusters.some((c) => c.slug === p.slug || c.code === p.code))
      continue;
    const card = el("article", "lib-cl-card is-planned");
    const head = el("div", "lib-card-head");
    const titleGroup = el("div", "lib-cl-head-left");
    titleGroup.append(
      el("span", "lib-code-tag", p.code),
      el("h3", "lib-cl-title", p.title),
    );
    const req = el("a", "lib-btn quiet lib-cl-ask", "Ask for it");
    req.href = "/#contact";
    head.append(titleGroup, req);
    card.append(head, el("p", "lib-cl-desc", p.description));
    clusterGrid.append(card);
  }

  const secHead = el("div", "lib-sec-head");
  secHead.append(
    el(
      "h2",
      "lib-section-title",
      `Industrial clusters (${sectorClusters.length} live · ${PLANNED.length} planned)`,
    ),
  );
  const nodes = [hero, secHead, clusterGrid];
  const clusters = indexData.clusters ?? [];
  if (clusters.length) {
    const live = sectorClusters[0];
    const campHead = el("div", "lib-sec-head-row");
    campHead.append(
      el(
        "h2",
        "lib-section-title",
        `Campuses · ${live?.code ?? "CL-01"} (${clusters.length})`,
      ),
      Object.assign(el("a", "lib-show-all-link", "Show all →"), {
        href: "/library/campuses",
      }),
    );
    const campGrid = el("div", "lib-joined-grid");
    for (const c of clusters) {
      campGrid.append(
        joinedRow({
          href: `/library/campus/${c.slug}`,
          code: c.code,
          title: c.title,
          meta: `${c.buildingCount} bldg · ${c.floorCount} fl`,
          done: (c.stats?.accepted ?? 0) + (c.stats?.software ?? 0),
          total: c.stats?.total ?? 0,
        }),
      );
    }
    nodes.push(campHead, campGrid);
  }
  main.replaceChildren(...nodes);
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
    tools = indexData.tools ?? indexData.curriculumMeta?.tools ?? [],
  } = indexData;

  const hero = libraryHero(sc.title, {
    home: true,
    tags: [
      el("span", "lib-code-tag", sc.code),
      el("span", "lib-status-tag is-live", "Live"),
    ],
  });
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

  const grid = el("div", "lib-joined-grid");
  for (const c of clusters) {
    grid.append(
      joinedRow({
        href: `/library/campus/${c.slug}`,
        code: c.code,
        title: c.title,
        meta: `${c.buildingCount} bldg · ${c.floorCount} fl`,
        done: c.stats.accepted + c.stats.software,
        total: c.stats.total,
      }),
    );
  }

  const secHeadRow = (title, href, label = "Show all →") => {
    const row = el("div", "lib-sec-head-row");
    row.append(el("h2", "lib-section-title", title));
    if (href) {
      const a = el("a", "lib-show-all-link", label);
      a.href = href;
      row.append(a);
    }
    return row;
  };

  const horizontalStrip = (
    items,
    renderCard,
    allHref,
    totalCount,
    step = 10,
  ) => {
    const strip = el("div", "lib-hstrip");
    let shown = Math.min(step, items.length);
    const draw = () => {
      strip.replaceChildren(...items.slice(0, shown).map(renderCard));
      if (shown < items.length) {
        const more = el("button", "lib-hstrip-more");
        more.type = "button";
        const remain = items.length - shown;
        more.append(
          el("span", "", `Load more +${Math.min(step, remain)}`),
          el("small", "", `${shown} / ${totalCount}`),
        );
        more.onclick = () => {
          shown = Math.min(items.length, shown + step);
          draw();
        };
        strip.append(more);
      } else if (allHref && totalCount > shown) {
        const all = el("a", "lib-hstrip-more");
        all.href = allHref;
        all.append(
          el("span", "", "Show all →"),
          el("small", "", `${totalCount} total`),
        );
        strip.append(all);
      }
    };
    draw();
    return strip;
  };

  main.replaceChildren(
    hero,
    stats,
    secHeadRow(
      `Campuses · ${sc.code} ${sc.title} (${clusters.length})`,
      "/library/campuses",
    ),
  );
  const scopeNote = el("p", "lib-muted lib-sec-note", CAMPUS_SCOPE_NOTE);
  scopeNote.id = "campus-scope-note";
  main.append(scopeNote, grid);

  if (curriculum.length) main.append(renderCurriculumDirectory(curriculum));
  if (formulas.length) {
    const fSec = el("section", "lib-formulas-sec");
    fSec.id = "formulas";
    fSec.append(
      secHeadRow(`Formulas (${formulas.length})`, "/library/formulas"),
      horizontalStrip(
        formulas,
        (f) => {
          const card = el("a", "lib-card lib-formula-card");
          card.href = `/library/formula/${encodeURIComponent(f.id)}`;
          card.title = `${f.code ?? f.id} · ${f.name}: ${f.expression}`;
          const head = el("div", "lib-card-head");
          head.append(
            el("span", "lib-code-tag is-formula", f.code || "F"),
            el("span", "lib-status-tag", f.units || "—"),
          );
          card.append(
            head,
            el("h3", "", f.name),
            el("code", "lib-formula-expr", f.expression),
          );
          return card;
        },
        "/library/formulas",
        formulas.length,
        8,
      ),
    );
    main.append(fSec);
  }
  if (tools.length) {
    const toolsSec = el("section", "lib-tools-sec");
    toolsSec.id = "tools";
    toolsSec.append(
      secHeadRow(`Toolkit & calculators (${tools.length})`, "/library/tools"),
      horizontalStrip(
        tools.filter((t) => !/^https?:\/\//.test(t.sourceUrl || "")),
        (tool) => {
          const card = el("a", "lib-card lib-tool-card");
          card.href =
            tool.id === "waste-cascade" ||
            String(tool.sourceUrl || "").startsWith("/library/")
              ? `/library/tools#${encodeURIComponent(tool.id)}`
              : "/library/tools";
          card.title = tool.title;
          const head = el("div", "lib-card-head");
          head.append(
            el("span", "lib-code-tag is-formula", "TOOL"),
            el("span", "lib-status-tag", tool.category || "Built-in"),
          );
          card.append(
            head,
            el("h3", "", tool.title),
            el("p", "", tool.description),
          );
          return card;
        },
        "/library/tools",
        tools.length,
        4,
      ),
    );
    main.append(toolsSec);
  }

  const folds = el("div", "lib-ov-folds lib-home-folds");
  if (academy.length) {
    const sec = el("section", "lib-academy-sec");
    sec.id = "academy";
    sec.append(
      secHeadRow(`Lessons (${academy.length})`, "/library/lessons"),
      horizontalStrip(
        academy,
        (l) => {
          const card = el("a", "lib-card lib-academy-card");
          card.href = `/library/lesson/${encodeURIComponent(l.id)}`;
          card.title = `${l.code ?? l.id} · ${l.title}`;
          const head = el("div", "lib-card-head");
          head.append(
            el("span", "lib-code-tag is-lesson", l.code ?? l.id),
            el("span", "lib-status-tag", l.category || "Lesson"),
          );
          card.append(
            head,
            el("h3", "", l.title),
            el(
              "small",
              "",
              `${l.stepCount ?? 0} steps · ${l.floorCount ?? 0} floors`,
            ),
          );
          return card;
        },
        "/library/lessons",
        academy.length,
        8,
      ),
    );
    main.append(sec);
  }
  if (processes.length) {
    const pHead = secHeadRow(
      `Process flows (${processes.length})`,
      "/library/processes",
    );
    const det = el("details", "lib-ov-fold");
    det.id = "processes";
    det.append(
      el(
        "summary",
        "lib-ov-fold-head",
        `Process tree · ${processes.length} flows (compact 1-row)`,
      ),
    );
    const body = el("div", "lib-ov-fold-body");
    body.append(
      renderProcessTree({
        processes,
        showHeader: false,
        flatCompact: true,
      }),
    );
    det.append(body);
    folds.append(det);
    main.append(pHead, folds);
  }
  if (commons?.[0]?.objects?.length) {
    const allCommon = commons.flatMap((group) => group.objects);
    const cSec = el("section", "lib-commons-sec");
    cSec.id = "commons";
    cSec.append(
      secHeadRow(
        `Global Commons Standards (${allCommon.length})`,
        "/library/commons",
      ),
      horizontalStrip(
        allCommon,
        (obj) => {
          const card = el("a", "lib-card lib-common-card");
          card.href = `/library/object/${encodeURIComponent(obj.id)}`;
          card.title = `${obj.title} — ${obj.section}`;
          const head = el("div", "lib-card-head");
          const stShort = String(objectStatusLabel(obj) || "")
            .replace(/software checked/i, "Checked")
            .slice(0, 12);
          head.append(
            el("span", "lib-code-tag", obj.category.slice(0, 4).toUpperCase()),
            el("span", "lib-status-tag", stShort),
          );
          card.append(
            head,
            el("h3", "", obj.title),
            el("small", "", obj.section),
          );
          return card;
        },
        "/library/commons",
        allCommon.length,
        12,
      ),
    );
    main.append(cSec);
  }
}
