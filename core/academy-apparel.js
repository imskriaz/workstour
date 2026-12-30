// Academic apparel lessons. Register names are the operational source of truth.
// Each match is an exact registered section or machine so a lesson can be
// opened from the installed route without making the catalogue define a floor.

const exact = (name) =>
  new RegExp(`^(?:${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})$`);

const BANGLADESH_PGD = {
  title: "BGMEA PGD in Apparel Merchandising syllabus",
  url: "https://www.bgmea.com.bd/uploads/circulars/attachments/circular_attachment_PGD_Circuler_4th_Batch_2024_Final_20240928_0002__1727518231.pdf#page=6",
};
const BTEB_GARMENTS = {
  title:
    "Bangladesh Technical Education Board, Craft and Garments Finishing syllabus",
  url: "https://bteb.gov.bd/sites/default/files/files/bteb.portal.gov.bd/notices/6ec6ea11_5216_4d60_b936_022c7851d2a3/HSC-VOC.pdf#page=32",
};
const BUTEX_APPAREL = {
  title: "Bangladesh University of Textiles, apparel engineering curriculum",
  url: "https://www.butex.edu.bd/department-of-apparel-engineering/",
};
const FAIR_WEAR = {
  title: "Fair Wear Foundation, Productivity Primer",
  url: "https://api.fairwear.org/wp-content/uploads/2018/11/FWF-productivityprimer-vDEF-digital.pdf#page=6",
};
const IGC_LINE = {
  title:
    "International Growth Centre, garment production and line efficiency in Bangladesh",
  url: "https://www.theigc.org/sites/default/files/2016/04/Macchiavello-et-al-2016-Working-paper-1.pdf#page=4",
};
const GSM_SOURCE = {
  title: "PSSCIVE, Fabric GSM and textile testing",
  url: "https://psscive.ac.in/storage/uploads/textbooks/pdf/english/store-keeper-english-class-12.pdf#page=38",
};
const SHRINK_SOURCE = {
  title: "IS 1299, dimensional change on washing",
  url: "https://law.resource.org/pub/in/bis/S12/is.1299.1984.pdf#page=11",
};

export const APPAREL = Object.freeze([
  {
    id: "apparel-design-merchandising",
    title: "Garment design, tech pack and merchandising release",
    category: "design and merchandising",
    inputs:
      "Design brief, buyer measurements, fabric and trim options, order quantity and delivery date",
    outputs:
      "Approved tech pack, bill of materials, colourway, size range and time-and-action plan",
    lesson:
      "Apparel development turns a design intent into a measurable product. The tech pack fixes construction, points of measure, tolerances, labels and care instructions. Merchandising confirms material availability, costing, approvals and delivery dependencies before the sample route is released.",
    steps: [
      "Translate the brief into a sketch, construction details, size chart and points of measure",
      "Build the bill of materials and source fabric, labels, buttons, zips, thread and packaging",
      "Issue proto, fit and size-set samples, record comments and revise the technical file",
      "Release only the approved colourway, graded size set, order quantity and operation sequence",
    ],
    checks: [
      "buyer specification and revision",
      "bill of materials and trim approval",
      "size chart, tolerance and fit comments",
      "time-and-action dates and order traceability",
    ],
    references: [BANGLADESH_PGD, BUTEX_APPAREL],
    register: { section: "Pattern room", machine: "CAD pattern workstation" },
    match: exact("CAD pattern workstation"),
  },
  {
    id: "pattern-cad-marker",
    title: "Pattern engineering, grading and marker efficiency",
    category: "pattern and marker making",
    inputs:
      "Approved base pattern, size chart, fabric width, grain rules and order ratio",
    outputs: "Graded pattern set, checked marker and plotted cutting file",
    lesson:
      "Pattern engineering converts body measurements into pieces that assemble with the specified ease and balance. Grading preserves the size rule. Marker making nests pieces within the usable fabric width while respecting grain, nap, checks and stripe matching, then sends a revision-controlled file to spreading and cutting.",
    steps: [
      "Check the base pattern against the measurement chart and seam construction",
      "Grade each size and verify key points on a measurement table",
      "Set marker width, piece ratio, grain, nap and matching constraints",
      "Plot or export the marker and record length, area, utilization and revision",
    ],
    checks: [
      "pattern measurements and notches",
      "grade rule and size ratio",
      "grain, nap and stripe or check matching",
      "marker revision and utilization",
    ],
    formulas: [
      {
        name: "Marker efficiency",
        expression: "pattern-piece area / marker area × 100",
        units: "%",
        example: "19.2 m² / (12 m × 1.6 m) × 100 = 100%",
      },
    ],
    references: [
      BANGLADESH_PGD,
      BTEB_GARMENTS,
      {
        title: "Samarth, CAD operator training: marker efficiency",
        url: "https://textilescommittee.gov.in/uploads/samarth_courses/20261218_171424_tc-gmt-05-content-v3-cad-operator.pdf#page=41",
      },
    ],
    register: { section: "Pattern room", machine: "Pattern plotter, CAD" },
    match: exact("Pattern plotter, CAD"),
  },
  {
    id: "fabric-inspection-spreading",
    title: "Fabric inspection, relaxation and spreading",
    category: "fabric preparation",
    inputs:
      "Identified fabric rolls, approved shade and GSM, marker width and spreading plan",
    outputs: "Relaxed, aligned lay with roll, shade, ply and marker records",
    lesson:
      "Cutting quality begins with the fabric lot. Inspection finds width, shade, construction and visible faults. Relaxation allows knitted or elastane-containing fabric to reach a stable state. Spreading lays plies without tension, skew or face-direction errors so every size receives the intended material.",
    steps: [
      "Receive rolls into quarantine and inspect width, shade, GSM and faults",
      "Relax the lot for the approved time and record roll and batch identity",
      "Set the spreader or table for width, ply count, face direction and marker length",
      "Check the lay edges, ply count, tickets and end loss before cutting",
    ],
    checks: [
      "roll identity and shade grouping",
      "usable width and GSM",
      "relaxation time and residual tension",
      "lay alignment, ply count and ticketing",
    ],
    formulas: [
      {
        name: "Fabric GSM",
        expression: "specimen mass (g) / specimen area (m²)",
        units: "g/m²",
        example: "0.18 g / 0.0001 m² = 1,800 g/m²",
      },
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS, GSM_SOURCE],
    register: { section: "Spreading", machine: "Automatic fabric spreader" },
    match: exact("Automatic fabric spreader"),
  },
  {
    id: "cutting-bundling",
    title: "Cutting, numbering and bundle control",
    category: "cutting",
    inputs:
      "Approved marker, inspected lay, cutting file, knife condition and bundle ticket plan",
    outputs:
      "Accurate garment panels grouped by size, shade, ply and operation",
    lesson:
      "Cutting transfers the marker into panels while preserving notches, drill marks, grain and ply identity. A CNC cutter gives repeatable geometry, while band and straight knives support samples and special work. Numbering and bundling prevent shade mixing and keep panels in sewing sequence.",
    steps: [
      "Verify marker revision, lay ticket, knife or CNC recipe and safety interlocks",
      "Cut the lay with the correct blade, speed, vacuum and directional constraints",
      "Inspect edges, notches, drill marks and panel count against the marker",
      "Number, bundle and issue panels with tickets that preserve size, shade and lot",
    ],
    checks: [
      "marker and lay revision",
      "panel dimensions, notches and drill marks",
      "blade condition and cut edge",
      "bundle identity, count and shade",
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS],
    register: {
      section: "Cutting",
      machine: "Automatic CNC cutter (Lectra Vector iX type)",
    },
    match: exact("Automatic CNC cutter (Lectra Vector iX type)"),
  },
  {
    id: "sewing-line-engineering",
    title: "Sewing operations, seam engineering and line balance",
    category: "sewing",
    inputs:
      "Cut bundles, operation bulletin, approved seam samples, machines, folders and thread",
    outputs:
      "Assembled garment with controlled seam strength, appearance and production record",
    lesson:
      "Sewing joins panels in an operation sequence that controls seam type, stitch density, feeding and pressing. Work study assigns standard minutes and balances stations so work-in-process does not accumulate at a bottleneck. Operators verify first pieces before the line continues.",
    steps: [
      "Prepare machines, needles, thread, folders, guides and seam specification",
      "Run first-piece approval for stitch type, SPI, seam allowance and appearance",
      "Balance operations using observed time and standard minutes, then monitor WIP",
      "Audit inline defects, correct root causes and release an end-line garment to finishing",
    ],
    checks: [
      "needle, thread, SPI and seam allowance",
      "first-piece approval and operation sequence",
      "WIP, bottleneck and line efficiency",
      "seam strength, skipped stitches and rework",
    ],
    formulas: [
      {
        name: "Line efficiency",
        expression: "output × garment SAM / (operators × minutes worked) × 100",
        units: "%",
        example: "480 pieces × 8 min / (30 operators × 480 min) × 100 = 26.7%",
      },
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS, FAIR_WEAR, IGC_LINE],
    register: {
      section: "Shirt sewing lines (two lines, 27 machines each)",
      machine: "Single-needle lockstitch machine",
    },
    match: exact("Single-needle lockstitch machine"),
  },
  {
    id: "specialty-knit-lingerie",
    title: "Specialty apparel: stretch, lingerie and knitted seams",
    category: "specialty sewing",
    inputs:
      "Stretch panels, elastics, foam or lace, seam specification and approved fit sample",
    outputs:
      "Stretch garment with recoverable seams, secure components and documented fit",
    lesson:
      "Stretch and intimate apparel need seam constructions that extend with the body without cutting or opening. Flatlock, zigzag, elastic attach, bonding and underwire operations are selected by material and load. Fit and stretch tests check comfort, recovery and component security before packing.",
    steps: [
      "Identify stretch direction, recovery, cup or foam components and trim specification",
      "Set differential feed, stitch type, thread and elastic tension on the approved sample",
      "Join panels, attach elastic or wire casing and inspect the seam while stretched",
      "Measure fit and recovery, then perform metal, component and final appearance checks",
    ],
    checks: [
      "stretch and recovery",
      "seam extension and skipped stitches",
      "elastic, hook-and-eye or underwire security",
      "fit, comfort and metal detection",
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS],
    register: {
      section: "Lingerie sewing lines (three lines)",
      machine: "Flatlock machine",
    },
    match: exact("Flatlock machine"),
  },
  {
    id: "embroidery-printing",
    title: "Embroidery, screen print and transfer embellishment",
    category: "embellishment",
    inputs:
      "Approved artwork, panels or garments, thread or ink recipe, screen and placement map",
    outputs:
      "Decorated panels with registered artwork, cured colour and fastness record",
    lesson:
      "Embellishment adds a controlled graphic or surface effect after panel preparation. Digitising controls stitch density and pull compensation. Screen printing controls stencil, squeegee and flash or tunnel drying. Transfer and sublimation require pressure, temperature and dwell matched to the substrate.",
    steps: [
      "Approve artwork, placement, colour standard, substrate and revision",
      "Digitise or prepare screens, then verify thread, ink viscosity and registration",
      "Run a strike-off, cure or heat press it and compare colour, hand and placement",
      "Test rubbing and wash fastness, inspect for needle or print defects and release panels",
    ],
    checks: [
      "artwork revision and placement",
      "thread tension or ink viscosity",
      "registration, cure and surface damage",
      "wash, rubbing and crocking fastness",
    ],
    references: [
      BANGLADESH_PGD,
      {
        title: "IIT Delhi NPTEL, Advanced Textile Printing Technology",
        url: "https://onlinecourses.nptel.ac.in/e-learning/preview/noc22_te04",
      },
    ],
    register: {
      section: "Screen printing",
      machine: "Carousel screen printing press, with flash and dryer",
    },
    match: exact("Carousel screen printing press, with flash and dryer"),
  },
  {
    id: "garment-washing",
    title: "Garment washing, shade control and effluent records",
    category: "washing and wet finishing",
    inputs:
      "Sewn garment, wash recipe, approved shade, chemicals, stones or enzymes and care label",
    outputs:
      "Cleaned or aged garment with target shade, dimensional result and batch record",
    lesson:
      "Garment washing changes handle, shade and appearance after sewing. The recipe controls liquor ratio, temperature, time, pH, mechanical action and chemical dose. Extraction and drying must be matched to fibre and trims, while shade sorting and effluent treatment close the process record.",
    steps: [
      "Check garment lot, trim compatibility, care requirement and approved wash recipe",
      "Dose chemicals by the recorded recipe and run the washer at controlled temperature and time",
      "Extract and dry without damaging shape, print or elastane",
      "Sort shade, measure dimensions and retain chemical, water and effluent records",
    ],
    checks: [
      "recipe, pH, temperature and time",
      "shade, handle and dimensional change",
      "trim, print and seam condition",
      "effluent pH, flow and batch traceability",
    ],
    formulas: [
      {
        name: "Dimensional shrinkage",
        expression:
          "(before measurement − after measurement) / before measurement × 100",
        units: "%",
        example: "(100 cm − 97 cm) / 100 cm × 100 = 3%",
      },
    ],
    references: [
      BANGLADESH_PGD,
      {
        title: "Bangladesh University of Textiles, wet process laboratory",
        url: "https://textile.wub.edu.bd/main/wet_process_lab",
      },
      SHRINK_SOURCE,
    ],
    register: {
      section: "Washing plant",
      machine: "Industrial washer, 1.2 m drum",
    },
    match: exact("Industrial washer, 1.2 m drum"),
  },
  {
    id: "trims-and-accessories",
    title: "Trims, closures and component quality",
    category: "trims and accessories",
    inputs:
      "Approved trim card, buttons, zips, labels, elastics, thread and order specification",
    outputs:
      "Issued, traceable trims and garments with secure closures and correct labelling",
    lesson:
      "Trims are functional materials, not decoration alone. Receiving checks identity, colour, dimensions and performance against the approved trim card. Sewing and pressing operations must preserve closure strength and label position, while pull, wash and metal checks protect the finished wearer and buyer specification.",
    steps: [
      "Quarantine incoming trims and compare lot, colour, size, finish and quantity with the trim card",
      "Approve a component sample for button, zip, elastic, label and thread attachment",
      "Issue trims to bundles with a count and lot record, then inspect attachment during sewing",
      "Test closure security, label correctness, wash compatibility and metal-control status",
    ],
    checks: [
      "trim identity and approval",
      "count, shade and dimensional match",
      "attachment and pull security",
      "label, wash and metal-detection result",
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS],
    register: {
      section: "Trims and accessories store",
      machine: "Button sewing machine",
    },
    match: exact("Button sewing machine"),
  },
  {
    id: "finishing-inspection-packing",
    title: "Final finishing, inspection and carton packing",
    category: "finishing and packing",
    inputs:
      "Washed or sewn garments, measurement specification, carton plan, labels and shipping documents",
    outputs:
      "Inspected, folded, poly-bagged and documented cartons ready for despatch",
    lesson:
      "Finishing presents the garment and confirms it meets the order before shipment. Thread trimming, spotting, pressing and form finishing are followed by measurement, final inspection, metal detection and packing. Carton contents, weight, barcode and packing list must agree before loading.",
    steps: [
      "Trim threads, remove spots and press or form the garment to the approved appearance",
      "Measure critical points and inspect workmanship, shade, label and care instruction",
      "Pass garments through metal detection, fold and seal the poly-bag to the packing method",
      "Erect, seal, weigh, barcode and strap cartons, then reconcile the packing list",
    ],
    checks: [
      "appearance and measurement tolerance",
      "needle or metal-control record",
      "fold, poly-bag and carton assortment",
      "carton weight, barcode and shipping documents",
    ],
    references: [BANGLADESH_PGD, BTEB_GARMENTS],
    register: {
      section: "Packing and carton erecting",
      machine: "Carton erector",
    },
    match: exact("Carton erector"),
  },
]);
