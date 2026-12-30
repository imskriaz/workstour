// Supporting textile-industry lessons. These are catalogue lessons first and
// remain independent when a campus register has no exact named installation.
const source = (title, url) => ({ title, url });
const ILO = source(
  "ILO, Safety and health at work",
  "https://www.ilo.org/global/topics/safety-and-health-at-work/lang--en/index.htm",
);
const ISO14001 = source(
  "ISO 14001, Environmental management",
  "https://www.iso.org/iso-14001-environmental-management.html",
);
const BETTER_WORK = source(
  "Better Work, garment-sector compliance",
  "https://betterwork.org/",
);
const BTEB_GARMENTS = source(
  "Bangladesh Technical Education Board, garments curriculum",
  "https://bteb.gov.bd/",
);

const standalone = (data) => ({ ...data, match: /^$/ });

export const EXTENSION_SUPPORT = Object.freeze([
  standalone({
    id: "textile-energy-utilities",
    title: "Textile utilities: steam, compressed air and energy control",
    category: "utilities",
    inputs:
      "Utility map, meter readings, boiler or compressor records and production load",
    outputs:
      "Safe utility supply, intensity baseline and loss-reduction action",
    lesson:
      "Steam, electricity, compressed air, water and chilled systems are production inputs. Metering by area reveals leaks, pressure losses and idle demand that would otherwise be hidden inside a monthly bill.",
    steps: [
      "Map the utility source, distribution, isolation point, meter and major user",
      "Check boiler, compressor, condensate, air leaks, pressure and water treatment safely",
      "Record energy and water against production output to establish an intensity baseline",
      "Prioritise a verified loss reduction and confirm the change with the same meter and load basis",
    ],
    checks: [
      "safe isolation",
      "meter calibration",
      "pressure and temperature",
      "leak survey",
      "energy intensity",
    ],
    references: [
      ISO14001,
      source(
        "U.S. DOE, textile manufacturing energy efficiency",
        "https://www.energy.gov/cmei/energy-efficiency-vs-energy-intensity",
      ),
    ],
  }),
  standalone({
    id: "textile-warehouse-material-flow",
    title: "Textile warehouse, FIFO and material traceability",
    category: "warehouse and logistics",
    inputs:
      "Material receipt, lot label, storage map, order and issue instruction",
    outputs:
      "Identified stock, controlled location and traceable issue to production",
    lesson:
      "A warehouse protects the identity and condition of material between operations. Receiving, quarantine, inspection, location, FIFO or FEFO, picking and return must leave a record that can be followed back to the supplier and forward to the shipment.",
    steps: [
      "Receive against the purchase and delivery record, then quarantine material awaiting inspection",
      "Label the lot, roll, bale, beam or carton and assign a physical location",
      "Issue by the approved FIFO or FEFO rule while preserving shade, count and order identity",
      "Reconcile stock, isolate damaged material and record every return or transfer",
    ],
    checks: [
      "receipt and quarantine",
      "lot and location",
      "FIFO or FEFO",
      "condition",
      "stock reconciliation",
    ],
    references: [
      source(
        "GS1, traceability standards",
        "https://www.gs1.org/standards/traceability",
      ),
      source("BTEB, store-keeping curriculum", "https://bteb.gov.bd/"),
    ],
  }),
  standalone({
    id: "circular-textile-recycling",
    title: "Textile recycling, sorting and circular product design",
    category: "circular textiles",
    inputs:
      "Pre-consumer or post-consumer textile stream, fibre composition and product target",
    outputs:
      "Sorted feedstock, recycled fibre or component and circularity record",
    lesson:
      "Recycling begins with design and sorting. Fibre composition, colour, trims, contamination and route choice determine whether a textile can be mechanically opened, chemically regenerated, reused or safely disposed.",
    steps: [
      "Identify the material, construction, blend, trim and contamination before sorting",
      "Separate reuse, repair, mechanical recycling, chemical recycling and residual streams",
      "Open, shred or dissolve only within the selected process window and capture losses",
      "Test recycled output, record the mass balance and communicate limitations in the product claim",
    ],
    checks: [
      "composition and contamination",
      "route suitability",
      "mass balance",
      "output quality",
      "claim evidence",
    ],
    references: [
      source(
        "Ellen MacArthur Foundation, circular fashion",
        "https://www.ellenmacarthurfoundation.org/topics/fashion/overview",
      ),
      source(
        "Textile Exchange, recycled materials",
        "https://textileexchange.org/standards/",
      ),
    ],
  }),
  standalone({
    id: "apparel-finishing-packing",
    title: "Garment finishing, inspection, folding and packing",
    category: "finishing and packing",
    inputs:
      "Approved garment, finishing instruction, measurement chart, label and packing ratio",
    outputs:
      "Released packed garment with final inspection and carton traceability",
    lesson:
      "Finishing is the final transformation before the customer receives the garment. Pressing, thread trimming, measurement, appearance inspection, label verification and packing must preserve the approved sample and order ratio.",
    steps: [
      "Confirm order, colour, size, care label and finishing instruction before the line starts",
      "Trim, press or steam and shape the garment without gloss, scorch, seam damage or distortion",
      "Perform final measurement, appearance, workmanship, metal and label checks",
      "Fold, pack by ratio, seal the carton and record the shipment identity and quantity",
    ],
    checks: [
      "approved sample",
      "press temperature and moisture",
      "measurement and appearance",
      "label and metal",
      "carton ratio",
    ],
    references: [
      BTEB_GARMENTS,
      source(
        "Better Work, garment-sector compliance",
        "https://betterwork.org/",
      ),
    ],
  }),
  standalone({
    id: "factory-fire-emergency-response",
    title: "Factory fire prevention and emergency response",
    category: "emergency preparedness",
    inputs:
      "Fire risk assessment, alarm, extinguishers, exits, drill plan and emergency contacts",
    outputs:
      "Maintained escape route, trained response and recorded emergency drill",
    lesson:
      "Emergency readiness is a living factory process. Prevention, alarm, unobstructed exits, accounting, trained wardens, fire service access and post-drill correction must work together rather than existing as a poster alone.",
    steps: [
      "Identify ignition, fuel, hot work, electrical and chemical hazards by area",
      "Keep exits, stairs, fire doors, alarm points, extinguishers and assembly routes clear",
      "Train wardens and workers on alarm, evacuation, accounting and safe extinguisher limits",
      "Run a supervised drill, record time and omissions, then close corrective actions",
    ],
    checks: [
      "hazard control",
      "exit and door clearance",
      "alarm and extinguisher inspection",
      "headcount",
      "drill correction",
    ],
    references: [
      ILO,
      source(
        "Bangladesh Fire Service and Civil Defence",
        "https://www.fscdtraining.com/",
      ),
      source(
        "Better Work, building and fire safety",
        "https://betterwork.org/",
      ),
    ],
  }),
  standalone({
    id: "social-compliance-worker-voice",
    title: "Social compliance, worker voice and responsible purchasing",
    category: "social compliance",
    inputs:
      "Worker policy, grievance channel, working-hour record, wage record and buyer code",
    outputs:
      "Auditable worker process, resolved grievance and responsible purchasing action",
    lesson:
      "A responsible factory checks whether its working arrangements protect people as well as output. Worker voice, freedom of association, wages, hours, young-worker protection, harassment prevention and remediation need a trusted process and evidence.",
    steps: [
      "Publish the policy, responsible contact and confidential grievance route in a language workers use",
      "Record hours, wages, leave, age checks, training and incidents without retaliation",
      "Investigate grievances with worker representation and protect the person raising the concern",
      "Review trends with management and purchasing so unrealistic lead times do not create hidden risk",
    ],
    checks: [
      "worker information",
      "confidential channel",
      "hours and wages",
      "non-retaliation",
      "remediation",
    ],
    references: [
      BETTER_WORK,
      ILO,
      source(
        "OECD, due diligence guidance for garment and footwear",
        "https://mneguidelines.oecd.org/garment-footwear-sector.htm",
      ),
    ],
  }),
]);
