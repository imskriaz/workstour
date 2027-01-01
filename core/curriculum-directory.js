// The LMS directory is deliberately separate from installed-factory lessons.
// A curriculum item can be taught without claiming that a matching machine is
// present on a current campus register.
const FOLDERS = Object.freeze([
  "00_3D_Scenes_and_Assets",
  "01_Videos",
  "02_Process_Flow_Diagrams",
  "03_SOP_and_Checklists",
  "04_Calculations",
  "05_Defects_and_Fixes",
  "06_Case_Studies",
  "07_Make_See_Remake_Tasks",
  "08_Assessments",
]);

const PILLARS = Object.freeze([
  {
    tag: "Proc",
    title: "Processes",
    covers: "Department workflows, material flow arrows and QC gates",
  },
  {
    tag: "Mach",
    title: "Machines",
    covers:
      "Interactive production machinery, animated parts, gauges and hotspots",
  },
  {
    tag: "Equip",
    title: "Equipment",
    covers:
      "Testing instruments, trolleys, racks, tools, sensors and utilities",
  },
  {
    tag: "Role",
    title: "Roles",
    covers: "Operator, technician, QA, IE and engineering floor stations",
  },
  {
    tag: "Rec",
    title: "Recipes & Records",
    covers: "Parameters, recipes, BOMs, tech packs and SOPs",
  },
  {
    tag: "Lessons",
    title: "Lessons",
    covers:
      "Micro-learning, formulas, defect atlases and Make–See–Remake tasks",
  },
]);

const LEARNING_LOOP = Object.freeze({
  see: "Explore and inspect the 3D factory, machinery internals, role stations and material flow.",
  make: "Configure a machine, recipe, calculation or virtual production line and execute the planned work.",
  remake:
    "Diagnose a simulated defect or bottleneck, adjust settings or layout, and optimise quality, efficiency or sustainability.",
});

const tags = Object.freeze({
  roleTrack: [
    "Spinning Engineer",
    "Weaving/Knitting Engineer",
    "Wet Processing Engineer",
    "Garment Production / IE",
    "Quality Assurance",
    "Merchandiser / PPC",
    "Compliance & Sustainability",
  ],
  productCategory: [
    "Knit",
    "Woven",
    "Denim",
    "Sweater",
    "Technical / Nonwoven",
    "General",
  ],
  skillLevel: [
    "L1: Trainee / Graduate",
    "L2: Executive / Floor Engineer",
    "L3: Manager / Optimization",
  ],
  contentType: [
    "Video",
    "SOP",
    "Calculator",
    "Case Study",
    "Assignment / Task",
    "Quiz",
  ],
});

const formulas = Object.freeze([
  {
    id: "cotton-count-to-tex",
    name: "Cotton count to Tex",
    expression: "Tex = 590.5 / Ne",
    units: "tex",
  },
  {
    id: "denier-to-tex",
    name: "Denier to Tex",
    expression: "Tex = Denier / 9",
    units: "tex",
  },
  {
    id: "twist-multiplier",
    name: "Twist multiplier",
    expression: "TM = TPI / sqrt(Ne)",
    units: "dimensionless",
  },
  {
    id: "four-point-score",
    name: "Four-point fabric inspection",
    expression: "points/100 sq yd = penalty × 3600 / (length yd × width in)",
    units: "points/100 sq yd",
  },
  {
    id: "marker-efficiency",
    name: "Marker efficiency",
    expression: "pattern area / marker area × 100",
    units: "%",
  },
  {
    id: "line-efficiency",
    name: "Sewing line efficiency",
    expression: "output × SMV / (manpower × minutes) × 100",
    units: "%",
  },
  {
    id: "dhu",
    name: "Defects per hundred units",
    expression: "defects / garments inspected × 100",
    units: "DHU",
  },
  {
    id: "molarity",
    name: "Molarity",
    expression: "M = moles of solute / litres of solution",
    units: "mol/L",
  },
  {
    id: "dilution",
    name: "Solution dilution",
    expression: "C1V1 = C2V2",
    units: "concentration-volume",
  },
  {
    id: "titration-concentration",
    name: "Titration concentration",
    expression: "CaVa / a = CbVb / b",
    units: "mol/L",
  },
  {
    id: "neutralisation",
    name: "Neutralisation equivalent",
    expression: "acid equivalents = base equivalents",
    units: "equivalents",
  },
  {
    id: "pH",
    name: "pH from hydrogen-ion activity",
    expression: "pH = -log10(aH+)",
    units: "pH",
  },
  {
    id: "yarn-count-nm",
    name: "Metric yarn count",
    expression: "Nm = length (m) / mass (g)",
    units: "Nm",
    example: "30,000 m / 1,000 g = 30 Nm",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "yarn-count-denier",
    name: "Denier from length and mass",
    expression: "Denier = mass (g) × 9000 / length (m)",
    units: "denier",
    example: "20 g × 9000 / 1800 m = 100 denier",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "yarn-length-from-mass",
    name: "Yarn length from Tex",
    expression: "length (m) = mass (g) × 1000 / Tex",
    units: "m",
    example: "500 g × 1000 / 20 Tex = 25,000 m",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "fabric-cover-factor",
    name: "Fabric cover factor",
    expression: "cover factor = EPI / √Ne(warp) + PPI / √Ne(weft)",
    units: "dimensionless",
    example: "Report warp and weft densities with the yarn system used.",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "fabric-yield",
    name: "Fabric yield",
    expression: "yield (m/kg) = 1000 / (GSM × width (m))",
    units: "m/kg",
    example: "Use width in metres and GSM in grams per square metre.",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "fabric-consumption",
    name: "Garment fabric consumption",
    expression: "consumption = marker length / pieces per marker / efficiency",
    units: "m/piece",
    example: "12 m / 6 pieces / 0.82 = 2.44 m per piece",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "dyeing-liquor-ratio",
    name: "Dyeing liquor volume",
    expression: "liquor volume (L) = substrate mass (kg) × liquor ratio (L/kg)",
    units: "L",
    example: "100 kg × 8 L/kg = 800 L",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "chemical-gpl",
    name: "Chemical dose in g/L",
    expression: "chemical mass (g) = liquor volume (L) × dose (g/L)",
    units: "g",
    example: "800 L × 2 g/L = 1600 g",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "owf-percent",
    name: "Percent-on-weight-of-fibre dose",
    expression: "chemical mass (kg) = substrate mass (kg) × OWF (%) / 100",
    units: "kg",
    example: "100 kg × 1.5 / 100 = 1.5 kg",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "shade-percent",
    name: "Shade percentage",
    expression: "shade (%) = colourant mass / substrate mass × 100",
    units: "%",
    example: "1.5 kg / 100 kg × 100 = 1.5%",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "smv-capacity",
    name: "SMV shift capacity",
    expression: "capacity = operators × available minutes × efficiency / SAM",
    units: "pieces/shift",
    example: "20 × 480 × 0.75 / 12 = 600 pieces",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "oee",
    name: "Overall equipment effectiveness",
    expression: "OEE = availability × performance × quality",
    units: "%",
    example: "0.90 × 0.85 × 0.98 × 100 = 75.0%",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "waste-percent",
    name: "Process waste percentage",
    expression: "waste (%) = waste mass / input mass × 100",
    units: "%",
    example: "120 kg / 10,000 kg × 100 = 1.2%",
    source: "TextileSchool waste cascade",
    sourceUrl: "https://www.textileschool.com/pro/waste-cascade/",
  },
  {
    id: "waste-cost-per-kg",
    name: "Waste cost per kilogram",
    expression: "waste cost = waste mass × unit value / input mass",
    units: "currency/kg",
    example: "120 kg × 4 / 10,000 kg = 0.048 currency/kg",
    source: "TextileSchool waste cascade",
    sourceUrl: "https://www.textileschool.com/pro/waste-cascade/",
  },
  {
    id: "aql-defect-rate",
    name: "Inspection defect rate",
    expression: "defect rate (%) = defective units / inspected units × 100",
    units: "%",
    example: "6 / 200 × 100 = 3%",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "defects-per-million",
    name: "Defects per million opportunities",
    expression: "DPMO = defects × 1,000,000 / (units × opportunities)",
    units: "DPMO",
    example: "12 × 1,000,000 / (200 × 5) = 12,000 DPMO",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "cost-per-piece",
    name: "Garment cost per piece",
    expression:
      "cost/piece = material + labour + overhead + trim + process cost",
    units: "currency/piece",
    example: "Sum each recorded cost component in the order costing sheet.",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "energy-per-kg",
    name: "Specific energy consumption",
    expression: "SEC = energy used (kWh) / production (kg)",
    units: "kWh/kg",
    example: "4,800 kWh / 12,000 kg = 0.40 kWh/kg",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
  {
    id: "water-per-kg",
    name: "Specific water consumption",
    expression: "water intensity = water used (L) / production (kg)",
    units: "L/kg",
    example: "80,000 L / 10,000 kg = 8 L/kg",
    source: "TextileSchool calculators",
    sourceUrl: "https://www.textileschool.com/calculators/",
  },
]);

const module = (id, title, roleTrack, topics, assignment) => ({
  id,
  title,
  roleTrack,
  topics: topics.map((topic, index) => ({
    id: `${id}.${String(index + 1).padStart(2, "0")}`,
    title: topic,
  })),
  assignment,
  pillars:
    id === "00"
      ? ["Proc", "Role", "Equip", "Rec", "Lessons"]
      : id === "01" || id === "02" || id === "03" || id === "04"
        ? ["Mach", "Proc", "Equip", "Role", "Rec", "Lessons"]
        : ["Proc", "Role", "Equip", "Rec", "Lessons"],
  assets: [
    "3D department scene",
    "Role station",
    "Process flow",
    "Recipe or record",
    "Lesson hotspot",
  ],
  learningLoop: LEARNING_LOOP,
  folders: FOLDERS,
  tags: {
    roleTrack: [roleTrack],
    productCategory: tags.productCategory,
    skillLevel: tags.skillLevel,
    contentType: tags.contentType,
  },
});

export const CURRICULUM = Object.freeze([
  module(
    "00",
    "Onboarding & Textile Foundations",
    "General",
    [
      "Industry value chain overview: global, regional and department handoffs",
      "Fiber-to-garment flows: knit, woven, denim and sweater",
      "Natural, regenerated and synthetic fibers with identification methods",
      "Core calculations: Ne, Tex, Denier, Nm, GSM, yield, shrinkage, efficiency and waste",
      "Factory safety, PPE, emergency evacuation and machine maintenance basics",
    ],
    "Draw a comparative knit versus woven flowchart with five inter-department handoffs.",
  ),
  module(
    "01",
    "Yarn Manufacturing — Spinning",
    "Spinning Engineer",
    [
      "Raw cotton sourcing, grading, HVI testing, bale management and laydown",
      "Opening, blending, mixing, blowroom cleaning, lap formation and waste extraction",
      "Carding, drawing, lap preparation, combing and noil control",
      "Roving, ring, compact, rotor, open-end, air-jet and vortex spinning",
      "Winding, clearing, splicing, doubling, twisting, conditioning, reeling and packing",
      "Yarn inspection, grading, Uster evenness, strength, RKM, CSP and defect diagnosis",
    ],
    "Compare four spinning routes and calculate yarn quality and production consequences from a sample report.",
  ),
  module(
    "02",
    "Fabric Manufacturing — Weaving, Knitting & Nonwovens",
    "Weaving/Knitting Engineer",
    [
      "Cone winding, direct and sectional warping, sizing, beam preparation, drawing-in and denting",
      "Loom motions, shedding, insertion, production, cover factor, inspection, grading and packing",
      "Plain, twill, satin, Oxford, poplin, herringbone, ripstop, dobby and denim analysis",
      "Circular, single jersey, rib, interlock, pique, fleece, flatbed, tricot and Raschel knitting",
      "Creeling, yarn feeding, take-down, relaxation, grey inspection and fabric grading",
      "Dry-laid, wet-laid, spunbond, meltblown, needle, thermal, chemical and hydroentangled nonwovens",
    ],
    "Create a fabric manufacturing plan with production, construction and inspection calculations.",
  ),
  module(
    "03",
    "Wet Processing — Dyeing, Printing & Finishing",
    "Wet Processing Engineer",
    [
      "Water hardness, pH, TDS, softening, auxiliaries and laboratory dosing",
      "Singeing, desizing, scouring, bleaching, mercerizing, washing, neutralisation and bio-polishing",
      "Fibre, stock, top, yarn, package, hank, beam, fabric and garment dyeing",
      "Reactive, disperse, vat, sulphur, indigo, direct, acid, basic, pigment and blend dyeing",
      "Exhaust, jet, soft-flow, winch, jigger, pad, pad-batch, pad-steam and thermosol machinery",
      "Lab dips, spectrophotometry, D65/TL84/CWF, CMC Delta E and shade approval",
      "Screen, rotary, digital, discharge, resist, transfer, foil, flock, plastisol and curing",
      "Stenter, tenter, compacting, sanforizing, raising, peaching, shearing, coating, lamination and functional finishes",
      "ETP, ZDHC MRSL, BOD, COD, TSS, pH and chemical inventory control",
    ],
    "Write a pretreatment, dyeing and finishing SOP for a cotton-elastane knit lot with a shade-correction log.",
  ),
  module(
    "04",
    "Garment Manufacturing — Apparel Production",
    "Garment Production / IE",
    [
      "Tech pack, BOM, sampling, PP meeting and production risk assessment",
      "Pattern blocks, digitisation, grading, marker efficiency and consumption",
      "Fabric receiving, four-point inspection, shade grouping, relaxation, spreading and cutting",
      "Straight, band, die, laser and CNC cutting, numbering, bundling and panel issue",
      "Stitch classes, seam classes, needle, thread, folders, machine settings and sewing defects",
      "Printing, transfer, embroidery, applique, sequin, digitising, curing and panel inspection",
      "Denim and garment washing, laser, ozone, enzyme, stone, tinting, resin and shade control",
      "Thread trimming, pressing, measurement, metal detection, final inspection and packing",
      "Traffic light, inline, end-line, AQL, FRI, CAPA and shipment release",
    ],
    "Prepare a complete garment route pack from tech pack through final AQL and carton release.",
  ),
  module(
    "05",
    "Merchandising, PPC & Supply Chain",
    "Merchandiser / PPC",
    [
      "Buyer inquiry, order lifecycle, tech pack, costing, BOM, sourcing and approvals",
      "Fabric, yarn, trim, label, zipper, button, thread, interlining and packing procurement",
      "T&A calendar, critical path, capacity, MRP, FIFO, safety stock and inventory control",
      "FOB, CIF, DDP, CM, consumption, margin, L/C, invoice, packing list, B/L, CO and customs",
      "Freight, container loading, shipment tracking, commercial documents and export compliance",
    ],
    "Build a 90-day T&A calendar and open FOB costing sheet for a garment order.",
  ),
  module(
    "06",
    "Industrial Engineering & Lean Manufacturing",
    "Garment Production / IE",
    [
      "Operation bulletin, stopwatch study, rating, allowance, SMV, GSD and PMTS",
      "Pitch time, theoretical manpower, bottleneck, line balancing and modular/U-shaped layouts",
      "Capacity, line efficiency, cut-to-ship, DHU, WIP, OEE, Pareto and five-whys",
      "5S, Kaizen, Kanban, value-stream mapping, SMED and quick changeover",
    ],
    "Balance a 20-operator sewing line to target output and submit a bottleneck and SMED plan.",
  ),
  module(
    "07",
    "Testing, Standards & Sustainability Compliance",
    "Compliance & Sustainability",
    [
      "GSM, dimensional stability, spirality, pilling, abrasion, tensile, tear, seam, bursting and trim tests",
      "Wash, rubbing, perspiration, light and saliva fastness, pH, formaldehyde, azo, heavy metals and RSL",
      "BSCI, SEDEX, WRAP, SA8000, Fair Trade, OEKO-TEX, GOTS, GRS, OCS and Higg systems",
      "Mechanical and chemical recycling, digital product passports, carbon Scope 1/2/3 and ESG reporting",
    ],
    "Prepare a GOTS readiness and jhut recycling traceability checklist with corrective actions.",
  ),
  module(
    "08",
    "Resources & Reference Library",
    "Quality Assurance",
    [
      "Master defect photo atlas for spinning, weaving, knitting, dyeing, cutting, sewing and washing",
      "Formula sheets and calculators for yarn count, GSM, consumption, CM, SMV, AQL and efficiency",
      "Department SOP templates, visual checklists, case studies and practical floor rubrics",
      "Textile glossary, buyer manuals and capstone assessment with factory improvement presentation",
    ],
    "Build one validated Excel calculator and a one-page visual SOP for a critical operation.",
  ),
]);

export { FOLDERS, LEARNING_LOOP, PILLARS, formulas, tags };

export const curriculumSummary = CURRICULUM.map(
  ({ id, title, roleTrack, topics, assignment }) => ({
    id,
    title,
    roleTrack,
    topicCount: topics.length,
    assignment,
  }),
);
