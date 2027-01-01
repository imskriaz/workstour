// Works Tour native interactive Engineering Toolkit (/library/tools).
// Built-in calculators run client-side from Works Tour formula definitions;
// external catalogues remain secondary, collapsed footnotes for reference only.
import { el } from "./library-home.js";
import { renderFormulaCalculator } from "./library-formula-calc.js";

const TOOL_SPECS = [
  {
    id: "cotton-count-to-tex",
    cat: "Yarn",
    title: "Ne to Tex Converter",
    desc: "Convert English cotton count to metric linear density (tex).",
  },
  {
    id: "denier-to-tex",
    cat: "Yarn",
    title: "Denier to Tex",
    desc: "Convert filament denier directly to tex.",
  },
  {
    id: "yarn-count-nm",
    cat: "Yarn",
    title: "Metric Count (Nm)",
    desc: "Calculate Nm from yarn length and mass.",
  },
  {
    id: "twist-multiplier",
    cat: "Yarn",
    title: "Twist Multiplier (TM)",
    desc: "Check ring-spun TM from turns per inch and Ne.",
  },
  {
    id: "fabric-gsm",
    cat: "Fabric",
    title: "Fabric GSM",
    desc: "Compute areal density (g/m²) from cutter mass and area.",
  },
  {
    id: "fabric-cover-factor",
    cat: "Fabric",
    title: "Cover Factor",
    desc: "Evaluate woven tightness from warp/weft counts and density.",
  },
  {
    id: "fabric-yield",
    cat: "Fabric",
    title: "Fabric Yield",
    desc: "Convert GSM and width into linear yield per kg.",
  },
  {
    id: "fabric-consumption",
    cat: "Garment",
    title: "Fabric Consumption",
    desc: "Estimate per-garment fabric use from marker plan.",
  },
  {
    id: "marker-efficiency",
    cat: "Garment",
    title: "Marker Efficiency",
    desc: "Compare pattern area against total marker area.",
  },
  {
    id: "smv-capacity",
    cat: "Garment",
    title: "Line Capacity (SAM)",
    desc: "Estimate theoretical shift pieces from operators and SAM.",
  },
  {
    id: "dyeing-liquor-ratio",
    cat: "Dyeing",
    title: "Dye Liquor Ratio",
    desc: "Compute bath volume required for a batch mass.",
  },
  {
    id: "owf-percent",
    cat: "Dyeing",
    title: "% OWF Dose",
    desc: "Translate percentage-on-weight-of-fibre into grams.",
  },
  {
    id: "chemical-gpl",
    cat: "Dyeing",
    title: "Chemical g/L Dose",
    desc: "Calculate total chemical mass from bath volume and g/L.",
  },
  {
    id: "shade-percent",
    cat: "Dyeing",
    title: "Shade Concentration",
    desc: "Check dyestuff shade percentage against batch weight.",
  },
  {
    id: "four-point-score",
    cat: "Quality",
    title: "4-Point Fabric Score",
    desc: "Penalty points per 100 sq yd for woven inspection.",
  },
  {
    id: "aql-defect-rate",
    cat: "Quality",
    title: "AQL Defect Rate",
    desc: "Calculate sample defect percentage against lot checks.",
  },
  {
    id: "dhu",
    cat: "Quality",
    title: "DHU Check",
    desc: "Defects per hundred units for sewing floor QA.",
  },
  {
    id: "dimensional-shrinkage",
    cat: "Quality",
    title: "Shrinkage %",
    desc: "Measure warp or weft dimensional change after wash.",
  },
  {
    id: "titration-concentration",
    cat: "Quality",
    title: "Lab Titration",
    desc: "Calculate solution concentration from titration endpoint.",
  },
  {
    id: "line-efficiency",
    cat: "Production",
    title: "Line Efficiency",
    desc: "Track earned minutes over available operator minutes.",
  },
  {
    id: "cost-per-piece",
    cat: "Production",
    title: "Cost per Piece",
    desc: "Unit garment cost across material, CM and overhead.",
  },
  {
    id: "waste-percent",
    cat: "Waste",
    title: "Waste %",
    desc: "Measure stage material loss as a share of input.",
  },
  {
    id: "waste-cost-per-kg",
    cat: "Waste",
    title: "Waste Cost / kg",
    desc: "Quantify financial loss per kg of recoverable waste.",
  },
  {
    id: "energy-per-kg",
    cat: "Waste",
    title: "Energy / kg",
    desc: "Specific kWh consumption per kg of output.",
  },
  {
    id: "water-per-kg",
    cat: "Waste",
    title: "Water / kg",
    desc: "Wet-processing water intensity per kg of fabric.",
  },
];

const CASCADE_STAGES = [
  { key: "blowroom", label: "Blowroom", loss: 4.5 },
  { key: "carding", label: "Carding", loss: 5.5 },
  { key: "drawing", label: "Drawing", loss: 0.8 },
  { key: "combing", label: "Combing", loss: 14.0 },
  { key: "winding", label: "Winding", loss: 1.2 },
];

function buildWasteCascadeCard() {
  const card = el("article", "lib-card lib-tool-card lib-tool-cascade");
  card.id = "waste-cascade";
  const head = el("div", "lib-card-head");
  head.append(
    el("span", "lib-code-tag is-formula", "INTERACTIVE"),
    el("span", "lib-status-tag", "Spinning · Waste"),
  );
  const title = el("h3", "", "Spinning Waste Cascade");
  const desc = el(
    "p",
    "",
    "Native Works Tour stage-by-stage yield & material-loss estimator from opening through winding.",
  );

  const topRow = el("div", "lib-calc-grid");
  const state = { mass: 1000, rate: 2.6 };
  const makeTop = (lbl, key, step) => {
    const f = el("label", "lib-calc-field");
    f.append(el("span", "", lbl));
    const inp = document.createElement("input");
    inp.type = "number";
    inp.min = "0";
    inp.step = String(step);
    inp.value = String(state[key]);
    inp.oninput = () => {
      state[key] = Math.max(0, Number(inp.value) || 0);
      paint();
    };
    f.append(inp);
    return f;
  };
  topRow.append(
    makeTop("Input (kg)", "mass", 50),
    makeTop("Cotton ($/kg)", "rate", 0.1),
  );

  const tableWrap = el("div", "lib-table-scroll");
  const tbl = el("table", "lib-mat-table lib-cascade-tbl");
  const thead = el("thead");
  const hr = el("tr");
  for (const h of ["Stage", "Loss %", "In (kg)", "Waste (kg)", "Out (kg)"])
    hr.append(el("th", "", h));
  thead.append(hr);
  const tbody = el("tbody");
  tbl.append(thead, tbody);
  tableWrap.append(tbl);

  const summary = el("div", "lib-calc-head lib-cascade-sum");
  const yieldEl = el("strong", "lib-calc-out", "—");
  const costEl = el("span", "lib-muted", "—");
  summary.append(yieldEl, costEl);

  const losses = Object.fromEntries(CASCADE_STAGES.map((s) => [s.key, s.loss]));
  const rows = CASCADE_STAGES.map((s) => {
    const tr = el("tr");
    const tdName = el("td", "", s.label);
    const tdPct = el("td");
    const inp = document.createElement("input");
    inp.type = "number";
    inp.min = "0";
    inp.max = "60";
    inp.step = "0.1";
    inp.value = String(s.loss);
    inp.className = "lib-cascade-in";
    inp.setAttribute("aria-label", `${s.label} loss percent`);
    inp.oninput = () => {
      losses[s.key] = Math.min(60, Math.max(0, Number(inp.value) || 0));
      paint();
    };
    tdPct.append(inp);
    const tdIn = el("td", "num");
    const tdLoss = el("td", "num");
    const tdOut = el("td", "num");
    tr.append(tdName, tdPct, tdIn, tdLoss, tdOut);
    tbody.append(tr);
    return { key: s.key, tdIn, tdLoss, tdOut };
  });

  const paint = () => {
    let cur = state.mass;
    for (const r of rows) {
      const pct = losses[r.key] ?? 0;
      const lossKg = (cur * pct) / 100;
      const next = cur - lossKg;
      r.tdIn.textContent = cur.toFixed(1);
      r.tdLoss.textContent = lossKg.toFixed(1);
      r.tdOut.textContent = next.toFixed(1);
      cur = next;
    }
    const totalLoss = state.mass - cur;
    const yieldPct = state.mass > 0 ? (cur / state.mass) * 100 : 0;
    yieldEl.textContent = `${yieldPct.toFixed(1)}% yield · ${cur.toFixed(1)} kg`;
    costEl.textContent = `Loss: ${totalLoss.toFixed(1)} kg ($${(totalLoss * state.rate).toFixed(0)})`;
  };
  paint();
  card.append(head, title, desc, topRow, tableWrap, summary);
  return card;
}

const AI_CARDS = [
  {
    id: "ai-textile-tutor",
    title: "AI Textile Tutor",
    desc: "Explain any formula, process or floor record using Works Tour Library context.",
  },
  {
    id: "ai-source-reviewer",
    title: "AI Source & Model Reviewer",
    desc: "Compare named sources, spot missing evidence and draft a review checklist.",
  },
];

export function renderEngineeringToolkit({
  tools = [],
  calculatorCatalog = [],
  drawCrumbs,
  main,
  infobox,
}) {
  document.title = "Engineering Toolkit — Works Tour Library";
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Toolkit", href: "/library/tools" },
  ]);
  infobox.hidden = true;

  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", "WORKS TOUR TOOLKIT"),
    el("h1", "", "Engineering Toolkit & Calculators"),
    el(
      "p",
      "",
      "Run built-in textile, dyeing, garment, quality and waste calculators right here. External catalogues are kept collapsed below as reference notes.",
    ),
  );
  hero.append(copy);

  const cats = [
    "All",
    "Yarn",
    "Fabric",
    "Dyeing",
    "Garment",
    "Quality",
    "Production",
    "Waste",
    "AI",
  ];
  let activeCat = "All";

  const bar = el("div", "lib-tool-bar");
  const pills = el("div", "lib-tool-pills");
  pills.setAttribute("role", "tablist");
  pills.setAttribute("aria-label", "Tool categories");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Filter built-in tools…";
  qIn.setAttribute("aria-label", "Filter built-in tools");
  const countBadge = el("span", "lib-code-tag", "0");
  bar.append(pills, qIn, countBadge);

  const cascadeHost = el("div", "lib-tool-featured");
  const cascadeCard = buildWasteCascadeCard();
  cascadeHost.append(cascadeCard);

  const grid = el("div", "lib-grid lib-tool-grid");

  const buildAiCard = (item) => {
    const card = el("article", "lib-card lib-tool-card is-ai");
    card.id = item.id;
    const h = el("div", "lib-card-head");
    h.append(
      el("span", "lib-code-tag is-curriculum", "AI"),
      el("span", "lib-status-tag", "Guided"),
    );
    const btn = el(
      "button",
      "lib-btn quiet lib-tool-ai-btn",
      "Ask AI assistant",
    );
    btn.type = "button";
    btn.dataset.toolAction = "open-ai-assistant";
    btn.onclick = () =>
      document.dispatchEvent(new CustomEvent("library-ai-tool"));
    card.append(h, el("h3", "", item.title), el("p", "", item.desc), btn);
    return card;
  };

  const paint = () => {
    const q = qIn.value.trim().toLowerCase();
    for (const p of pills.children)
      p.setAttribute("aria-pressed", String(p.dataset.cat === activeCat));

    const showCascade =
      (activeCat === "All" || activeCat === "Waste") &&
      (!q ||
        "spinning waste cascade opening carding drawing combing winding loss cost".includes(
          q,
        ));
    cascadeHost.hidden = !showCascade;

    grid.replaceChildren();
    let shown = showCascade ? 1 : 0;

    if (activeCat !== "AI") {
      for (const spec of TOOL_SPECS) {
        if (activeCat !== "All" && spec.cat !== activeCat) continue;
        if (
          q &&
          !`${spec.title} ${spec.cat} ${spec.desc} ${spec.id}`
            .toLowerCase()
            .includes(q)
        )
          continue;
        const calc = renderFormulaCalculator(spec.id);
        if (!calc) continue;
        const card = el("article", "lib-card lib-tool-card");
        card.id = spec.id;
        const h = el("div", "lib-card-head");
        const fLink = el("a", "lib-tool-flink", "Formula →");
        fLink.href = `/library/formula/${encodeURIComponent(spec.id)}`;
        h.append(el("span", "lib-code-tag is-formula", spec.cat), fLink);
        card.append(h, el("h3", "", spec.title), el("p", "", spec.desc), calc);
        grid.append(card);
        shown++;
      }
    }

    if (activeCat === "All" || activeCat === "AI") {
      for (const ai of AI_CARDS) {
        if (
          q &&
          !`${ai.title} ${ai.desc} ai assistant`.toLowerCase().includes(q)
        )
          continue;
        grid.append(buildAiCard(ai));
        shown++;
      }
    }

    countBadge.textContent = String(shown);
    if (!shown)
      grid.append(el("p", "lib-muted", "No matching built-in tools."));
  };

  for (const cat of cats) {
    const b = el("button", "lib-tool-pill", cat);
    b.type = "button";
    b.dataset.cat = cat;
    b.setAttribute("aria-pressed", String(cat === activeCat));
    b.onclick = () => {
      activeCat = cat;
      paint();
    };
    pills.append(b);
  }
  qIn.oninput = paint;
  paint();

  // Secondary collapsed reference-only footnotes (never framed as Works Tour tools)
  const extLinks = tools.filter((t) => /^https?:\/\//.test(t.sourceUrl || ""));
  const catalog = el("details", "lib-tool-catalog");
  catalog.dataset.calculatorCount = String(calculatorCatalog.length);
  catalog.append(
    el(
      "summary",
      "lib-section-title",
      `External reference index (${calculatorCatalog.length} topics · reference only)`,
    ),
  );
  const note = el(
    "p",
    "lib-muted lib-tool-ref-note",
    "Third-party references kept strictly as reading/checking footnotes while native Works Tour calculators are expanded.",
  );
  catalog.append(note);
  if (extLinks.length) {
    const extRow = el("div", "lib-tool-ext-row");
    for (const ref of extLinks) {
      const a = el("a", "lib-tool-index-link", `${ref.title} ↗`);
      a.href = ref.sourceUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      extRow.append(a);
    }
    catalog.append(extRow);
  }
  const refSearch = el("input", "lib-tool-ref-search");
  refSearch.type = "search";
  refSearch.placeholder = "Search reference index…";
  refSearch.setAttribute("aria-label", "Search external reference index");
  const catalogList = el("div", "lib-tool-index");
  const paintRefs = () => {
    const q = refSearch.value.trim().toLowerCase();
    catalogList.replaceChildren();
    const matches = q
      ? calculatorCatalog.filter((c) => c.title.toLowerCase().includes(q))
      : calculatorCatalog.slice(0, 60);
    for (const calculator of matches) {
      const link = el("a", "lib-tool-index-link", calculator.title);
      link.href = calculator.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      catalogList.append(link);
    }
    if (!q && calculatorCatalog.length > 60) {
      catalogList.append(
        el(
          "span",
          "lib-muted lib-tool-ref-more",
          `Showing 60 of ${calculatorCatalog.length} — type to search all.`,
        ),
      );
    }
  };
  refSearch.oninput = paintRefs;
  paintRefs();
  catalog.append(refSearch, catalogList);

  main.replaceChildren(hero, bar, cascadeHost, grid, catalog);
}
