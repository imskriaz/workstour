// Compact interactive mini-calculator for canonical /library/formula/:id pages.
import { el } from "./library-home.js";

const CALC_DEFS = {
  "cotton-count-to-tex": {
    inputs: [{ key: "ne", label: "Ne", value: 30, step: 0.5 }],
    unit: "tex",
    compute: ({ ne }) => (ne > 0 ? 590.5 / ne : NaN),
  },
  "denier-to-tex": {
    inputs: [{ key: "den", label: "Denier", value: 150, step: 1 }],
    unit: "tex",
    compute: ({ den }) => (den >= 0 ? den / 9 : NaN),
  },
  "twist-multiplier": {
    inputs: [
      { key: "tpi", label: "TPI", value: 21.9, step: 0.1 },
      { key: "ne", label: "Ne", value: 30, step: 0.5 },
    ],
    unit: "TM",
    compute: ({ tpi, ne }) => (ne > 0 ? tpi / Math.sqrt(ne) : NaN),
  },
  "four-point-score": {
    inputs: [
      { key: "pts", label: "Penalty pts", value: 18, step: 1 },
      { key: "len", label: "Length (yd)", value: 100, step: 1 },
      { key: "wid", label: "Width (in)", value: 60, step: 1 },
    ],
    unit: "pts / 100 sq yd",
    compute: ({ pts, len, wid }) =>
      len > 0 && wid > 0 ? (pts * 3600) / (len * wid) : NaN,
  },
  "marker-efficiency": {
    inputs: [
      { key: "pat", label: "Pattern (m²)", value: 15.8, step: 0.1 },
      { key: "mar", label: "Marker (m²)", value: 19.2, step: 0.1 },
    ],
    unit: "%",
    compute: ({ pat, mar }) => (mar > 0 ? (pat / mar) * 100 : NaN),
  },
  "fabric-gsm": {
    inputs: [
      { key: "g", label: "Mass (g)", value: 1.8, step: 0.01 },
      { key: "a", label: "Area (m²)", value: 0.01, step: 0.001 },
    ],
    unit: "g/m²",
    compute: ({ g, a }) => (a > 0 ? g / a : NaN),
  },
  "line-efficiency": {
    inputs: [
      { key: "out", label: "Output (pcs)", value: 480, step: 1 },
      { key: "smv", label: "SMV (min)", value: 12, step: 0.1 },
      { key: "op", label: "Operators", value: 20, step: 1 },
      { key: "min", label: "Minutes", value: 480, step: 10 },
    ],
    unit: "%",
    compute: ({ out, smv, op, min }) =>
      op > 0 && min > 0 ? ((out * smv) / (op * min)) * 100 : NaN,
  },
  "dimensional-shrinkage": {
    inputs: [
      { key: "before", label: "Before (cm)", value: 100, step: 0.5 },
      { key: "after", label: "After (cm)", value: 97, step: 0.5 },
    ],
    unit: "%",
    compute: ({ before, after }) =>
      before > 0 ? ((before - after) / before) * 100 : NaN,
  },
  dhu: {
    inputs: [
      { key: "def", label: "Defects", value: 6, step: 1 },
      { key: "ins", label: "Inspected", value: 200, step: 1 },
    ],
    unit: "DHU",
    compute: ({ def, ins }) => (ins > 0 ? (def / ins) * 100 : NaN),
  },
};

export function renderFormulaCalculator(formulaId) {
  const spec = CALC_DEFS[formulaId];
  if (!spec) return null;
  const wrap = el("div", "lib-calc");
  const head = el("div", "lib-calc-head");
  const out = el("strong", "lib-calc-out", "—");
  head.append(el("span", "lib-kicker", "QUICK CALCULATOR"), out);
  const grid = el("div", "lib-calc-grid");
  const vals = {};
  const recalc = () => {
    const res = spec.compute(vals);
    out.textContent = Number.isFinite(res)
      ? `${Number(res.toFixed(2))} ${spec.unit}`
      : "—";
  };
  for (const field of spec.inputs) {
    vals[field.key] = field.value;
    const lbl = el("label", "lib-calc-field");
    lbl.append(el("span", "", field.label));
    const input = document.createElement("input");
    input.type = "number";
    input.step = String(field.step);
    input.value = String(field.value);
    input.oninput = () => {
      vals[field.key] = input.valueAsNumber;
      recalc();
    };
    lbl.append(input);
    grid.append(lbl);
  }
  recalc();
  wrap.append(head, grid);
  return wrap;
}
