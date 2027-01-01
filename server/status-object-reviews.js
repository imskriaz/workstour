import { commonsReferences } from "./commons-reference.js";
import { spinningReferences } from "./spinning-reference.js";
import { visitorReferences } from "./visitor-reference.js";
import { c1f1PostReviews } from "./c1f1-post-reviews.js";
import { gateReceptionIntercomReviews } from "./gate-reception-intercom-reviews.js";
import { gateReceptionPrinterReviews } from "./gate-reception-printer-reviews.js";
import { gateReceptionCounterReviews } from "./gate-reception-counter-reviews.js";
import { gateReviews } from "./gate-software-reviews.js";
import { objectKinds } from "../core/object-kinds.js";

const references = new Map([
  ...commonsReferences,
  ...spinningReferences,
  ...visitorReferences,
]);
const VISITOR_ROUTE = "docs/evidence/real-world/campus-visitor-centre-route.md";
const SPINNING_ROUTE = "docs/evidence/real-world/campus-spinning-route.md";
const OFFICE_POST = "docs/evidence/office-guard-post.md";
const SEATED_REVIEW = "D01 guard chair, 21 December 2026";
const WRITING_REVIEW = "Writing at E115, 21 December 2026";
const PASS_REVIEW = "D01 pass review, 21 December 2026";

const OBJECT_REVIEWS = new Map([
  [
    "C1F1-bale-receiving-machine-bale-weighing-platform",
    {
      title: "Bale weighing platform",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving weighing platform software review",
      software:
        "The exact C1F1 Bale weighing platform group is present in Status and Library with its registered count of two, receiving section, bale-ticket purpose and shared floor-scene model path. The C1F1 hall data resolves both registered machine placements from the same line layout used by the walkable floor.",
      comparison:
        "Confirm the two installed weighing platforms, deck and indicator dimensions, load capacity, calibration and ticket workflow, operator reach, bale traffic clearance, receiving supervision and Bangladesh mill placement against a measured bale-receiving schedule or site observation.",
    },
  ],
  [
    "C1F1-bale-receiving-equipment-clamp-truck",
    {
      title: "Clamp truck",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving clamp truck software review",
      software:
        "The exact C1F1 Clamp truck group is present in Status and Library with its registered count of two, receiving section and bale-handling purpose. The inventory page preserves its register basis and links the group to the C1F1 receiving floor, while the shared floor view avoids inventing a measured truck model when no installed truck geometry is registered.",
      comparison:
        "Confirm the two truck models, clamp capacity and envelope, mast and attachment dimensions, turning clearance, bale grip and release procedure, operator sightline, charging or refuelling, traffic segregation, receiving supervision and Bangladesh mill placement against a measured bale-receiving schedule or site observation.",
    },
  ],
  [
    "C1F1-bale-receiving-equipment-bale-tag-and-ticket-book",
    {
      title: "Bale tag and ticket book",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving bale tag and ticket book software review",
      software:
        "The exact C1F1 Bale tag and ticket book group is present in Status and Library with its registered count of forty, receiving section and bale-ticket workflow. The inventory page preserves its register basis and links the record to the C1F1 receiving floor, while the viewer reports measured 3D as pending because no individual book installation is registered.",
      comparison:
        "Confirm the forty registered books, page and cover dimensions, bale identifier and weight fields, issue sequence, duplicate-control and retention procedure, receiving clerk handoff, storage location, supervision and Bangladesh mill placement against a measured bale-receiving schedule or site observation.",
    },
  ],
  [
    "C1F1-bale-receiving-role-godown-supervisor",
    {
      title: "Godown supervisor",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving godown supervisor software review",
      software:
        "The exact C1F1 Godown supervisor role is present in Status and Library with one registered post in Bale receiving and weighing. The role text preserves its assignment of bale lots to the godown and its responsibility for signing the bale ticket, with the role linked to the C1F1 receiving floor and process references.",
      comparison:
        "Confirm the assigned supervisor, shift headcount, receiving-to-godown handoff, bale-ticket sign-off, radio or record procedure, sightline and access, relief coverage and Bangladesh mill staffing against a measured receiving schedule or observed shift.",
    },
  ],
  [
    "C1F1-bale-receiving-role-bale-checker",
    {
      title: "Bale checker",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving bale checker software review",
      software:
        "The exact C1F1 Bale checker role is present in Status and Library with two registered posts in Bale receiving and weighing. The role text preserves the check of bale marks, weight and the supplier fibre label, with the role linked to the C1F1 receiving floor and process references.",
      comparison:
        "Confirm the two assigned checkers, shift headcount, mark and label inspection, weight-record handoff, bale-ticket exception procedure, sightline and access, relief coverage and Bangladesh mill staffing against a measured receiving schedule or observed shift.",
    },
  ],
  [
    "C1F1-bale-receiving-role-weighing-helper",
    {
      title: "Weighing helper",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving weighing helper software review",
      software:
        "The exact C1F1 Weighing helper role is present in Status and Library with two registered posts in Bale receiving and weighing. The role text preserves placing bales on the platform and stacking them after weighing, with the role linked to the C1F1 receiving floor and process references.",
      comparison:
        "Confirm the two assigned helpers, shift headcount, safe bale placement and removal sequence, platform exclusion zone, post-weigh stacking handoff, manual-handling controls, aisle clearance, relief coverage and Bangladesh mill staffing against a measured receiving schedule or observed shift.",
    },
  ],
  [
    "C1F1-bale-receiving-role-cleaner",
    {
      title: "Cleaner",
      source: SPINNING_ROUTE,
      heading: "31 December 2026 - C1F1 bale receiving cleaner software review",
      software:
        "Status and Library identify one registered Cleaner in Bale receiving and weighing, responsible for sweeping the scale pit and receiving apron. The Library entry links to C1F1 and to the register-order route to C1F2 Incoming fibre inspection and quarantine. The role is available in Atlas as a register entry.",
      comparison:
        "Confirm the receiving cleaner's shift coverage, scale-pit access procedure, apron cleaning schedule, tools, waste handling and separation from bale and truck traffic against an observed Bangladesh spinning-mill shift or housekeeping plan. A selectable cleaner and cleaning activity on C1F1 remain unverified.",
    },
  ],
  [
    "C1F1-bale-receiving-record-bale-ticket-bale-number-origin-weight",
    {
      title: "Bale ticket (bale number, origin, weight)",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving bale ticket software review",
      software:
        "Status and Library list the Bale ticket as its own C1F1 record and retain bale number, origin and weight in the title. The receiving register associates the ticket with weighed bales sent to the godown or quarantine bay and assigns sign-off to the Godown supervisor. The Library links to C1F1 and to the register-order route to C1F2.",
      comparison:
        "Compare an anonymized Bangladesh mill bale ticket and observe how staff issue it, enter weight, sign it and reconcile it at the godown or quarantine handoff. An in-scene ticket and its issuance and sign-off flow remain unverified.",
    },
  ],
  [
    "C1F1-bale-receiving-record-weighment-slip",
    {
      title: "Weighment slip",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving weighment slip software review",
      software:
        "Status and Library list Weighment slip as a distinct C1F1 register record. The Library links to the receiving floor and to the register-order route to C1F2 Incoming fibre inspection and quarantine.",
      comparison:
        "Check an anonymized Bangladesh mill weighment slip for its weight fields, scale identification, checking and retention. Observe when staff issue it and how they reconcile it with bale tickets. An in-scene slip and its creation or reconciliation remain unverified.",
    },
  ],
  [
    "C1F1-bale-receiving-record-truck-challan-received",
    {
      title: "Truck challan received",
      source: SPINNING_ROUTE,
      heading:
        "31 December 2026 - C1F1 bale receiving truck challan software review",
      software:
        "Status and Library list Truck challan received as a distinct C1F1 register record. The receiving register lists cotton and staple bales arriving by truck. The Library links the challan entry to C1F1 and to the register-order route to C1F2 Incoming fibre inspection and quarantine.",
      comparison:
        "Check an anonymized Bangladesh mill truck challan and observe who receives it, which supplier, vehicle and consignment details staff check, and how they handle discrepancies and retain the record. An in-scene challan and its receipt workflow remain unverified.",
    },
  ],
  [
    "commons-main-gate-equipment-gate-pass-book",
    {
      title: "Gate pass book",
      source: VISITOR_ROUTE,
      heading: "21 January 2027 - main gate gate pass book software review",
      software:
        "The main-gate Gate pass book inventory page resolves to its own Library entry and now lists a Bangladesh printed-pass reference plus serial and triplicate process alternatives. The review keeps the six installed books and issue controls unverified.",
      reference: {
        name: "Khalidbazar Bangladesh, printed gate pass book",
        url: "https://khalidbazar.com/product-category/printing-products/printing/",
        scope:
          "The Bangladesh printed-book listing is a reference for serialised vehicle or material passes. It is not proof of the six installed gate pass books or their duplicate control.",
      },
      comparison:
        "Confirm the six registered books, page and cover dimensions, issue desk placement, serial, original, duplicate and triplicate fields, writing access, retention, vehicle registration, signatures, handoff procedure, privacy controls and Bangladesh gate placement against a measured security-gate schedule.",
    },
  ],
  [
    "commons-main-gate-equipment-hand-held-metal-detector",
    {
      title: "Hand-held metal detector",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate hand-held metal detector software review",
      software:
        "The main-gate Hand-held metal detector inventory page resolves to its own Library entry and now lists a Bangladesh Garrett reference with two local alternatives. The review keeps the four installed detectors and screening operation unverified.",
      reference: {
        name: "Labtex Bangladesh, Garrett Super Scanner V hand-held detector",
        url: "https://labtexbd.com/product/garrett-hand-metal-detector/",
        scope:
          "The Bangladesh listing specifies a 41 × 8.5 × 4.5 cm body, 9 V battery, 22 kHz operation and audio, LED and vibration alarms. It is a reference model only, not proof of the four installed detectors.",
      },
      comparison:
        "Confirm the four registered hand-held detectors, model and scan envelope, battery and alarm controls, guard reach, bag and person screening procedure, safe handling, alarm response, staffing and Bangladesh gate placement against a measured security-gate schedule.",
    },
  ],
  [
    "commons-main-gate-machine-boom-barrier",
    {
      title: "Boom barrier",
      source: VISITOR_ROUTE,
      heading: "21 January 2027 - main gate boom barrier software review",
      software:
        "The main-gate Boom barrier inventory page resolves to its own Library entry with two registered lane installations. The review now links the Bangladesh PB4130 reference and records the barrier control, safety and placement checks that remain open for the installed gate.",
      reference: {
        name: "Tech Land BD, Bangladesh, ZKTeco PB4130",
        url: "https://www.techlandbd.com/zkteco-pb4130-parking-barrier",
        scope:
          "The Bangladesh listing identifies a PB4130 folding-arm barrier with a 6 m lane, 6 s cycle, 328 × 286 × 934 mm housing, 120 W supply and powder-coated steel cabinet. It is a reference model only, not proof of either main-gate installation.",
      },
      comparison:
        "Confirm the two installed barriers, lane-in and lane-out assignment, pivot and arm dimensions, vehicle-lane clearance, guard sightline, loop or photocell safety, emergency release, stop-safe behavior, vehicle-search handoff and Bangladesh gate placement against a measured security-gate schedule.",
    },
  ],
  [
    "commons-main-gate-machine-walk-through-metal-detector",
    {
      title: "Walk-through metal detector",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate walk-through metal detector software review",
      software:
        "The main-gate Walk-through metal detector inventory page resolves to its own Library entry with two registered screening lanes. The software review links the Bangladesh ZK-D1065S reference and records the aperture, alarm, bag-screening, accessible bypass and staffing checks that remain open for the installed gate.",
      reference: {
        name: "ZKTeco Bangladesh, ZK-D1065S six-zone walk-through detector",
        url: "https://www.zkteco-bd.com/product/zk-d1065s/57",
        scope:
          "The Bangladesh listing identifies a six-zone ZK-D1065S with 100 sensitivity levels, LED and alarm counters, AC 100–240 V supply, 2200 × 835 × 578 mm exterior and 1990 × 700 × 578 mm passage. It is a reference model only, not proof of either main-gate installation.",
      },
      comparison:
        "Confirm the two installed detector lanes, aperture and arch dimensions, queue spacing, bag-screening route, alarm response, guard sightline, accessible bypass, staffing and Bangladesh gate placement against a measured security-gate schedule.",
    },
  ],
  [
    "commons-main-gate-equipment-under-vehicle-inspection-mirror",
    {
      title: "Under-vehicle inspection mirror",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate under-vehicle inspection mirror software review",
      software:
        "The main-gate Under-vehicle inspection mirror inventory page resolves to its own Library entry and now lists a Bangladesh ZK-M3 reference plus two local alternatives. The review keeps the installed count and physical search operation separate from those product references.",
      reference: {
        name: "ZKTeco Bangladesh, ZK-M3 under-vehicle inspection mirror",
        url: "https://zktecobd.com/product/zk-m3/",
        scope:
          "The Bangladesh reference describes a convex mirror, extended handle and rolling wheels for cars, vans and trucks. It is a reference model only, not proof of either registered mirror.",
      },
      comparison:
        "Confirm the two registered mirrors, wheel and handle dimensions, inspection reach, lighting, vehicle-lane clearance, guard sightline, safe handling, search sequence and Bangladesh gate placement against a measured vehicle-search schedule.",
    },
  ],
  [
    "commons-main-gate-equipment-security-post-cabin",
    {
      title: "Security post cabin",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate security post cabin software review",
      software:
        "The main-gate Security post cabin inventory page resolves to its own Library entry and now lists a Bangladesh guard-house drawing plus prefabricated alternatives. The review keeps the installed cabin and its services unverified.",
      reference: {
        name: "Power Grid Company of Bangladesh, guard-house drawing",
        url: "https://erp.powergrid.gov.bd/file/public/eyJpdiI6Ikx0UEhvVFZjZFp4M1lMR0V1THZ2Y0E9PSIsInZhbHVlIjoiTU0wMGpyZ3Fmbm0yQWg3Yzh3bm5GZkZ5eXV1VDBaWEtqTFBmS2ZMa1FkQVBkUWpYT1ozK3NtSUozbnRVQjJpZSIsIm1hYyI6ImRlN2U1OWQzZWEyMGY0N2YwZTYwN2FkNmY2NzA2NzE2ODgyNDI5NzFmNzE2ZGZmMDQ1ZDQxNmExMzYzYTc0NDAiLCJ0YWciOiIifQ%3D%3D/Volume%202%20of%203_Section-20_%20Drawings%20%20only#page=36",
        scope:
          "The Bangladesh drawing shows a glazed guard room, door, windows and approximately 2700 mm height. It is a reference layout only, not proof of the installed cabin footprint or services.",
      },
      comparison:
        "Confirm the installed cabin footprint, glazing, door, ventilation, guard sightline, equipment clearance, emergency egress, weather protection, power and Bangladesh gate placement against a measured security-post schedule.",
    },
  ],
  [
    "commons-main-gate-equipment-visitor-register-book",
    {
      title: "Visitor register book",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate visitor register book software review",
      software:
        "The main-gate Visitor register book inventory page resolves to its own Library entry and now lists a Bangladesh 200-page register reference plus two visitor-log alternatives. The review keeps the four installed books and their record procedure unverified.",
      reference: {
        name: "Rokomari Bangladesh, ICON 200-page register book",
        url: "https://www.rokomari.com/product/472975/icon-register-book-page-200",
        scope:
          "The Bangladesh stationery listing provides a 200-page hard-cover register. It is a record-book reference only, not proof of the four installed gate books.",
      },
      comparison:
        "Confirm the four registered books, page and cover dimensions, counter placement, writing access, privacy and retention controls, visitor and vehicle record fields, handoff procedure, reconciliation and Bangladesh gate placement against a measured reception schedule.",
    },
  ],
  [
    "commons-main-gate-machine-visitor-pass-printer",
    {
      title: "Visitor pass printer",
      source: VISITOR_ROUTE,
      heading:
        "21 January 2027 - main gate visitor pass printer software review",
      software:
        "The main-gate Visitor pass printer inventory page resolves to its own Library entry and now lists the Bangladesh ZC300 reference with two manufacturer and local-supply alternatives. The review keeps the installed printer, stock and pass workflow unverified.",
      reference: {
        name: "Star Tech Bangladesh, Zebra ZC300 dual-sided card printer",
        url: "https://www.startech.com.bd/zebra-zc300-dual-sided-card-printer",
        scope:
          "The Bangladesh listing specifies a 300 dpi dual-sided card printer with USB and Ethernet, a 100-card hopper and a 258 × 157 × 468 mm envelope. It is a reference model only, not proof of the installed gate printer.",
      },
      comparison:
        "Confirm the installed printer model, pass stock, photo and time fields, issue and reprint controls, counter reach, queue handling, record linkage, printer-network isolation, reprint audit and Bangladesh gate placement against a measured visitor-reception schedule.",
    },
  ],
  [
    "commons-main-gate-machine-cctv-camera",
    {
      title: "CCTV camera",
      source: VISITOR_ROUTE,
      heading: "21 January 2027 - main gate CCTV camera software review",
      software:
        "The main-gate CCTV camera inventory page resolves to its own Library entry and now lists a Bangladesh Hikvision fixed-dome reference with a local alternative and an AXIS manufacturer alternative. The review keeps all twelve installed cameras, views and retention checks unverified.",
      reference: {
        name: "Star Tech Bangladesh, Hikvision DS-2CD1143G2-I 4MP fixed dome",
        url: "https://www.startech.com.bd/hikvision-ds-2cd1143g2-i-4mp-dome-ip-camera",
        scope:
          "The Bangladesh listing specifies a 4 MP fixed dome with a 2.8 mm lens, 30 m IR, PoE, IP67 and a 110.8 mm diameter × 84.7 mm envelope. It is a reference model only, not proof of the twelve gate installations.",
      },
      comparison:
        "Confirm the twelve installed cameras, model and lens envelope, mounting height, field of view, coverage overlap, lighting, recording retention, privacy signage, access control, blind spots, network segregation and Bangladesh gate placement against a measured security-installation schedule.",
    },
  ],
  [
    "C23F3-floor-security-machine-door-access-card-reader",
    {
      title: "Door access card reader",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security card reader software review",
      software:
        "The C23F3 floor-post scene and status tests build the registered door access card reader at the floor entrance, keep its target clear of the door solids and resolve it to its own C23F3 subject.",
      reference: {
        name: "Touch IT Bangladesh, ZKTeco ProID10BE RFID card reader",
        url: "https://touchit.com.bd/zkteco-proid10be-rfid-card-exit-reader",
        scope:
          "The Bangladesh listing specifies an 80.5 × 44 × 15 mm body, 3.5 cm read range, response under 300 ms and Wiegand 26 or 34 output. It is a reference model only, not proof of the C23F3 installation.",
      },
      comparison:
        "Confirm the installed reader model, mounting height, credential procedure, release behavior, door sensor, emergency release, service clearance, guard staffing and placement at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-machine-two-way-radio-handset",
    {
      title: "Two-way radio handset",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security two-way radio software review",
      software:
        "The C23F3 D03 teaching-radio desktop and adaptive-touch audits selected installation C23F3E215, checked its approach, hold, pan and retreat views, and left the reader, door and floor-guard state unchanged.",
      reference: {
        name: "Tech Solution Bangladesh, Motorola GP3688 two-way radio",
        url: "https://tech-solutionbd.com/portfolio/motorola-gp3688-two-way-radio/",
        scope:
          "The Bangladesh listing provides a 295 × 55 × 25 mm radio reference with 400–520 MHz range and up to 199 channels. It is a reference model only, not proof of the C23F3 handset.",
      },
      comparison:
        "Confirm the installed handset model, body and antenna dimensions, mounting or storage, guard reach, channel and call procedure, charging, control-room handoff and staffing at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
    {
      title: "Guard desk and stool at the floor entrance",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security desk and stool software review",
      software:
        "The floor-post geometry and scene tests build the C23F3 guard desk and stool at their registered floor coordinates, keep the post pieces clear of the door solids and select each piece to its own C23F3 installation subject.",
      comparison:
        "Measure the installed desk and stool, seat height, writing reach, guard clearance and placement at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-floor-entry-register",
    {
      title: "Floor entry register",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security register software review",
      software:
        "The C23F3 floor-post scene builds the registered floor-entry register, keeps it within the post clearance and selects it to its own C23F3 subject in the scene and status inventory tests.",
      reference: {
        name: "Bangladesh Power Development Board, visitor-control gate register procedure",
        url: "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bpdb/2024/12/9536759307e34cf981f5da8f3f271765.pdf#page=2",
        scope:
          "The Bangladesh procedure requires name, company, host, check-in and check-out fields. It is a record procedure only, not proof of the C23F3 floor register.",
      },
      comparison:
        "Compare the installed register, paper format, pen placement, writing reach, identity and pass fields, privacy, retention, guard review and entry procedure at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-hand-held-metal-detector-floor",
    {
      title: "Hand-held metal detector, floor",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security hand-held metal detector software review",
      software:
        "The C23F3 floor-post scene builds the registered hand-held metal detector at installation C23F3E216, keeps the desk-mounted target selectable and resolves it to its own C23F3 subject in the scene and status inventory tests.",
      reference: {
        name: "ZKTeco ZK-D100S, ZKTeco Bangladesh",
        url: "https://www.zkteco-bd.com/product/zk-d100s/78",
        scope:
          "The Bangladesh distributor publishes a 410 × 85 × 45 mm envelope, standard 9 V battery, 22 kHz operation, IP31 protection and simultaneous sound or vibration and light alarms. This is a reference model, not proof of the C23F3 installation.",
      },
      comparison:
        "Confirm whether the installed detector is the Bangladesh-referenced ZK-D100S or another recorded variant, then verify its measured envelope, desk placement, guard reach, screening procedure and staffing at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-torch-and-whistle",
    {
      title: "Torch and whistle",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security torch and whistle software review",
      software:
        "The C23F3 floor-post scene builds the registered torch and whistle set at installations C23F3E217 and C23F3E218, keeps both desk-mounted targets selectable and resolves the set to its own C23F3 subject in the scene and status inventory tests.",
      comparison:
        "Confirm the installed torch and whistle models, dimensions, desk placement, battery or condition checks, audibility, guard reach and alarm procedure at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-equipment-emergency-exit-key-box",
    {
      title: "Emergency exit key box",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security emergency exit key box software review",
      software:
        "The C23F3 floor-post scene builds the registered wall-mounted emergency exit key box at installation C23F3E219 and resolves its selectable subject to the C23F3 floor-security entry in the scene and status inventory tests.",
      comparison:
        "Confirm the installed key-box model, dimensions, mounting height, access control, key custody and clear escape route at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-role-floor-security-guard",
    {
      title: "Floor security guard",
      source: "docs/evidence/object-completion.md",
      heading: "30 December 2026 - C23F3 floor-security guard software review",
      software:
        "The C23F3 status inventory resolves the registered floor-security guard to the shared floor-post crew subject, keeps the one-person count and floor assignment, and preserves the guard role alongside the C23F3 post fixtures in the scene tests.",
      comparison:
        "Confirm the C23F3 guard roster, shift coverage, post assignment, pass-check procedure, screening duties, record duties and exit-clearance responsibility against a Bangladesh teaching-block schedule or observed shift.",
    },
  ],
  [
    "C23F3-floor-security-record-floor-entry-and-exit-log",
    {
      title: "Floor entry and exit log",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security floor entry and exit log software review",
      software:
        "The C23F3 floor-post scene builds the registered floor entry and exit log at installation C23F3E220, keeps its desk-mounted target selectable and resolves it to the C23F3 record subject in the scene and status inventory tests.",
      reference: {
        name: "Bangladesh Power Development Board, visitor in/out register procedure",
        url: "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bpdb/2024/12/9536759307e34cf981f5da8f3f271765.pdf#page=2",
        scope:
          "The Bangladesh procedure provides name, company, host, arrival and departure fields with In and Out control. It is a record procedure only, not proof of the C23F3 log installation.",
      },
      comparison:
        "Compare the installed entry and exit log fields, date and time handling, visitor or worker identification, pass scope, guard review, correction control, privacy and retention procedure at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-record-material-movement-gate-pass-floor-copy",
    {
      title: "Material movement gate pass, floor copy",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security material movement gate pass software review",
      software:
        "The C23F3 floor-post scene builds the registered floor copy of the material movement gate pass at installation C23F3E221, keeps its desk-mounted target selectable and resolves it to the C23F3 record subject in the scene and status inventory tests.",
      comparison:
        "Compare the installed floor-copy fields, approval, quantity, security check, dispatch and return follow-up procedure at the C23F3 floor entrance against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-record-exit-and-aisle-check-sheet",
    {
      title: "Exit and aisle check sheet",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security exit and aisle check sheet software review",
      software:
        "The C23F3 floor-post scene builds the registered exit and aisle check sheet at installation C23F3E222, keeps its desk-mounted target selectable and resolves it to the C23F3 record subject in the scene and status inventory tests.",
      comparison:
        "Compare the installed exit and aisle check fields, inspection frequency, responsible guard, route-clearance checks and escalation procedure at C23F3 against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-floor-security-record-incident-note",
    {
      title: "Incident note",
      source: "docs/evidence/object-completion.md",
      heading:
        "30 December 2026 - C23F3 floor-security incident note software review",
      software:
        "The C23F3 floor-post scene builds the registered incident note at installation C23F3E223, keeps its desk-mounted target selectable and resolves it to the C23F3 record subject in the scene and status inventory tests.",
      comparison:
        "Compare the installed incident-note fields, immediate alert route, responsible staff, escalation and retention procedure at C23F3 against a Bangladesh teaching-block schedule or site observation.",
    },
  ],
  [
    "C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader",
    {
      title: "Sliding room door with staff card reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "Block-store door software check, 30 December 2026",
      software:
        "The C23F3 D03 route selected both block-store sliding leaves, refused them without the staff grant, checked the closed-panel collision and returned through the aisle without changing the chemistry-lab access state.",
      comparison:
        "Confirm the installed store-door pair, opening and header dimensions, reader height, travel and hold timing, escape route, shelf clearance and supervised stock-issue procedure against a measured local schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-sliding-room-door-with-staff-card-reader",
    {
      title: "Sliding room door with staff card reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "Software checks, 22 December 2026",
      software:
        "The C23F3 chemistry-lab route exercised both sliding leaves, staff-card grant and refusal, partial travel, relock, exit and the selectable panel cue on desktop and adaptive touch.",
      comparison:
        "Confirm the installed door pair, opening and header dimensions, reader height, travel and hold timing, escape route and supervised access procedure against a measured local schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
    {
      title: "Ultra-pure water purification unit",
      source: "docs/evidence/d03-room-access.md",
      heading: "Software checks, 22 December 2026",
      software:
        "The C23F3 chemistry-lab route selected the west purifier installation C23F3E175 on desktop and adaptive touch, showed its object label and dismissed it without changing the room access state.",
      comparison:
        "Confirm the installed purifier model, water-treatment capacity, service clearance, utilities and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-chemical-incident-record",
    {
      title: "Chemical incident record",
      source: "docs/evidence/d03-room-access.md",
      heading:
        "17 January 2027 - C23F3 chemical incident record software review",
      software:
        "The C23F3 chemical-incident-record inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm incident fields, immediate isolation and escalation, eyewash or shower response, witness and supervisor signatures, corrective-action handoff, privacy, retention and laboratory placement against a measured incident procedure.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-turnstile-with-pass-reader",
    {
      title: "Turnstile with pass reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "21 January 2027 - C23F3 gate turnstile software review",
      software:
        "The C23F3 block-gate turnstile-with-pass-reader inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm one-person passage, anti-tailgating behavior, accessible bypass, emergency release, swing clearance, queue capacity, pass validation, guard sightline and gate placement against a measured Bangladesh security-gate schedule.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-access-card-reader",
    {
      title: "Access card reader",
      source: "docs/evidence/d03-room-access.md",
      heading: "20 January 2027 - C23F3 gate card reader software review",
      software:
        "The C23F3 block-gate access-card-reader inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm reader height, approach, card technology, permission scope, denial feedback, emergency release, weather protection, wiring and gate placement against a measured Bangladesh access-control schedule.",
    },
  ],
  [
    "C23F3-block-gate-and-security-machine-cctv-camera",
    {
      title: "CCTV camera",
      source: "docs/evidence/d03-room-access.md",
      heading: "19 January 2027 - C23F3 gate CCTV software review",
      software:
        "The C23F3 block-gate CCTV-camera inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm camera field of view, mounting height, coverage overlap, lighting, retention policy, privacy signage, access control, blind spots and gate placement against a measured Bangladesh security-installation schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-fume-hood-check-record",
    {
      title: "Fume hood check record",
      source: "docs/evidence/d03-room-access.md",
      heading: "18 January 2027 - C23F3 fume hood check software review",
      software:
        "The C23F3 fume-hood-check-record inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm face-velocity and sash readings, alarm status, inspection frequency, service sign-off, defect isolation, chemical-work traceability and record placement against a measured fume-hood inspection procedure.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-reagent-register",
    {
      title: "Reagent register",
      source: "docs/evidence/d03-room-access.md",
      heading: "16 January 2027 - C23F3 reagent register software review",
      software:
        "The C23F3 reagent-register inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm receipt and issue fields, quantity reconciliation, authorised signatures, chemical segregation, secure storage, return or disposal handoff, retention and laboratory placement against a measured reagent-control procedure.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-safety-data-sheet-file",
    {
      title: "Safety data sheet file",
      source: "docs/evidence/d03-room-access.md",
      heading: "15 January 2027 - C23F3 safety data sheet software review",
      software:
        "The C23F3 safety-data-sheet-file inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm document identity, revision control, hazard communication, authorised access, secure storage, issue handoff, retention and laboratory chemical-register linkage against a measured safety-records procedure.",
    },
  ],
  [
    "C23F3-chemistry-lab-record-student-practical-log-titration",
    {
      title: "Student practical log, titration",
      source: "docs/evidence/d03-room-access.md",
      heading: "14 January 2027 - C23F3 student practical log software review",
      software:
        "The C23F3 student-practical-log-titration inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the log fields, student and instructor signatures, result traceability, retention, secure storage, privacy controls and handoff through the titration practical against a measured laboratory records procedure.",
    },
  ],
  [
    "C23F3-chemistry-lab-role-chemistry-lab-technician",
    {
      title: "Chemistry lab technician",
      source: "docs/evidence/d03-room-access.md",
      heading: "13 January 2027 - C23F3 chemistry technician software review",
      software:
        "The C23F3 chemistry-lab-technician inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the technician role, preparation and clean-down duties, staff-card scope, equipment handoff, incident response and assigned chemistry-lab position against a measured staffing and process schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-role-chemistry-instructor",
    {
      title: "Chemistry instructor",
      source: "docs/evidence/d03-room-access.md",
      heading: "12 January 2027 - C23F3 chemistry instructor software review",
      software:
        "The C23F3 chemistry-instructor inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the instructor role, practical supervision duties, staff-card scope, safe operating brief, student handoff and assigned chemistry-lab position against a measured staffing and process schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-spill-containment-tray",
    {
      title: "Spill containment tray",
      source: "docs/evidence/d03-room-access.md",
      heading: "9 January 2027 - C23F3 spill tray software review",
      software:
        "The C23F3 spill-containment-tray inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the tray material, capacity, lip height, chemical compatibility, drain or disposal handling, load and placement under the reagent storage against a measured chemistry-lab safety schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-safety-shower",
    {
      title: "Safety shower",
      source: "docs/evidence/d03-room-access.md",
      heading: "11 January 2027 - C23F3 safety shower software review",
      software:
        "The C23F3 safety-shower inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the shower flow, pull activation, spray coverage, drainage, signage, unobstructed approach, emergency access and laboratory placement against a measured chemistry-lab safety schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-chemical-resistant-apron",
    {
      title: "Chemical-resistant apron",
      source: "docs/evidence/d03-room-access.md",
      heading: "10 January 2027 - C23F3 chemical apron software review",
      software:
        "The C23F3 chemical-resistant-apron inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the apron material, chemical resistance, coverage, fastening, size range, cleaning or disposal route and storage placement against a measured chemistry-lab PPE schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-eye-wash-station",
    {
      title: "Eye-wash station",
      source: "docs/evidence/d03-room-access.md",
      heading: "8 January 2027 - C23F3 eye-wash station software review",
      software:
        "The C23F3 eye-wash-station inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the station flow rate, activation, basin, drainage, signage, unobstructed approach and laboratory placement against a measured chemistry-lab safety schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-reagent-store-cabinet",
    {
      title: "Reagent store cabinet",
      source: "docs/evidence/d03-room-access.md",
      heading: "7 January 2027 - C23F3 reagent cabinet software review",
      software:
        "The C23F3 reagent-store-cabinet inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the cabinet construction, lock, shelf loading, segregation, ventilation, spill containment and laboratory placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-burette-and-stand",
    {
      title: "Burette and stand",
      source: "docs/evidence/d03-room-access.md",
      heading: "6 January 2027 - C23F3 burette software review",
      software:
        "The C23F3 burette-and-stand inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed burette capacity, graduation, stopcock, stand stability, clamp height, spill control and bench placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-equipment-glassware-set-titration",
    {
      title: "Glassware set, titration",
      source: "docs/evidence/d03-room-access.md",
      heading: "5 January 2027 - C23F3 titration glassware software review",
      software:
        "The C23F3 titration-glassware inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed glassware set, capacities, graduated accuracy, storage, breakage controls and bench placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-drying-oven-teaching",
    {
      title: "Drying oven, teaching",
      source: "docs/evidence/d03-room-access.md",
      heading: "4 January 2027 - C23F3 drying oven software review",
      software:
        "The C23F3 teaching drying-oven inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed drying oven model, temperature range, ventilation, electrical supply, service clearance and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-fume-hood",
    {
      title: "Fume hood",
      source: "docs/evidence/d03-room-access.md",
      heading: "3 January 2027 - C23F3 fume hood software review",
      software:
        "The C23F3 fume-hood inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed fume hood model, face velocity, sash travel, exhaust route, service clearance and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-ph-meter-teaching",
    {
      title: "pH meter, teaching",
      source: "docs/evidence/d03-room-access.md",
      heading: "2 January 2027 - C23F3 pH meter software review",
      software:
        "The C23F3 teaching pH-meter inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed pH meter model, measurement range, calibration buffers, probe storage, bench clearance and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-hot-plate-stirrer",
    {
      title: "Hot plate stirrer",
      source: "docs/evidence/d03-room-access.md",
      heading: "1 January 2027 - C23F3 hot plate stirrer software review",
      software:
        "The C23F3 hot-plate-stirrer inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed hot plate stirrer model, temperature and speed range, electrical supply, bench clearance, heat shielding and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F3-chemistry-lab-machine-analytical-balance-teaching",
    {
      title: "Analytical balance, teaching",
      source: "docs/evidence/d03-room-access.md",
      heading: "31 December 2026 - C23F3 analytical balance software review",
      software:
        "The C23F3 analytical-balance inventory page resolves to its own Library entry. The software review covers the register and page link only.",
      comparison:
        "Confirm the installed balance model, weighing capacity, calibration routine, bench clearance, utilities and placement against a measured chemistry-lab schedule.",
    },
  ],
  [
    "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
    {
      title: "Guard desk and wooden chair at the floor entrance",
      source: VISITOR_ROUTE,
      heading: SEATED_REVIEW,
      software:
        "Touch checks covered the wooden chair, guard movement and register. Contact shadows and lettering need review.",
      comparison:
        "Measure the installed chair and desk. Compare the backrest, seat height, writing reach and clear passage with the guardâ€™s workstation.",
    },
  ],
  [
    "C23F1-floor-security-equipment-floor-entry-register",
    {
      title: "Floor entry register",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "On desktop and phone, selecting the pen opened E115. The guard made separate practice marks after entry and exit, then returned the pen to its holder.",
      comparison:
        "Compare the installed book and its placement, pen and writing grip with observed guard work.",
    },
  ],
  [
    "C23F1-floor-security-machine-two-way-radio-handset",
    {
      title: "Two-way radio handset",
      source: OFFICE_POST,
      heading: "D01 training call, 20 December 2026",
      software:
        "Desktop and phone audits exercised E116 pickup, the push-to-talk simulation, a simulated reply and return.",
      comparison:
        "Confirm the installed model, antenna, mounting and local call procedure with actual security staff.",
    },
  ],
  [
    "C23F1-floor-security-role-floor-security-guard",
    {
      title: "Floor security guard",
      source: VISITOR_ROUTE,
      heading: WRITING_REVIEW,
      software:
        "Desktop and phone routes checked interception, acknowledgement of the practice presentation and seated writing. A scan alone left the register blank.",
      comparison:
        "Confirm the installed post, staffing, actual pass checks and the guardâ€™s handling of records.",
    },
  ],
  [
    "C23F1-floor-security-machine-door-access-card-reader",
    {
      title: "Door access card reader",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "An off-centre click and a direct tap exercised the simulated floor grant and refusal. A drag release left the reader idle.",
      comparison:
        "Confirm the installed reader and the site's actual credential and access procedures.",
    },
  ],
  [
    "C23F1-floor-security-record-floor-entry-and-exit-log",
    {
      title: "Floor entry and exit log",
      source: VISITOR_ROUTE,
      heading: PASS_REVIEW,
      software:
        "Keyboard crossings on both browser routes opened and closed the same automatic practice row. A scan alone left the log unchanged.",
      comparison:
        "Observe the site's entry and departure records and how staff confirm the visitor, purpose and badge.",
    },
  ],
  ...gateReviews,
  ...c1f1PostReviews,
  ...gateReceptionPrinterReviews.map(([id, review]) => [id, review]),
  ...gateReceptionIntercomReviews.map(([id, review]) => [id, review]),
  ...gateReceptionCounterReviews.map(([id, review]) => [id, review]),
]);

export const statusSlug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "entry";

// Bangladesh-first sources used for software-level checks when a register
// group has no manufacturer-specific model citation. These sources establish
// the academic, safety, inspection or record context only. They never prove
// that the registered installation exists at the stated count or location.
const INVENTORY_REVIEW_CONTEXT = Object.freeze({
  machine: {
    name: "BUBT B.Sc. Textile Engineering curriculum, Bangladesh",
    url: "https://textile.bubt.edu.bd/page/curriculum",
    scope:
      "The Bangladesh textile-engineering curriculum supports the machine and process context for textile raw materials, yarn, fabric, wet processing, apparel technology, machine dynamics and maintenance. It does not identify the installed machine model, count or placement.",
  },
  equipment: {
    name: "DIFE LIMA factory and safety inspection services, Bangladesh",
    url: "https://lima.dife.gov.bd/en",
    scope:
      "Bangladesh DIFE's inspection and register services support the safety, licensing, inspection and equipment-control context for a factory item. They do not identify this registered item, its dimensions or its installed location.",
  },
  role: {
    name: "DIFE occupational safety and labour inspection report, Bangladesh",
    url: "https://lima.dife.gov.bd/en",
    scope:
      "The Bangladesh labour-inspection source supports the occupational-health, safety and welfare role context for factory staffing. It does not establish the registered person's identity, working headcount, shift, post or supervision.",
  },
  record: {
    name: "DIFE LIMA factory registers and inspection records, Bangladesh",
    url: "https://lima.dife.gov.bd/en",
    scope:
      "Bangladesh DIFE's register and inspection services support the record-control and factory-compliance context for a registered document or log. They do not establish this record's local fields, retention, owner, location or handoff.",
  },
});

// Use a named Bangladesh supplier when it describes the registered machine
// itself.  The citation still cannot establish the local C5F3 installation.
const BOOM_BARRIER_CONTEXT = Object.freeze({
  name: "Tech Land BD, Bangladesh, ZKTeco PB4130",
  url: "https://www.techlandbd.com/zkteco-pb4130-parking-barrier",
  scope:
    "The Bangladesh listing identifies a PB4130 folding-arm barrier with a 6 m lane, 6 s cycle, 328 × 286 × 934 mm housing, 120 W supply and powder-coated steel cabinet. It is a reference model only. The installed model, count, lane assignment, safety devices and placement remain unverified.",
});
const WALK_THROUGH_DETECTOR_CONTEXT = Object.freeze({
  name: "ZKTeco Bangladesh, ZK-D1065S six-zone walk-through detector",
  url: "https://www.zkteco-bd.com/product/zk-d1065s/57",
  scope:
    "The Bangladesh listing identifies a six-zone ZK-D1065S with 100 sensitivity levels, LED and alarm counters, AC 100–240 V supply, 2200 × 835 × 578 mm exterior and 1990 × 700 × 578 mm passage. It is a reference model only. The installed model, lane count, queue, accessible bypass and placement remain unverified.",
});
const SEWING_LINE_CONTEXT = Object.freeze({
  name: "Bangladesh sewing-line setting reference",
  url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
  scope:
    "The Bangladesh line reference describes the operating mix of single-needle, overlock, flatlock, buttonhole and button-attach stations in a garment line. It does not identify the installed make, count, dimensions or placement of this registered group.",
});
const LOOM_CONTEXT = Object.freeze({
  name: "Bangladesh textile weaving factory reference",
  url: "https://www.simgroup-bd.com/frontend/wp-content/uploads/profile/SIM%20Profile.pdf#page=7",
  scope:
    "The Bangladesh weaving references support the relevant loom family and production context. They do not identify the installed make, count, dimensions, placement, staffing or process handoff for this registered loom.",
});
const INVENTORY_REFERENCE_OVERRIDES = new Map([
  [
    "dye liquor pump",
    {
      name: "Sellco Bangladesh TD241E high-temperature dyeing machine",
      url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
      scope:
        "Sellco Bangladesh describes a balanced circulation pump with reversible dye-liquor flow, stainless wetted parts and inverter-controlled circulation. It does not identify the C5F3 pump model, count, dimensions or placement.",
    },
  ],
  [
    "dye dosing unit",
    {
      name: "Tropical Knitex Enmos automatic dosing, Bangladesh",
      url: "https://www.textiletoday.com.bd/embracing-dyeing-automation-at-tropical-knitex-ltd-drives-itself-towards-precision-and-sustainability",
      scope:
        "The Bangladesh report documents Enmos automatic dosing and Profix distribution for colour, chemicals, salt and soda to 22 dyeing machines. It does not identify the C5F3 unit's model, count, dimensions or placement.",
    },
  ],
  ["boom barrier, lane in", BOOM_BARRIER_CONTEXT],
  ["boom barrier, lane out", BOOM_BARRIER_CONTEXT],
  ["vehicle boom barrier", BOOM_BARRIER_CONTEXT],
  ["walk-through metal detector, worker gate", WALK_THROUGH_DETECTOR_CONTEXT],
  ["walk-through metal detector", WALK_THROUGH_DETECTOR_CONTEXT],
  ["single-needle lockstitch machine", SEWING_LINE_CONTEXT],
  ["lockstitch sewing machine", SEWING_LINE_CONTEXT],
  ["sample lockstitch machine", SEWING_LINE_CONTEXT],
  ["single-needle lockstitch machine, teaching", SEWING_LINE_CONTEXT],
  ["overlock, 3-thread", SEWING_LINE_CONTEXT],
  ["overlock, 4-thread", SEWING_LINE_CONTEXT],
  ["overlock, 5-thread", SEWING_LINE_CONTEXT],
  ["sample overlock machine", SEWING_LINE_CONTEXT],
  ["flatlock machine, 3-thread", SEWING_LINE_CONTEXT],
  ["buttonhole machine", SEWING_LINE_CONTEXT],
  ["sample buttonhole machine", SEWING_LINE_CONTEXT],
  ["button sewing machine", SEWING_LINE_CONTEXT],
  ["bartack machine", SEWING_LINE_CONTEXT],
  ["feed-off-the-arm machine", SEWING_LINE_CONTEXT],
  ["sample feed-off-the-arm machine", SEWING_LINE_CONTEXT],
  ["air-jet loom", LOOM_CONTEXT],
  ["denim loom (3/1 twill)", LOOM_CONTEXT],
  ["hessian loom", LOOM_CONTEXT],
  ["sacking loom", LOOM_CONTEXT],
  ["terry loom", LOOM_CONTEXT],
  ["plain shuttle power loom", LOOM_CONTEXT],
  ["power loom with jacquard", LOOM_CONTEXT],
  ["power loom, woollen (shuttle)", LOOM_CONTEXT],
]);

// Many register groups use a shared object kind even when the installation has
// no hand-written review yet. This keeps the software review honest: the
// registered group and its linked model are checked, while count, placement,
// workflow and factory acceptance remain explicitly open. A model citation is
// required so a generated review never becomes an uncited placeholder.
export function reviewForInventoryGroup(group) {
  const kind = objectKinds
    .all()
    .find(
      (candidate) =>
        candidate.registeredAs.includes(group.title) &&
        /^https:\/\//.test(candidate.basis?.citation ?? ""),
    );
  if (!kind) return null;
  const model = kind.basis.model;
  return {
    title: group.title,
    review: {
      software: `The shared inventory lists the exact ${group.title} group in ${group.section} with registered count ${group.count}. Its Library and Status subject resolves to the registered ${kind.name} kind and its cited model basis. This is a software-level check only; the installed variant is not inferred from the reference model.`,
      level: "reference",
      reference: {
        name: `${model} · reference model`,
        url: kind.basis.citation,
        scope:
          "This manufacturer or supplier citation supports the object kind and its reference envelope. The installed model, count, placement and local operating procedure remain unverified.",
      },
      comparison: `Confirm the installed ${group.title}, count, dimensions, placement, operator and service clearance, process handoff, staffing and Bangladesh factory location against a named site or measured installation. Keep this group at software level until that factory evidence is attached.`,
      evidence:
        "docs/evidence/campus-guide-and-process-library.md#inventory-model-reference",
    },
  };
}

export function contextualReviewForInventoryGroup(group) {
  const reference =
    INVENTORY_REFERENCE_OVERRIDES.get(group.title.toLowerCase()) ??
    INVENTORY_REVIEW_CONTEXT[group.category];
  if (!reference) return null;
  const comparison = /boom barrier/i.test(group.title)
    ? `Confirm the installed ${group.title}, registered count ${group.count}, lane assignment, boom and housing dimensions, vehicle clearance, guard sightline, loop or photocell safety, emergency release, stop-safe behavior, staffing and Bangladesh gate placement against a named installation drawing, site observation or approved factory record. Keep this group at software level until that evidence is attached.`
    : /walk-through metal detector/i.test(group.title)
      ? `Confirm the installed ${group.title}, registered count ${group.count}, lane or arch count, 2200 × 835 × 578 mm reference envelope, 1990 × 700 × 578 mm passage or measured equivalent, queue and bag-screening flow, alarm response, guard sightline, accessible bypass, staffing and Bangladesh gate placement against a named installation drawing, site observation or approved factory record. Keep this group at software level until that evidence is attached.`
      : /lockstitch|overlock|flatlock|buttonhole|button sewing|bartack|feed-off-the-arm/i.test(
            group.title,
          )
        ? `Confirm the installed ${group.title}, registered count ${group.count}, machine class and model, metric envelope, operator reach, service and escape clearance, seam or stitch operation, material handoff, line staffing and Bangladesh factory placement against a named line layout, installation drawing or site observation. Keep this group at software level until that evidence is attached.`
        : /loom/i.test(group.title)
          ? `Confirm the installed ${group.title}, registered count ${group.count}, loom make and model, reed or working width, machine envelope, operator and doffing reach, service and escape clearance, yarn and fabric handoff, line staffing and Bangladesh factory placement against a named weaving layout, installation drawing or site observation. Keep this group at software level until that evidence is attached.`
          : `Confirm the installed ${group.title}, registered count ${group.count}, metric dimensions, materials, placement, operator or user reach, service and escape clearance, process or record handoff, staffing and Bangladesh factory location against a named installation drawing, site observation or approved factory record. Keep this group at software level until that evidence is attached.`;
  return {
    title: group.title,
    review: {
      software: `The shared inventory lists the exact ${group.title} group in ${group.section} with registered count ${group.count}. Status and Library preserve its category, register basis and floor link, and the cited Bangladesh source supports the ${group.category} context. This is a software-level check only; no installed model, count, placement or local procedure is inferred from the source.`,
      level: "reference",
      reference,
      comparison,
      evidence:
        "docs/evidence/campus-guide-and-process-library.md#inventory-software-review",
    },
  };
}

export async function readObjectReviews(root) {
  const paths = [
    ...new Set(Array.from(OBJECT_REVIEWS.values(), (review) => review.source)),
  ];
  const headings = new Map(
    await Promise.all(
      paths.map(async (path) => {
        const text = await readFile(join(root, path), "utf8").catch(() => "");
        return [
          path,
          new Set(
            Array.from(text.matchAll(/^#{2,3} ([^\r\n]+)$/gm), ([, name]) =>
              name.trim(),
            ),
          ),
        ];
      }),
    ),
  );
  const reviews = new Map();
  for (const [id, review] of OBJECT_REVIEWS)
    if (headings.get(review.source).has(review.heading))
      reviews.set(id, {
        title: review.title,
        review: {
          software: review.software,
          reference: review.reference ?? references.get(id),
          comparison: review.comparison,
          evidence: `${review.source}#${statusSlug(review.heading)}`,
        },
      });
  return reviews;
}
import { readFile } from "node:fs/promises";
import { join } from "node:path";
