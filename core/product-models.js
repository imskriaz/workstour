import { YARN_PRODUCTS } from "./yarn-products.js";
import { objectKinds } from "./object-kinds.js";

// Named replacement and configuration references for registered objects.
// These are candidate variants, never proof of the installed local model.
const BOOM_BARRIER_VARIANTS = [
  {
    name: "ZKTeco PB4130 automatic folding-arm barrier",
    source: "Tech Land BD",
    url: "https://www.techlandbd.com/zkteco-pb4130-parking-barrier",
    note: "Bangladesh product reference with a 6 m lane, 6 s opening or closing, 328 × 286 × 934 mm housing, 120 W, 110 or 220 V, powder-coated steel cabinet and aluminium boom. It is a reference model only.",
    match: "closest",
  },
  {
    name: "ZKTeco BG1045 parking barrier",
    source: "Touch IT Bangladesh",
    url: "https://touchit.com.bd/zkteco-bg1045-parking-barrier-gate",
    note: "Bangladesh alternative with a 4.5 m telescopic straight arm, 2.5 s operation, 350 × 300 × 1020 mm housing, 24 V brushless motor, anti-smash protection and optional backup power.",
    match: "alternative",
  },
  {
    name: "FAAC B680H automatic barrier",
    source: "FAAC manufacturer specification",
    url: "https://www.faac.biz/hubfs/FAAC.BIZ/HubDB/Prodotti/B680H.pdf#page=1",
    note: "International alternative with 2–8 m beam options, 1.5–6 s opening, 469 × 279 × 1100 mm dimensions, continuous use and IP56 protection. Confirm the installed configuration before using these dimensions.",
    match: "alternative",
  },
];
const WALK_THROUGH_DETECTOR_VARIANTS = [
  {
    name: "ZKTeco ZK-D1065S six-zone walk-through detector",
    source: "ZKTeco Bangladesh",
    url: "https://www.zkteco-bd.com/product/zk-d1065s/57",
    note: "Bangladesh reference with six zones, 100 sensitivity levels, LED and alarm counters, AC 100–240 V supply, 2200 × 835 × 578 mm exterior and 1990 × 700 × 578 mm passage. It is a reference model only.",
    match: "closest",
  },
  {
    name: "Garrett PD6500i walk-through detector",
    source: "PAE Bangladesh",
    url: "https://pae.com.bd/product/garrett-walk-through-metal-detector-archway-gate-price-in-bangladesh/",
    note: "Bangladesh alternative with 33 zones, a 0.76 × 2.03 × 0.58 m passage, 0.90 × 2.21 × 0.58 m exterior, 100–240 VAC and IP55 or IP65 protection.",
    match: "alternative",
  },
  {
    name: "Garrett PD6500i walk-through detector, manufacturer",
    source: "Garrett manufacturer",
    url: "https://garrett.com/pd-6500i-walk-through-metal-detector/?d=security",
    note: "International manufacturer alternative for the 33-zone archway family. Confirm the installed panel, passage and local configuration before using its dimensions.",
    match: "alternative",
  },
];
const GATE_EQUIPMENT_VARIANTS = {
  "hand-held metal detector": [
    {
      name: "Garrett Super Scanner V hand-held detector",
      source: "Labtex Bangladesh",
      url: "https://labtexbd.com/product/garrett-hand-metal-detector/",
      note: "Bangladesh reference with a 41 × 8.5 × 4.5 cm body, 9 V battery, 22 kHz operation, approximately 409 g mass and audio, LED and vibration alarms. It is a reference model only.",
      match: "closest",
    },
    {
      name: "ZKTeco ZK-D100S hand-held detector",
      source: "Geary Bangladesh",
      url: "https://gearybd.com/product/zkteco-zk-d100s-metal-detector",
      note: "Bangladesh alternative with a 410 × 85 × 45 mm body, 9 V supply, sound, vibration and LED alarms and approximately 400 g mass.",
      match: "alternative",
    },
    {
      name: "ZKTeco ZK-D180 rechargeable detector",
      source: "Creatus Bangladesh",
      url: "https://www.creatus.com.bd/zkteco-zk-d180-handheld-metal-detector",
      note: "Bangladesh alternative with a 345 × 69 × 25 mm body, rechargeable 9 V supply and visual alarm indicator.",
      match: "alternative",
    },
  ],
  "gate pass book": [
    {
      name: "Printed gate pass book, pack of 10",
      source: "Khalidbazar Bangladesh",
      url: "https://khalidbazar.com/product-category/printing-products/printing/",
      note: "Bangladesh printed gate-pass book reference for serialised vehicle or material passes. Confirm page format, duplicate control and the six installed books.",
      match: "closest",
    },
    {
      name: "QF-HRM-96 gate pass form",
      source: "Power Grid Company of Bangladesh",
      url: "https://erp.powergrid.gov.bd/file/public/eyJpdiI6ImVRY2M1bGozbkNXbzFNK001R053eUE9PSIsInZhbHVlIjoiMy9iVmpOekdSeVVwNEZwSG5odDdSN1dEMzYrSHpOTlo3L2xZeWZ0M2hiaEZTcFQrRVBKY3l0Qkk1Nm9iL2FwTiIsIm1hYyI6IjBhMjAwZTc0ODU0OWNmMzM3YTdjZWUyOTllYjhjNTRjZDU1MWY3MzAwMTI5M2ZjOTZiNDFhNWVjZTcwN2JmYTMiLCJ0YWciOiIifQ%3D%3D/download-1-107_merged.pdf#page=115",
      note: "Bangladesh gate-pass form reference with item, reason, source department, carrier, expected return and signatures. It is a process reference, not proof of the installed books.",
      match: "alternative",
    },
    {
      name: "Printed serialised gate pass, triplicate",
      source: "Bangladesh Gazette gate-pass rule",
      url: "https://www.dpp.gov.bd/upload_file/gazettes/311-318-Law-1984.pdf#page=54",
      note: "Bangladesh regulatory alternative requiring printed serials, original, duplicate and triplicate copies, vehicle registration and signatures.",
      match: "alternative",
    },
  ],
  "door access card reader": [
    {
      name: "ZKTeco ProID10BE RFID card reader",
      source: "Touch IT Bangladesh",
      url: "https://touchit.com.bd/zkteco-proid10be-rfid-card-exit-reader",
      note: "Bangladesh reference with an 80.5 × 44 × 15 mm body, 3.5 cm read range, response under 300 ms and Wiegand 26 or 34 output. It is a reference model only.",
      match: "closest",
    },
    {
      name: "ZKTeco X7 fingerprint and RFID reader",
      source: "Daraz Bangladesh",
      url: "https://www.daraz.com.bd/products/zkteco-x7-access-control-reader-i1608823403.html",
      note: "Bangladesh alternative with an 88 × 88 × 33.6 mm body, fingerprint and RFID credentials, lock, door-sensor and exit-button connections.",
      match: "alternative",
    },
    {
      name: "ZKTeco FR1500S fingerprint and RFID reader",
      source: "Touch IT Bangladesh",
      url: "https://touchit.com.bd/zkteco-fr1500s-fingerprint-reader",
      note: "Bangladesh alternative with a 121 × 77.3 × 38 mm body, fingerprint and RFID credentials and RS485 or OSDP communication.",
      match: "alternative",
    },
  ],
  "two-way radio handset": [
    {
      name: "Motorola GP3688 two-way radio",
      source: "Tech Solution Bangladesh",
      url: "https://tech-solutionbd.com/portfolio/motorola-gp3688-two-way-radio/",
      note: "Bangladesh reference listing with a 295 × 55 × 25 mm body, 400–520 MHz range and up to 199 channels. It is a reference model only.",
      match: "closest",
    },
    {
      name: "Motorola MOTOTRBO DP1400 portable radio",
      source: "Motorola Solutions manufacturer",
      url: "https://www.motorolasolutions.com/content/dam/msi/docs/EA_Collaterals/ENGLISH/MOTOTRBO/Portables/DP1400_DataSheet_ENG.pdf#page=3",
      note: "International alternative with a 128 × 62 × 39–42 mm body, 16 or 32 channels and 1 or 5 W output. Confirm the installed band and battery.",
      match: "alternative",
    },
    {
      name: "Hytera HP60X DMR portable radio",
      source: "Walkie Talkie Bangladesh",
      url: "https://walkietalkiebangladesh.com/product/hytera-hp60x-dmr-portable-radio-price/",
      note: "Bangladesh alternative with IP67 protection and Bluetooth for guard-to-control-room communication.",
      match: "alternative",
    },
  ],
  "floor entry register": [
    {
      name: "BPDB visitor-control gate register procedure",
      source: "Bangladesh Power Development Board",
      url: "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bpdb/2024/12/9536759307e34cf981f5da8f3f271765.pdf#page=2",
      note: "Bangladesh record reference requiring name, company, host, check-in and check-out fields. It is a record procedure only, not proof of the installed floor register.",
      match: "closest",
    },
    {
      name: "ICON 200-page hard-cover register book",
      source: "Rokomari Bangladesh",
      url: "https://www.rokomari.com/product/472975/icon-register-book-page-200",
      note: "Bangladesh stationery alternative with 200 pages and a hard cover. Confirm the floor's identity, pass and in/out fields.",
      match: "alternative",
    },
    {
      name: "NIST PE-8 access records practice",
      source: "US NIST",
      url: "https://www.govinfo.gov/content/pkg/GOVPUB-C13-PURL-LPS117689/pdf/GOVPUB-C13-PURL-LPS117689.pdf#page=133",
      note: "International record-control alternative covering access-record content, review and retention. It does not prove the Bangladesh floor installation.",
      match: "alternative",
    },
  ],
  "floor entry and exit log": [
    {
      name: "BPDB visitor in/out register procedure",
      source: "Bangladesh Power Development Board",
      url: "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bpdb/2024/12/9536759307e34cf981f5da8f3f271765.pdf#page=2",
      note: "Bangladesh reference for name, company, host, arrival and departure records with In and Out control. It is a procedure reference only.",
      match: "closest",
    },
    {
      name: "ICON 200-page entry and exit register",
      source: "Rokomari Bangladesh",
      url: "https://www.rokomari.com/product/472975/icon-register-book-page-200",
      note: "Bangladesh paper-register alternative for dated entry and exit entries, signatures and retention.",
      match: "alternative",
    },
    {
      name: "NIST PE-8 access records and review",
      source: "US NIST",
      url: "https://www.govinfo.gov/content/pkg/GOVPUB-C13-PURL-LPS117689/pdf/GOVPUB-C13-PURL-LPS117689.pdf#page=133",
      note: "International alternative for access-record review and retention controls. It does not prove the C23F3 installation.",
      match: "alternative",
    },
  ],
  "visitor pass printer": [
    {
      name: "Zebra ZC300 dual-sided card printer",
      source: "Star Tech Bangladesh",
      url: "https://www.startech.com.bd/zebra-zc300-dual-sided-card-printer",
      note: "Bangladesh reference with 300 dpi, USB and Ethernet, 100-card hoppers, 258 × 157 × 468 mm envelope and 4.4 kg mass. It is a reference model only.",
      match: "closest",
    },
    {
      name: "Zebra ZC300 dual-sided card printer, RYANS supply",
      source: "RYANS Bangladesh",
      url: "https://www.ryans.com/zebra-zc300-dual-sided-card-printer",
      note: "Bangladesh supply alternative for the same ZC300 family. Confirm the installed side, hopper and network configuration before using it.",
      match: "alternative",
    },
    {
      name: "Zebra ZC300 dual-sided card printer, manufacturer",
      source: "Zebra manufacturer specification",
      url: "https://www.zebra.com/content/dam/zebra_dam/en/spec-sheets/zc300-spec-sheet-la-apac-emea-en-us.pdf#page=1",
      note: "International manufacturer alternative for the ZC300 family, including dual-sided colour and monochrome throughput. It does not prove the installed gate printer.",
      match: "alternative",
    },
  ],
  "cctv camera": [
    {
      name: "Hikvision DS-2CD1143G2-I 4MP fixed dome camera",
      source: "Star Tech Bangladesh",
      url: "https://www.startech.com.bd/hikvision-ds-2cd1143g2-i-4mp-dome-ip-camera",
      note: "Bangladesh reference with 4 MP sensor, 2.8 mm lens, 30 m IR, PoE, IP67 protection and a 110.8 mm diameter × 84.7 mm envelope. It is a reference model only.",
      match: "closest",
    },
    {
      name: "Hikvision DS-2CD2142FWD-I(W)(S) 4MP dome camera",
      source: "Star Tech Bangladesh",
      url: "https://www.startech.com.bd/hikvision-ds-2cd2142fwd-i-dome-camera",
      note: "Bangladesh alternative with 4 MP imaging, 30 m IR, IP67 and IK10 protection. Confirm the installed lens, mount and recorder before using it.",
      match: "alternative",
    },
    {
      name: "AXIS M3067-P fixed dome network camera",
      source: "Axis manufacturer specification",
      url: "https://www.axis.com/dam/public/dc/16/23/datasheet-axis-m3067-p-network-camera-en-US-443287.pdf#page=3",
      note: "International alternative with a 101 mm diameter × 49 mm envelope. The named office reference does not prove the twelve main-gate installations.",
      match: "alternative",
    },
  ],
  "under-vehicle inspection mirror": [
    {
      name: "ZKTeco ZK-M3 under-vehicle inspection mirror",
      source: "ZKTeco Bangladesh",
      url: "https://zktecobd.com/product/zk-m3/",
      note: "Bangladesh reference with a convex high-clarity mirror, ergonomic extended handle, rolling wheels and manual inspection for cars, vans and trucks. It is a reference model only.",
      match: "closest",
    },
    {
      name: "Nova Global LED under-vehicle scanner mirror",
      source: "Nova Global Bangladesh",
      url: "https://www.novaglobalbd.com/product/under-vehicle-scanner-mirror-with-led",
      note: "Bangladesh alternative with a 30 cm convex mirror, LED ring, telescopic handle, 360-degree rotation, rechargeable battery and wheels.",
      match: "alternative",
    },
    {
      name: "CPM 1011 under-vehicle inspection mirror",
      source: "Nobarun Bangladesh",
      url: "https://www.nobarunbd.com/under-vehicle-car-search-mirror-price-in-bangladesh",
      note: "Bangladesh alternative with a 12-inch convex mirror, 130-degree view, LED, telescopic aluminium handle and wheels.",
      match: "alternative",
    },
  ],
  "security post cabin": [
    {
      name: "PGCB guard-house security post drawing",
      source: "Power Grid Company of Bangladesh",
      url: "https://erp.powergrid.gov.bd/file/public/eyJpdiI6Ikx0UEhvVFZjZFp4M1lMR0V1THZ2Y0E9PSIsInZhbHVlIjoiTU0wMGpyZ3Fmbm0yQWg3Yzh3bm5GZkZ5eXV1VDBaWEtqTFBmS2ZMa1FkQVBkUWpYT1ozK3NtSUozbnRVQjJpZSIsIm1hYyI6ImRlN2U1OWQzZWEyMGY0N2YwZTYwN2FkNmY2NzA2NzE2ODgyNDI5NzFmNzE2ZGZmMDQ1ZDQxNmExMzYzYTc0NDAiLCJ0YWciOiIifQ%3D%3D/Volume%202%20of%203_Section-20_%20Drawings%20%20only#page=36",
      note: "Bangladesh guard-house drawing reference with a glazed guard room, door, windows and approximately 2700 mm height. The gate cabin footprint and services remain unmeasured.",
      match: "closest",
    },
    {
      name: "ARP FRP prefabricated security cabin",
      source: "ARP Industries Bangladesh",
      url: "https://www.arp-industries.com/images/download/BROCHURE.pdf#page=12",
      note: "Bangladesh supplier alternative with a 4 × 4 × 8 ft FRP cabin, glazed lockable door and lighting. Confirm the foundation, ventilation and guard sightline.",
      match: "alternative",
    },
    {
      name: "Prefabex prefabricated guard shack",
      source: "Prefabex manufacturer",
      url: "https://www.prefabex.com/our_galleries/prefabricated-guard-shacks",
      note: "International alternative for a modular guard shack with glazing, weather protection and a lockable entry. It does not prove the installed Bangladesh cabin.",
      match: "alternative",
    },
  ],
  "visitor register book": [
    {
      name: "ICON register book, 200 pages",
      source: "Rokomari Bangladesh",
      url: "https://www.rokomari.com/product/472975/icon-register-book-page-200",
      note: "Bangladesh stationery reference with a 200-page hard cover register. It is a record-book reference only and does not prove the four installed books.",
      match: "closest",
    },
    {
      name: "Factory and security visitor registration book",
      source: "Daraz Bangladesh",
      url: "https://www.daraz.com.bd/products/factory-storevisitor-information-registration-book-for-external-guestsguard-post-visitor-registration-logfront-desk-visitor-registration-booksecurity-office-i551034923.html",
      note: "Bangladesh visitor and security logbook alternative for arrival, host and departure entries.",
      match: "alternative",
    },
    {
      name: "BookFactory visitor log book",
      source: "Ubuy Bangladesh",
      url: "https://www.ubuy.com.bd/en/product/4LBKEEESW-bookfactory-visitor-log-bookvisitor-registervisitor-sign-in-book-120-pages-8-78-quot-x-7-quot-black-cover-smyth-sewn-hardbound",
      note: "Imported alternative with 120 pages and an 8.78 × 7 inch hardbound format. Confirm local stock and the site's required fields.",
      match: "alternative",
    },
  ],
};
const SEWING_VARIANTS = {
  "single-needle lockstitch machine": [
    {
      name: "Bangladesh polo sewing line, single-needle station",
      source: "Bangladesh sewing-line setting reference",
      url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
      note: "Bangladesh line reference with twenty single-needle stations in a polo line. The source does not identify the installed make or model, so this is an operating reference only.",
      match: "closest",
    },
    {
      name: "Juki DDL-8700 lockstitch machine",
      source: "Juki manufacturer",
      url: "https://juki.com/ddl-8700",
      note: "International alternative for a single-needle, straight-stitch industrial lockstitch station. Confirm table, motor and installed subclass before using its dimensions.",
      match: "alternative",
    },
    {
      name: "Juki DDL-8700 instruction manual",
      source: "Juki manufacturer manual",
      url: "https://juki.com/pub/media/wysiwyg/products/DDL-8700_manual.pdf",
      note: "International manual alternative for the DDL-8700 setup, guarding, lubrication and adjustment procedure.",
      match: "alternative",
    },
  ],
  "overlock machine": [
    {
      name: "Bangladesh polo sewing line, overlock station",
      source: "Bangladesh sewing-line setting reference",
      url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
      note: "Bangladesh line reference with seven overlock stations in a polo line. The source does not identify thread count or installed model.",
      match: "closest",
    },
    {
      name: "Juki MO-6800S overlock machine",
      source: "Juki manufacturer manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mo6800_dd10/menu/pdf/instruction_eg.pdf",
      note: "International alternative covering industrial overlock setup and adjustment across thread configurations.",
      match: "alternative",
    },
    {
      name: "Pegasus EX5214H-55/545 overlock machine",
      source: "Pegasus manufacturer",
      url: "https://pegasus.co.jp/en/machine/detail/option/AT/EX5214H-55_545",
      note: "International alternative for a multi-thread overlock station. Confirm the thread count and differential-feed subclass.",
      match: "alternative",
    },
  ],
  "flatlock machine, 3-thread": [
    {
      name: "Bangladesh polo sewing line, flatlock station",
      source: "Bangladesh sewing-line setting reference",
      url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
      note: "Bangladesh line reference with three flatlock stations in a polo line. The source does not identify the installed model.",
      match: "closest",
    },
    {
      name: "Juki MF-7500 flatseamer",
      source: "Juki manufacturer manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mf7500/menu/mf_7500/pdf/instruction_eg.pdf",
      note: "International alternative for a flatseamer station with setup and adjustment guidance.",
      match: "alternative",
    },
    {
      name: "Pegasus E52L-131/514-353W flatseamer",
      source: "Pegasus manufacturer",
      url: "https://www.pegasus.co.jp/en/machine/detail/seam/n216/E52L-131_514-353W",
      note: "International alternative for a multi-needle flatseam operation. Confirm the thread and seam subclass.",
      match: "alternative",
    },
  ],
  "buttonhole machine": [
    {
      name: "Bangladesh polo sewing line, buttonhole station",
      source: "Bangladesh sewing-line setting reference",
      url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
      note: "Bangladesh line reference with one buttonhole station in a polo line. The installed make and buttonhole length remain unverified.",
      match: "closest",
    },
    {
      name: "Juki LBH-1790S buttonholing machine",
      source: "Juki manufacturer manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/lbh1790s/menu/pdf/instruction_eg.pdf",
      note: "International alternative for programmable industrial buttonholes. Confirm the installed pattern, clamp and table.",
      match: "alternative",
    },
    {
      name: "Juki LBH-1790S series buttonholer",
      source: "Juki manufacturer",
      url: "https://www.juki.co.jp/industrial_j/product_e/lbh1790s_e.html",
      note: "International product alternative for programmable buttonhole production and maintenance.",
      match: "alternative",
    },
  ],
  "button sewing machine": [
    {
      name: "Bangladesh polo sewing line, button-attach station",
      source: "Bangladesh sewing-line setting reference",
      url: "https://www.slideshare.net/slideshow/sewing-line-setting/249965011",
      note: "Bangladesh line reference with one button-attach station in a polo line. The installed make and button specification remain unverified.",
      match: "closest",
    },
    {
      name: "Juki MB-1370 button sewing machine",
      source: "Juki manufacturer",
      url: "https://juki.com/mb-1370-series",
      note: "International alternative for industrial button sewing with a selectable clamp and stitch pattern.",
      match: "alternative",
    },
    {
      name: "Juki MB-1370 button sewing series",
      source: "Juki manufacturer product series",
      url: "https://juki.com/mb-1370-series",
      note: "International product alternative for the same button-sewing family. Confirm the installed subclass before using it.",
      match: "alternative",
    },
  ],
  "bartack machine": [
    {
      name: "Bangladesh garment sewing line, bartack station",
      source: "Bangladesh garment line reference",
      url: "https://www.slideshare.net/slideshow/final-industrialattachment/72847117",
      note: "Bangladesh garment-line reference for reinforced garment points. The installed bartack count and make remain unverified.",
      match: "closest",
    },
    {
      name: "Juki LK-1900 bartack machine",
      source: "Juki manufacturer",
      url: "https://juki.com/lk-1900-series",
      note: "International alternative for programmable bartack reinforcement. Confirm clamp, pattern and table configuration.",
      match: "alternative",
    },
    {
      name: "Juki LK-1900 bartack series",
      source: "Juki manufacturer product series",
      url: "https://juki.com/lk-1900-series",
      note: "International product alternative for programmable bartacking and maintenance.",
      match: "alternative",
    },
  ],
  "feed-off-the-arm machine": [
    {
      name: "Bangladesh garment line, feed-off-the-arm station",
      source: "Bangladesh garment line reference",
      url: "https://www.slideshare.net/slideshow/final-industrialattachment/72847117",
      note: "Bangladesh garment-line reference for tubular and sleeve operations. The installed make and arm dimensions remain unverified.",
      match: "closest",
    },
    {
      name: "Juki MF-7500 flatseamer family",
      source: "Juki manufacturer manual",
      url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mf7500/menu/mf_7500/pdf/instruction_eg.pdf",
      note: "International alternative for arm-bed and flatseam operations. Confirm the installed subclass and work support.",
      match: "alternative",
    },
    {
      name: "Pegasus EX5204-24/445 overlock family",
      source: "Pegasus manufacturer",
      url: "https://pegasus.co.jp/en/machine/detail/option/KS/EX5204-24_445",
      note: "International alternative for a cylinder or arm-side overlock operation. Confirm the installed thread configuration.",
      match: "alternative",
    },
  ],
};
const LOOM_VARIANTS = {
  "air-jet loom": [
    {
      name: "SIM Group Bangladesh air-jet loom fleet",
      source: "SIM Group Bangladesh machinery profile",
      url: "https://www.simgroup-bd.com/frontend/wp-content/uploads/profile/SIM%20Profile.pdf#page=7",
      note: "Bangladesh factory reference documenting 272 air-jet looms including Tsudakoma and Picanol families. It does not identify this installed loom count or position.",
      match: "closest",
    },
    {
      name: "Tsudakoma ZAX001neo air-jet loom",
      source: "Tsudakoma manufacturer",
      url: "https://www.tsudakoma.co.jp/english/business/textile/product/air_jet_loom/zax001neo/index.html",
      note: "International alternative for high-speed air-jet weaving. Confirm reed width, frame count and installed options.",
      match: "alternative",
    },
    {
      name: "Picanol OmniPlus-i Connect air-jet loom",
      source: "Picanol manufacturer",
      url: "https://www.picanol.be/en/machines-features/machines/omniplus-i-connect",
      note: "International alternative for connected air-jet weaving. Confirm width, shedding and electronics before using its envelope.",
      match: "alternative",
    },
  ],
  "denim loom (3/1 twill)": [
    {
      name: "Square Denims Bangladesh denim loom fleet",
      source: "Square Denims Bangladesh",
      url: "https://www.squaredenims.com/division/denim",
      note: "Bangladesh factory reference documenting 324 denim looms and both air-jet and rapier fleets. It does not identify this registered 3/1 twill loom.",
      match: "closest",
    },
    {
      name: "Picanol OptiMax 220 cm denim loom",
      source: "Texfens Bangladesh machinery reference",
      url: "https://texfens.com/picanolmachinesbangladesh",
      note: "Bangladesh alternative naming a Picanol OptiMax 220 cm loom used in local production. Confirm installed width and shedding configuration.",
      match: "alternative",
    },
    {
      name: "Itema R9500 EVO denim loom",
      source: "Itema manufacturer",
      url: "https://www.itemagroup.com/wp-content/uploads/2018/04/newsletter_oneYearMagazine_A4_esecutivo_Telai_web_OK_rev01.pdf#page=32",
      note: "International alternative for rapier denim weaving. Confirm reed width, yarn package and 3/1 twill setup.",
      match: "alternative",
    },
  ],
  "hessian loom": [
    {
      name: "SA Shamim Jute Mills Bangladesh heavy loom fleet",
      source: "SA Shamim Jute Mills Bangladesh",
      url: "https://sashamimjutemillsltd.com/about-us/",
      note: "Bangladesh jute factory reference documenting heavy cop-change and rapier looms for 22–72 inch Hessian and sacking fabrics. It does not identify this installed loom.",
      match: "closest",
    },
    {
      name: "Sellco TD788 jute fabric weaving machine",
      source: "Sellco Bangladesh",
      url: "https://www.sellcobd.com/product/jute-fabric-weaving-machine-td788",
      note: "Bangladesh alternative with 180–360 cm reed, 150–210 rpm, four colours and a 5400 × 1827 × 2120 mm envelope.",
      match: "alternative",
    },
    {
      name: "Tongda TD788 hessian and sacking loom",
      source: "Tongda manufacturer reference",
      url: "https://www.textilemachinerychina.com/corporate-faq/",
      note: "International alternative for heavy jute weaving. Confirm reed width, shuttle or rapier arrangement and foundation.",
      match: "alternative",
    },
  ],
  "sacking loom": [
    {
      name: "SA Shamim Jute Mills Bangladesh sacking loom fleet",
      source: "SA Shamim Jute Mills Bangladesh",
      url: "https://sashamimjutemillsltd.com/about-us/",
      note: "Bangladesh factory reference for cop-change and rapier looms producing A-Twill and B-Twill sacking. It does not identify this installed loom.",
      match: "closest",
    },
    {
      name: "Sellco TD788 sacking loom",
      source: "Sellco Bangladesh",
      url: "https://www.sellcobd.com/product/jute-fabric-weaving-machine-td788",
      note: "Bangladesh alternative for heavy sacking weaving with a 180–360 cm reed and 150–210 rpm range.",
      match: "alternative",
    },
    {
      name: "JuteLoom heavy sacking loom",
      source: "JuteLoom manufacturer",
      url: "https://www.juteloom.com/products/",
      note: "International alternative for hessian and sacking production. Confirm reed, loom drive and installed process route.",
      match: "alternative",
    },
  ],
  "terry loom": [
    {
      name: "SIM Group Bangladesh towel loom fleet",
      source: "SIM Group Bangladesh machinery profile",
      url: "https://www.simgroup-bd.com/frontend/wp-content/uploads/profile/SIM%20Profile.pdf#page=7",
      note: "Bangladesh factory reference documenting towel looms in the weaving unit. It does not identify this installed terry loom or pile setting.",
      match: "closest",
    },
    {
      name: "Tsudakoma ZAX001neo Terry loom",
      source: "Tsudakoma manufacturer specification",
      url: "https://ftp.tsudakoma.co.jp/english/download/data/textile/zax001neo_terry/ZAX001neo-Terry.pdf#page=1",
      note: "International alternative with 190–360 cm reed-width options and direct gear drive for terry formation.",
      match: "alternative",
    },
    {
      name: "Itema R9500 EVO Terry loom",
      source: "Itema manufacturer",
      url: "https://www.itemagroup.com/ItemaR9500EVOterry/?l=%2F",
      note: "International alternative for pile formation and terry weaving. Confirm reed width, pile ratio and installed accessories.",
      match: "alternative",
    },
  ],
  "plain shuttle power loom": [
    {
      name: "SIM Group Bangladesh shuttle-weaving context",
      source: "SIM Group Bangladesh machinery profile",
      url: "https://www.simgroup-bd.com/frontend/wp-content/uploads/profile/SIM%20Profile.pdf#page=7",
      note: "Bangladesh weaving-factory context for loom production. The source does not identify the installed plain shuttle model, count or dimensions.",
      match: "closest",
    },
    {
      name: "Arun power shuttle loom",
      source: "Arun Textile Engineers manufacturer",
      url: "https://www.aruntexeng.com/power-shuttle-loom.html",
      note: "International alternative with a 60-inch reed, two shuttle boxes and a 0.75 hp drive. Confirm width and foundation before using it.",
      match: "alternative",
    },
    {
      name: "Paramount Super Excel Plus shuttle loom",
      source: "Paramount Looms manufacturer",
      url: "https://www.paramountlooms.com/portfolio/shuttle-loom-machine-manufacturer/",
      note: "International alternative with 54–84 inch reed options and 110–160 rpm range.",
      match: "alternative",
    },
  ],
  "power loom with jacquard": [
    {
      name: "Spintex Bangladesh Picanol and Staubli jacquard loom line",
      source: "Spintex Technology Bangladesh supplier profile",
      url: "https://www.asiamachinery.net/supplier/profile.asp?SupID=6791",
      note: "Bangladesh supplier reference naming Picanol looms and Staubli Jacquard equipment. It does not identify this installed loom or count.",
      match: "closest",
    },
    {
      name: "Itema R9500 loom with electronic jacquard",
      source: "Itema manufacturer reference",
      url: "https://pdf.directindustry.com/pdf/itema/r9500/172083-658211.html",
      note: "International alternative for rapier weaving with electronic jacquard integration. Confirm reed width and harness setup.",
      match: "alternative",
    },
    {
      name: "Paramount shuttle loom with jacquard option",
      source: "Paramount Looms manufacturer",
      url: "https://www.paramountlooms.com/portfolio/shuttle-loom-machine-manufacturer/",
      note: "International alternative with an optional jacquard arrangement. Confirm the installed shedding and shuttle configuration.",
      match: "alternative",
    },
  ],
  "power loom, woollen (shuttle)": [
    {
      name: "Bangladesh shuttle-weaving supplier context",
      source: "SIM Group Bangladesh machinery profile",
      url: "https://www.simgroup-bd.com/frontend/wp-content/uploads/profile/SIM%20Profile.pdf#page=7",
      note: "Bangladesh weaving context for shuttle-based loom production. A named installed woollen model remains unconfirmed.",
      match: "closest",
    },
    {
      name: "Blue Island plain power loom",
      source: "Blue Island manufacturer reference",
      url: "https://www.blueislandqd.com/Power-Loom.html",
      note: "International alternative covering plain shuttle weaving from 36–75 inch widths and 220 or 380 V supply.",
      match: "alternative",
    },
    {
      name: "Paramount Super Excel Plus shuttle loom",
      source: "Paramount Looms manufacturer",
      url: "https://www.paramountlooms.com/portfolio/shuttle-loom-machine-manufacturer/",
      note: "International alternative with 54–84 inch reed options and 110–160 rpm range. Confirm woollen setup and installed reed width.",
      match: "alternative",
    },
  ],
};

const VARIANTS = new Map([
  [
    "beam dyeing machine",
    [
      {
        name: "THEN HST",
        source: "FONG'S Europe",
        url: "https://www.fongs.eu/machines/then-hst-beam-dyeing/",
        note: "Matches the woven mill process. A pump circulates liquor through fabric wound on a perforated beam. Narrow fabrics can run on several beams in line.",
        match: "closest",
      },
      {
        name: "FONG'S CBS",
        source: "FONG'S Europe",
        url: "https://www.fongs.eu/machines/fongs-cbs/",
        note: "A horizontal vessel with reversible flow for fabrics that need dye liquor to pass through the winding in both directions.",
        match: "alternative",
      },
      {
        name: "KRANTZ BEAMDYE",
        source: "KTM Krantz",
        url: "https://www.krantz.com.tr/en/products/beamdye",
        note: "Single- and double-beam configurations for high-temperature dyeing and bleaching of woven and knitted fabrics.",
        match: "alternative",
      },
      {
        name: "Thies HT Fabric Beam Dyeing Machine",
        source: "Thies Textilmaschinen",
        url: "https://www.thiestextilmaschinen.com/product-portfolio/fabric-dyeing/fabric-beam-dyeing-machine-and-winding-machine/beam-dyeing-machine/",
        note: "For exhaust dyeing with winding diameters from 230 to 1,570 mm. Check the wound roll diameter before selecting a size.",
        match: "alternative",
      },
    ],
  ],
  [
    "dye liquor pump",
    [
      {
        name: "TD241E balanced reversible circulation pump",
        source: "Sellco Bangladesh",
        url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
        note: "Integrated pump and reversing heat-exchanger arrangement for package dyeing.",
        match: "closest",
        renderKind: "dye-liquor-pump",
      },
      {
        name: "Turbo pump, axial-flow liquor circulation",
        source: "Dalal Engineering",
        url: "https://www.dalalengineering.com/wp-content/uploads/2018/06/Dalal_Textile_MachineryNew.pdf#page=5",
        note: "Low-head, high-flow package-dyeing pump reference.",
        match: "alternative",
      },
      {
        name: "Stainless centrifugal circulation pump",
        source: "Evergreen Technology Bangladesh",
        url: "https://evergreentechbd.com/hthp-yarn-dyeing-machine/",
        note: "Heavy-duty stainless pump with optional inverter drive.",
        match: "alternative",
      },
      {
        name: "Belt-driven or direct-coupled pump arrangement",
        source: "Textile Today Bangladesh",
        url: "https://www.textiletoday.com.bd/uniquely-featured-nozzle-pump-of-ides-dyeing-machine-helps-factories-to-be-more-efficient",
        note: "Bangladesh comparison of belt-driven and motor-over-pump layouts.",
        match: "alternative",
      },
    ],
  ],
  [
    "package dyeing machine (fong's or thies type)",
    [
      {
        name: "TD241E high-temperature package dyeing machine",
        source: "Sellco Bangladesh",
        url: "https://www.sellcobd.com/product/high-temperature-high-pressure-dyeing-machine-td241e",
        note: "Vertical pressure vessel, auxiliary tank, lower pump and control cabinet.",
        match: "closest",
        renderKind: "package-dyeing-machine",
      },
      {
        name: "ALLWIN Plus high-temperature package dyeing machine",
        source: "Fong's National Engineering",
        url: "https://www.fongs.eu/site/assets/files/1053/fnecl_allwin_plus-en_022017.pdf",
        note: "Fong's package-dyeing configuration with vessel, pump assembly and piping.",
        match: "alternative",
      },
      {
        name: "DF241E package dyeing machine",
        source: "Faith Tex Corporation Bangladesh",
        url: "https://www.faithtex-bd.com/?id=260&p=product-details",
        note: "Bangladesh supplier reference for counter-balanced circulation and reversing heat exchange.",
        match: "alternative",
      },
    ],
  ],
  [
    "dye dosing unit",
    [
      {
        name: "Enmos automatic dosing and Profix distribution",
        source: "Tropical Knitex, Bangladesh",
        url: "https://www.textiletoday.com.bd/embracing-dyeing-automation-at-tropical-knitex-ltd-drives-itself-towards-precision-and-sustainability",
        note: "Bangladesh installation reference for colour, chemical, salt and soda dosing to dyeing machines.",
        match: "closest",
      },
      {
        name: "Enmos Profix C",
        source: "Enmos",
        url: "https://enmos.com/en/urunler/kimyasal-otomasyon/sivi-kimyasal-otomasyon-2/",
        note: "Meters liquid chemicals from a tank farm and delivers them to dyeing vessels through a shared line. Check dye preparation separately.",
        match: "alternative",
      },
      {
        name: "TecnoDos textile dosing system",
        source: "EAS Escarré",
        url: "https://escarre.com/en/tecnodos/",
        note: "Metered pump, flow meter and collector distribution reference.",
        match: "alternative",
      },
    ],
  ],
  [
    "hand-held metal detector, floor",
    [
      {
        name: "ZKTeco ZK-D100S",
        source: "ZKTeco Bangladesh",
        url: "https://www.zkteco-bd.com/product/zk-d100s/78",
        note: "Bangladesh distributor reference. The published envelope is 410 × 85 × 45 mm with 9 V battery power, audible or vibration and light alarms, IP31 protection and 22 kHz operation.",
        match: "closest",
      },
      {
        name: "Garrett Super Scanner V",
        source: "Garrett manufacturer specification",
        url: "https://garrett.com/sites/default/files/2020-04/Super-Scanner-V-spec-sheet-1555400_rev_F_0.pdf#page=2",
        note: "International alternative with a 42 cm body and 8.3 cm scan width. Confirm the installed model before using this envelope.",
        match: "alternative",
      },
      {
        name: "Garrett Super Scanner V Bangladesh supply",
        source: "Trimatrik Bangladesh",
        url: "https://www.trimatrikbd.com/product/garrett-metal-detector",
        note: "Bangladesh supplier listing for the Garrett hand-held detector. It supports local availability but does not prove the C23F3 installation.",
        match: "alternative",
      },
    ],
  ],
  ["boom barrier", BOOM_BARRIER_VARIANTS],
  ["walk-through metal detector", WALK_THROUGH_DETECTOR_VARIANTS],
  ...Object.entries(GATE_EQUIPMENT_VARIANTS),
  ...Object.entries(SEWING_VARIANTS),
  ...Object.entries(LOOM_VARIANTS),
]);

// Context citations (including curricula and registers) belong to the review.
// Only named configurations may appear in the model list.
const PRODUCT_VARIANTS = new Map([...VARIANTS, ...YARN_PRODUCTS]);
const PRODUCT_ALIASES = new Map([
  ["boom barrier, lane in", "boom barrier"],
  ["boom barrier, lane out", "boom barrier"],
  ["vehicle boom barrier", "boom barrier"],
  ["walk-through metal detector, worker gate", "walk-through metal detector"],
  ["cctv camera, gate and yard", "cctv camera"],
  ["hand-held metal detector, worker gate", "hand-held metal detector"],
  ["lockstitch sewing machine", "single-needle lockstitch machine"],
  ["sample lockstitch machine", "single-needle lockstitch machine"],
  [
    "single-needle lockstitch machine, teaching",
    "single-needle lockstitch machine",
  ],
  ["sample overlock machine", "overlock machine"],
  ["sample feed-off-the-arm machine", "feed-off-the-arm machine"],
  ["sample buttonhole machine", "buttonhole machine"],
  ["overlock, 3-thread", "overlock machine"],
  ["overlock, 4-thread", "overlock machine"],
  ["overlock, 5-thread", "overlock machine"],
  ["sacking loom", "hessian loom"],
]);

// The first cited kind under each registered title. Every object of every
// campus is looked up here, so the titles are sorted out once for each change
// in the number of kinds.
const citedKinds = new Map();
let kindsSorted = -1;
function citedKind(normalized) {
  const ids = objectKinds.ids();
  if (ids.length !== kindsSorted) {
    kindsSorted = ids.length;
    citedKinds.clear();
    for (const kind of objectKinds.all()) {
      if (
        typeof kind.basis?.model !== "string" ||
        !/^https:\/\//.test(kind.basis.citation ?? "")
      )
        continue;
      for (const title of kind.registeredAs ?? []) {
        const key = title.trim().toLowerCase();
        if (!citedKinds.has(key)) citedKinds.set(key, kind);
      }
    }
  }
  return citedKinds.get(normalized);
}

function citedObjectKindVariant(title) {
  const kind = citedKind(
    String(title ?? "")
      .trim()
      .toLowerCase(),
  );
  if (!kind) return [];
  return [
    {
      name: kind.basis.model,
      source: "Registered object-kind reference",
      url: kind.basis.citation,
      note: "The cited object-kind reference supports this registered subject. It is a reference model only and does not prove the installed model, count, placement or factory acceptance.",
      match: "closest",
    },
  ];
}

export function variantsForObject(title) {
  const normalized = String(title ?? "")
    .trim()
    .toLowerCase();
  const rows =
    PRODUCT_VARIANTS.get(normalized) ??
    PRODUCT_VARIANTS.get(PRODUCT_ALIASES.get(normalized)) ??
    citedObjectKindVariant(title);
  return (rows ?? []).map((row) => ({
    ...row,
    id:
      row.id ||
      String(row.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    level: "reference",
  }));
}

// During a rolling release the API may still send a review citation as its
// only variant, or map several product names to the same generic assembly.
// Resolve the named catalogue in both consumers before offering a 3D link.
export function withProductModels(object) {
  const variants = variantsForObject(object.title);
  if (variants.length) return { ...object, variants };
  if (!object.variants?.some((v) => v.match === "closest-reference"))
    return object;
  return {
    ...object,
    variants: object.variants.filter((v) => v.match !== "closest-reference"),
  };
}
