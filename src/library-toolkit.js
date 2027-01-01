// Compact native Works Tour Engineering Toolkit list (/library/tools).
// Each formula calculator opens its dedicated /library/formula/:id page;
// multi-stage Spinning Waste Cascade opens inline when selected; zero external links.
import { el } from "./library-home.js";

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

const AI_CARDS = [
  { id: "ai-textile-tutor", title: "AI Textile Tutor" },
  { id: "ai-source-reviewer", title: "AI Source & Model Reviewer" },
];

export const TOOLKIT_COUNT = TOOL_SPECS.length + 1 + AI_CARDS.length;

export function renderEngineeringToolkit({ drawCrumbs, main, infobox }) {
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
    el("h1", "", "Engineering Toolkit"),
    el(
      "p",
      "",
      "Compact list of Works Tour calculators, interactive waste cascade and AI assistants. Open any formula to calculate.",
    ),
  );
  hero.append(copy);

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
    "AI",
  ];
  let activeCat = "All";

  const bar = el("div", "lib-tool-bar");
  const pills = el("div", "lib-tool-pills");
  pills.setAttribute("role", "tablist");
  pills.setAttribute("aria-label", "Tool categories");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Filter tools…";
  qIn.setAttribute("aria-label", "Filter tools");
  const countBadge = el("span", "lib-code-tag", "0");
  bar.append(pills, qIn, countBadge);

  const cascadeFold = buildWasteCascadePanel();
  const listCard = el("div", "lib-dossier-card");
  const list = el("ul", "lib-ref-list");
  listCard.append(list);

  const paint = () => {
    const q = qIn.value.trim().toLowerCase();
    for (const p of pills.children)
      p.setAttribute("aria-pressed", String(p.dataset.cat === activeCat));

    const showCascade =
      (activeCat === "All" || activeCat === "Waste") &&
      (!q ||
        "spinning waste cascade opening carding drawing combing winding".includes(
          q,
        ));
    cascadeFold.hidden = !showCascade;

    list.replaceChildren();
    let shown = showCascade ? 1 : 0;

    if (activeCat !== "AI") {
      for (const spec of TOOL_SPECS) {
        if (activeCat !== "All" && spec.cat !== activeCat) continue;
        if (
          q &&
          !`${spec.title} ${spec.cat} ${spec.id}`.toLowerCase().includes(q)
        )
          continue;
        const li = el("li", "lib-product-row lib-tool-card");
        const a = el("a", "lib-ref-link", spec.title);
        a.href = spec.href;
        const meta = el("span", "lib-product-row-meta");
        meta.append(
          el("span", "lib-code-tag is-formula", spec.cat),
          el("span", "lib-muted", "Open calculator →"),
        );
        li.append(a, meta);
        list.append(li);
        shown++;
      }
    }

    if (activeCat === "All" || activeCat === "AI") {
      for (const ai of AI_CARDS) {
        if (q && !`${ai.title} ai assistant`.toLowerCase().includes(q))
          continue;
        const li = el("li", "lib-product-row lib-tool-card");
        const btn = el("button", "lib-ref-link lib-tool-link-btn", ai.title);
        btn.type = "button";
        btn.dataset.toolAction = "open-ai-assistant";
        btn.setAttribute("aria-label", `Ask AI assistant: ${ai.title}`);
        btn.onclick = () =>
          document.dispatchEvent(new CustomEvent("library-ai-tool"));
        const meta = el("span", "lib-product-row-meta");
        meta.append(
          el("span", "lib-code-tag is-curriculum", "AI"),
          el("span", "lib-muted", "Launch"),
        );
        li.append(btn, meta);
        list.append(li);
        shown++;
      }
    }

    countBadge.textContent = String(shown);
    listCard.hidden = !list.children.length;
    if (!shown) {
      listCard.hidden = false;
      list.append(el("li", "lib-muted", "No matching tools."));
    }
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

  main.replaceChildren(hero, bar, cascadeFold, listCard);
}
