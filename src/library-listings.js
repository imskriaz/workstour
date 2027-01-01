// Dedicated listing pages for every Library object type so every section
// has a crisp "Show all ->" destination with search/filter and compact rows.
import { el, kpiStrip, pctBar } from "./library-home.js";
import { objectStatusLabel } from "./status-object.js";
import { renderProcessTree } from "./library-process-tree.js";
import { renderCurriculumDirectory } from "./library-curriculum.js";
import { calcIconBadge, renderEngineeringToolkit } from "./library-toolkit.js";
import { hasFormulaCalculator } from "./library-formula-calc.js";
import { createShareBar } from "./share-bar.js";
import { createRequestButton } from "./library-request.js";

function inferRequestType() {
  const p = location.pathname.toLowerCase();
  if (p.includes("formula")) return "formula";
  if (p.includes("tool")) return "tool";
  if (
    p.includes("lesson") ||
    p.includes("curriculum") ||
    p.includes("academic")
  )
    return "lesson";
  if (p.includes("process")) return "process";
  if (p.includes("floor")) return "floor";
  if (p.includes("building")) return "building";
  if (p.includes("campus")) return "campus";
  if (p.includes("product")) return "product";
  if (p.includes("doc")) return "doc";
  return "object";
}

function objectRoute({ meta, code, floorCode }) {
  // Floor codes already identify the campus. Keep the building as context.
  const parts = (meta || "").split(" · ");
  if (floorCode && parts.length === 3 && parts.at(-1) === floorCode)
    parts.shift();
  return [...new Set(parts)]
    .filter((part) => part && part !== code)
    .join(" · ");
}

function head(title, kicker, _desc, crumbs, drawCrumbs, infobox, code = "") {
  document.title = `${title} — Works Tour Library`;
  drawCrumbs([{ label: "Library", href: "/library" }, ...crumbs]);
  infobox.hidden = true;
  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  if (code) top.append(el("span", `lib-code-tag is-${code.kind}`, code.text));
  top.append(el("span", "lib-kicker", kicker));
  const row = el("div", "lib-hero-row");
  const acts = el("div", "lib-cta-row");
  acts.append(
    createRequestButton({ defaultType: inferRequestType(), label: "Request" }),
    createShareBar({ url: location.href, title }),
  );
  row.append(el("h1", "", title), acts);
  hero.append(top, row);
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
      "",
      [
        { label: "Toolkit", href: "/library/tools" },
        { label: "Formulas", href: "/library/formulas" },
      ],
      drawCrumbs,
      infobox,
      { kind: "formula", text: "FRM" },
    );
    const bar = el("div", "lib-tool-bar");
    const pills = el("div", "lib-tool-pills");
    pills.setAttribute("role", "tablist");
    pills.setAttribute("aria-label", "Formula filter");
    const withCalcCount = formulas.filter((f) =>
      hasFormulaCalculator(f.id),
    ).length;
    let onlyCalc = false;
    const pillAll = el("button", "lib-tool-pill", `All (${formulas.length})`);
    pillAll.type = "button";
    const pillCalc = el(
      "button",
      "lib-tool-pill",
      `With calculator (${withCalcCount})`,
    );
    pillCalc.type = "button";
    pills.append(pillAll, pillCalc);
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter formulas, units, code…";
    qIn.setAttribute("aria-label", "Filter formulas");
    const countBadge = el("span", "lib-code-tag", String(formulas.length));
    bar.append(pills, qIn, countBadge);

    const card = el("div", "lib-dossier-card");
    const list = el("ul", "lib-ref-list");
    card.append(list);

    const draw = () => {
      pillAll.setAttribute("aria-pressed", String(!onlyCalc));
      pillCalc.setAttribute("aria-pressed", String(onlyCalc));
      const q = qIn.value.trim().toLowerCase();
      list.replaceChildren();
      let shown = 0;
      for (const f of formulas) {
        if (onlyCalc && !hasFormulaCalculator(f.id)) continue;
        if (
          q &&
          !`${f.code} ${f.name} ${f.expression} ${f.units}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        shown++;
        const li = el("li", "lib-product-row lib-tool-card");
        const left = el("div", "lib-product-main");
        left.append(el("span", "lib-kind-tag is-formula", f.code || "F"));
        const a = el("a", "lib-ref-link", f.name);
        a.href = `/library/formula/${encodeURIComponent(f.id)}`;
        left.append(a);
        if (f.expression) {
          const expr = el("code", "lib-tool-expr", f.expression);
          expr.title = f.expression;
          left.append(expr);
        }
        const meta = el("span", "lib-product-row-meta");
        if (f.units && f.units !== "dimensionless")
          meta.append(el("span", "lib-muted lib-product-cnt", f.units));
        if (hasFormulaCalculator(f.id)) meta.append(calcIconBadge());
        li.append(left, meta);
        list.append(li);
      }
      countBadge.textContent = String(shown);
      if (!shown) list.append(el("li", "lib-muted", "No matching formulas."));
    };
    pillAll.onclick = () => {
      onlyCalc = false;
      draw();
    };
    pillCalc.onclick = () => {
      onlyCalc = true;
      draw();
    };
    qIn.oninput = draw;
    draw();
    main.replaceChildren(hero, bar, card);
    return;
  }

  if (listType === "tools") {
    renderEngineeringToolkit({
      formulas,
      tools,
      calculatorCatalog,
      drawCrumbs,
      main,
      infobox,
    });
    return;
  }

  if (listType === "lessons") {
    const hero = head(
      `Lessons (${academy.length})`,
      "TEACHING CATALOGUE",
      "",
      [{ label: "Lessons", href: "/library/lessons" }],
      drawCrumbs,
      infobox,
      { kind: "lesson", text: "LSN" },
    );
    const bar = el("div", "lib-tool-bar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter lessons…";
    qIn.setAttribute("aria-label", "Filter lessons");
    const modSel = document.createElement("select");
    modSel.className = "lib-filter-select";
    modSel.setAttribute("aria-label", "Filter by module");
    modSel.add(new Option("All modules", ""));
    const mods = [
      ...new Set(academy.map((l) => l.curriculumId).filter(Boolean)),
    ].sort();
    for (const m of mods) modSel.add(new Option(`Module ${m}`, m));
    const countBadge = el("span", "lib-code-tag", String(academy.length));
    bar.append(qIn, modSel, countBadge);

    const card = el("div", "lib-dossier-card");
    const list = el("ul", "lib-ref-list");
    card.append(list);
    const draw = () => {
      const q = qIn.value.trim().toLowerCase();
      const m = modSel.value;
      list.replaceChildren();
      let shown = 0;
      for (const l of academy) {
        if (m && l.curriculumId !== m) continue;
        if (
          q &&
          !`${l.code ?? l.id} ${l.title} ${l.category}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        shown++;
        const li = el("li", "lib-product-row");
        const left = el("div", "lib-product-main");
        left.append(el("span", "lib-kind-tag is-lesson", l.code ?? l.id));
        const a = el("a", "lib-ref-link", l.title);
        a.href = `/library/lesson/${encodeURIComponent(l.id)}`;
        left.append(a);
        if (l.category) left.append(el("span", "lib-product-sub", l.category));
        const meta = el("span", "lib-product-row-meta");
        meta.append(
          el(
            "span",
            "lib-muted lib-product-cnt",
            [
              [l.stepCount, "step"],
              [l.floorCount, "floor"],
              [l.formulaIds?.length, "formula"],
            ]
              .filter(([count]) => count)
              .map(([count, what]) => `${count} ${what}${count > 1 ? "s" : ""}`)
              .join(", "),
          ),
        );
        li.append(left, meta);
        list.append(li);
      }
      countBadge.textContent = String(shown);
      if (!shown) list.append(el("li", "lib-muted", "No matching lessons."));
    };
    qIn.oninput = draw;
    modSel.onchange = draw;
    draw();
    main.replaceChildren(hero, bar, card);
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
    const bar = el("div", "lib-tool-bar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter standards…";
    const catSel = document.createElement("select");
    catSel.className = "lib-filter-select";
    for (const [val, lbl] of [
      ["", "All categories"],
      ["machine", "Machines"],
      ["equipment", "Equipment"],
      ["role", "Roles"],
      ["record", "Records"],
    ])
      catSel.add(new Option(lbl, val));
    for (const group of commons)
      if (group.id !== "commons") catSel.add(new Option(group.title, group.id));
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
          (!cat ||
            o.category === cat ||
            o.section === commons.find((group) => group.id === cat)?.title) &&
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
  const bar = el("div", "lib-tool-bar");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Search objects…";
  qIn.setAttribute("aria-label", "Search objects");
  const catSel = document.createElement("select");
  catSel.className = "lib-filter-select";
  catSel.setAttribute("aria-label", "Object category");
  for (const [val, lbl] of [
    ["all", "All categories"],
    ["machine", "Machines"],
    ["equipment", "Equipment"],
    ["role", "Roles"],
    ["record", "Records"],
  ])
    catSel.add(new Option(lbl, val));
  bar.append(qIn, catSel);
  const list = el("div", "lib-proc-flat-list lib-object-list");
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
        a.title = [r.title, r.meta].filter(Boolean).join(" · ");
        const route = objectRoute(r);
        a.append(
          el("span", "lib-proc-row-title", r.title),
          el(
            "span",
            `lib-code-tag is-${r.type}`,
            r.code || r.type.slice(0, 3).toUpperCase(),
          ),
        );
        if (route) a.append(el("small", "lib-proc-row-route", route));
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
