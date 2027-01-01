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

Object.assign(CALC_DEFS, {
  "yarn-count-nm": {
    inputs: [
      { key: "length", label: "Length (m)", value: 30000, step: 10 },
      { key: "mass", label: "Mass (g)", value: 1000, step: 1 },
    ],
    unit: "Nm",
    compute: ({ length, mass }) => (mass > 0 ? length / mass : NaN),
  },
  "yarn-count-denier": {
    inputs: [
      { key: "mass", label: "Mass (g)", value: 20, step: 0.1 },
      { key: "length", label: "Length (m)", value: 1800, step: 1 },
    ],
    unit: "denier",
    compute: ({ mass, length }) => (length > 0 ? (mass * 9000) / length : NaN),
  },
  "yarn-length-from-mass": {
    inputs: [
      { key: "mass", label: "Mass (g)", value: 500, step: 1 },
      { key: "tex", label: "Tex", value: 20, step: 0.1 },
    ],
    unit: "m",
    compute: ({ mass, tex }) => (tex > 0 ? (mass * 1000) / tex : NaN),
  },
  "fabric-cover-factor": {
    inputs: [
      { key: "density", label: "Density (ends/cm)", value: 28, step: 0.1 },
      { key: "tex", label: "Yarn Tex", value: 20, step: 0.1 },
    ],
    unit: "dimensionless",
    compute: ({ density, tex }) =>
      density >= 0 && tex >= 0 ? (density * Math.sqrt(tex)) / 10 : NaN,
  },
  "fabric-yield": {
    inputs: [
      { key: "gsm", label: "GSM", value: 180, step: 1 },
      { key: "width", label: "Width (m)", value: 1.6, step: 0.01 },
    ],
    unit: "m/kg",
    compute: ({ gsm, width }) =>
      gsm > 0 && width > 0 ? 1000 / (gsm * width) : NaN,
  },
  "fabric-consumption": {
    inputs: [
      { key: "length", label: "Marker length (m)", value: 12, step: 0.1 },
      { key: "pieces", label: "Pieces", value: 6, step: 1 },
      { key: "eff", label: "Efficiency (%)", value: 82, step: 1 },
    ],
    unit: "m/piece",
    compute: ({ length, pieces, eff }) =>
      pieces > 0 && eff > 0 ? length / pieces / (eff / 100) : NaN,
  },
  "dyeing-liquor-ratio": {
    inputs: [
      { key: "mass", label: "Substrate (kg)", value: 100, step: 1 },
      { key: "ratio", label: "Liquor ratio (L/kg)", value: 8, step: 0.1 },
    ],
    unit: "L",
    compute: ({ mass, ratio }) =>
      mass >= 0 && ratio >= 0 ? mass * ratio : NaN,
  },
  "chemical-gpl": {
    inputs: [
      { key: "liquor", label: "Liquor (L)", value: 800, step: 1 },
      { key: "dose", label: "Dose (g/L)", value: 2, step: 0.1 },
    ],
    unit: "g",
    compute: ({ liquor, dose }) =>
      liquor >= 0 && dose >= 0 ? liquor * dose : NaN,
  },
  "owf-percent": {
    inputs: [
      { key: "mass", label: "Substrate (kg)", value: 100, step: 1 },
      { key: "owf", label: "OWF (%)", value: 1.5, step: 0.1 },
    ],
    unit: "kg",
    compute: ({ mass, owf }) =>
      mass >= 0 && owf >= 0 ? (mass * owf) / 100 : NaN,
  },
  "shade-percent": {
    inputs: [
      { key: "colour", label: "Colourant (kg)", value: 1.5, step: 0.1 },
      { key: "mass", label: "Substrate (kg)", value: 100, step: 1 },
    ],
    unit: "%",
    compute: ({ colour, mass }) => (mass > 0 ? (colour / mass) * 100 : NaN),
  },
  "smv-capacity": {
    inputs: [
      { key: "operators", label: "Operators", value: 20, step: 1 },
      { key: "minutes", label: "Minutes", value: 480, step: 1 },
      { key: "eff", label: "Efficiency (%)", value: 75, step: 1 },
      { key: "sam", label: "SAM (min)", value: 12, step: 0.1 },
    ],
    unit: "pieces/shift",
    compute: ({ operators, minutes, eff, sam }) =>
      sam > 0 ? (operators * minutes * (eff / 100)) / sam : NaN,
  },
  oee: {
    inputs: [
      { key: "availability", label: "Availability (%)", value: 90, step: 1 },
      { key: "performance", label: "Performance (%)", value: 85, step: 1 },
      { key: "quality", label: "Quality (%)", value: 98, step: 1 },
    ],
    unit: "%",
    compute: ({ availability, performance, quality }) =>
      (availability * performance * quality) / 10000,
  },
  "waste-percent": {
    inputs: [
      { key: "waste", label: "Waste (kg)", value: 120, step: 1 },
      { key: "input", label: "Input (kg)", value: 10000, step: 1 },
    ],
    unit: "%",
    compute: ({ waste, input }) => (input > 0 ? (waste / input) * 100 : NaN),
  },
  "waste-cost-per-kg": {
    inputs: [
      { key: "waste", label: "Waste (kg)", value: 120, step: 1 },
      { key: "value", label: "Value/kg", value: 4, step: 0.1 },
      { key: "input", label: "Input (kg)", value: 10000, step: 1 },
    ],
    unit: "currency/kg",
    compute: ({ waste, value, input }) =>
      input > 0 ? (waste * value) / input : NaN,
  },
  "aql-defect-rate": {
    inputs: [
      { key: "defective", label: "Defective units", value: 6, step: 1 },
      { key: "inspected", label: "Inspected units", value: 200, step: 1 },
    ],
    unit: "%",
    compute: ({ defective, inspected }) =>
      inspected > 0 ? (defective / inspected) * 100 : NaN,
  },
  "defects-per-million": {
    inputs: [
      { key: "defects", label: "Defects", value: 12, step: 1 },
      { key: "units", label: "Units", value: 200, step: 1 },
      { key: "opportunities", label: "Opportunities/unit", value: 5, step: 1 },
    ],
    unit: "DPMO",
    compute: ({ defects, units, opportunities }) =>
      units > 0 && opportunities > 0
        ? (defects * 1000000) / (units * opportunities)
        : NaN,
  },
  "cost-per-piece": {
    inputs: [
      { key: "material", label: "Material", value: 4.2, step: 0.1 },
      { key: "labour", label: "Labour", value: 1.8, step: 0.1 },
      { key: "overhead", label: "Overhead", value: 0.9, step: 0.1 },
      { key: "trim", label: "Trim", value: 0.4, step: 0.1 },
      { key: "process", label: "Process", value: 0.3, step: 0.1 },
    ],
    unit: "currency/piece",
    compute: ({ material, labour, overhead, trim, process }) =>
      material + labour + overhead + trim + process,
  },
  "energy-per-kg": {
    inputs: [
      { key: "energy", label: "Energy (kWh)", value: 4800, step: 1 },
      { key: "production", label: "Production (kg)", value: 12000, step: 1 },
    ],
    unit: "kWh/kg",
    compute: ({ energy, production }) =>
      production > 0 ? energy / production : NaN,
  },
  "water-per-kg": {
    inputs: [
      { key: "water", label: "Water (L)", value: 80000, step: 1 },
      { key: "production", label: "Production (kg)", value: 10000, step: 1 },
    ],
    unit: "L/kg",
    compute: ({ water, production }) =>
      production > 0 ? water / production : NaN,
  },
  molarity: {
    inputs: [
      { key: "moles", label: "Moles", value: 0.5, step: 0.01 },
      { key: "litres", label: "Solution (L)", value: 2, step: 0.1 },
    ],
    unit: "mol/L",
    compute: ({ moles, litres }) => (litres > 0 ? moles / litres : NaN),
  },
  dilution: {
    inputs: [
      { key: "c1", label: "C1", value: 10, step: 0.1 },
      { key: "v1", label: "V1 (L)", value: 1, step: 0.1 },
      { key: "v2", label: "V2 (L)", value: 5, step: 0.1 },
    ],
    unit: "C2",
    compute: ({ c1, v1, v2 }) => (v2 > 0 ? (c1 * v1) / v2 : NaN),
  },
  "titration-concentration": {
    inputs: [
      { key: "ca", label: "Ca", value: 0.1, step: 0.01 },
      { key: "va", label: "Va (mL)", value: 20, step: 0.1 },
      { key: "a", label: "Acid valence", value: 1, step: 1 },
      { key: "vb", label: "Vb (mL)", value: 18, step: 0.1 },
      { key: "b", label: "Base valence", value: 1, step: 1 },
    ],
    unit: "mol/L",
    compute: ({ ca, va, a, vb, b }) =>
      vb > 0 && b > 0 ? (ca * va * b) / (a * vb) : NaN,
  },
  pH: {
    inputs: [
      {
        key: "activity",
        label: "Hydrogen activity",
        value: 0.001,
        step: 0.0001,
      },
    ],
    unit: "pH",
    compute: ({ activity }) => (activity > 0 ? -Math.log10(activity) : NaN),
  },
  "ne-to-nm": {
    inputs: [{ key: "ne", label: "Cotton count (Ne)", value: 30, step: 0.5 }],
    unit: "Nm",
    compute: ({ ne }) => (ne > 0 ? ne * 1.693 : NaN),
  },
  "knit-loop-length": {
    inputs: [
      { key: "course", label: "Course length (mm)", value: 3200, step: 10 },
      { key: "needles", label: "Needles", value: 1000, step: 10 },
    ],
    unit: "mm",
    compute: ({ course, needles }) => (needles > 0 ? course / needles : NaN),
  },
  "knit-stitch-density": {
    inputs: [
      { key: "wpi", label: "Wales / in", value: 32, step: 1 },
      { key: "cpi", label: "Courses / in", value: 42, step: 1 },
    ],
    unit: "loops/in²",
    compute: ({ wpi, cpi }) => (wpi > 0 && cpi > 0 ? wpi * cpi : NaN),
  },
  "loom-pick-rate": {
    inputs: [
      { key: "rpm", label: "Loom RPM", value: 600, step: 10 },
      { key: "eff", label: "Efficiency (%)", value: 90, step: 1 },
      { key: "ppc", label: "Picks / cm", value: 24, step: 0.5 },
    ],
    unit: "m/hr",
    compute: ({ rpm, eff, ppc }) =>
      ppc > 0 ? (rpm * 60 * (eff / 100)) / (ppc * 100) : NaN,
  },
  "sam-standard-minute": {
    inputs: [
      { key: "obs", label: "Observed (min)", value: 0.4, step: 0.01 },
      { key: "rating", label: "Rating (%)", value: 100, step: 1 },
      { key: "allow", label: "Allowance (%)", value: 15, step: 1 },
    ],
    unit: "min",
    compute: ({ obs, rating, allow }) =>
      obs >= 0 ? obs * (rating / 100) * (1 + allow / 100) : NaN,
  },
  "line-target-hourly": {
    inputs: [
      { key: "ops", label: "Operators", value: 20, step: 1 },
      { key: "eff", label: "Efficiency (%)", value: 70, step: 1 },
      { key: "sam", label: "SAM (min)", value: 12, step: 0.1 },
    ],
    unit: "pcs/hr",
    compute: ({ ops, eff, sam }) =>
      sam > 0 ? (ops * 60 * (eff / 100)) / sam : NaN,
  },
  "air-permeability": {
    inputs: [
      { key: "flow", label: "Airflow (L/min)", value: 6, step: 0.1 },
      { key: "area", label: "Area (cm²)", value: 20, step: 1 },
    ],
    unit: "mm/s",
    compute: ({ flow, area }) => (area > 0 ? (flow * 1000) / (60 * area) : NaN),
  },
  "bursting-strength-corr": {
    inputs: [
      { key: "total", label: "Total (kPa)", value: 420, step: 1 },
      { key: "diaphragm", label: "Diaphragm (kPa)", value: 35, step: 1 },
    ],
    unit: "kPa",
    compute: ({ total, diaphragm }) => total - diaphragm,
  },
});

export function hasFormulaCalculator(formulaId) {
  return Boolean(CALC_DEFS[formulaId]);
}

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
