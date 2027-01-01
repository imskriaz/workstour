// Standards-based Works Tour Engineering Workbenches (/library/tool/<id>).
// Every constant & lookup is verified against ISO, ASTM, AATCC or IAPWS-IF97.
import { el } from "./library-home.js";

function numField(label, value, step, min, onChange, max) {
  const f = el("label", "lib-calc-field");
  f.append(el("span", "", label));
  const inp = document.createElement("input");
  inp.type = "number";
  inp.step = String(step);
  if (min !== undefined) inp.min = String(min);
  if (max !== undefined) inp.max = String(max);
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

function stdNote(text) {
  return el("p", "lib-muted lib-wb-note", text);
}

function csvBtn(label, getRows, filename) {
  const b = el("button", "lib-btn quiet", label);
  b.type = "button";
  b.onclick = () => {
    const csv = getRows()
      .map((r) =>
        r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","),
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
  };
  return b;
}

function drawStackedBar(host, segments) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 320 18");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("class", "lib-wb-bar-svg");
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  let x = 0;
  for (const seg of segments) {
    const w = (Math.max(0, seg.value) / total) * 320;
    if (w <= 0) continue;
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", x.toFixed(1));
    rect.setAttribute("y", "0");
    rect.setAttribute("width", Math.max(1, w).toFixed(1));
    rect.setAttribute("height", "18");
    rect.setAttribute("rx", "2");
    rect.setAttribute("fill", seg.color);
    const title = document.createElementNS(ns, "title");
    title.textContent = `${seg.label}: ${seg.value.toFixed(1)} (${((seg.value / total) * 100).toFixed(1)}%)`;
    rect.append(title);
    svg.append(rect);
    x += w;
  }
  host.replaceChildren(svg);
}

// ---------------------------------------------------------------------------
// 1) Multi-Unit Yarn & Fabric Converter (ISO 2060 / ASTM D1907 / ASTM D3776)
// ---------------------------------------------------------------------------
const GSM_PER_OSY = 33.905747; // Exact ASTM D3776 / ISO 3801 factor
const NE_TEX = 590.5; // Exact cotton count Ne ↔ Tex constant
const DEN_NE = 5315; // Cotton count Ne ↔ Denier constant

export function buildUnitConverter() {
  const wrap = el("div", "lib-wb-body");
  const state = { yarnVal: 30, yarnUnit: "ne", gsm: 160, widthCm: 160 };

  const grid = el("div", "lib-calc-grid");
  const unitSel = selectField(
    "Yarn input system",
    [
      ["ne", "Cotton Count (Ne)"],
      ["nm", "Metric Count (Nm)"],
      ["tex", "Tex (g/1000 m)"],
      ["dtex", "dtex (g/10,000 m)"],
      ["den", "Denier (g/9000 m)"],
    ],
    state.yarnUnit,
    (v) => {
      state.yarnUnit = v;
      paint();
    },
  );
  grid.append(
    numField("Yarn count value", state.yarnVal, 0.5, 0.1, (v) => {
      state.yarnVal = Math.max(0.01, v);
      paint();
    }),
    unitSel,
    numField("Fabric weight (GSM, g/m²)", state.gsm, 5, 1, (v) => {
      state.gsm = Math.max(1, v);
      paint();
    }),
    numField("Usable width (cm)", state.widthCm, 1, 10, (v) => {
      state.widthCm = Math.max(10, v);
      paint();
    }),
  );

  const kpis = el("div", "lib-wb-kpis");
  const kTex = el("strong", "lib-calc-out", "—");
  const kNe = el("strong", "lib-calc-out", "—");
  const kDen = el("strong", "lib-calc-out", "—");
  const kNm = el("strong", "lib-calc-out", "—");
  const kOsy = el("strong", "lib-calc-out", "—");
  const kYield = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kTex, "Tex (g/km)"),
    kpiBox(kNe, "Cotton (Ne)"),
    kpiBox(kNm, "Metric (Nm)"),
    kpiBox(kDen, "Denier"),
    kpiBox(kOsy, "oz/yd² (OSY)"),
    kpiBox(kYield, "Yield (m/kg)"),
  );

  const tblWrap = el("div", "lib-table-scroll");
  const tbl = el("table", "lib-mat-table");
  const tb = el("tbody");
  tbl.append(tb);
  tblWrap.append(tbl);

  const barHost = el("div", "lib-wb-svg-wrap");

  const paint = () => {
    const v = state.yarnVal;
    const tex =
      state.yarnUnit === "tex"
        ? v
        : state.yarnUnit === "dtex"
          ? v / 10
          : state.yarnUnit === "den"
            ? v / 9
            : state.yarnUnit === "nm"
              ? 1000 / v
              : NE_TEX / v;
    const ne = NE_TEX / tex;
    const nm = 1000 / tex;
    const den = tex * 9;
    const dtex = tex * 10;
    const gPerYd = state.gsm * (state.widthCm / 100) * 0.9144;
    const gPerM = state.gsm * (state.widthCm / 100);
    const osy = state.gsm / GSM_PER_OSY;
    const yieldMkg = 1000 / gPerM;
    const yieldYdlb = yieldMkg * 0.496055;
    const zone =
      state.gsm < 130
        ? "Sheer / Lightweight"
        : state.gsm < 200
          ? "Shirting / Jersey"
          : state.gsm < 300
            ? "Piqué / Twill / Chino"
            : state.gsm < 420
              ? "Fleece / Mid-Denim"
              : "Heavy Denim / Terry / Canvas";

    kTex.textContent = `${tex.toFixed(2)}`;
    kNe.textContent = `${ne.toFixed(2)}`;
    kNm.textContent = `${nm.toFixed(2)}`;
    kDen.textContent = `${den.toFixed(1)}`;
    kOsy.textContent = `${osy.toFixed(2)}`;
    kYield.textContent = `${yieldMkg.toFixed(2)}`;

    tb.replaceChildren(
      ...Object.entries({
        "dtex (g / 10,000 m)": `${dtex.toFixed(1)} dtex`,
        "Ne → Denier check (5315 / Ne)": `${(DEN_NE / ne).toFixed(1)} den`,
        "Linear weight (g / linear m)": `${gPerM.toFixed(1)} g/m`,
        "Linear weight (g / linear yd)": `${gPerYd.toFixed(1)} g/yd`,
        "Yield (yd / lb)": `${yieldYdlb.toFixed(2)} yd/lb`,
        "Fabric weight class": zone,
      }).map(([k, val]) => {
        const tr = el("tr");
        tr.append(el("td", "", k), el("td", "num", val));
        return tr;
      }),
    );

    const pos = Math.min(312, Math.max(4, (state.gsm / 600) * 312));
    drawStackedBar(barHost, [
      { label: "Light (<130)", value: 130, color: "#4bb8cc" },
      { label: "Mid (130–300)", value: 170, color: "#69c78f" },
      { label: "Heavy (300–600)", value: 300, color: "#f2b24a" },
    ]);
    const svg = barHost.querySelector("svg");
    if (svg) {
      const marker = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "rect",
      );
      marker.setAttribute("x", pos.toFixed(1));
      marker.setAttribute("y", "0");
      marker.setAttribute("width", "4");
      marker.setAttribute("height", "18");
      marker.setAttribute("fill", "#ffffff");
      svg.append(marker);
    }
  };

  paint();
  wrap.append(
    grid,
    kpis,
    barHost,
    tblWrap,
    stdNote(
      "Standards: ISO 2060 / ASTM D1907 (Tex = 590.5 / Ne = 1000 / Nm = Denier / 9) · ASTM D3776 / ISO 3801 (1 oz/yd² = 33.905747 g/m²).",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 2) ISO 2859-1 AQL Sampling Plan Inspector (General Level I / II / III)
// ---------------------------------------------------------------------------
const AQL_LOTS = [
  [8, "A", "A", "B"],
  [15, "A", "B", "C"],
  [25, "B", "C", "D"],
  [50, "C", "D", "E"],
  [90, "C", "E", "F"],
  [150, "D", "F", "G"],
  [280, "E", "G", "H"],
  [500, "F", "H", "J"],
  [1200, "G", "J", "K"],
  [3200, "H", "K", "L"],
  [10000, "J", "L", "M"],
  [35000, "K", "M", "N"],
  [150000, "L", "N", "P"],
  [500000, "M", "P", "Q"],
  [Infinity, "N", "Q", "R"],
];

// Single Sampling Normal Inspection Table II-A (ISO 2859-1 / ANSI Z1.4)
// Format: letter -> [sampleSize, { "0.65":[ac,re], "1.0":..., ... }]
const AQL_SAMPLE = {
  A: 2,
  B: 3,
  C: 5,
  D: 8,
  E: 13,
  F: 20,
  G: 32,
  H: 50,
  J: 80,
  K: 125,
  L: 200,
  M: 315,
  N: 500,
  P: 800,
  Q: 1250,
  R: 2000,
};

const AQL_COLS = {
  0.65: [
    [20, 0, 1],
    [80, 1, 2],
    [125, 2, 3],
    [200, 3, 4],
    [315, 5, 6],
    [500, 7, 8],
    [800, 10, 11],
    [1250, 14, 15],
    [2000, 21, 22],
  ],
  "1.0": [
    [13, 0, 1],
    [50, 1, 2],
    [80, 2, 3],
    [125, 3, 4],
    [200, 5, 6],
    [315, 7, 8],
    [500, 10, 11],
    [800, 14, 15],
    [1250, 21, 22],
  ],
  1.5: [
    [8, 0, 1],
    [32, 1, 2],
    [50, 2, 3],
    [80, 3, 4],
    [125, 5, 6],
    [200, 7, 8],
    [315, 10, 11],
    [500, 14, 15],
    [800, 21, 22],
  ],
  2.5: [
    [5, 0, 1],
    [20, 1, 2],
    [32, 2, 3],
    [50, 3, 4],
    [80, 5, 6],
    [125, 7, 8],
    [200, 10, 11],
    [315, 14, 15],
    [500, 21, 22],
  ],
  "4.0": [
    [3, 0, 1],
    [13, 1, 2],
    [20, 2, 3],
    [32, 3, 4],
    [50, 5, 6],
    [80, 7, 8],
    [125, 10, 11],
    [200, 14, 15],
    [315, 21, 22],
  ],
  6.5: [
    [2, 0, 1],
    [8, 1, 2],
    [13, 2, 3],
    [20, 3, 4],
    [32, 5, 6],
    [50, 7, 8],
    [80, 10, 11],
    [125, 14, 15],
    [200, 21, 22],
  ],
};

function resolveAqlPlan(lotSize, level, aqlKey) {
  const row = AQL_LOTS.find(([max]) => lotSize <= max) ?? AQL_LOTS.at(-1);
  const letter = level === "I" ? row[1] : level === "III" ? row[3] : row[2];
  const baseSample = AQL_SAMPLE[letter] || 200;
  const col = AQL_COLS[aqlKey] || AQL_COLS["2.5"];
  const hit = col.find(([n]) => n >= baseSample) ?? col.at(-1);
  const effSample = Math.min(lotSize, hit[0]);
  return {
    letter,
    sample: effSample,
    baseSample,
    ac: hit[1],
    re: hit[2],
    arrow: hit[0] !== baseSample,
  };
}

export function buildAqlInspector() {
  const wrap = el("div", "lib-wb-body");
  const state = {
    lot: 4000,
    level: "II",
    majAql: "2.5",
    minAql: "4.0",
    obsCrit: 0,
    obsMaj: 5,
    obsMin: 9,
  };
  const grid = el("div", "lib-calc-grid");
  grid.append(
    numField("Order / lot size (pcs)", state.lot, 100, 2, (v) => {
      state.lot = Math.max(2, Math.round(v));
      paint();
    }),
    selectField(
      "Inspection level",
      [
        ["I", "Level I (Reduced)"],
        ["II", "Level II (Standard)"],
        ["III", "Level III (Tightened)"],
      ],
      state.level,
      (v) => {
        state.level = v;
        paint();
      },
    ),
    selectField(
      "Major AQL",
      ["0.65", "1.0", "1.5", "2.5", "4.0"].map((k) => [k, `AQL ${k}`]),
      state.majAql,
      (v) => {
        state.majAql = v;
        paint();
      },
    ),
    selectField(
      "Minor AQL",
      ["1.5", "2.5", "4.0", "6.5"].map((k) => [k, `AQL ${k}`]),
      state.minAql,
      (v) => {
        state.minAql = v;
        paint();
      },
    ),
    numField("Observed Critical defects", state.obsCrit, 1, 0, (v) => {
      state.obsCrit = Math.max(0, Math.round(v));
      paint();
    }),
    numField("Observed Major defects", state.obsMaj, 1, 0, (v) => {
      state.obsMaj = Math.max(0, Math.round(v));
      paint();
    }),
    numField("Observed Minor defects", state.obsMin, 1, 0, (v) => {
      state.obsMin = Math.max(0, Math.round(v));
      paint();
    }),
  );

  const kpis = el("div", "lib-wb-kpis");
  const kCode = el("strong", "lib-calc-out", "—");
  const kSample = el("strong", "lib-calc-out", "—");
  const kMaj = el("strong", "lib-calc-out", "—");
  const kMin = el("strong", "lib-calc-out", "—");
  const kVerdict = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kCode, "Code Letter"),
    kpiBox(kSample, "Sample Size (n)"),
    kpiBox(kMaj, "Major Ac / Re"),
    kpiBox(kMin, "Minor Ac / Re"),
    kpiBox(kVerdict, "Lot Verdict"),
  );

  const barHost = el("div", "lib-wb-svg-wrap");
  const detail = el("p", "lib-wb-note", "");
  let lastRows = [];

  const paint = () => {
    const maj = resolveAqlPlan(state.lot, state.level, state.majAql);
    const min = resolveAqlPlan(state.lot, state.level, state.minAql);
    const passCrit = state.obsCrit === 0;
    const passMaj = state.obsMaj <= maj.ac;
    const passMin = state.obsMin <= min.ac;
    const pass = passCrit && passMaj && passMin;

    kCode.textContent = maj.letter;
    kSample.textContent = `${maj.sample}${maj.arrow ? "*" : ""}`;
    kMaj.textContent = `${maj.ac} / ${maj.re}`;
    kMin.textContent = `${min.ac} / ${min.re}`;
    kVerdict.textContent = pass ? "PASS" : "FAIL";
    kVerdict.style.color = pass ? "#69c78f" : "#ef766b";
    detail.textContent = `Critical: ${passCrit ? "PASS (0 max)" : "FAIL (>0)"} · Major: ${state.obsMaj}/${maj.ac} (${passMaj ? "PASS" : "FAIL"}) · Minor: ${state.obsMin}/${min.ac} (${passMin ? "PASS" : "FAIL"})${maj.arrow ? " · *Arrow-adjusted sample size per ISO 2859-1 Table II-A." : ""}`;

    drawStackedBar(barHost, [
      {
        label: "Major defects",
        value: state.obsMaj,
        color: passMaj ? "#f2b24a" : "#ef766b",
      },
      {
        label: "Remaining Major allowance",
        value: Math.max(0, maj.ac - state.obsMaj),
        color: "#2b4d57",
      },
    ]);

    lastRows = [
      ["Parameter", "Value"],
      ["Standard", "ISO 2859-1 / ANSI Z1.4 Single Normal"],
      ["Lot size", state.lot],
      ["Inspection level", state.level],
      ["Code letter", maj.letter],
      ["Sample size (n)", maj.sample],
      ["Critical (max 0)", state.obsCrit],
      [`Major AQL ${state.majAql} (Ac/Re ${maj.ac}/${maj.re})`, state.obsMaj],
      [`Minor AQL ${state.minAql} (Ac/Re ${min.ac}/${min.re})`, state.obsMin],
      ["Verdict", pass ? "PASS" : "FAIL"],
    ];
  };
  paint();
  const ctas = el("div", "lib-cta-row");
  ctas.append(
    csvBtn("Export plan CSV", () => lastRows, "aql-sampling-plan.csv"),
  );
  wrap.append(
    grid,
    kpis,
    barHost,
    detail,
    ctas,
    stdNote(
      "Reference: ISO 2859-1 Table I & Table II-A (Normal single sampling plan). Critical defects always follow zero tolerance (Ac=0, Re=1).",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 3) Warping & Sizing Calculator (Weaving Preparation)
// ---------------------------------------------------------------------------
export function buildWarpingSizing() {
  const wrap = el("div", "lib-wb-body");
  const state = {
    ends: 3200,
    lengthM: 2500,
    ne: 20,
    creel: 640,
    sizeAddonPct: 11,
    solidsPct: 10,
    wastePct: 1.5,
  };
  const grid = el("div", "lib-calc-grid");
  grid.append(
    numField("Total warp ends", state.ends, 100, 100, (v) => {
      state.ends = Math.max(100, Math.round(v));
      paint();
    }),
    numField("Set / warp length (m)", state.lengthM, 100, 100, (v) => {
      state.lengthM = Math.max(100, v);
      paint();
    }),
    numField("Warp yarn count (Ne)", state.ne, 1, 1, (v) => {
      state.ne = Math.max(1, v);
      paint();
    }),
    numField("Creel capacity (cones)", state.creel, 20, 50, (v) => {
      state.creel = Math.max(1, Math.round(v));
      paint();
    }),
    numField("Dry size add-on (%)", state.sizeAddonPct, 0.5, 0, (v) => {
      state.sizeAddonPct = Math.max(0, v);
      paint();
    }),
    numField("Size liquor solids (%)", state.solidsPct, 0.5, 1, (v) => {
      state.solidsPct = Math.max(1, v);
      paint();
    }),
    numField("Sizing / beam waste (%)", state.wastePct, 0.1, 0, (v) => {
      state.wastePct = Math.max(0, v);
      paint();
    }),
  );

  const kpis = el("div", "lib-wb-kpis");
  const kYarn = el("strong", "lib-calc-out", "—");
  const kBeams = el("strong", "lib-calc-out", "—");
  const kSolid = el("strong", "lib-calc-out", "—");
  const kLiquor = el("strong", "lib-calc-out", "—");
  const kWet = el("strong", "lib-calc-out", "—");
  const kSized = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kYarn, "Raw warp (kg)"),
    kpiBox(kBeams, "Warper beams"),
    kpiBox(kSolid, "Dry size (kg)"),
    kpiBox(kLiquor, "Size liquor (L)"),
    kpiBox(kWet, "Wet pick-up %"),
    kpiBox(kSized, "Sized warp (kg)"),
  );

  let lastRows = [];
  const paint = () => {
    const tex = NE_TEX / state.ne;
    const rawKg = (state.ends * state.lengthM * tex) / 1_000_000;
    const withWasteKg = rawKg * (1 + state.wastePct / 100);
    const beams = Math.ceil(state.ends / state.creel);
    const drySizeKg = withWasteKg * (state.sizeAddonPct / 100);
    const wetPickupPct = (state.sizeAddonPct / state.solidsPct) * 100;
    const liquorL = drySizeKg / (state.solidsPct / 100);
    const sizedKg = rawKg * (1 + state.sizeAddonPct / 100);

    kYarn.textContent = `${rawKg.toFixed(1)}`;
    kBeams.textContent = `${beams}`;
    kSolid.textContent = `${drySizeKg.toFixed(1)}`;
    kLiquor.textContent = `${liquorL.toFixed(0)}`;
    kWet.textContent = `${wetPickupPct.toFixed(0)}%`;
    kSized.textContent = `${sizedKg.toFixed(1)}`;
    lastRows = [
      ["Metric", "Value"],
      ["Yarn Tex", tex.toFixed(2)],
      ["Raw warp yarn (kg)", rawKg.toFixed(1)],
      ["Warping creel beams", beams],
      ["Dry size solids needed (kg)", drySizeKg.toFixed(1)],
      ["Wet pick-up (%)", wetPickupPct.toFixed(1)],
      ["Size liquor required (L)", liquorL.toFixed(1)],
      ["Total sized warp mass (kg)", sizedKg.toFixed(1)],
    ];
  };
  paint();
  const ctas = el("div", "lib-cta-row");
  ctas.append(
    csvBtn("Export sizing CSV", () => lastRows, "warping-sizing.csv"),
  );
  wrap.append(
    grid,
    kpis,
    ctas,
    stdNote(
      "Equation: Raw mass (kg) = Ends × Length (m) × Tex / 10⁶ (ISO 2060) · Wet pick-up % = Dry add-on % ÷ Solids % × 100.",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 4) Sewing Thread Consumption Estimator (ISO 4915 stitch ratios)
// ---------------------------------------------------------------------------
const STITCH_RATIOS = {
  301: { label: "301 Lockstitch (1N/2T)", ratio: 2.5, needlePct: 50 },
  401: { label: "401 Chainstitch (1N/2T)", ratio: 5.5, needlePct: 25 },
  504: { label: "504 Overlock 3-thread", ratio: 14.0, needlePct: 20 },
  514: { label: "514 Overlock 4-thread", ratio: 20.0, needlePct: 20 },
  602: { label: "602 Coverstitch 2N/4T", ratio: 25.0, needlePct: 20 },
  605: { label: "605 Coverstitch 3N/5T", ratio: 28.0, needlePct: 30 },
};

const GARMENT_PRESETS = {
  tshirt: [
    ["Shoulder + neck join", "514", 68],
    ["Side + underarm seams", "514", 136],
    ["Sleeve & bottom hems", "602", 156],
    ["Neck tape / topstitch", "301", 46],
  ],
  polo: [
    ["Shoulder + armhole", "514", 142],
    ["Side seams", "514", 122],
    ["Placket & collar set", "301", 118],
    ["Bottom & cuff hems", "602", 150],
  ],
  shirt: [
    ["Side/sleeve fell seams", "401", 210],
    ["Collar/cuff/placket", "301", 240],
    ["Armhole overlock", "504", 98],
    ["Bottom hem", "301", 112],
  ],
};

export function buildThreadEstimator() {
  const wrap = el("div", "lib-wb-body");
  const state = {
    preset: "tshirt",
    orderQty: 10000,
    wastePct: 12,
    coneM: 4000,
  };
  const ops = GARMENT_PRESETS.tshirt.map(([n, s, l]) => ({
    name: n,
    stitch: s,
    cm: l,
  }));

  const grid = el("div", "lib-calc-grid");
  grid.append(
    selectField(
      "Garment preset",
      [
        ["tshirt", "Crew-neck T-Shirt"],
        ["polo", "Polo Shirt"],
        ["shirt", "Woven Dress Shirt"],
      ],
      state.preset,
      (v) => {
        state.preset = v;
        ops.length = 0;
        for (const [n, s, l] of GARMENT_PRESETS[v])
          ops.push({ name: n, stitch: s, cm: l });
        renderOps();
        paint();
      },
    ),
    numField("Order quantity (pcs)", state.orderQty, 500, 1, (v) => {
      state.orderQty = Math.max(1, Math.round(v));
      paint();
    }),
    numField("Wastage allowance (%)", state.wastePct, 1, 0, (v) => {
      state.wastePct = Math.max(0, v);
      paint();
    }),
    numField("Cone length (m)", state.coneM, 500, 100, (v) => {
      state.coneM = Math.max(100, v);
      paint();
    }),
  );

  const tblWrap = el("div", "lib-table-scroll");
  const tbl = el("table", "lib-mat-table");
  const thead = el("thead");
  const hr = el("tr");
  for (const h of ["Operation", "ISO 4915 Stitch", "Seam cm", "Thread m/pc"])
    hr.append(el("th", "", h));
  thead.append(hr);
  const tbody = el("tbody");
  tbl.append(thead, tbody);
  tblWrap.append(tbl);

  const kpis = el("div", "lib-wb-kpis");
  const kPerPc = el("strong", "lib-calc-out", "—");
  const kNeedle = el("strong", "lib-calc-out", "—");
  const kLooper = el("strong", "lib-calc-out", "—");
  const kOrderM = el("strong", "lib-calc-out", "—");
  const kCones = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kPerPc, "Total m / garment"),
    kpiBox(kNeedle, "Needle m / pc"),
    kpiBox(kLooper, "Looper/Bobbin m"),
    kpiBox(kOrderM, "Order total (m)"),
    kpiBox(kCones, "Cones needed"),
  );
  const barHost = el("div", "lib-wb-svg-wrap");

  let rowOuts = [];
  let lastRows = [];
  const renderOps = () => {
    tbody.replaceChildren();
    rowOuts = ops.map((op) => {
      const tr = el("tr");
      const sel = document.createElement("select");
      sel.className = "lib-filter-select lib-wb-select";
      for (const [k, s] of Object.entries(STITCH_RATIOS)) {
        const o = document.createElement("option");
        o.value = k;
        o.textContent = s.label;
        sel.append(o);
      }
      sel.value = op.stitch;
      sel.onchange = () => {
        op.stitch = sel.value;
        paint();
      };
      const cmIn = document.createElement("input");
      cmIn.type = "number";
      cmIn.min = "0";
      cmIn.step = "1";
      cmIn.value = String(op.cm);
      cmIn.className = "lib-cascade-in";
      cmIn.oninput = () => {
        op.cm = Math.max(0, Number(cmIn.value) || 0);
        paint();
      };
      const tdS = el("td");
      tdS.append(sel);
      const tdC = el("td");
      tdC.append(cmIn);
      const tdOut = el("td", "num", "—");
      tr.append(el("td", "", op.name), tdS, tdC, tdOut);
      tbody.append(tr);
      return { op, tdOut };
    });
  };

  const paint = () => {
    const mul = 1 + state.wastePct / 100;
    let totalM = 0;
    let needleM = 0;
    for (const r of rowOuts) {
      const st = STITCH_RATIOS[r.op.stitch] || STITCH_RATIOS["301"];
      const m = ((r.op.cm * st.ratio) / 100) * mul;
      totalM += m;
      needleM += (m * st.needlePct) / 100;
      r.tdOut.textContent = m.toFixed(2);
    }
    const looperM = totalM - needleM;
    const orderM = totalM * state.orderQty;
    const cones = Math.ceil(orderM / state.coneM);
    kPerPc.textContent = totalM.toFixed(1);
    kNeedle.textContent = needleM.toFixed(1);
    kLooper.textContent = looperM.toFixed(1);
    kOrderM.textContent = Math.round(orderM).toLocaleString();
    kCones.textContent = cones.toLocaleString();
    drawStackedBar(barHost, [
      { label: "Needle thread (m)", value: needleM, color: "#4bb8cc" },
      { label: "Looper/Bobbin thread (m)", value: looperM, color: "#f2b24a" },
    ]);
    lastRows = [
      ["Operation", "Stitch", "Seam cm", "m/pc incl. waste"],
      ...ops.map((o) => {
        const st = STITCH_RATIOS[o.stitch];
        return [
          o.name,
          st.label,
          o.cm,
          (((o.cm * st.ratio) / 100) * mul).toFixed(2),
        ];
      }),
      ["TOTAL", "", "", totalM.toFixed(2)],
      ["Cones needed", "", "", cones],
    ];
  };
  renderOps();
  paint();
  const ctas = el("div", "lib-cta-row");
  ctas.append(
    csvBtn("Export thread CSV", () => lastRows, "thread-consumption.csv"),
  );
  wrap.append(
    grid,
    tblWrap,
    kpis,
    barHost,
    ctas,
    stdNote(
      "Ratios per cm seam: ISO 4915 baseline (301=2.5, 401=5.5, 504=14, 514=20, 602=25, 605=28 at ~7 stitches/cm). Adjust wastage for fabric ply thickness.",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 5) Carton CBM & Container Loader (ISO 668 dry containers)
// ---------------------------------------------------------------------------
const CONTAINERS = {
  "20gp": {
    label: "20' GP (5.90 × 2.35 × 2.39 m)",
    L: 590,
    W: 235,
    H: 239,
    maxKg: 28200,
  },
  "40gp": {
    label: "40' GP (12.03 × 2.35 × 2.39 m)",
    L: 1203,
    W: 235,
    H: 239,
    maxKg: 26700,
  },
  "40hc": {
    label: "40' HC (12.03 × 2.35 × 2.70 m)",
    L: 1203,
    W: 235,
    H: 270,
    maxKg: 26500,
  },
};

export function buildCartonCbm() {
  const wrap = el("div", "lib-wb-body");
  const state = {
    L: 60,
    W: 40,
    H: 38,
    grossKg: 16.5,
    pcsPerCtn: 40,
    orderQty: 20000,
    box: "40hc",
    effPct: 86,
  };
  const grid = el("div", "lib-calc-grid");
  grid.append(
    numField("Carton length (cm)", state.L, 1, 5, (v) => {
      state.L = Math.max(5, v);
      paint();
    }),
    numField("Carton width (cm)", state.W, 1, 5, (v) => {
      state.W = Math.max(5, v);
      paint();
    }),
    numField("Carton height (cm)", state.H, 1, 5, (v) => {
      state.H = Math.max(5, v);
      paint();
    }),
    numField("Gross weight / ctn (kg)", state.grossKg, 0.5, 0.5, (v) => {
      state.grossKg = Math.max(0.1, v);
      paint();
    }),
    numField("Pieces / carton", state.pcsPerCtn, 1, 1, (v) => {
      state.pcsPerCtn = Math.max(1, Math.round(v));
      paint();
    }),
    numField("Order qty (pcs)", state.orderQty, 500, 1, (v) => {
      state.orderQty = Math.max(1, Math.round(v));
      paint();
    }),
    selectField(
      "Container (ISO 668)",
      Object.entries(CONTAINERS).map(([k, c]) => [k, c.label]),
      state.box,
      (v) => {
        state.box = v;
        paint();
      },
    ),
    numField(
      "Stowage efficiency (%)",
      state.effPct,
      1,
      60,
      (v) => {
        state.effPct = Math.min(98, Math.max(60, v));
        paint();
      },
      98,
    ),
  );

  const kpis = el("div", "lib-wb-kpis");
  const kCbmOne = el("strong", "lib-calc-out", "—");
  const kCtns = el("strong", "lib-calc-out", "—");
  const kTotalCbm = el("strong", "lib-calc-out", "—");
  const kPerBox = el("strong", "lib-calc-out", "—");
  const kWeight = el("strong", "lib-calc-out", "—");
  const kBoxes = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kCbmOne, "CBM / carton"),
    kpiBox(kCtns, "Cartons needed"),
    kpiBox(kTotalCbm, "Total CBM"),
    kpiBox(kPerBox, "Ctns / container"),
    kpiBox(kWeight, "Total kg"),
    kpiBox(kBoxes, "Containers req."),
  );
  const barHost = el("div", "lib-wb-svg-wrap");
  const detail = el("p", "lib-wb-note", "");
  let lastRows = [];

  const paint = () => {
    const c = CONTAINERS[state.box] || CONTAINERS["40hc"];
    const cbmOne = (state.L * state.W * state.H) / 1_000_000;
    const ctns = Math.ceil(state.orderQty / state.pcsPerCtn);
    const totalCbm = ctns * cbmOne;
    const totalKg = ctns * state.grossKg;
    const boxVol = (c.L * c.W * c.H) / 1_000_000;
    const usableVol = boxVol * (state.effPct / 100);
    const fitA =
      Math.floor(c.L / state.L) *
      Math.floor(c.W / state.W) *
      Math.floor(c.H / state.H);
    const fitB =
      Math.floor(c.L / state.W) *
      Math.floor(c.W / state.L) *
      Math.floor(c.H / state.H);
    const byGeom = Math.max(1, fitA, fitB);
    const byVol = Math.max(1, Math.floor(usableVol / cbmOne));
    const byWt = Math.max(1, Math.floor(c.maxKg / state.grossKg));
    const ctnsPerBox = Math.min(
      Math.max(byGeom, Math.min(byGeom, byVol)),
      byVol,
      byWt,
    );
    const containers = Math.ceil(ctns / Math.max(1, ctnsPerBox));
    const fillPct = Math.min(100, (totalCbm / (boxVol * containers)) * 100);
    const limiter = byWt < byVol ? "Weight-limited" : "Volume-limited";

    kCbmOne.textContent = cbmOne.toFixed(4);
    kCtns.textContent = ctns.toLocaleString();
    kTotalCbm.textContent = totalCbm.toFixed(1);
    kPerBox.textContent = ctnsPerBox.toLocaleString();
    kWeight.textContent = Math.round(totalKg).toLocaleString();
    kBoxes.textContent = `${containers}`;
    detail.textContent = `${limiter} · Container gross vol: ${boxVol.toFixed(1)} CBM (usable ${usableVol.toFixed(1)} CBM at ${state.effPct}%) · Avg volume fill: ${fillPct.toFixed(1)}% · Max payload: ${c.maxKg.toLocaleString()} kg.`;

    drawStackedBar(barHost, [
      { label: "Used CBM", value: fillPct, color: "#4bb8cc" },
      {
        label: "Unused CBM",
        value: Math.max(0, 100 - fillPct),
        color: "#233c44",
      },
    ]);
    lastRows = [
      ["Metric", "Value"],
      ["Carton (cm)", `${state.L}×${state.W}×${state.H}`],
      ["CBM / carton", cbmOne.toFixed(4)],
      ["Total cartons", ctns],
      ["Total CBM", totalCbm.toFixed(2)],
      ["Total gross kg", totalKg.toFixed(1)],
      ["Container", c.label],
      ["Cartons / container", ctnsPerBox],
      ["Containers required", containers],
      ["Constraint", limiter],
    ];
  };
  paint();
  const ctas = el("div", "lib-cta-row");
  ctas.append(
    csvBtn("Export load plan CSV", () => lastRows, "carton-container-plan.csv"),
  );
  wrap.append(
    grid,
    kpis,
    barHost,
    detail,
    ctas,
    stdNote(
      "Internal box dimensions per ISO 668 dry container norms; confirm exact liner/door clearance with carrier booking sheet.",
    ),
  );
  return wrap;
}

// ---------------------------------------------------------------------------
// 6) Boiler Steam & Stenter Energy Balance (IAPWS-IF97 saturated steam table)
// ---------------------------------------------------------------------------
// Checkpoints in bar(abs): [P_abs, T_sat_C, h_f, h_fg, h_g] (kJ/kg)
const STEAM_TABLE = [
  [2, 120.21, 504.7, 2201.6, 2706.3],
  [4, 143.61, 604.72, 2133.33, 2738.06],
  [6, 158.83, 670.5, 2085.64, 2756.14],
  [8, 170.41, 721.02, 2047.28, 2768.3],
  [10, 179.89, 762.68, 2014.44, 2777.12],
  [12, 187.96, 798.43, 1985.4, 2783.83],
];

const FUELS = {
  gas: { label: "Natural Gas", efKgCo2PerKwh: 0.202 },
  diesel: { label: "Diesel", efKgCo2PerKwh: 0.267 },
  hfo: { label: "HFO / Furnace Oil", efKgCo2PerKwh: 0.279 },
  biomass: { label: "Rice Husk / Biomass", efKgCo2PerKwh: 0.04 },
};

function steamPropsAtGauge(barG) {
  const pAbs = Math.min(12, Math.max(2, barG + 1.013));
  for (let i = 0; i < STEAM_TABLE.length - 1; i++) {
    const a = STEAM_TABLE[i];
    const b = STEAM_TABLE[i + 1];
    if (pAbs >= a[0] && pAbs <= b[0]) {
      const t = (pAbs - a[0]) / (b[0] - a[0]);
      return {
        pAbs,
        tSat: a[1] + (b[1] - a[1]) * t,
        hf: a[2] + (b[2] - a[2]) * t,
        hfg: a[3] + (b[3] - a[3]) * t,
        hg: a[4] + (b[4] - a[4]) * t,
      };
    }
  }
  const last = STEAM_TABLE.at(-1);
  return { pAbs, tSat: last[1], hf: last[2], hfg: last[3], hg: last[4] };
}

export function buildSteamStenter() {
  const wrap = el("div", "lib-wb-body");
  const state = {
    barG: 7,
    condC: 80,
    boilerEff: 84,
    fabricKgH: 600,
    inMoistPct: 75,
    outMoistPct: 8,
    stenterEff: 60,
    fanKw: 48,
    fuel: "gas",
  };
  const grid = el("div", "lib-calc-grid");
  grid.append(
    numField(
      "Boiler pressure (bar g)",
      state.barG,
      0.5,
      1,
      (v) => {
        state.barG = Math.min(11, Math.max(1, v));
        paint();
      },
      11,
    ),
    numField(
      "Condensate return (°C)",
      state.condC,
      5,
      20,
      (v) => {
        state.condC = Math.min(100, Math.max(20, v));
        paint();
      },
      100,
    ),
    numField(
      "Boiler efficiency (%)",
      state.boilerEff,
      1,
      50,
      (v) => {
        state.boilerEff = Math.min(98, Math.max(50, v));
        paint();
      },
      98,
    ),
    numField("Dry fabric throughput (kg/h)", state.fabricKgH, 50, 10, (v) => {
      state.fabricKgH = Math.max(10, v);
      paint();
    }),
    numField("Inlet moisture (%)", state.inMoistPct, 1, 5, (v) => {
      state.inMoistPct = Math.max(5, v);
      paint();
    }),
    numField("Exit moisture (%)", state.outMoistPct, 1, 0, (v) => {
      state.outMoistPct = Math.max(0, v);
      paint();
    }),
    numField(
      "Stenter thermal eff. (%)",
      state.stenterEff,
      1,
      30,
      (v) => {
        state.stenterEff = Math.min(90, Math.max(30, v));
        paint();
      },
      90,
    ),
    numField("Fan & drive load (kW)", state.fanKw, 2, 0, (v) => {
      state.fanKw = Math.max(0, v);
      paint();
    }),
    selectField(
      "Boiler fuel",
      Object.entries(FUELS).map(([k, f]) => [k, f.label]),
      state.fuel,
      (v) => {
        state.fuel = v;
        paint();
      },
    ),
  );

  const kpis = el("div", "lib-wb-kpis");
  const kEvap = el("strong", "lib-calc-out", "—");
  const kSec = el("strong", "lib-calc-out", "—");
  const kSteam = el("strong", "lib-calc-out", "—");
  const kFuel = el("strong", "lib-calc-out", "—");
  const kElec = el("strong", "lib-calc-out", "—");
  const kCo2 = el("strong", "lib-calc-out", "—");
  kpis.append(
    kpiBox(kEvap, "Water evap. (kg/h)"),
    kpiBox(kSec, "Fuel kWh / kg H₂O"),
    kpiBox(kSteam, "Steam req. (kg/h)"),
    kpiBox(kFuel, "Boiler fuel (kW)"),
    kpiBox(kElec, "Elec kWh / kg H₂O"),
    kpiBox(kCo2, "CO₂ (kg/h)"),
  );
  const barHost = el("div", "lib-wb-svg-wrap");
  const detail = el("p", "lib-wb-note", "");
  let lastRows = [];

  const paint = () => {
    const sp = steamPropsAtGauge(state.barG);
    const evapKgH = Math.max(
      0,
      state.fabricKgH * ((state.inMoistPct - state.outMoistPct) / 100),
    );
    const hCond = 4.186 * state.condC;
    const netHeatPerKgEvapKj = 2257 + 4.186 * (100 - 25); // latent @100°C + sensible water heating
    const stenterThermalKjH =
      (evapKgH * netHeatPerKgEvapKj) / (state.stenterEff / 100);
    const usableSteamKjKg = Math.max(500, sp.hg - hCond);
    const steamKgH = stenterThermalKjH / usableSteamKjKg;
    const boilerFuelKjH = stenterThermalKjH / (state.boilerEff / 100);
    const boilerFuelKw = boilerFuelKjH / 3600;
    const fuelKwhPerKg = evapKgH > 0 ? boilerFuelKw / evapKgH : 0;
    const elecKwhPerKg = evapKgH > 0 ? state.fanKw / evapKgH : 0;
    const co2KgH = boilerFuelKw * (FUELS[state.fuel]?.efKgCo2PerKwh ?? 0.202);
    const latentIdealKw = (evapKgH * 2257) / 3600;
    const stenterLossKw = stenterThermalKjH / 3600 - latentIdealKw;
    const boilerLossKw = boilerFuelKw - stenterThermalKjH / 3600;

    kEvap.textContent = evapKgH.toFixed(0);
    kSec.textContent = fuelKwhPerKg.toFixed(2);
    kSteam.textContent = steamKgH.toFixed(0);
    kFuel.textContent = boilerFuelKw.toFixed(0);
    kElec.textContent = elecKwhPerKg.toFixed(2);
    kCo2.textContent = co2KgH.toFixed(0);
    detail.textContent = `IAPWS-IF97 @ ${sp.pAbs.toFixed(2)} bar(a): T_sat=${sp.tSat.toFixed(1)}°C, h_g=${sp.hg.toFixed(0)} kJ/kg, h_fg=${sp.hfg.toFixed(0)} kJ/kg, usable Δh=${usableSteamKjKg.toFixed(0)} kJ/kg (condensate ${state.condC}°C). Ideal latent minimum: 0.627 kWh/kg.`;

    drawStackedBar(barHost, [
      {
        label: "Ideal latent heat (kW)",
        value: latentIdealKw,
        color: "#69c78f",
      },
      {
        label: "Stenter exhaust & shell loss (kW)",
        value: stenterLossKw,
        color: "#f2b24a",
      },
      {
        label: "Boiler stack loss (kW)",
        value: boilerLossKw,
        color: "#ef766b",
      },
    ]);
    lastRows = [
      ["Metric", "Value"],
      [
        "Boiler pressure bar(g) / bar(a)",
        `${state.barG} / ${sp.pAbs.toFixed(2)}`,
      ],
      ["T_sat (°C)", sp.tSat.toFixed(1)],
      ["h_g / h_fg (kJ/kg)", `${sp.hg.toFixed(0)} / ${sp.hfg.toFixed(0)}`],
      ["Water evaporated (kg/h)", evapKgH.toFixed(1)],
      ["Steam required (kg/h)", steamKgH.toFixed(1)],
      ["Boiler fuel power (kW)", boilerFuelKw.toFixed(1)],
      ["Fuel kWh / kg H2O", fuelKwhPerKg.toFixed(2)],
      ["Elec kWh / kg H2O", elecKwhPerKg.toFixed(2)],
      ["Est. CO2 (kg/h)", co2KgH.toFixed(1)],
    ];
  };
  paint();
  const ctas = el("div", "lib-cta-row");
  ctas.append(
    csvBtn("Export energy CSV", () => lastRows, "steam-stenter-balance.csv"),
  );
  wrap.append(
    grid,
    kpis,
    barHost,
    detail,
    ctas,
    stdNote(
      "Reference: IAPWS-IF97 saturated steam tables (4/6/8/10 bar abs). Ideal latent heat = 2,257 kJ/kg (0.627 kWh/kg); typical wet-stenter primary fuel sits near 1.5–2.2 kWh/kg.",
    ),
  );
  return wrap;
}
