// Supporting textile-industry lessons. These are catalogue lessons first and
// remain independent when a campus register has no exact named installation.
const source = (title, url) => ({ title, url });
const ILO = source(
  "ILO, Safety and health at work",
  "https://www.ilo.org/global/topics/safety-and-health-at-work/lang--en/index.htm",
);
const ISO9001 = source(
  "ISO 9001, Quality management systems",
  "https://www.iso.org/iso-9001-quality-management.html",
);
const ISO14001 = source(
  "ISO 14001, Environmental management",
  "https://www.iso.org/iso-14001-environmental-management.html",
);
const OEKO = source(
  "OEKO-TEX, STANDARD 100",
  "https://www.oeko-tex.com/en/our-standards/standard-100-by-oeko-tex",
);

const standalone = (data) => ({ ...data, match: data.match ?? /^$/ });

export const EXTENSION = Object.freeze([
  standalone({
    id: "fibre-quality-testing",
    title: "Fibre identification, quality and blend testing",
    category: "textile testing",
    inputs: "Fibre, bale or blend sample, lot record and agreed test method",
    outputs:
      "Verified fibre identity, length, fineness, strength and blend report",
    lesson:
      "Incoming fibre quality sets the process window for every downstream operation. Sampling must represent the lot, conditioning must be controlled, and each result must retain its method, instrument, operator and sample identity.",
    steps: [
      "Draw a representative sample without mixing lots or contaminating the specimen",
      "Condition the specimen at the agreed temperature and relative humidity",
      "Identify fibre type and measure length, fineness, moisture, trash and strength",
      "Compare the result with the purchase specification and release, hold or reject the lot",
    ],
    checks: [
      "sampling plan",
      "conditioning",
      "fibre identity and blend",
      "test method and calibration",
      "lot disposition",
    ],
    references: [
      OEKO,
      source(
        "ASTM International, textiles standards",
        "https://www.astm.org/industries/textiles.html",
      ),
    ],
  }),
  standalone({
    id: "yarn-and-fabric-testing",
    title: "Yarn and fabric laboratory testing",
    category: "textile testing",
    inputs:
      "Conditioned yarn or fabric specimens, specification and calibrated instruments",
    outputs:
      "Traceable test report for evenness, strength, construction, weight and fastness",
    lesson:
      "A textile laboratory turns a production sample into evidence. The method, conditioning, specimen direction, gauge length and number of observations matter as much as the instrument reading.",
    steps: [
      "Receive and identify specimens, then condition them under the chosen standard atmosphere",
      "Test yarn count, evenness, imperfections, twist and tensile properties as applicable",
      "Test fabric construction, width, mass, thickness, tensile, tear and seam performance",
      "Review outliers, calculate the report and link the result to the lot and release decision",
    ],
    checks: [
      "specimen identity",
      "standard atmosphere",
      "calibration",
      "repeatability",
      "report traceability",
    ],
    references: [
      source(
        "ASTM International, textiles standards",
        "https://www.astm.org/industries/textiles.html",
      ),
      source("ISO, standards catalogue", "https://www.iso.org/standards.html"),
    ],
  }),
  standalone({
    id: "colour-management-lab-dip",
    title: "Colour management, lab dips and shade approval",
    category: "colour management",
    inputs:
      "Colour standard, substrate, dye recipe, spectrophotometer and light cabinet",
    outputs: "Approved lab dip, recipe revision and shade-control record",
    lesson:
      "Colour approval connects a buyer standard to a reproducible production recipe. Visual assessment, instrumental difference and metamerism checks must agree under specified illuminants before bulk dyeing is released.",
    steps: [
      "Identify the standard, substrate, illuminants and viewing geometry",
      "Prepare a lab dip with recorded chemicals, liquor ratio, temperature and time",
      "Measure colour difference and inspect the specimen in the approved light cabinet",
      "Approve, revise or reject the dip and transfer the controlled recipe to bulk production",
    ],
    checks: [
      "standard identity",
      "illuminant and observer",
      "instrument calibration",
      "colour difference",
      "recipe revision",
    ],
    references: [
      source("CIE, colour measurement", "https://cie.co.at/"),
      source("AATCC, textile colour and evaluation", "https://www.aatcc.org/"),
    ],
  }),
  standalone({
    id: "textile-quality-management",
    title: "Textile quality management and corrective action",
    category: "quality management",
    inputs:
      "Specification, inspection data, process records and customer complaint",
    outputs:
      "Controlled inspection plan, nonconformance record and verified corrective action",
    lesson:
      "Quality management prevents a repeated defect from becoming a shipment problem. The system links specification, process control, inspection, root cause, corrective action and effectiveness review.",
    steps: [
      "Translate the product specification into measurable checkpoints and sampling levels",
      "Record defects by operation, severity, lot and cause instead of only counting rejects",
      "Contain the affected material, analyse root cause and assign a corrective action owner",
      "Verify effectiveness with new data and retain the approved record under revision control",
    ],
    checks: [
      "inspection plan",
      "defect classification",
      "containment",
      "root cause",
      "effectiveness review",
    ],
    references: [
      ISO9001,
      source(
        "ISO 2859-1 sampling procedures",
        "https://www.iso.org/standard/1141.html",
      ),
    ],
  }),
  standalone({
    id: "production-planning-control",
    title: "Production planning, scheduling and material control",
    category: "production planning",
    inputs:
      "Customer order, route, capacity, inventory, lead time and due date",
    outputs:
      "Released plan, material call-off, capacity load and daily control board",
    lesson:
      "Production planning turns demand into a feasible sequence. It protects the factory from starting work without material, overloading a bottleneck or losing traceability between order, lot and dispatch.",
    steps: [
      "Validate order specification, due date, route, quantities and material availability",
      "Load operations against available machines, labour, changeovers and maintenance windows",
      "Release a material call-off and sequence work to protect the bottleneck and due date",
      "Review actual output, WIP, delays and shortages each shift and re-plan with a recorded reason",
    ],
    checks: [
      "order revision",
      "capacity load",
      "material readiness",
      "bottleneck",
      "plan-versus-actual",
    ],
    references: [
      source(
        "APICS, production and inventory management",
        "https://www.ascm.org/learning-development/apics-certifications-2/",
      ),
      source(
        "Fair Wear, productivity primer",
        "https://api.fairwear.org/wp-content/uploads/2018/11/FWF-productivityprimer-vDEF-digital.pdf",
      ),
    ],
  }),
  standalone({
    id: "textile-maintenance-tpm",
    title: "Textile machinery maintenance and autonomous care",
    category: "maintenance",
    inputs:
      "Machine manual, service interval, condition data, tools and spare parts",
    outputs:
      "Safe machine, completed maintenance record and verified return to production",
    lesson:
      "Maintenance protects quality, safety and delivery together. Operators perform defined cleaning and inspection, while trained maintenance staff isolate energy, diagnose faults and verify the machine before release.",
    steps: [
      "Identify critical parts, lubrication points, guarding and the manufacturer's service interval",
      "Perform operator cleaning and inspection without defeating a guard or interlock",
      "Lock out energy before planned maintenance, replace the approved part and record the work",
      "Test the machine at safe speed, confirm quality output and close the work order",
    ],
    checks: [
      "criticality",
      "guard and interlock",
      "lockout",
      "lubrication",
      "post-maintenance verification",
    ],
    references: [
      ILO,
      source(
        "ISO 55001, asset management",
        "https://www.iso.org/iso-55001-asset-management.html",
      ),
    ],
  }),
  standalone({
    id: "textile-worker-safety",
    title: "Textile worker safety, guarding and ergonomics",
    category: "occupational safety",
    inputs:
      "Task risk assessment, machine guards, PPE, training and incident record",
    outputs:
      "Controlled work area, trained operator and reviewed safety action",
    lesson:
      "Textile safety is designed into the route and the workstation. Machine guarding, chemical controls, noise, dust, heat, manual handling and emergency access must be considered before production begins.",
    steps: [
      "Map hazards at the task, machine, material and movement interface",
      "Control the hazard at source with guarding, extraction, interlocks and layout before relying on PPE",
      "Train the operator on normal work, jam clearing, emergency stop and reporting",
      "Inspect the control, record near misses and close corrective actions with a responsible person",
    ],
    checks: [
      "risk assessment",
      "guarding and interlock",
      "dust and noise",
      "ergonomic reach",
      "emergency access",
    ],
    references: [
      ILO,
      source("OSHA, textile industry safety", "https://www.osha.gov/textiles"),
    ],
  }),
  standalone({
    id: "textile-chemical-management",
    match:
      /chemistry|chemical|reagent|titration|fume hood|pH meter|safety shower|spill containment|chemical-resistant apron|glassware|burette/i,
    title: "Textile chemical management and safer recipes",
    category: "chemical management",
    inputs:
      "Chemical inventory, safety data sheet, approved recipe and exposure control",
    outputs:
      "Traceable chemical use, safe handling record and restricted-substance review",
    lesson:
      "Chemical management begins before a drum reaches the floor. Purchasing, storage, labelling, dosing, exposure controls, wastewater compatibility and restricted-substance review must follow the chemical through its life.",
    steps: [
      "Approve the chemical against the recipe, safety data sheet and restricted-substance list",
      "Receive, label and segregate the container with secondary containment and an inventory record",
      "Dose through a controlled method with ventilation, PPE and a spill response available",
      "Reconcile consumption, manage residues and verify the product and effluent against release limits",
    ],
    checks: [
      "SDS and approval",
      "label and segregation",
      "dose and exposure",
      "restricted substances",
      "residue and effluent",
    ],
    references: [
      OEKO,
      source("ZDHC, chemical management system", "https://www.zdhc.org/"),
    ],
  }),
  standalone({
    id: "textile-wastewater-treatment",
    title: "Textile wastewater treatment and compliance monitoring",
    category: "environmental management",
    inputs:
      "Process effluent, flow record, treatment chemicals, permit and laboratory method",
    outputs:
      "Treated discharge, sludge record and verified environmental result",
    lesson:
      "Wet processing must account for the water it takes and returns. Equalisation, pH control, biological or physico-chemical treatment and monitoring are selected from the actual load and discharge requirement.",
    steps: [
      "Measure flow, pH, colour, COD, BOD, solids and relevant chemicals at the process and outlet",
      "Equalise the load and dose neutralisation or coagulation under a controlled recipe",
      "Run the biological or polishing stages and manage sludge as a traceable waste stream",
      "Sample the final discharge, compare with the permit and record a response when a limit is exceeded",
    ],
    checks: [
      "flow and sampling",
      "pH and load",
      "treatment dose",
      "sludge handling",
      "permit comparison",
    ],
    references: [
      ISO14001,
      source(
        "IFC, Environmental, Health and Safety Guidelines for textile manufacturing",
        "https://www.ifc.org/content/dam/ifc/doc/2000/2007-textiles-manufacturing-ehs-guidelines-en.pdf#page=1",
      ),
    ],
  }),
]);
