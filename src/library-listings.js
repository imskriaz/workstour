// Dedicated listing pages for every Library object type so every section
// has a crisp "Show all ->" destination with search/filter and compact rows.
import { el, kpiStrip, pctBar } from "./library-home.js";
import { objectStatusLabel } from "./status-object.js";
import { renderProcessTree } from "./library-process-tree.js";
import { renderCurriculumDirectory } from "./library-curriculum.js";

function head(title, kicker, desc, crumbs, drawCrumbs, infobox) {
  document.title = `${title} — Works Tour Library`;
  drawCrumbs([{ label: "Library", href: "/library" }, ...crumbs]);
  infobox.hidden = true;
  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", kicker),
    el("h1", "", title),
    el("p", "", desc),
  );
  hero.append(copy);
  return hero;
}

export function renderLibraryListing(
  indexData,
  listType,
  drawCrumbs,
  main,
  infobox,
) {
  const {
    clusters = [],
    curriculum = [],
    formulas = indexData.curriculumMeta?.formulas ?? [],
    tools = indexData.tools ?? indexData.curriculumMeta?.tools ?? [],
    calculatorCatalog = indexData.calculatorCatalog ?? [],
    academy = [],
    processes = [],
    commons = [],
    totals = {},
  } = indexData;

  if (listType === "campuses") {
    const hero = head(
      `All Campuses (${clusters.length})`,
      "CL-01 · TEXTILE & GARMENT",
      "Every manufacturing, laboratory, utility and office campus with building, floor and object counts.",
      [{ label: "Campuses", href: "/library/campuses" }],
      drawCrumbs,
      infobox,
    );
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter campuses…";
    bar.append(qIn);
    const grid = el("div", "lib-grid lib-campus-grid");
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      grid.replaceChildren();
      for (const c of clusters) {
        if (q && !`${c.code} ${c.title}`.toLowerCase().includes(q)) continue;
        const card = el("a", "lib-card lib-campus-card");
        card.href = `/library/campus/${c.slug}`;
        const h = el("div", "lib-card-head");
        h.append(
          el("span", "lib-code-tag", c.code),
          el(
            "span",
            "lib-status-tag",
            `${c.stats.accepted + c.stats.software}/${c.stats.total}`,
          ),
        );
        card.append(
          h,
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
    };
    qIn.oninput = draw;
    draw();
    main.replaceChildren(hero, bar, grid);
    return;
  }

  if (listType === "modules") {
    const hero = head(
      `Curriculum Modules (${curriculum.length})`,
      "TEACHING DIRECTORY",
      "Structured LMS role-track modules linking lessons, formulas, topics and source chapters.",
      [{ label: "Modules", href: "/library/modules" }],
      drawCrumbs,
      infobox,
    );
    main.replaceChildren(hero, renderCurriculumDirectory(curriculum, false));
    return;
  }

  if (listType === "formulas") {
    const hero = head(
      `Formulas (${formulas.length})`,
      "ENGINEERING REFERENCE",
      "All textile and manufacturing equations with units, linked modules, lessons and interactive calculators.",
      [{ label: "Formulas", href: "/library/formulas" }],
      drawCrumbs,
      infobox,
    );
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter formulas…";
    bar.append(qIn);
    const grid = el("div", "lib-grid lib-three-grid");
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      grid.replaceChildren();
      for (const f of formulas) {
        if (
          q &&
          !`${f.code} ${f.name} ${f.expression} ${f.units}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        const card = el("a", "lib-card lib-formula-card");
        card.href = `/library/formula/${encodeURIComponent(f.id)}`;
        const h = el("div", "lib-card-head");
        h.append(
          el("span", "lib-code-tag is-formula", f.code || "F"),
          el("span", "lib-status-tag", f.units || "—"),
        );
        card.append(
          h,
          el("h3", "", f.name),
          el("code", "lib-formula-expr", f.expression),
        );
        grid.append(card);
      }
    };
    qIn.oninput = draw;
    draw();
    main.replaceChildren(hero, bar, grid);
    return;
  }

  if (listType === "tools") {
    const hero = head(
      `Tools & references (${tools.length})`,
      "TEXTILE ENGINEERING TOOLKIT",
      "External calculators, waste-cascade guidance and machinery references linked to the Works Tour curriculum.",
      [{ label: "Tools & references", href: "/library/tools" }],
      drawCrumbs,
      infobox,
    );
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter tools and references…";
    bar.append(qIn);
    const grid = el("div", "lib-grid lib-three-grid");
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      grid.replaceChildren();
      for (const tool of tools) {
        if (
          q &&
          !`${tool.title} ${tool.category} ${tool.description} ${tool.source}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        const card = el("article", "lib-card lib-tool-card");
        const headRow = el("div", "lib-card-head");
        headRow.append(
          el("span", "lib-code-tag is-formula", "TOOL"),
          el("span", "lib-status-tag", tool.category || "Reference"),
        );
        const title = el("h3", "", tool.title);
        const copy = el("p", "", tool.description);
        const source = el(
          "small",
          "lib-muted",
          tool.source || "External source",
        );
        const link =
          tool.action === "open-ai-assistant"
            ? el("button", "lib-btn quiet", "Ask AI assistant")
            : el("a", "lib-btn quiet", "Open source");
        if (tool.action === "open-ai-assistant") {
          link.type = "button";
          link.dataset.toolAction = tool.action;
          link.onclick = () =>
            document.dispatchEvent(new CustomEvent("library-ai-tool"));
        } else {
          link.href = tool.sourceUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
        link.setAttribute(
          "aria-label",
          tool.action === "open-ai-assistant"
            ? `Ask AI assistant about ${tool.title}`
            : `Open ${tool.title} source`,
        );
        card.append(headRow, title, copy, source, link);
        grid.append(card);
      }
      if (!grid.children.length)
        grid.append(el("p", "lib-muted lib-tree-empty", "No matching tools."));
    };
    qIn.oninput = draw;
    draw();
    const catalog = el("details", "lib-tool-catalog");
    catalog.dataset.calculatorCount = String(calculatorCatalog.length);
    catalog.append(
      el(
        "summary",
        "lib-section-title",
        `TextileSchool calculator index (${calculatorCatalog.length})`,
      ),
    );
    const catalogList = el("div", "lib-tool-index");
    for (const calculator of calculatorCatalog) {
      const link = el("a", "lib-tool-index-link", calculator.title);
      link.href = calculator.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      catalogList.append(link);
    }
    catalog.append(catalogList);
    main.replaceChildren(hero, bar, grid, catalog);
    return;
  }

  if (listType === "lessons") {
    const hero = head(
      `Lessons (${academy.length})`,
      "TEACHING CATALOGUE",
      "Every practical and theoretical factory lesson with steps, checks, formulas and source citations.",
      [{ label: "Lessons", href: "/library/lessons" }],
      drawCrumbs,
      infobox,
    );
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter lessons…";
    const modSel = el("select");
    modSel.add(new Option("All modules", ""));
    const mods = [
      ...new Set(academy.map((l) => l.curriculumId).filter(Boolean)),
    ].sort();
    for (const m of mods) modSel.add(new Option(`Module ${m}`, m));
    bar.append(qIn, modSel);
    const grid = el("div", "lib-grid lib-three-grid");
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      const m = modSel.value;
      grid.replaceChildren();
      for (const l of academy) {
        if (m && l.curriculumId !== m) continue;
        if (
          q &&
          !`${l.code ?? l.id} ${l.title} ${l.category}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        const card = el("a", "lib-card lib-academy-card");
        card.href = `/library/lesson/${encodeURIComponent(l.id)}`;
        const h = el("div", "lib-card-head");
        h.append(
          el("span", "lib-code-tag is-lesson", l.code ?? l.id),
          el("span", "lib-status-tag", l.category || "Lesson"),
        );
        card.append(
          h,
          el("h3", "", l.title),
          el(
            "small",
            "",
            `${l.stepCount ?? 0} steps · ${l.floorCount ?? 0} floors · ${l.formulaIds?.length ?? 0} formulas`,
          ),
        );
        grid.append(card);
      }
    };
    qIn.oninput = draw;
    modSel.onchange = draw;
    draw();
    main.replaceChildren(hero, bar, grid);
    return;
  }

  if (listType === "processes") {
    const hero = head(
      `Process Flows (${processes.length})`,
      "CL-01 · END-TO-END ROUTES",
      "Compact single-row listing of every material, service, utility, sample, design and register transfer.",
      [{ label: "Processes", href: "/library/processes" }],
      drawCrumbs,
      infobox,
    );
    main.replaceChildren(
      hero,
      kpiStrip([
        [processes.length, "Total flows"],
        [[...new Set(processes.map((p) => p.type))].length, "Flow types"],
        [clusters.length, "Campuses"],
      ]),
      renderProcessTree({ processes, showHeader: false, flatCompact: true }),
    );
    return;
  }

  if (listType === "commons") {
    const allObjs = commons.flatMap((g) => g.objects ?? []);
    const hero = head(
      `Global Commons Standards (${allObjs.length})`,
      "SHARED STANDARDS REGISTER",
      "Reusable gates, safety posts, equipment, records and roles shared across campuses.",
      [{ label: "Commons", href: "/library/commons" }],
      drawCrumbs,
      infobox,
    );
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter standards…";
    const catSel = el("select");
    for (const [val, lbl] of [
      ["", "All categories"],
      ["machine", "Machines"],
      ["equipment", "Equipment"],
      ["role", "Roles"],
      ["record", "Records"],
    ])
      catSel.add(new Option(lbl, val));
    bar.append(qIn, catSel);
    const grid = el("div", "lib-grid lib-three-grid");
    const moreBtn = el(
      "button",
      "lib-btn quiet lib-load-more-row",
      "Load more",
    );
    moreBtn.type = "button";
    let limit = 60;
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      const cat = catSel.value;
      const filtered = allObjs.filter(
        (o) =>
          (!cat || o.category === cat) &&
          (!q ||
            `${o.title} ${o.section} ${o.category}`.toLowerCase().includes(q)),
      );
      grid.replaceChildren();
      for (const obj of filtered.slice(0, limit)) {
        const card = el("a", "lib-card lib-common-card");
        card.href = `/library/object/${encodeURIComponent(obj.id)}`;
        const h = el("div", "lib-card-head");
        h.append(
          el("span", "lib-code-tag", obj.category.toUpperCase()),
          el("span", "lib-status-tag", objectStatusLabel(obj)),
        );
        card.append(h, el("h3", "", obj.title), el("small", "", obj.section));
        grid.append(card);
      }
      moreBtn.hidden = filtered.length <= limit;
      moreBtn.textContent = `Load more (${Math.min(limit, filtered.length)} / ${filtered.length})`;
    };
    qIn.oninput = () => {
      limit = 60;
      draw();
    };
    catSel.onchange = () => {
      limit = 60;
      draw();
    };
    moreBtn.onclick = () => {
      limit += 60;
      draw();
    };
    draw();
    main.replaceChildren(hero, bar, grid, moreBtn);
    return;
  }

  // /library/objects — live server-backed object search across all 14,008 entries
  const hero = head(
    `Objects Registry (${(totals.objects ?? 0).toLocaleString("en")})`,
    "ALL CATEGORIES",
    "Search every machine, equipment unit, role and record across all 21 campuses and 489 floors.",
    [{ label: "Objects", href: "/library/objects" }],
    drawCrumbs,
    infobox,
  );
  const bar = el("div", "lib-list-toolbar");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Search machines, equipment, roles, records…";
  const catSel = el("select");
  for (const [val, lbl] of [
    ["all", "All categories"],
    ["machine", "Machines"],
    ["equipment", "Equipment"],
    ["role", "Roles"],
    ["record", "Records"],
  ])
    catSel.add(new Option(lbl, val));
  bar.append(qIn, catSel);
  const list = el("div", "lib-proc-flat-list");
  let timer = 0;
  const run = async () => {
    list.replaceChildren(el("p", "lib-muted", "Searching…"));
    try {
      const q = qIn.value.trim() || "a";
      const res = await fetch(
        `/api/library/search?q=${encodeURIComponent(q)}&category=${encodeURIComponent(catSel.value)}&limit=80`,
        { cache: "no-store" },
      );
      const data = await res.json();
      list.replaceChildren();
      if (!data.results?.length) {
        list.append(el("p", "lib-muted", "No matching objects."));
        return;
      }
      for (const r of data.results) {
        const a = el("a", "lib-card lib-process-card is-row");
        a.href = `/library/${r.type}/${encodeURIComponent(r.id)}`;
        a.append(
          el(
            "span",
            `lib-code-tag is-${r.type}`,
            r.code || r.type.slice(0, 3).toUpperCase(),
          ),
          el("span", "lib-proc-row-title", r.title),
          el("small", "lib-proc-row-route", r.meta || ""),
        );
        list.append(a);
      }
    } catch {
      list.replaceChildren(el("p", "lib-muted", "Search unavailable."));
    }
  };
  qIn.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(run, 180);
  };
  catSel.onchange = run;
  run();
  main.replaceChildren(hero, bar, list);
}
