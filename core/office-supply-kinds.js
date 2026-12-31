import { BUYING_RECORDS } from "./buying-records.js";
import { DOCUMENT_SIZE, defineWorkRecord } from "./work-record-kinds.js";

export const OFFICE_SUPPLY_FORMS = [
  "cctv",
  "fixed-dome-cctv",
  "order-file-folder-box",
  "tech-pack-binder",
  "extinguisher",
  "water-dispenser",
  "first-aid",
  "ablution-tap",
  "hanger-bundle",
  "cable-tray",
  "computer-tower",
];

const AXIS_M3067_P = {
  model:
    "AXIS M3067-P fixed dome network camera, 101 mm diameter and 49 mm height, Sweden",
  citation:
    "https://www.axis.com/dam/public/dc/16/23/datasheet-axis-m3067-p-network-camera-en-US-443287.pdf#page=3",
};

const RFL_COAT_HANGER = {
  model:
    "RFL 42 cm polypropylene coat hanger, Bangladesh. Individual frame 415 × 220 × 10 mm.",
  citation:
    "https://www.rokomari.com/product/318198/rfl-coat-hanger-42cm-6-pcs-set-sm-881110",
};

const ITEMS = [
  [
    "cctv-camera",
    "CCTV camera",
    "fixed-dome-cctv",
    [0.101, 0.049, 0.101],
    "Security reviews the entry view when an incident is reported. The recording check goes into the retention log.",
    { mount: "ceiling", category: "machine", basis: AXIS_M3067_P },
  ],
  [
    "dry-powder-extinguisher",
    "Fire extinguisher, dry powder",
    "extinguisher",
    [0.15, 0.52, 0.1875],
    "Security checks access and the service label during rounds. Trained staff follow the site's emergency procedure.",
    {
      mount: "wall",
      style: "wall-bracket",
      basis: {
        model:
          "NAFFCO NP6, UAE. 150 mm body and 520 mm height. Mount depth is design.",
        citation:
          "https://naffco.com/media/lof/assets/fire-fighting/fire-extinguishers/portable-extinguisher/dcp/portable-dcp-kitemark-approved-%28abc-dry-powder%29/NP6.pdf#page=1",
      },
    },
  ],
  [
    "visitor-pass-stock",
    "Visitor pass",
    "stock-box",
    [0.18, 0.07, 0.21],
    "Security keeps blank badges ready for confirmed visits. Returned passes are checked back into the pass stock.",
    { style: "badge-stock" },
  ],
  [
    "safety-induction-board",
    "Safety induction board",
    "wall-board",
    DOCUMENT_SIZE["wall-board"],
    "Reception points out the route, muster point and PPE before the visit. Induction sign-off records coverage.",
    { mount: "wall" },
  ],
  [
    "drinking-water-dispenser",
    "Drinking water dispenser",
    "water-dispenser",
    [0.32, 1.05, 0.36],
    "Visitors fill a cup while waiting for reception. The attendant checks water and replenishes cups for the next group.",
    { mount: "floor" },
  ],
  [
    "sample-hanger",
    "Sample hanger",
    "hanger-bundle",
    [0.43, 0.13, 0.24],
    "Showroom staff take hangers from the stack to put approved samples on the rail. Spares return to the storage bay.",
    { basis: RFL_COAT_HANGER },
  ],
  [
    "visitor-badge-holder",
    "Visitor badge holder",
    "stock-box",
    [0.2, 0.075, 0.22],
    "Reception fits issued passes into the badge sleeves. Returned sleeves go back into the tray after the visit.",
    { style: "badge-stock" },
  ],
  [
    "time-action-board",
    "Time-and-action board",
    "wall-board",
    DOCUMENT_SIZE["wall-board"],
    "Merchandisers review approvals, material arrival and delivery milestones. Late steps go to their owners for follow-up.",
    { mount: "wall" },
  ],
  [
    "production-calendar-chart",
    "Production calendar wall chart",
    "wall-board",
    DOCUMENT_SIZE["wall-board"],
    "The liaison team maps planned and actual production weeks. Changes are carried into the shipment plan.",
    { mount: "wall" },
  ],
  [
    "order-file-folder",
    "Order file folder",
    "order-file-folder-box",
    [0.3, 0.24, 0.38],
    "Merchandising retrieves folders by order reference. Each file keeps the brief, approvals and planned handoff together.",
  ],
  [
    "price-list-binder",
    "Price list binder",
    "binder",
    DOCUMENT_SIZE.binder,
    "Costing uses current material and trim quotations to check the worksheet. Superseded editions go back to sourcing.",
  ],
  [
    "fabric-swatch-book",
    "Fabric swatch book",
    "stock-box",
    [0.29, 0.16, 0.31],
    "The sourcing officer compares handle, shade and construction against the brief. Selected swatches go to approval.",
    { style: "swatches" },
  ],
  [
    "trim-card-stock",
    "Trim card, buttons and zips",
    "stock-box",
    [0.28, 0.14, 0.3],
    "Sourcing compares buttons and zips on the trim cards. The accepted reference goes into the order and sample folders.",
    { style: "trims" },
  ],
  [
    "supplier-sample-bag",
    "Supplier sample bag",
    "stock-box",
    [0.3, 0.13, 0.33],
    "Sourcing tags supplier samples by lot and keeps them bagged for review. A chosen sample goes to the merchandiser.",
    { style: "sample-bags" },
  ],
  [
    "aql-sampling-chart",
    "AQL sampling chart",
    "wall-board",
    DOCUMENT_SIZE["wall-board"],
    "QA uses the applicable plan to determine sampling and decision rules before inspecting. The report records the plan used.",
    { mount: "wall" },
  ],
  [
    "defect-code-card",
    "Defect code card",
    "stock-box",
    [0.2, 0.06, 0.16],
    "Inspectors look up the defect category when recording a fault. The coded observations feed the defect analysis.",
    { style: "badge-stock" },
  ],
  [
    "compliance-notice-board",
    "Factory compliance notice board",
    "wall-board",
    DOCUMENT_SIZE["wall-board"],
    "Compliance posts visits and open follow-up actions. Auditors check ownership and due dates before the next review.",
    { mount: "wall" },
  ],
  [
    "shipping-set-folder",
    "Shipping set folder",
    "stock-box",
    [0.3, 0.24, 0.38],
    "Documentation pulls a folder when compiling an invoice, packing list and transport copies. It stays with the shipment file.",
  ],
  [
    "cheque-register",
    "Cheque register",
    "bound-book",
    DOCUMENT_SIZE["bound-book"],
    "Accounts checks issue and clearance references before reconciling payments. Open items go to the period-end review.",
  ],
  [
    "network-cable-tray",
    "Network cable tray",
    "cable-tray",
    [1.2, 0.16, 0.23],
    "IT traces labelled network runs above the equipment. Changes are recorded against the connected outlet and asset.",
    { mount: "ceiling" },
  ],
  [
    "spare-pc",
    "Spare PC",
    "computer-tower",
    [0.18, 0.37, 0.4],
    "IT keeps ready spare tower units for a desk fault. The technician records which asset was issued and collects the old unit.",
  ],
  [
    "first-aid-box",
    "First-aid box",
    "first-aid",
    [0.356, 0.193, 0.178],
    "The first aider opens the marked box when needed and checks stock afterwards. Replenishment goes on the check record.",
    { mount: "wall" },
  ],
  [
    "ablution-tap",
    "Ablution tap",
    "ablution-tap",
    [0.68, 0.98, 0.78],
    "Visitors wash at these taps before entering the mat area. The cleaner checks the basin and drain afterwards.",
    { mount: "floor" },
  ],
];

export function defineOfficeSupplyKinds(define) {
  for (const [id, name, form, size, use, extra] of ITEMS)
    define(id, { name, form, size, use, registeredAs: [name], ...extra });
  for (const [id, form, name, use] of BUYING_RECORDS)
    defineWorkRecord(define, id, name, form, use);
}
