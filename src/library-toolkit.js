// Compact native Works Tour Engineering Toolkit list (/library/tools).
// Each formula calculator opens its dedicated /library/formula/:id page;
// multi-stage Spinning Waste Cascade opens inline when selected; zero external links.
import { el } from "./library-home.js";
import { hasFormulaCalculator } from "./library-formula-calc.js";
import { createShareBar } from "./share-bar.js";
import {
  buildCarbonEstimator,
  buildCostingSheet,
  buildDyeingLab,
  buildFabricAdvisor,
  buildFaultDiagnostics,
} from "./library-workbenches.js";
import {
  buildAqlInspector,
  buildCartonCbm,
  buildSteamStenter,
  buildThreadEstimator,
  buildUnitConverter,
  buildWarpingSizing,
} from "./library-workbenches-std.js";
import { createRequestButton } from "./library-request.js";

function svgBadge(kind, title, pathMarkup) {
  const badge = document.createElement("span");
  badge.className = `lib-icon-badge is-${kind}`;
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", title);
  badge.title = title;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = pathMarkup;
  badge.append(svg);
  return badge;
}

export function calcIconBadge() {
  return svgBadge(
    "calc",
    "Interactive calculator viewer",
    '<rect x="2.5" y="1.75" width="11" height="12.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.35"/><path d="M5 4.5h6M5 7.5h1.5M9.5 7.5H11M5 10h1.5M9.5 10H11M5 12.2h6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
  );
}

export function toolIconBadge() {
  return svgBadge(
    "tool",
    "Interactive workbench",
    '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".55"/><circle cx="6" cy="4.5" r="1.5" fill="currentColor"/><circle cx="10.5" cy="8" r="1.5" fill="currentColor"/><circle cx="5.5" cy="11.5" r="1.5" fill="currentColor"/>',
  );
}

const TOOL_SPECS = [
  {
    id: "cotton-count-to-tex",
    cat: "Yarn",
    title: "Ne to Tex Converter",
    href: "/library/formula/cotton-count-to-tex",
  },
  {
    id: "denier-to-tex",
    cat: "Yarn",
    title: "Denier to Tex",
    href: "/library/formula/denier-to-tex",
  },
  {
    id: "yarn-count-nm",
    cat: "Yarn",
    title: "Metric Count (Nm)",
    href: "/library/formula/yarn-count-nm",
  },
  {
    id: "twist-multiplier",
    cat: "Yarn",
    title: "Twist Multiplier (TM)",
    href: "/library/formula/twist-multiplier",
  },
  {
    id: "ne-to-nm",
    cat: "Yarn",
    title: "Ne to Metric Count (Nm)",
    href: "/library/formula/ne-to-nm",
  },
  {
    id: "knit-loop-length",
    cat: "Knitting",
    title: "Knit Loop Length",
    href: "/library/formula/knit-loop-length",
  },
  {
    id: "knit-stitch-density",
    cat: "Knitting",
    title: "Knit Stitch Density",
    href: "/library/formula/knit-stitch-density",
  },
  {
    id: "loom-pick-rate",
    cat: "Weaving",
    title: "Loom Linear Output",
    href: "/library/formula/loom-pick-rate",
  },
  {
    id: "fabric-gsm",
    cat: "Fabric",
    title: "Fabric GSM",
    href: "/library/formula/fabric-gsm",
  },
  {
    id: "fabric-cover-factor",
    cat: "Fabric",
    title: "Cover Factor",
    href: "/library/formula/fabric-cover-factor",
  },
  {
    id: "fabric-yield",
    cat: "Fabric",
    title: "Fabric Yield",
    href: "/library/formula/fabric-yield",
  },
  {
    id: "fabric-consumption",
    cat: "Garment",
    title: "Fabric Consumption",
    href: "/library/formula/fabric-consumption",
  },
  {
    id: "marker-efficiency",
    cat: "Garment",
    title: "Marker Efficiency",
    href: "/library/formula/marker-efficiency",
  },
  {
    id: "smv-capacity",
    cat: "Garment",
    title: "Line Capacity (SAM)",
    href: "/library/formula/smv-capacity",
  },
  {
    id: "sam-standard-minute",
    cat: "Garment",
    title: "SAM (Standard Allowed Minute)",
    href: "/library/formula/sam-standard-minute",
  },
  {
    id: "line-target-hourly",
    cat: "Garment",
    title: "Hourly Sewing Line Target",
    href: "/library/formula/line-target-hourly",
  },
  {
    id: "dyeing-liquor-ratio",
    cat: "Dyeing",
    title: "Dye Liquor Ratio",
    href: "/library/formula/dyeing-liquor-ratio",
  },
  {
    id: "owf-percent",
    cat: "Dyeing",
    title: "% OWF Dose",
    href: "/library/formula/owf-percent",
  },
  {
    id: "chemical-gpl",
    cat: "Dyeing",
    title: "Chemical g/L Dose",
    href: "/library/formula/chemical-gpl",
  },
  {
    id: "shade-percent",
    cat: "Dyeing",
    title: "Shade Concentration",
    href: "/library/formula/shade-percent",
  },
  {
    id: "four-point-score",
    cat: "Quality",
    title: "4-Point Fabric Score",
    href: "/library/formula/four-point-score",
  },
  {
    id: "aql-defect-rate",
    cat: "Quality",
    title: "AQL Defect Rate",
    href: "/library/formula/aql-defect-rate",
  },
  {
    id: "dhu",
    cat: "Quality",
    title: "DHU Check",
    href: "/library/formula/dhu",
  },
  {
    id: "dimensional-shrinkage",
    cat: "Quality",
    title: "Shrinkage %",
    href: "/library/formula/dimensional-shrinkage",
  },
  {
    id: "titration-concentration",
    cat: "Testing",
    title: "Lab Titration",
    href: "/library/formula/titration-concentration",
  },
  {
    id: "air-permeability",
    cat: "Testing",
    title: "Air Permeability",
    href: "/library/formula/air-permeability",
  },
  {
    id: "bursting-strength-corr",
    cat: "Testing",
    title: "Corrected Bursting Strength",
    href: "/library/formula/bursting-strength-corr",
  },
  {
    id: "line-efficiency",
    cat: "Production",
    title: "Line Efficiency",
    href: "/library/formula/line-efficiency",
  },
  {
    id: "cost-per-piece",
    cat: "Production",
    title: "Cost per Piece",
    href: "/library/formula/cost-per-piece",
  },
  {
    id: "waste-percent",
    cat: "Waste",
    title: "Waste %",
    href: "/library/formula/waste-percent",
  },
  {
    id: "waste-cost-per-kg",
    cat: "Waste",
    title: "Waste Cost / kg",
    href: "/library/formula/waste-cost-per-kg",
  },
  {
    id: "energy-per-kg",
    cat: "Waste",
    title: "Energy / kg",
    href: "/library/formula/energy-per-kg",
  },
  {
    id: "water-per-kg",
    cat: "Waste",
    title: "Water / kg",
    href: "/library/formula/water-per-kg",
  },
];

const CASCADE_STAGES = [
  { key: "blowroom", label: "Blowroom", loss: 4.5 },
  { key: "carding", label: "Carding", loss: 5.5 },
  { key: "drawing", label: "Drawing", loss: 0.8 },
  { key: "combing", label: "Combing", loss: 14.0 },
  { key: "winding", label: "Winding", loss: 1.2 },
];

function buildWasteCascadePanel() {
  const details = el("details", "lib-ov-fold lib-tool-cascade-fold");
  details.id = "waste-cascade";
  details.append(
    el("summary", "lib-ov-fold-head", "Spinning Waste Cascade (Interactive)"),
  );
  const body = el("div", "lib-ov-fold-body");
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
    tr.append(el("td", "", s.label), tdPct, tdIn, tdLoss, tdOut);
    tbody.append(tr);
    return { key: s.key, tdIn, tdLoss, tdOut };
  });

  const paint = () => {
    let cur = state.mass;
    for (const r of rows) {
      const lossKg = (cur * (losses[r.key] ?? 0)) / 100;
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
  body.append(topRow, tableWrap, summary);
  details.append(body);
  return details;
}

const WORKBENCH_DEFS = [
  {
    id: "fabric-advisor",
    cat: "Knitting",
    title: "Fabric Engineering Advisor",
    desc: "Knit & woven GSM, tightness/cover factor, shift output + live SVG diagram",
    build: buildFabricAdvisor,
  },
  {
    id: "costing-sheet",
    cat: "Garment",
    title: "Garment Costing & BOM Sheet",
    desc: "Consumption, trims, CMT, FOB/pc, margin breakdown bar & CSV export",
    build: buildCostingSheet,
  },
  {
    id: "dyeing-lab",
    cat: "Dyeing",
    title: "Dyeing Recipe & Liquor Lab",
    desc: "% OWF & g/L batch dosing sheet, water/steam estimate & recipe CSV",
    build: buildDyeingLab,
  },
  {
    id: "waste-cascade",
    cat: "Waste",
    title: "Spinning Waste Cascade",
    desc: "5-stage opening → winding yield & cotton loss cost",
    build: () => {
      const panel = buildWasteCascadePanel();
      panel.open = true;
      const sum = panel.querySelector("summary");
      if (sum) sum.remove();
      panel.classList.remove("lib-ov-fold", "lib-tool-cascade-fold");
      return panel;
    },
  },
  {
    id: "carbon-estimator",
    cat: "Waste",
    title: "Carbon, Water & Energy Estimator",
    desc: "Fibre mix, dyeing route, solar & ETP reuse impact benchmark",
    build: buildCarbonEstimator,
  },
  {
    id: "fault-finder",
    cat: "Quality",
    title: "Textile Fault Diagnostics Finder",
    desc: "15 factory defects across 5 departments → root cause, fix & lesson link",
    build: buildFaultDiagnostics,
  },
  {
    id: "unit-converter",
    cat: "Yarn",
    title: "Multi-Unit Yarn & Fabric Converter",
    desc: "ISO 2060 / ASTM D3776 Ne, Nm, Tex, dtex, Denier, GSM, OSY & yield",
    build: buildUnitConverter,
  },
  {
    id: "aql-inspector",
    cat: "Quality",
    title: "ISO 2859-1 AQL Sampling Inspector",
    desc: "General Levels I–III, Code Letters A–Q, Critical/Major/Minor verdict & CSV",
    build: buildAqlInspector,
  },
  {
    id: "warping-sizing",
    cat: "Weaving",
    title: "Warping & Sizing Calculator",
    desc: "Ends, beam count, raw warp mass, dry add-on %, wet pick-up & liquor L",
    build: buildWarpingSizing,
  },
  {
    id: "thread-estimator",
    cat: "Garment",
    title: "Sewing Thread Consumption Estimator",
    desc: "ISO 4915 stitch ratios (301–605), needle/looper split, cones & CSV",
    build: buildThreadEstimator,
  },
  {
    id: "carton-cbm",
    cat: "Production",
    title: "Carton CBM & Container Loader",
    desc: "ISO 668 20' GP / 40' GP / 40' HC capacity, weight/volume limits & CSV",
    build: buildCartonCbm,
  },
  {
    id: "steam-stenter",
    cat: "Waste",
    title: "Boiler Steam & Stenter Energy Balance",
    desc: "IAPWS-IF97 steam table, kWh/kg H₂O evaporated, fuel load & CO₂",
    build: buildSteamStenter,
  },
];

export const TOOLKIT_COUNT = TOOL_SPECS.length + WORKBENCH_DEFS.length;

export const TOOLKIT_WORKBENCHES = WORKBENCH_DEFS.map((w) => ({
  id: w.id,
  cat: w.cat,
  title: w.title,
  href: `/library/tool/${encodeURIComponent(w.id)}`,
}));

export function renderToolDetail({ id, drawCrumbs, main, infobox }) {
  const def = WORKBENCH_DEFS.find((w) => w.id === id);
  infobox.hidden = true;
  if (!def) {
    drawCrumbs([
      { label: "Library", href: "/library" },
      { label: "Toolkit", href: "/library/tools" },
      { label: "Not found", href: "/library/tools" },
    ]);
    const card = el("div", "lib-gate-card");
    card.append(
      el("p", "lib-muted", "Tool not found."),
      Object.assign(el("a", "lib-btn", "All tools"), {
        href: "/library/tools",
      }),
    );
    main.replaceChildren(card);
    return;
  }
  document.title = `${def.title} — Works Tour Toolkit`;
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Toolkit", href: "/library/tools" },
    { label: def.title, href: `/library/tool/${encodeURIComponent(def.id)}` },
  ]);

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(
    el("span", "lib-kind-tag is-tool", "TOOL"),
    el("span", "lib-cat-mini", def.cat),
    el("span", "lib-kicker", def.desc),
  );
  const heroRow = el("div", "lib-hero-row");
  const acts = el("div", "lib-cta-row");
  const allBtn = el("a", "lib-btn quiet", "All tools");
  allBtn.href = "/library/tools";
  acts.append(
    allBtn,
    createRequestButton({ defaultType: "tool", label: "Request" }),
    createShareBar({
      url: location.href,
      title: `${def.title} — Works Tour`,
    }),
  );
  heroRow.append(el("h1", "", def.title), acts);
  hero.append(top, heroRow);

  const card = el("div", "lib-dossier-card lib-wb-page-card");
  card.append(def.build());

  const others = WORKBENCH_DEFS.filter((w) => w.id !== def.id);
  const otherCard = el("div", "lib-dossier-card lib-wb-others");
  otherCard.append(el("h2", "lib-mat-h2", "Other engineering tools"));
  const ul = el("ul", "lib-ref-list");
  for (const w of others) {
    const li = el("li", "lib-product-row lib-tool-card");
    const left = el("div", "lib-product-main");
    left.append(el("span", "lib-kind-tag is-tool", "TOOL"));
    const a = el("a", "lib-ref-link", w.title);
    a.href = `/library/tool/${encodeURIComponent(w.id)}`;
    left.append(a, el("span", "lib-product-sub", w.desc));
    const meta = el("span", "lib-product-row-meta");
    meta.append(el("span", "lib-cat-mini", w.cat), toolIconBadge());
    li.append(left, meta);
    ul.append(li);
  }
  otherCard.append(ul);

  main.replaceChildren(hero, card, otherCard);
}

export function renderEngineeringToolkit({
  formulas = [],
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

  const formulaById = new Map(formulas.map((f) => [f.id, f]));

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(
    el("span", "lib-code-tag is-formula", "TOOLS"),
    el("span", "lib-kicker", "ENGINEERING TOOLKIT"),
  );
  const heroRow = el("div", "lib-hero-row");
  const heroActs = el("div", "lib-cta-row");
  heroActs.append(
    createRequestButton({ defaultType: "tool", label: "Request" }),
    createShareBar({
      url: location.href,
      title: "Engineering Toolkit — Works Tour",
    }),
  );
  heroRow.append(
    el("h1", "", `Engineering Toolkit (${TOOLKIT_COUNT})`),
    heroActs,
  );
  hero.append(top, heroRow);

  const cats = [
    "All",
    "Yarn",
    "Weaving",
    "Knitting",
    "Fabric",
    "Dyeing",
    "Garment",
    "Quality",
    "Testing",
    "Production",
    "Waste",
  ];
  const catCounts = new Map([["All", TOOLKIT_COUNT]]);
  for (const s of TOOL_SPECS)
    catCounts.set(s.cat, (catCounts.get(s.cat) || 0) + 1);
  for (const w of WORKBENCH_DEFS)
    catCounts.set(w.cat, (catCounts.get(w.cat) || 0) + 1);

  let activeKind = "all";
  let activeCat = "All";

  const bar = el("div", "lib-tool-bar");
  const pills = el("div", "lib-tool-pills");
  pills.setAttribute("role", "tablist");
  pills.setAttribute("aria-label", "Tool categories");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Filter tools, formulas, units…";
  qIn.setAttribute("aria-label", "Filter tools and formulas");
  const countBadge = el("span", "lib-code-tag", String(TOOLKIT_COUNT));
  bar.append(pills, qIn, countBadge);

  const kindBar = el("div", "lib-filter-row");
  const kindDefs = [
    ["all", `All (${TOOLKIT_COUNT})`],
    ["tool", `Tools (${WORKBENCH_DEFS.length})`],
    ["formula", `Formulas (${TOOL_SPECS.length})`],
  ];
  const kindButtons = [];
  for (const [k, label] of kindDefs) {
    const btn = el("button", "lib-filter-chip", label);
    btn.type = "button";
    btn.dataset.kind = k;
    btn.setAttribute("aria-pressed", String(k === activeKind));
    btn.onclick = () => {
      activeKind = k;
      paint();
    };
    kindButtons.push(btn);
    kindBar.append(btn);
  }
  kindBar.append(
    el(
      "span",
      "lib-tool-legend",
      "TOOL = dedicated workbench page · F# = formula calculator",
    ),
  );

  const listCard = el("div", "lib-dossier-card");
  const list = el("ul", "lib-ref-list");
  listCard.append(list);

  const paint = () => {
    const q = qIn.value.trim().toLowerCase();
    for (const p of pills.children)
      p.setAttribute("aria-pressed", String(p.dataset.cat === activeCat));
    for (const b of kindButtons)
      b.setAttribute("aria-pressed", String(b.dataset.kind === activeKind));

    list.replaceChildren();
    let shown = 0;

    if (activeKind === "all" || activeKind === "tool") {
      for (const w of WORKBENCH_DEFS) {
        if (activeCat !== "All" && w.cat !== activeCat) continue;
        if (
          q &&
          !`${w.title} ${w.cat} ${w.desc} ${w.id} tool workbench`
            .toLowerCase()
            .includes(q)
        )
          continue;
        const li = el("li", "lib-product-row lib-tool-card");
        const left = el("div", "lib-product-main");
        left.append(el("span", "lib-kind-tag is-tool", "TOOL"));
        const a = el("a", "lib-ref-link", w.title);
        a.href = `/library/tool/${encodeURIComponent(w.id)}`;
        left.append(a, el("span", "lib-product-sub", w.desc));
        const meta = el("span", "lib-product-row-meta");
        meta.append(el("span", "lib-cat-mini", w.cat), toolIconBadge());
        li.append(left, meta);
        list.append(li);
        shown++;
      }
    }

    if (activeKind === "all" || activeKind === "formula") {
      for (const spec of TOOL_SPECS) {
        if (activeCat !== "All" && spec.cat !== activeCat) continue;
        const f = formulaById.get(spec.id);
        const hay =
          `${spec.title} ${spec.cat} ${spec.id} ${f?.code || ""} ${f?.expression || ""} ${f?.units || ""}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        const li = el("li", "lib-product-row lib-tool-card");
        const left = el("div", "lib-product-main");
        left.append(el("span", "lib-kind-tag is-formula", f?.code || "FRM"));
        const a = el("a", "lib-ref-link", spec.title);
        a.href = spec.href;
        left.append(a);
        if (f?.expression) {
          const expr = el("code", "lib-tool-expr", f.expression);
          expr.title = f.expression;
          left.append(expr);
        }
        const meta = el("span", "lib-product-row-meta");
        meta.append(el("span", "lib-cat-mini", spec.cat));
        if (f?.units && f.units !== "dimensionless")
          meta.append(el("span", "lib-muted lib-product-cnt", f.units));
        if (hasFormulaCalculator(spec.id)) meta.append(calcIconBadge());
        li.append(left, meta);
        list.append(li);
        shown++;
      }
    }

    countBadge.textContent = String(shown);
    if (!shown) {
      list.append(el("li", "lib-muted", "No matching tools or formulas."));
    }
  };

  for (const cat of cats) {
    const cnt = catCounts.get(cat) || 0;
    const b = el("button", "lib-tool-pill", `${cat} (${cnt})`);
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

  main.replaceChildren(hero, bar, kindBar, listCard);
}
