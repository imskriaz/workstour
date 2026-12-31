const reader = {
  name: "Credible BD, ZKTeco KR102E",
  url: "https://www.credible.com.bd/product/kr102e-zkteco-rfid-exit-reader-price/",
};
const desk = {
  name: "Ekram Sweaters, Factory profile, p. 15",
  url: "https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15",
};
const visitor = {
  name: "Riverside Garments, Visitor policy",
  url: "https://riversidegarments.com/visitor-policy/",
};
const sliding = {
  name: "Simplexo Bangladesh, VZ-125A sliding door",
  url: "https://simplexobd.com/product/vz-125a-automatic-sliding-door-system/",
};
const instruments = {
  name: "Gazipur Agricultural University, Al Biruni Central Laboratory",
  url: "https://gau.edu.bd/dwmcl/lab-instruments/",
};
const chemistry = {
  name: "DMRSTI, Chemistry lab safety procedure and equipment",
  url: "https://dmrsti.edu.bd/chemistry-lab/",
};
const inventory = {
  name: "Bangladesh EC4J, Chemical management, §3.11",
  url: "https://ec4j.gov.bd/admin/uploads/99f08a4780a0c87baecf3718a422f57d.pdf#page=51",
};
const buet = {
  name: "BUET, Soft & Smart Materials Laboratory",
  url: "https://ssmlchembuet.edu.bd/lab-facilities/",
};

const floorReader = {
  ...reader,
  scope:
    "The supplier lists a 125 kHz proximity reader. The floor credential, mounting height and release logic remain unverified.",
};
const floorRadio = {
  name: "Aegis Bangladesh, Security Forces training",
  url: "https://aegis.com.bd/aegis-security-forces-asf/",
  scope:
    "Aegis trains guards in HF/VHF radio use. The handset model, storage and control-room handoff remain unverified.",
};
const floorRegister = {
  ...visitor,
  scope:
    "Visitors give their details to security and sign in at arrival. The floor register format and writing position remain unverified.",
};
const floorGuard = {
  ...visitor,
  scope:
    "Security notifies administration when visitors arrive. The floor guard assignment, shift cover and pass checks remain unverified.",
};
const floorLog = {
  name: "J.M. Fabrics, Gazipur, SCAN audit, question 108",
  url: "https://newasiabd.com/wp-content/uploads/2025/01/6.-SCAN-Audit-Report-2024.pdf#page=37",
  scope:
    "The audit records corrective action to log each visitor’s purpose, badge and arrival and departure times. Floor use and retention remain unverified.",
};

export const visitorReferences = [
  ["C23F3-floor-security-machine-door-access-card-reader", floorReader],
  ["C23F3-floor-security-machine-two-way-radio-handset", floorRadio],
  [
    "C23F3-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
    {
      ...desk,
      scope:
        "The photograph shows a seated guard writing at a desk. The seat is a chair, leaving the stool type and clearances open.",
    },
  ],
  ["C23F3-floor-security-equipment-floor-entry-register", floorRegister],
  [
    "C23F3-floor-security-equipment-hand-held-metal-detector-floor",
    {
      name: "Garrett, Super Scanner V specifications",
      url: "https://garrett.com/sites/default/files/2020-04/Super-Scanner-V-spec-sheet-1555400_rev_F.pdf#page=2",
      scope:
        "Garrett lists a 42 cm length and 8.3 cm width. The floor model, desk placement and screening procedure remain unverified.",
    },
  ],
  [
    "C23F3-floor-security-equipment-torch-and-whistle",
    {
      name: "Save the Children International, Dhaka, Security tender, p. 18",
      url: "https://www.tenderbazar.com/TenderData/236483/d34ca7a9-21d7-494c-83d7-1a1e837307e5.pdf#page=18",
      scope:
        "The tender includes a torch and whistle according to post needs. Issue, storage and testing at the floor remain unverified.",
    },
  ],
  [
    "C23F3-floor-security-equipment-emergency-exit-key-box",
    {
      name: "Securikey, EK1SFA key box",
      url: "https://www.securikey.co.uk/product/solid-fronted-emergency-key-box-with-cylinder-lock/",
      scope:
        "The EK1SFA measures 153 × 120 × 40 mm externally. The floor model, mounting height, key custody and exit arrangements remain unverified.",
    },
  ],
  ["C23F3-floor-security-role-floor-security-guard", floorGuard],
  ["C23F3-floor-security-record-floor-entry-and-exit-log", floorLog],
  [
    "C23F3-floor-security-record-material-movement-gate-pass-floor-copy",
    {
      name: "Al-Arafah Islami Bank, Procurement manual, p. 40",
      url: "https://www.aibl.com.bd/aibldev/download/PROCUREMENT-POLICY-AND-MANUAL-Final.pdf#page=40",
      scope:
        "Security keeps a signed pass copy when items leave the premises. Floor approval and return tracking remain unverified.",
    },
  ],
  [
    "C23F3-floor-security-record-exit-and-aisle-check-sheet",
    {
      name: "RMG Sustainability Council, Technical guidelines, §6.5.1",
      url: "https://rsc-bd.org/wp-content/uploads/2025/02/RSCTechnicalGuidelinesStandardV1.0.pdf#page=28",
      scope:
        "The guideline specifies 0.9 m minimum clear aisle width for garment facilities. Teaching-block applicability, actual clearance and checklist frequency remain open.",
    },
  ],
  [
    "C23F3-floor-security-record-incident-note",
    {
      name: "Aegis Bangladesh, Industrial security",
      url: "https://aegis.com.bd/services/security-for-industrial-premises/",
      scope:
        "Aegis includes incident reporting in industrial guard duties. The floor form, escalation route and retention period remain unverified.",
    },
  ],
  [
    "C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader",
    {
      ...sliding,
      scope:
        "The controller supports an electric lock. Store card access, opening width, shelf clearance and exit behavior remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-sliding-room-door-with-staff-card-reader",
    {
      ...sliding,
      scope:
        "The supplier describes adjustable travel and automatic reversal on obstruction. Lab card access, relocking and safe egress remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
    {
      ...instruments,
      scope:
        "The lab lists a Purite Select Fusion water purifier. The teaching unit, supply connections and service space remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-chemical-incident-record",
    {
      ...chemistry,
      scope:
        "The procedure directs immediate reporting of accidents and near misses to the lab supervisor. Record fields and retention remain unverified.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-turnstile-with-pass-reader",
    {
      name: "SSAL Bangladesh, tripod turnstile",
      url: "https://smartsafety.com.bd/resources/download-centre/ac-tripod-turnstile",
      scope:
        "The supplier lists card-reader control for a tripod turnstile. The gate type, lane width and release procedure remain unverified.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-access-card-reader",
    {
      ...reader,
      scope:
        "The KR102E is an RFID exit reader. The gate reader model, direction of use and link to the turnstile remain unverified.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-cctv-camera",
    {
      name: "J.M. Fabrics, Gazipur, SCAN audit, question 101",
      url: "https://newasiabd.com/wp-content/uploads/2025/01/6.-SCAN-Audit-Report-2024.pdf#page=36",
      scope:
        "The auditor reports CCTV coverage of lobbies and production areas. Block entrance views, mounting and recording settings remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-fume-hood-check-record",
    {
      name: "Columbia University, Fume hood FAQ",
      url: "https://research.columbia.edu/sites/research.columbia.edu/files/content/EHS/Lab%20Safety/FAQ_Sheets/FAQ-FumeHoods.pdf#page=1",
      scope:
        "The annual certification sticker records inspection details and operating height. Local test dates, results and sign-off remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-reagent-register",
    {
      ...inventory,
      scope:
        "The handbook calls for an inventory of all chemicals. The teaching register’s fields, quantities and reconciliation remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-safety-data-sheet-file",
    {
      ...inventory,
      scope:
        "The handbook refers to manufacturer safety data sheets for storage conditions. The local file’s coverage, revision dates and accessibility remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-student-practical-log-titration",
    {
      name: "Purdue University, Performing the Titration",
      url: "https://chemed.chem.purdue.edu/genchem/lab/techniques/titration/perform.html",
      scope:
        "The exercise uses initial and final burette readings to calculate titrant use. Student entries and instructor sign-off remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-role-chemistry-lab-technician",
    {
      ...chemistry,
      scope:
        "Lab technicians enforce safety rules and assist in emergencies. Staffing, shift coverage and preparation duties remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-role-chemistry-instructor",
    {
      name: "Daikhawa Adarsha College, Science laboratories",
      url: "https://dadc.edu.bd/pages/laboratory",
      scope:
        "Subject lecturers and lab assistants supervise scheduled practical classes. The chemistry instructor assignment and supervision ratio remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-spill-containment-tray",
    {
      ...chemistry,
      scope:
        "The lab equipment list includes chemical spill containment trays. Tray material, capacity and placement remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-safety-shower",
    {
      ...chemistry,
      scope:
        "The procedure covers the location and use of emergency showers. Actual access, water supply and inspection status remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-chemical-resistant-apron",
    {
      name: "University of New Mexico, Chemistry PPE",
      url: "https://chemistry.unm.edu/safety/getting-started-working-safely/personal-protective-equipment.html",
      scope:
        "The department lists a chemical-resistant apron for chemical hazards. Material compatibility with local reagents, fit and issue quantities remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-eye-wash-station",
    {
      ...chemistry,
      scope:
        "The procedure covers eyewash location and operation. Approach clearance, flow and test records remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-reagent-store-cabinet",
    {
      ...chemistry,
      scope:
        "The lab list includes chemical storage cabinets. The installed cabinet, reagent segregation and access controls remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-burette-and-stand",
    {
      ...chemistry,
      scope:
        "The lab lists burettes and clamped stands. The teaching assembly’s capacity, clamp height and stability remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-glassware-set-titration",
    {
      name: "Atish Dipankar University, Pharmacy facilities",
      url: "https://pharmacy.adust.edu.bd/facilities",
      scope:
        "The pharmaceutical analysis lab lists burettes, pipettes and volumetric flasks alongside a titration assembly. Set counts and calibration remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-drying-oven-teaching",
    {
      ...buet,
      scope:
        "The laboratory lists a Phoenix TIN-TN50 natural convection oven. The teaching oven’s model, drying cycle and clearance remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-fume-hood",
    {
      ...instruments,
      scope:
        "The laboratory lists a ductless Biobase FH1200(P) hood. The teaching hood’s ventilation type, containment and test results remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-ph-meter-teaching",
    {
      ...instruments,
      scope:
        "The laboratory lists a benchtop Orion Versa Star pH meter. The teaching meter, probe and calibration records remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-hot-plate-stirrer",
    {
      name: "Jashore University of Science and Technology, Soil and Water Analysis Laboratory",
      url: "https://cdm.just.edu.bd/laboratories/62b03ddbd5313009ceae3b67",
      scope:
        "The laboratory lists a Witeg MSH-20D hot plate stirrer rated at 80–1,500 rpm. The teaching model and operating range remain unverified.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-analytical-balance-teaching",
    {
      ...buet,
      scope:
        "The laboratory lists a RADWAG AS 82/220.R2 analytical balance. The teaching balance, calibration and bench stability remain unverified.",
    },
  ],
  [
    "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
    {
      ...desk,
      scope:
        "The photograph shows a guard on a wooden chair writing at a desk. The floor furniture’s dimensions and writing reach remain unverified.",
    },
  ],
  ["C23F1-floor-security-equipment-floor-entry-register", floorRegister],
  ["C23F1-floor-security-machine-two-way-radio-handset", floorRadio],
  ["C23F1-floor-security-role-floor-security-guard", floorGuard],
  ["C23F1-floor-security-machine-door-access-card-reader", floorReader],
  ["C23F1-floor-security-record-floor-entry-and-exit-log", floorLog],
];
