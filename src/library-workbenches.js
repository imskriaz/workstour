// Extensive native Works Tour Engineering Workbenches (/library/tools?tool=<id>).
// 100% original Works Tour calculations, SVG visualizers, diagnostics and CSV exports.
import { el } from "./library-home.js";

function numField(label, value, step, min, onChange) {
  const f = el("label", "lib-calc-field");
  f.append(el("span", "", label));
  const inp = document.createElement("input");
  inp.type = "number";
  inp.step = String(step);
  if (min !== undefined) inp.min = String(min);
  inp.value = String(value);
  inp.oninput = () => onChange(Number(inp.value) || 0);
  f.append(inp);
  return f;
}

function selectField(label, options, value, onChange) {
  const f = el("label", "lib-calc-field");
  f.append(el("span", "", label));
  const sel = document.createElement("select");
  sel.className = "lib-filter-select lib-wb-select";
  for (const [val, text] of options) {
    const o = document.createElement("option");
    o.value = String(val);
    o.textContent = text;
    sel.append(o);
  }
  sel.value = String(value);
  sel.onchange = () => onChange(sel.value);
  f.append(sel);
  return f;
}

function kpiBox(valEl, label) {
  const box = el("div", "lib-wb-kpi");
  box.append(valEl, el("span", "", label));
  return box;
}

function downloadCsv(filename, rows) {
  const csv = rows
    .map((r) =>
      r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// 1) Fabric Engineering Advisor (Knit & Woven + live SVG loop/weave diagram)
// ---------------------------------------------------------------------------
const KNIT_STRUCTURES = {
  jersey: { label: "Single Jersey", wpcK: 1.0, cpcK: 1.0, gsmMul: 1.0 },
  pique: { label: "Lacoste Piqué", wpcK: 0.94, cpcK: 1.12, gsmMul: 1.25 },
  rib11: { label: "1×1 Rib", wpcK: 1.18, cpcK: 1.02, gsmMul: 1.48 },
  interlock: { label: "Interlock", wpcK: 1.1, cpcK: 1.18, gsmMul: 1.62 },
  fleece: { label: "3-Thread Fleece", wpcK: 0.96, cpcK: 1.08, gsmMul: 1.95 },
};

const WEAVE_PATTERNS = {
  plain: {
    label: "Plain 1/1",
    matrix: [
      [1, 0],
      [0, 1],
    ],
  },
  twill21: {
    label: "Twill 2/1",
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 1],
    ],
  },
  twill22: {
    label: "Twill 2/2",
    matrix: [
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 1],
      [1, 0, 0, 1],
    ],
  },
  denim31: {
    label: "Denim 3/1",
    matrix: [
      [1, 1, 1, 0],
      [0, 1, 1, 1],
      [1, 0, 1, 1],
      [1, 1, 0, 1],
    ],
  },
  satin41: {
    label: "Satin 4/1",
    matrix: [
      [1, 0, 0, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 0, 0, 1],
      [0, 1, 0, 0, 0],
      [0, 0, 0, 1, 0],
    ],
  },
};

function drawKnitSvg(svgHost, structKey, tf) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 220 120");
  svg.setAttribute("class", "lib-wb-svg");
  const stroke = tf > 16 ? "#f2b24a" : tf < 12 ? "#ef766b" : "#5cc2f2";
  const cols = 5;
  const rows = 3;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 18 + c * 38;
      const y = 18 + r * 32;
      const p = document.createElementNS(ns, "path");
      const tuck = structKey === "pique" && (r + c) % 2 === 1;
      p.setAttribute(
        "d",
        tuck
          ? `M${x} ${y + 24} Q${x + 16} ${y - 6} ${x + 32} ${y + 24}`
          : `M${x} ${y + 26} C${x + 2} ${y + 4},${x + 10} ${y + 2},${x + 16} ${y + 2} C${x + 22} ${y + 2},${x + 30} ${y + 4},${x + 32} ${y + 26}`,
      );
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", tuck ? "#f2b24a" : stroke);
      p.setAttribute("stroke-width", structKey === "fleece" ? "3.2" : "2.3");
      p.setAttribute("stroke-linecap", "round");
      svg.append(p);
    }
  }
  svgHost.replaceChildren(
    svg,
    el(
      "span",
      "lib-wb-svg-cap",
      `${KNIT_STRUCTURES[structKey].label} · TF ${tf.toFixed(1)} (${tf < 12 ? "Loose" : tf > 16 ? "Tight" : "Balanced"})`,
    ),
  );
}

function drawWeaveSvg(svgHost, patternKey) {
  const ns = "http://www.w3.org/2000/svg";
  const pat = WEAVE_PATTERNS[patternKey] || WEAVE_PATTERNS.plain;
  const m = pat.matrix;
  const size = m.length;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 180 120");
  svg.setAttribute("class", "lib-wb-svg");
  const cell = Math.floor(96 / size);
  const ox = Math.floor((180 - cell * size) / 2);
  const oy = Math.floor((120 - cell * size) / 2);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", String(ox + c * cell + 1));
      rect.setAttribute("y", String(oy + r * cell + 1));
      rect.setAttribute("width", String(cell - 2));
      rect.setAttribute("height", String(cell - 2));
      rect.setAttribute("rx", "2");
      rect.setAttribute("fill", m[r][c] ? "#5cc2f2" : "#102833");
      rect.setAttribute("stroke", m[r][c] ? "#9ee4ff" : "#2b5263");
      rect.setAttribute("stroke-width", "1");
      svg.append(rect);
    }
  }
  svgHost.replaceChildren(
    svg,
    el(
      "span",
      "lib-wb-svg-cap",
      `${pat.label} repeat (${size}×${size}) · Cyan = warp up`,
    ),
  );
}

export function buildFabricAdvisor() {
  const wrap = el("div", "lib-wb-body");
  let mode = "knit";
  const modeBar = el("div", "lib-wb-modes");
  const knitBtn = el("button", "lib-filter-chip", "Knitted");
  const wovenBtn = el("button", "lib-filter-chip", "Woven");
  knitBtn.type = wovenBtn.type = "button";
  modeBar.append(knitBtn, wovenBtn);

  const layout = el("div", "lib-wb-split");
  const formHost = el("div", "lib-calc-grid");
  const sideHost = el("div", "lib-wb-side");
  const kpiGrid = el("div", "lib-wb-kpis");
  const svgHost = el("div", "lib-wb-svg-box");
  sideHost.append(kpiGrid, svgHost);
  layout.append(formHost, sideHost);

  const ks = {
    structure: "jersey",
    ne: 30,
    sl: 2.8,
    gauge: 24,
    dia: 30,
    feeders: 90,
    rpm: 24,
    eff: 82,
    shrink: 5,
  };
  const ws = {
    pattern: "twill21",
    warpNe: 20,
    weftNe: 16,
    epi: 108,
    ppi: 56,
    widthIn: 58,
    rpm: 480,
    eff: 85,
  };

  const paintKnit = () => {
    const st = KNIT_STRUCTURES[ks.structure];
    const tex = ks.ne > 0 ? 590.5 / ks.ne : 0;
    const tf = ks.sl > 0 ? Math.sqrt(tex) / (ks.sl / 10) : 0;
    const needles = Math.round(Math.PI * ks.dia * ks.gauge);
    // Wales/cm and courses/cm from gauge & loop length (balanced cotton knit factors).
    const wpc = (ks.gauge / 2.54) * 1.43 * st.wpcK;
    const cpc = (50 / Math.max(1, ks.sl)) * st.cpcK;
    const stitchDen = wpc * cpc;
    // Mass (g/m²) = (loops/cm² × loop length mm × tex) / 100 × structure factor.
    const greyGsm = (stitchDen * ks.sl * tex * st.gsmMul) / 100;
    const finGsm = greyGsm / Math.max(0.5, 1 - ks.shrink / 100);
    const kgPerShift =
      ((needles *
        ks.feeders *
        ks.rpm *
        60 *
        8 *
        (ks.eff / 100) *
        (ks.sl / 1000)) /
        1000) *
      (tex / 1000);

    const k1 = el("b", "", `${Math.round(greyGsm)} g/m²`);
    const k2 = el("b", "", `${Math.round(finGsm)} g/m²`);
    const k3 = el("b", "", tf.toFixed(1));
    const k4 = el("b", "", `${Math.round(stitchDen)} /cm²`);
    const k5 = el("b", "", `${kgPerShift.toFixed(0)} kg`);
    const k6 = el("b", "", needles.toLocaleString("en"));
    kpiGrid.replaceChildren(
      kpiBox(k1, "Grey GSM"),
      kpiBox(k2, "Finished GSM"),
      kpiBox(k3, "Tightness factor"),
      kpiBox(k4, "Stitch density"),
      kpiBox(k5, "Output / 8h shift"),
      kpiBox(k6, "Needles"),
    );
    drawKnitSvg(svgHost, ks.structure, tf);
  };

  const paintWoven = () => {
    const warpTex = ws.warpNe > 0 ? 590.5 / ws.warpNe : 0;
    const weftTex = ws.weftNe > 0 ? 590.5 / ws.weftNe : 0;
    const warpGsm = (ws.epi / 2.54) * (warpTex / 1000) * 100 * 1.07;
    const weftGsm = (ws.ppi / 2.54) * (weftTex / 1000) * 100 * 1.06;
    const totalGsm = warpGsm + weftGsm;
    const kWarp = ws.warpNe > 0 ? ws.epi / Math.sqrt(ws.warpNe) : 0;
    const kWeft = ws.weftNe > 0 ? ws.ppi / Math.sqrt(ws.weftNe) : 0;
    const kTotal = kWarp + kWeft - (kWarp * kWeft) / 28;
    const mHr =
      ws.ppi > 0 ? (ws.rpm * 60 * (ws.eff / 100)) / (ws.ppi * 39.37) : 0;
    const widthM = ws.widthIn * 0.0254;
    const warpKg100 = (warpGsm * widthM * 100) / 1000;
    const weftKg100 = (weftGsm * widthM * 100) / 1000;

    kpiGrid.replaceChildren(
      kpiBox(el("b", "", `${Math.round(totalGsm)} g/m²`), "Est. GSM"),
      kpiBox(el("b", "", kTotal.toFixed(1)), "Cover factor"),
      kpiBox(el("b", "", `${mHr.toFixed(1)} m/h`), "Loom output"),
      kpiBox(el("b", "", `${warpKg100.toFixed(1)} kg`), "Warp / 100m"),
      kpiBox(el("b", "", `${weftKg100.toFixed(1)} kg`), "Weft / 100m"),
      kpiBox(el("b", "", `${widthM.toFixed(2)} m`), "Fabric width"),
    );
    drawWeaveSvg(svgHost, ws.pattern);
  };

  const paintMode = () => {
    knitBtn.setAttribute("aria-pressed", String(mode === "knit"));
    wovenBtn.setAttribute("aria-pressed", String(mode === "woven"));
    formHost.replaceChildren();
    if (mode === "knit") {
      formHost.append(
        selectField(
          "Structure",
          Object.entries(KNIT_STRUCTURES).map(([k, v]) => [k, v.label]),
          ks.structure,
          (v) => {
            ks.structure = v;
            paintKnit();
          },
        ),
        numField("Yarn count (Ne)", ks.ne, 1, 6, (v) => {
          ks.ne = v;
          paintKnit();
        }),
        numField("Loop length (mm)", ks.sl, 0.05, 1.5, (v) => {
          ks.sl = v;
          paintKnit();
        }),
        numField("Machine gauge (E)", ks.gauge, 2, 12, (v) => {
          ks.gauge = v;
          paintKnit();
        }),
        numField("Diameter (in)", ks.dia, 2, 14, (v) => {
          ks.dia = v;
          paintKnit();
        }),
        numField("Feeders", ks.feeders, 2, 12, (v) => {
          ks.feeders = v;
          paintKnit();
        }),
        numField("RPM", ks.rpm, 1, 5, (v) => {
          ks.rpm = v;
          paintKnit();
        }),
        numField("Shrinkage (%)", ks.shrink, 0.5, 0, (v) => {
          ks.shrink = v;
          paintKnit();
        }),
      );
      paintKnit();
    } else {
      formHost.append(
        selectField(
          "Weave",
          Object.entries(WEAVE_PATTERNS).map(([k, v]) => [k, v.label]),
          ws.pattern,
          (v) => {
            ws.pattern = v;
            paintWoven();
          },
        ),
        numField("Warp count (Ne)", ws.warpNe, 1, 4, (v) => {
          ws.warpNe = v;
          paintWoven();
        }),
        numField("Weft count (Ne)", ws.weftNe, 1, 4, (v) => {
          ws.weftNe = v;
          paintWoven();
        }),
        numField("EPI", ws.epi, 2, 10, (v) => {
          ws.epi = v;
          paintWoven();
        }),
        numField("PPI", ws.ppi, 2, 10, (v) => {
          ws.ppi = v;
          paintWoven();
        }),
        numField("Width (in)", ws.widthIn, 1, 20, (v) => {
          ws.widthIn = v;
          paintWoven();
        }),
        numField("Loom RPM", ws.rpm, 10, 60, (v) => {
          ws.rpm = v;
          paintWoven();
        }),
        numField("Efficiency (%)", ws.eff, 1, 10, (v) => {
          ws.eff = v;
          paintWoven();
        }),
      );
      paintWoven();
    }
  };
  knitBtn.onclick = () => {
    mode = "knit";
    paintMode();
  };
  wovenBtn.onclick = () => {
    mode = "woven";
    paintMode();
  };
  paintMode();
  wrap.append(modeBar, layout);
  return wrap;
}

// ---------------------------------------------------------------------------
// 2) Garment Costing & BOM Sheet (CMT + Trims + FOB + Margin + CSV)
// ---------------------------------------------------------------------------
const GARMENT_PRESETS = {
  tshirt: {
    label: "Crew T-Shirt",
    kgDz: 2.35,
    fabricUsd: 5.4,
    trimsPc: 0.42,
    sam: 6.8,
  },
  polo: {
    label: "Polo Shirt",
    kgDz: 3.15,
    fabricUsd: 6.1,
    trimsPc: 0.85,
    sam: 14.5,
  },
  hoodie: {
    label: "Fleece Hoodie",
    kgDz: 6.2,
    fabricUsd: 5.8,
    trimsPc: 1.45,
    sam: 22.0,
  },
  shirt: {
    label: "Woven Shirt",
    kgDz: 3.8,
    fabricUsd: 6.8,
    trimsPc: 1.15,
    sam: 20.5,
  },
  denim: {
    label: "Denim Jean",
    kgDz: 8.6,
    fabricUsd: 4.9,
    trimsPc: 1.85,
    sam: 28.0,
  },
};

export function buildCostingSheet() {
  const wrap = el("div", "lib-wb-body");
  const s = {
    preset: "polo",
    orderQty: 10000,
    kgDz: 3.15,
    wastagePct: 6,
    fabricUsd: 6.1,
    trimsPc: 0.85,
    sam: 14.5,
    effPct: 62,
    cpm: 0.065,
    marginPct: 12,
  };
  const layout = el("div", "lib-wb-split");
  const form = el("div", "lib-calc-grid");
  const side = el("div", "lib-wb-side");
  const kpiGrid = el("div", "lib-wb-kpis");
  const bar = el("div", "lib-wb-stackbar");
  const legend = el("div", "lib-wb-legend");
  const actions = el("div", "lib-cta-row");
  const csvBtn = el("button", "lib-btn quiet", "Export CSV");
  csvBtn.type = "button";
  actions.append(csvBtn);
  side.append(kpiGrid, bar, legend, actions);
  layout.append(form, side);

  let lastRows = [];
  const paint = () => {
    const kgPc = (s.kgDz / 12) * (1 + s.wastagePct / 100);
    const fabricPc = kgPc * s.fabricUsd;
    const cmtPc = (s.sam / Math.max(0.1, s.effPct / 100)) * s.cpm;
    const exCost = fabricPc + s.trimsPc + cmtPc;
    const fobPc = exCost * (1 + s.marginPct / 100);
    const marginPc = fobPc - exCost;
    const orderTotal = fobPc * s.orderQty;

    kpiGrid.replaceChildren(
      kpiBox(el("b", "", `$${fobPc.toFixed(2)}`), "FOB / pc"),
      kpiBox(el("b", "", `$${(fobPc * 12).toFixed(2)}`), "FOB / dz"),
      kpiBox(el("b", "", `$${fabricPc.toFixed(2)}`), "Fabric / pc"),
      kpiBox(el("b", "", `$${cmtPc.toFixed(2)}`), "CMT / pc"),
      kpiBox(el("b", "", `${kgPc.toFixed(2)} kg`), "Fabric wt / pc"),
      kpiBox(
        el("b", "", `$${Math.round(orderTotal).toLocaleString("en")}`),
        "Order value",
      ),
    );
    const segs = [
      ["Fabric", fabricPc, "#5cc2f2"],
      ["Trims", s.trimsPc, "#a99cf0"],
      ["CMT", cmtPc, "#f2b24a"],
      ["Margin", marginPc, "#44d08c"],
    ];
    bar.replaceChildren();
    legend.replaceChildren();
    for (const [name, val, col] of segs) {
      const pct = fobPc > 0 ? (val / fobPc) * 100 : 0;
      const seg = el("i");
      seg.style.width = `${pct.toFixed(1)}%`;
      seg.style.background = col;
      seg.title = `${name}: $${val.toFixed(2)} (${pct.toFixed(1)}%)`;
      bar.append(seg);
      const item = el("span", "lib-wb-leg-item");
      const dot = el("i");
      dot.style.background = col;
      item.append(dot, `${name} ${pct.toFixed(0)}%`);
      legend.append(item);
    }
    lastRows = [
      ["Garment", GARMENT_PRESETS[s.preset].label],
      ["Order Qty", s.orderQty],
      ["Fabric kg/pc (incl. waste)", kgPc.toFixed(3)],
      ["Fabric $/pc", fabricPc.toFixed(3)],
      ["Trims $/pc", s.trimsPc.toFixed(3)],
      ["CMT $/pc", cmtPc.toFixed(3)],
      ["Ex-factory $/pc", exCost.toFixed(3)],
      ["Margin $/pc", marginPc.toFixed(3)],
      ["FOB $/pc", fobPc.toFixed(3)],
      ["FOB $/dz", (fobPc * 12).toFixed(3)],
      ["Total Order USD", orderTotal.toFixed(2)],
    ];
  };

  csvBtn.onclick = () =>
    downloadCsv(`costing-${s.preset}.csv`, [["Item", "Value"], ...lastRows]);

  let inputs = {};
  const mountForm = () => {
    form.replaceChildren(
      selectField(
        "Garment preset",
        Object.entries(GARMENT_PRESETS).map(([k, v]) => [k, v.label]),
        s.preset,
        (v) => {
          s.preset = v;
          Object.assign(s, {
            kgDz: GARMENT_PRESETS[v].kgDz,
            fabricUsd: GARMENT_PRESETS[v].fabricUsd,
            trimsPc: GARMENT_PRESETS[v].trimsPc,
            sam: GARMENT_PRESETS[v].sam,
          });
          inputs.kgDz.querySelector("input").value = String(s.kgDz);
          inputs.fabricUsd.querySelector("input").value = String(s.fabricUsd);
          inputs.trimsPc.querySelector("input").value = String(s.trimsPc);
          inputs.sam.querySelector("input").value = String(s.sam);
          paint();
        },
      ),
      numField("Order qty (pcs)", s.orderQty, 500, 100, (v) => {
        s.orderQty = v;
        paint();
      }),
      (inputs.kgDz = numField("Consumption (kg/dz)", s.kgDz, 0.05, 0.5, (v) => {
        s.kgDz = v;
        paint();
      })),
      numField("Wastage (%)", s.wastagePct, 0.5, 0, (v) => {
        s.wastagePct = v;
        paint();
      }),
      (inputs.fabricUsd = numField(
        "Fabric ($/kg)",
        s.fabricUsd,
        0.1,
        0.5,
        (v) => {
          s.fabricUsd = v;
          paint();
        },
      )),
      (inputs.trimsPc = numField("Trims ($/pc)", s.trimsPc, 0.05, 0, (v) => {
        s.trimsPc = v;
        paint();
      })),
      (inputs.sam = numField("Sewing SAM (min)", s.sam, 0.5, 1, (v) => {
        s.sam = v;
        paint();
      })),
      numField("Line efficiency (%)", s.effPct, 1, 10, (v) => {
        s.effPct = v;
        paint();
      }),
      numField("Cost/min ($ CPM)", s.cpm, 0.005, 0.01, (v) => {
        s.cpm = v;
        paint();
      }),
      numField("Margin (%)", s.marginPct, 1, 0, (v) => {
        s.marginPct = v;
        paint();
      }),
    );
  };
  mountForm();
  paint();
  wrap.append(layout);
  return wrap;
}

// ---------------------------------------------------------------------------
// 3) Dyeing Recipe & Liquor Lab (% OWF + g/L dosing + batch CSV export)
// ---------------------------------------------------------------------------
export function buildDyeingLab() {
  const wrap = el("div", "lib-wb-body");
  const s = { batchKg: 500, lr: 8, shade: "medium", costWaterM3: 0.45 };
  const shadePresets = {
    light: { label: "Light (<1% OWF)", dye: 0.65, salt: 25, soda: 10 },
    medium: { label: "Medium (1–3%)", dye: 2.1, salt: 45, soda: 15 },
    dark: { label: "Dark (3–5%)", dye: 4.2, salt: 70, soda: 20 },
    black: { label: "Extra dark (>5%)", dye: 6.5, salt: 90, soda: 25 },
  };
  const top = el("div", "lib-calc-grid");
  const kpiGrid = el("div", "lib-wb-kpis");
  const tableWrap = el("div", "lib-table-scroll");
  const tbl = el("table", "lib-mat-table lib-cascade-tbl");
  const hr = el("tr");
  for (const h of ["Ingredient", "Unit", "Dose", "Batch Qty", "Est. USD"])
    hr.append(el("th", "", h));
  const thead = el("thead");
  thead.append(hr);
  const tbody = el("tbody");
  tbl.append(thead, tbody);
  tableWrap.append(tbl);
  const csvBtn = el("button", "lib-btn quiet", "Export Recipe CSV");
  csvBtn.type = "button";
  let lastRows = [];

  const paint = () => {
    const p = shadePresets[s.shade];
    const liquorL = s.batchKg * s.lr;
    const rows = [
      ["Reactive dye blend", "% OWF", p.dye, (s.batchKg * p.dye) / 100, 14.0],
      ["Wetting agent", "g/L", 1.0, (liquorL * 1.0) / 1000, 3.2],
      ["Sequestering agent", "g/L", 0.8, (liquorL * 0.8) / 1000, 2.8],
      ["Levelling agent", "g/L", 1.2, (liquorL * 1.2) / 1000, 4.1],
      ["Glauber / common salt", "g/L", p.salt, (liquorL * p.salt) / 1000, 0.28],
      ["Soda ash (fixation)", "g/L", p.soda, (liquorL * p.soda) / 1000, 0.48],
      ["Neutralising acid", "g/L", 0.6, (liquorL * 0.6) / 1000, 1.35],
      ["Soaping agent", "g/L", 1.0, (liquorL * 1.0) / 1000, 3.5],
    ];
    let chemUsd = 0;
    tbody.replaceChildren();
    lastRows = [];
    for (const [name, unit, dose, kg, price] of rows) {
      const usd = kg * price;
      chemUsd += usd;
      const tr = el("tr");
      tr.append(
        el("td", "", name),
        el("td", "", unit),
        el("td", "num", dose.toFixed(1)),
        el("td", "num", `${kg.toFixed(2)} kg`),
        el("td", "num", `$${usd.toFixed(2)}`),
      );
      tbody.append(tr);
      lastRows.push([
        name,
        unit,
        dose.toFixed(2),
        kg.toFixed(3),
        usd.toFixed(2),
      ]);
    }
    const totalWaterL = liquorL * 4.5; // dye bath + wash/rinse cycles
    const waterUsd = (totalWaterL / 1000) * s.costWaterM3;
    const steamKg = s.batchKg * 3.8;
    const totalUsd = chemUsd + waterUsd;
    kpiGrid.replaceChildren(
      kpiBox(el("b", "", `${liquorL.toLocaleString("en")} L`), "Dye liquor"),
      kpiBox(
        el("b", "", `${(totalWaterL / 1000).toFixed(1)} m³`),
        "Est. water",
      ),
      kpiBox(el("b", "", `${Math.round(steamKg)} kg`), "Est. steam"),
      kpiBox(el("b", "", `$${chemUsd.toFixed(0)}`), "Chem & dye"),
      kpiBox(
        el("b", "", `$${(totalUsd / Math.max(1, s.batchKg)).toFixed(2)}`),
        "Cost / kg",
      ),
    );
  };
  csvBtn.onclick = () =>
    downloadCsv(`dye-recipe-${s.shade}-${s.batchKg}kg.csv`, [
      ["Ingredient", "Unit", "Dose", "Batch kg", "Est. USD"],
      ...lastRows,
    ]);
  top.append(
    numField("Batch weight (kg)", s.batchKg, 50, 10, (v) => {
      s.batchKg = v;
      paint();
    }),
    numField("Liquor ratio (1:X)", s.lr, 0.5, 4, (v) => {
      s.lr = v;
      paint();
    }),
    selectField(
      "Shade depth",
      Object.entries(shadePresets).map(([k, v]) => [k, v.label]),
      s.shade,
      (v) => {
        s.shade = v;
        paint();
      },
    ),
    numField("Water ($/m³)", s.costWaterM3, 0.05, 0, (v) => {
      s.costWaterM3 = v;
      paint();
    }),
  );
  paint();
  const csvRow = el("div", "lib-cta-row");
  csvRow.append(csvBtn);
  wrap.append(top, kpiGrid, tableWrap, csvRow);
  return wrap;
}

// ---------------------------------------------------------------------------
// 4) Carbon, Water & Energy Estimator (illustrative benchmark factors)
// ---------------------------------------------------------------------------
export function buildCarbonEstimator() {
  const wrap = el("div", "lib-wb-body");
  const s = {
    outputKg: 10000,
    cottonPct: 60,
    polyPct: 30,
    recycledPct: 10,
    dyeRoute: "reactive",
    solarPct: 15,
    etpRecyclePct: 30,
  };
  const dyeFactors = {
    undyed: { label: "Raw / Undyed", co2: 0.4, water: 12, kwh: 0.6 },
    pigment: { label: "Pigment", co2: 2.1, water: 35, kwh: 2.8 },
    reactive: { label: "Reactive Exhaust", co2: 4.3, water: 95, kwh: 5.4 },
    disperse: { label: "Disperse High-Temp", co2: 4.9, water: 72, kwh: 6.2 },
  };
  const form = el("div", "lib-calc-grid");
  const kpiGrid = el("div", "lib-wb-kpis");
  const bar = el("div", "lib-wb-stackbar");
  const legend = el("div", "lib-wb-legend");
  const paint = () => {
    const sumMix = Math.max(1, s.cottonPct + s.polyPct + s.recycledPct);
    const fCo2 =
      (s.cottonPct * 5.2 + s.polyPct * 6.4 + s.recycledPct * 1.9) / sumMix;
    const fWater =
      (s.cottonPct * 140 + s.polyPct * 22 + s.recycledPct * 18) / sumMix;
    const df = dyeFactors[s.dyeRoute];
    const gridFactor = 1 - (s.solarPct / 100) * 0.65;
    const pCo2 = df.co2 * gridFactor;
    const totalCo2Kg = fCo2 + pCo2;
    const waterLkg = (fWater + df.water) * (1 - (s.etpRecyclePct / 100) * 0.55);
    const kwhKg = (2.6 + df.kwh) * gridFactor;

    kpiGrid.replaceChildren(
      kpiBox(el("b", "", `${totalCo2Kg.toFixed(1)} kg`), "CO₂e / kg"),
      kpiBox(
        el("b", "", `${((totalCo2Kg * s.outputKg) / 1000).toFixed(1)} t`),
        "Total CO₂e",
      ),
      kpiBox(el("b", "", `${Math.round(waterLkg)} L`), "Water / kg"),
      kpiBox(
        el(
          "b",
          "",
          `${Math.round((waterLkg * s.outputKg) / 1000).toLocaleString("en")} m³`,
        ),
        "Total water",
      ),
      kpiBox(el("b", "", `${kwhKg.toFixed(1)} kWh`), "Energy / kg"),
    );
    const parts = [
      ["Fibre", fCo2, "#5cc2f2"],
      ["Wet processing", pCo2, "#f2b24a"],
    ];
    bar.replaceChildren();
    legend.replaceChildren();
    for (const [name, v, col] of parts) {
      const pct = totalCo2Kg > 0 ? (v / totalCo2Kg) * 100 : 0;
      const i = el("i");
      i.style.width = `${pct.toFixed(1)}%`;
      i.style.background = col;
      bar.append(i);
      const item = el("span", "lib-wb-leg-item");
      const dot = el("i");
      dot.style.background = col;
      item.append(dot, `${name}: ${v.toFixed(1)} kg (${pct.toFixed(0)}%)`);
      legend.append(item);
    }
  };
  form.append(
    numField("Batch output (kg)", s.outputKg, 1000, 100, (v) => {
      s.outputKg = v;
      paint();
    }),
    numField("Cotton (%)", s.cottonPct, 5, 0, (v) => {
      s.cottonPct = v;
      paint();
    }),
    numField("Polyester (%)", s.polyPct, 5, 0, (v) => {
      s.polyPct = v;
      paint();
    }),
    numField("Recycled fibre (%)", s.recycledPct, 5, 0, (v) => {
      s.recycledPct = v;
      paint();
    }),
    selectField(
      "Dyeing route",
      Object.entries(dyeFactors).map(([k, v]) => [k, v.label]),
      s.dyeRoute,
      (v) => {
        s.dyeRoute = v;
        paint();
      },
    ),
    numField("Solar power (%)", s.solarPct, 5, 0, (v) => {
      s.solarPct = Math.min(100, v);
      paint();
    }),
    numField("ETP reuse (%)", s.etpRecyclePct, 5, 0, (v) => {
      s.etpRecyclePct = Math.min(100, v);
      paint();
    }),
  );
  paint();
  wrap.append(
    form,
    kpiGrid,
    bar,
    legend,
    el(
      "p",
      "lib-muted lib-wb-note",
      "Illustrative design benchmark factors for early-stage comparison (not audited LCA).",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 5) Textile Fault Diagnostics Finder (BD factory defects -> actions & lessons)
// ---------------------------------------------------------------------------
const FAULTS = [
  {
    dept: "Knitting",
    name: "Holes in single jersey",
    cause:
      "Worn needle hook, tight yarn tension, thick slubs, or excess feeder pull.",
    action:
      "Check yarn knot/thick-place frequency, inspect needle latch, reduce take-down tension.",
    lesson: "knitting",
  },
  {
    dept: "Knitting",
    name: "Barré / horizontal stripes",
    cause:
      "Mixed yarn lots, uneven loop length between feeders, or twist/count variation.",
    action:
      "Segregate cone lots, verify feeder loop length with Yarn Speed Meter, balance tension.",
    lesson: "knitting",
  },
  {
    dept: "Knitting",
    name: "Vertical needle lines",
    cause: "Bent/damaged needle latch or stuck sinker inside cam track.",
    action:
      "Trace affected wale back to cylinder index, replace needle & flush lint from cam box.",
    lesson: "knitting",
  },
  {
    dept: "Knitting",
    name: "Oil spots on greige roll",
    cause:
      "Over-lubricated needles, leaking auto-oiler line, or dirty sinker ring.",
    action:
      "Reduce oiler pulse rate, wipe needle bed, add scouring agent in pretreatment.",
    lesson: "knitting",
  },
  {
    dept: "Weaving",
    name: "Weft bars / starting marks",
    cause:
      "Beat-up force change after loom stop or irregular let-off/take-up calibration.",
    action:
      "Enable slow-motion start-mark prevention, verify warp tension & let-off beam brake.",
    lesson: "weaving",
  },
  {
    dept: "Weaving",
    name: "Broken warp ends",
    cause:
      "Weak sizing film, excessive shedding tension, or rough heddle/reed wire.",
    action:
      "Audit size add-on %, lower shed lift timing, inspect reed dents for burrs.",
    lesson: "weaving",
  },
  {
    dept: "Weaving",
    name: "Selvedge curling / snarls",
    cause: "Unbalanced weft twist or wrong leno-selvedge tension.",
    action:
      "Check weft conditioning steam, adjust temple rings & leno bobbin tension.",
    lesson: "weaving",
  },
  {
    dept: "Dyeing",
    name: "Crease marks in jet dyeing",
    cause:
      "Rapid cooling/heating shock, overloaded rope chamber, or high liquor friction.",
    action:
      "Cool <= 1.5°C/min through Tg, add crease-preventing lubricant, reduce rope load.",
    lesson: "dyeing",
  },
  {
    dept: "Dyeing",
    name: "Shade variation batch-to-batch",
    cause:
      "Water hardness drift, dosing error, or inconsistent liquor ratio & pH.",
    action:
      "Test bath hardness (<20 ppm) & pH, calibrate metering pump, log ∆E ≤ 1.0.",
    lesson: "dyeing",
  },
  {
    dept: "Dyeing",
    name: "Color specks / dye spots",
    cause: "Poorly dissolved reactive/disperse dye or precipitated salt shock.",
    action:
      "Pre-dissolve dye through fine mesh, dose salt progressively over 20–30 min.",
    lesson: "dyeing",
  },
  {
    dept: "Finishing",
    name: "High dimensional shrinkage",
    cause: "Excess stenter over-tension or skipped compaction/sanforising.",
    action:
      "Increase overfeed %, set compactor shoe pressure & relax fabric before cutting.",
    lesson: "finishing",
  },
  {
    dept: "Finishing",
    name: "Bowing & spirality / skew",
    cause: "Uneven pin-chain feed or single-jersey twist imbalance.",
    action:
      "Align weft straightener sensors, confirm yarn twist direction & balanced TM.",
    lesson: "finishing",
  },
  {
    dept: "Sewing",
    name: "Seam puckering",
    cause: "Tight thread tension, dull needle, or differential ply feeding.",
    action:
      "Lower tension, switch to ballpoint/SES fine needle, adjust feed-dog height.",
    lesson: "sewing-line-engineering",
  },
  {
    dept: "Sewing",
    name: "Skipped stitches",
    cause:
      "Needle deflection, incorrect looper/hook timing, or damaged needle tip.",
    action:
      "Reset hook-to-needle clearance (0.05 mm), verify thread path & replace needle.",
    lesson: "sewing-line-engineering",
  },
  {
    dept: "Sewing",
    name: "Needle cuts / pinholes in knit",
    cause:
      "Sharp cutting needle point on jersey/interlock or dried yarn finish.",
    action:
      "Replace with light ballpoint (SES), keep fabric conditioned & reduce RPM if needed.",
    lesson: "sewing-line-engineering",
  },
];

export function buildFaultDiagnostics() {
  const wrap = el("div", "lib-wb-body");
  let dept = "All";
  const depts = ["All", "Knitting", "Weaving", "Dyeing", "Finishing", "Sewing"];
  const bar = el("div", "lib-wb-modes");
  const qIn = document.createElement("input");
  qIn.type = "search";
  qIn.className = "lib-wb-search";
  qIn.placeholder = "Search defect symptom or cause…";
  const btns = [];
  for (const d of depts) {
    const b = el("button", "lib-filter-chip", d);
    b.type = "button";
    b.onclick = () => {
      dept = d;
      paint();
    };
    btns.push({ d, b });
    bar.append(b);
  }
  bar.append(qIn);

  const list = el("div", "lib-wb-faults");
  const paint = () => {
    const q = qIn.value.trim().toLowerCase();
    for (const { d, b } of btns)
      b.setAttribute("aria-pressed", String(d === dept));
    list.replaceChildren();
    for (const f of FAULTS) {
      if (dept !== "All" && f.dept !== dept) continue;
      if (
        q &&
        !`${f.dept} ${f.name} ${f.cause} ${f.action}`.toLowerCase().includes(q)
      )
        continue;
      const card = el("div", "lib-wb-fault-card");
      const head = el("div", "lib-wb-fault-head");
      head.append(el("span", "lib-cat-mini", f.dept), el("strong", "", f.name));
      if (f.lesson) {
        const l = el("a", "lib-ref-link", "Lesson →");
        l.href = `/library/lesson/${encodeURIComponent(f.lesson)}`;
        head.append(l);
      }
      card.append(
        head,
        el("p", "lib-wb-fault-line", `Cause: ${f.cause}`),
        el("p", "lib-wb-fault-line is-fix", `Fix: ${f.action}`),
      );
      list.append(card);
    }
    if (!list.children.length)
      list.append(el("p", "lib-muted", "No matching defects found."));
  };
  qIn.oninput = paint;
  paint();
  wrap.append(bar, list);
  return wrap;
}
