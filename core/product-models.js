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
]);

// Context citations (including curricula and registers) belong to the review.
// Only named configurations may appear in the model list.
const PRODUCT_VARIANTS = new Map([...VARIANTS, ...YARN_PRODUCTS]);
const PRODUCT_ALIASES = new Map([
  ["boom barrier, lane in", "boom barrier"],
  ["boom barrier, lane out", "boom barrier"],
  ["vehicle boom barrier", "boom barrier"],
  ["walk-through metal detector, worker gate", "walk-through metal detector"],
]);

function citedObjectKindVariant(title) {
  const normalized = String(title ?? "")
    .trim()
    .toLowerCase();
  const kind = objectKinds
    .all()
    .find(
      (candidate) =>
        candidate.registeredAs?.some(
          (registeredTitle) =>
            registeredTitle.trim().toLowerCase() === normalized,
        ) &&
        typeof candidate.basis?.model === "string" &&
        /^https:\/\//.test(candidate.basis?.citation ?? ""),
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
