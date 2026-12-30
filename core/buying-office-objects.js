import { LINE_FLOOR_FINISH } from "./line-layout.js";
import { at, on } from "./object-placements.js";
const SECURITY = "office-gate-and-security";
const GATE = "gate-reception";
const SHOW = "reception-and-showroom";
const COUNTRY = "country-management";
const MERCH = "merchandising";
const COST = "costing-and-sourcing";
const MATERIALS = "fabric-and-trims-sourcing";
const QA = "quality-assurance";
const AUDIT = "compliance-and-audit";
const SHIPPING = "logistics-and-documentation";
const FINANCE = "finance";
const HR = "administration-and-human-resources";
const IT = "information-technology";
const WELFARE = "buying-office-cleaning-and-welfare";
const ART = "artwork-and-print-approval";
const MEET = "meeting-rooms";
const PRAYER = "prayer-room";
const FINISH = LINE_FLOOR_FINISH.top;

const surfaces = (section, name, positions, size = [1.8, 0.88, 0.76]) => ({
  section,
  name,
  positions,
  size,
});
export const BUYING_SURFACES = [
  surfaces(SECURITY, "Security records desk", [[-1, -8.5, 10.1]]),
  surfaces(SHOW, "Hanger sorting bench", [[-2, 6.95, 2.29]], [0.74, 0.85, 0.9]),
  surfaces(MERCH, "Order filing table", [
    [-3, -18, -3.2],
    [-4, -14.5, -3.2],
  ]),
  surfaces(MATERIALS, "Swatch sorting bench", [
    [-5, -16, -6.8],
    [-6, -12.6, -6.8],
    [-7, -9.2, -6.8],
    [-8, -5.8, -6.8],
  ]),
  surfaces(COST, "Factory comparison desk", [[-18, 8.3, -5.05]]),
  surfaces(AUDIT, "Audit review desk", [
    [-9, -8.7, -11.7],
    [-10, -5.9, -11.7],
  ]),
  surfaces(FINANCE, "Accounts review desk", [[-11, -8.6, -17.05]]),
  surfaces(HR, "Personnel records desk", [
    [-12, -9.8, -18.7],
    [-13, -6.8, -18.7],
  ]),
  surfaces(IT, "IT workbench", [
    [-14, -10.4, -20.2],
    [-15, -7.45, -20.2],
  ]),
  surfaces(
    WELFARE,
    "Welfare records stand",
    [[-16, -6.75, -23.15]],
    [1.2, 0.88, 0.7],
  ),
  surfaces(
    PRAYER,
    "Prayer room record stand",
    [[-17, 2.85, -26.2]],
    [0.66, 0.9, 0.68],
  ),
];

const SECURITY_WALL = 12.23,
  GATE_WALL = 9.38,
  MERCH_WALL = -3.65;
const QA_WALL = -9.8,
  AUDIT_WALL = -12.5,
  WELFARE_WALL = -24.0;
export const BUYING_BACKINGS = [
  [-10.45, SECURITY_WALL, 6.5],
  [-13.35, GATE_WALL, 1.36],
  [8.45, MERCH_WALL, 2.35],
  [12.3, MERCH_WALL, 2.35],
  [16.15, MERCH_WALL, 2.35],
  [8.65, QA_WALL, 1.1],
  [12.65, QA_WALL, 1.1],
  [-8.7, AUDIT_WALL, 1.1],
  [-6.75, WELFARE_WALL, 1.0],
].map(([x, z, width]) => ({ x, z, width, depth: 0.1, height: 2.3 }));

const onWall = (section, z, entries) =>
  at(
    section,
    entries.map(([n, kind, x, y, wallSide, extra]) => [
      n,
      kind,
      x,
      y,
      z,
      { wallSide, ...extra },
    ]),
  );
const lot = (units) => ({ units });
// Station numbers are local and explicit, following the existing line and post.
export const BUYING_OBJECTS = [
  ...at(SECURITY, [
    [218, "cctv-camera", -18, 0, 10.9, lot(1)],
    [219, "cctv-camera", -10, 0, 11.65, lot(1)],
    [220, "cctv-camera", -4.5, 0, 10.7, lot(1)],
    [221, "cctv-camera", 5, 0, 9.0, lot(1)],
  ]),
  ...onWall(SECURITY, SECURITY_WALL, [
    [222, "dry-powder-extinguisher", -12.75, 1.12, -1, lot(1)],
    [223, "dry-powder-extinguisher", -8.0, 1.12, -1, lot(1)],
  ]),
  ...on(SECURITY, "Security desk", 0, [
    [
      224,
      "visitor-sign-in-book",
      -0.56,
      0.08,
      {
        ...lot(1),
        recordVariant: "security",
      },
    ],
    [226, "visitor-pass-stock", 0.56, 0.1, lot(30)],
    [227, "visitor-register", 0, 0.1],
  ]),
  ...on(SECURITY, "Security records desk", 0, [
    [
      225,
      "visitor-sign-in-book",
      -0.59,
      0.1,
      {
        ...lot(1),
        recordVariant: "security",
      },
    ],
    [228, "courier-log", -0.21, 0.1],
    [229, "access-card-log", 0.21, 0.1],
    [230, "cctv-retention-log", 0.59, 0.1],
  ]),
  ...on(GATE, "Reception counter", 0, [
    [
      231,
      "visitor-sign-in-book",
      -0.63,
      0.13,
      {
        recordVariant: "reception",
        faceOpposite: true,
      },
    ],
    [234, "visitor-register", -0.21, 0.13],
    [235, "visitor-pass-record", 0.2, 0.18],
    [236, "safety-kit-log", 0.62, 0.13],
    [237, "courier-parcel-register", -0.43, -0.23],
    [238, "induction-sign-off", 0.45, -0.23],
  ]),
  ...onWall(GATE, GATE_WALL, [
    [232, "safety-induction-board", -13.35, 1.39, -1],
  ]),
  ...at(GATE, [[233, "drinking-water-dispenser", -9.2, FINISH, 7.4]]),
  ...on(SHOW, "Hanger sorting bench", 0, [
    [239, "sample-hanger", 0, -0.27, lot(20)],
    [240, "sample-hanger", 0, 0, lot(20)],
    [241, "sample-hanger", 0, 0.27, lot(20)],
  ]),
  ...on(SHOW, "Reception desk", 0, [
    [242, "visitor-badge-holder", -0.63, 0.12, lot(20)],
    [243, "visitor-appointment-book", -0.22, 0.1],
    [244, "showroom-sample-list", 0.22, 0.05],
    [245, "range-presentation-record", 0.63, -0.13],
  ]),
  ...on(COUNTRY, "Meeting table", 0, [
    [246, "monthly-management-report", -0.6, -0.13],
    [247, "buyer-account-plan", -0.17, 0.15],
    [248, "meeting-minutes", 0.25, 0.18],
    [249, "correspondence-file", 0.62, -0.15],
  ]),
  ...onWall(MERCH, MERCH_WALL, [
    [250, "time-action-board", 7.9, 1.34, 1, lot(1)],
    [251, "time-action-board", 9, 1.34, 1, lot(1)],
    [252, "time-action-board", 11.75, 1.34, 1, lot(1)],
    [253, "time-action-board", 12.85, 1.34, 1, lot(1)],
    [254, "production-calendar-chart", 15.6, 1.34, 1, lot(1)],
    [255, "production-calendar-chart", 16.7, 1.34, 1, lot(1)],
  ]),
  ...[0, 1].flatMap((index) =>
    on(
      MERCH,
      "Order filing table",
      index,
      [-0.54, 0, 0.54].map((x, i) => [
        256 + index * 3 + i,
        "order-file-folder",
        x,
        0,
        lot(20),
      ]),
    ),
  ),
  ...[
    [262, "tech-pack", 0, 0.72, 0.09],
    [263, "purchase-order-copy", 1, -0.72, 0.14],
    [264, "time-action-calendar", 1, 0.67, -0.12],
    [265, "order-sheet", 2, 0.77, 0.09],
    [266, "approval-log", 3, -0.74, 0.12],
    [267, "shipment-plan", 7, 0.68, 0.11],
    [268, "late-approval-chase", 8, -0.72, 0.12],
    [269, "order-time-action-plan", 9, 0.72, 0.07],
    [
      270,
      "sample-request",
      10,
      0.69,
      0.11,
      { registeredAs: "Sample request form" },
    ],
    [271, "weekly-production-status", 11, -0.68, 0.09],
  ].flatMap(([n, kind, index, x, z, extra]) =>
    on(MERCH, "Merchandising desk computer", index, [[n, kind, x, z, extra]]),
  ),
  ...on(COST, "Costing workstation", 0, [
    [272, "price-list-binder", -0.69, -0.07, lot(1)],
    [276, "cost-sheet", 0.67, 0.08],
  ]),
  ...on(COST, "Costing workstation", 1, [
    [273, "price-list-binder", 0.68, -0.09, lot(1)],
    [277, "factory-quote-comparison", -0.68, 0.1],
  ]),
  ...on(COST, "Costing workstation", 2, [
    [274, "price-list-binder", -0.68, -0.09, lot(1)],
    [280, "labour-minute-standard", 0.66, 0.1],
  ]),
  ...on(COST, "Factory comparison desk", 0, [
    [275, "price-list-binder", 0.63, -0.06, lot(1)],
    [278, "approved-factory-list", -0.6, 0.15],
    [279, "factory-capacity-record", 0, 0.16],
  ]),
  ...[0, 1, 2, 3].flatMap((index) =>
    on(MATERIALS, "Swatch sorting bench", index, [
      [281 + index, "fabric-swatch-book", -0.57, 0.06, lot(10)],
      [285 + index, "trim-card-stock", -0.19, -0.04, lot(50)],
      [289 + index, "supplier-sample-bag", 0.21, -0.08, lot(25)],
      [
        293 + index,
        [
          "fabric-approval-record",
          "trim-approval-record",
          "supplier-swatch-log",
          "fabric-trim-quote",
        ][index],
        0.62,
        0.1,
      ],
    ]),
  ),
  ...onWall(QA, QA_WALL, [
    [297, "aql-sampling-chart", 8.65, 1.32, 1, lot(1)],
    [298, "aql-sampling-chart", 12.65, 1.32, 1, lot(1)],
  ]),
  ...on(QA, "Inspection desk", 0, [
    [299, "defect-code-card", 0.46, 0.12, lot(6)],
    [301, "aql-inspection-report", 0, 0.13],
    [302, "defect-record", -0.48, 0.12],
  ]),
  ...on(QA, "Inspection desk", 1, [
    [300, "defect-code-card", -0.45, 0.1, lot(6)],
    [303, "corrective-action-request", 0, 0.14],
    [304, "lot-decision-record", 0.46, 0.12],
  ]),
  ...on(QA, "Inspection desk", 2, [
    [305, "qa-sampling-plan", -0.48, 0.12],
    [306, "pre-shipment-report", 0, 0.12],
    [307, "defect-analysis", 0.48, 0.12],
  ]),
  ...onWall(AUDIT, AUDIT_WALL, [
    [308, "compliance-notice-board", -8.7, 1.35, 1],
  ]),
  ...on(AUDIT, "Audit review desk", 0, [
    [309, "audit-file", -0.58, 0.08],
    [310, "factory-action-plan", -0.17, 0.12],
    [311, "factory-status-record", 0.24, 0.12],
    [312, "social-audit-checklist", 0.63, 0.1],
  ]),
  ...on(AUDIT, "Audit review desk", 1, [
    [313, "audit-calendar", -0.52, 0.1],
    [314, "corrective-plan-factory", 0, 0.15],
    [315, "certificates-file", 0.54, 0.1],
  ]),
  ...on(
    SHIPPING,
    "Document shelf",
    0,
    [-0.62, -0.21, 0.21, 0.62].map((x, i) => [
      316 + i,
      "shipping-set-folder",
      x,
      0,
      lot(20),
    ]),
  ),
  ...on(SHIPPING, "Document workstation, shipping", 0, [
    [320, "commercial-invoice-copy", -0.72, 0.08],
    [321, "packing-list-copy", 0.71, 0.13],
    [322, "origin-certificate-copy", 0.02, 0.33],
  ]),
  ...on(SHIPPING, "Document workstation, shipping", 1, [
    [323, "shipping-booking", -0.69, 0.12],
    [324, "bill-of-lading-copy", 0.67, -0.3],
  ]),
  ...on(SHIPPING, "Document workstation, shipping", 2, [
    [325, "shipping-set-checklist", 0.69, 0.11],
    [326, "sample-despatch-log", -0.67, 0.1],
  ]),
  ...on(FINANCE, "Accounts review desk", 0, [
    [327, "cheque-register", -0.65, 0.1, lot(1)],
    [328, "cheque-register", 0.62, -0.16, lot(1)],
    [329, "payment-voucher", -0.23, 0.14],
    [330, "receipt-voucher", 0.22, 0.14],
  ]),
  ...on(FINANCE, "Accounting software workstation", 0, [
    [331, "factory-ledger", -0.45, 0.1],
    [332, "bank-reconciliation", 0.46, 0.12],
  ]),
  ...on(FINANCE, "Accounting software workstation", 1, [
    [333, "monthly-accounts", -0.45, 0.12],
    [334, "expense-claim", 0.44, 0.13],
  ]),
  ...on(HR, "Personnel records desk", 0, [
    [335, "staff-register", -0.55, 0.1],
    [336, "leave-record", 0, 0.13],
    [337, "personal-file", 0.55, 0.1],
  ]),
  ...on(HR, "Personnel records desk", 1, [
    [338, "office-supplies-register", -0.55, 0.13],
    [339, "staff-leave-register", 0, 0.1],
    [340, "travel-trip-log", 0.55, 0.06],
  ]),
  ...at(
    IT,
    [-18.6, -16.6, -14.6, -12.6].map((x, i) => [
      341 + i,
      "network-cable-tray",
      x,
      0,
      -19.8,
      lot(1),
    ]),
  ),
  ...on(IT, "IT workbench", 0, [
    [345, "spare-pc", -0.56, -0.13, lot(1)],
    [346, "spare-pc", -0.2, -0.13, lot(1)],
    [347, "access-rights-register", 0.23, 0.12],
    [348, "backup-log", 0.61, 0.12],
  ]),
  ...on(IT, "IT workbench", 1, [
    [349, "help-desk-ticket", -0.45, 0.14],
    [350, "asset-register", 0.46, 0.09],
  ]),
  ...onWall(WELFARE, WELFARE_WALL, [[351, "first-aid-box", -6.75, 1.45, 1]]),
  ...on(WELFARE, "Welfare records stand", 0, [
    [352, "cleaning-schedule", -0.32, 0.02],
    [353, "first-aid-check", 0.32, 0.02],
  ]),
  ...on(ART, "Artwork workstation", 0, [
    [
      354,
      "print-approval-sheet",
      -0.64,
      0.1,
      {
        stock: 200,
        stockLabel: "print approval sheets",
        size: [0.23, 0.044, 0.33],
      },
    ],
    [
      355,
      "artwork-version-file",
      0.68,
      0.06,
      { stock: 1, stockLabel: "artwork version file" },
    ],
  ]),
  ...on(MEET, "Meeting table", 0, [[356, "meeting-record", -0.69, 0.24]]),
  ...at(PRAYER, [
    ...[-27.9, -29.28, -30.66].flatMap((z, row) =>
      Array.from({ length: 10 }, (_, i) => [
        357 + row * 10 + i,
        "prayer-mat",
        4.5 + i,
        FINISH,
        z,
        lot(1),
      ]),
    ),
    ...[5.1, 5.84, 6.58, 7.32].map((x, i) => [
      387 + i,
      "ablution-tap",
      x,
      FINISH,
      -25.6,
      lot(1),
    ]),
  ]),
  ...on(PRAYER, "Prayer room record stand", 0, [
    [391, "prayer-room-cleaning", 0, 0.05],
  ]),
];
