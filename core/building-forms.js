// The reference each campus's building forms are drawn from. Which form a
// building takes follows the work inside it (core/section-fit.js). Widths and
// profiles are design values.
const schedules = {
  spinning: [
    "MICON — Eurotex Spinning Mills, Gazipur",
    "https://www.miconbuild.com/projects/eurotex-spinning-mills-complex",
  ],
  "jute-mill": [
    "BJMC — Karnaphuli Jute Mills survey",
    "https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bjmc/2026/2/3f3c5fdb-d6d0-40b6-9b0f-bd150c40bacb.pdf#page=12",
  ],
  "man-made-fibre": [
    "SABINCO — Modern Syntex, Chattogram",
    "https://sabinco.com.bd/wp-content/uploads/2025/06/ar2024.pdf#page=64",
  ],
  "accessories-estate": [
    "AKH Packaging and Accessories factory profile",
    "https://akhp.com.bd/wp-content/uploads/2022/09/AKHP-Factory-Profile-26.09.2022.pdf#page=1",
  ],
  "woven-fabric-mill": [
    "Reza Group — Padma Weaving, Narayanganj",
    "https://rezagroup-bd.com/uploads/files/GROUP%20PROFILE.pdf#page=16",
  ],
  "denim-mill": [
    "AKDN — Amber Denim Loom Shed, Gazipur",
    "https://static.the.akdn/53832/1695115828-architecture-in-dialogue.pdf#page=134",
  ],
  "home-textile-terry": [
    "Noman Terry Towel Mills",
    "https://www.nttml.com/about.html",
  ],
  "knit-composite": [
    "Cotton Field, Mondol Group factory profile",
    "https://www.cottonfieldbd.com/",
  ],
  "woven-garments-washing": [
    "Reincarnation — Abanti Color Tex, Narayanganj",
    "https://reincarnation-bd.com/portfolio/abanti-color-tex/",
  ],
  "sweater-factory": [
    "JFK Fashion sweater factory documentary, Dhaka",
    "https://www.youtube.com/watch?v=eWq0N7LQdFo",
  ],
  "intimates-socks": [
    "Hop Lun — Bondex, Cumilla EPZ",
    "https://www.hoplun.com/facilities/bondex",
  ],
  "testing-laboratory": [
    "SGS Dhaka — textile laboratory directory",
    "https://www.sgs.com/en-sg/office-directory/sgs-bangladesh-dhaka-13th-floor-laboratory",
  ],
  "buying-office": [
    "Concord Interior — BESTSELLER sourcing office, Dhaka",
    "https://concordinterior.com/blog/bestseller-office-case-study/",
  ],
  "container-depot": [
    "Summit Alliance Port facilities, Chattogram",
    "https://www.saplbd.com/facilities/",
  ],
  "nonwovens-technical": [
    "AUTEFA — Confidence Infrastructure geotextile installation",
    "https://www.autefa.com/fileadmin/user_upload/Nonwovens/Media/Autefa_Solutions_supplies_needle_punching_lines_toConfidence_Infrastructure_Ltd.__Bangladesh.pdf#page=1",
  ],
  wool: [
    "WoolWorks scour sites, New Zealand",
    "https://woolworks.co.nz/our-locations/",
  ],
  silk: [
    "International Sericultural Commission — Bangladesh",
    "https://www.inserco.org/en/bangladesh",
  ],
  "fibre-recycling": [
    "Pacific Recycled Fiber, Bangladesh",
    "https://pacificrecycledfiber.com/",
  ],
  "commission-dye-house": [
    "Reza Group — Padma Bleaching and Dyeing",
    "https://www.rezagroup-bd.com/uploads/files/GROUP%20PROFILE.pdf#page=14",
  ],
  "embroidery-printing": [
    "Tanzila Textile factory gallery, Bangladesh",
    "https://www.tanzilatextile.com/gallery.html",
  ],
  "loom-cluster": [
    "Bangladesh National Museum — Tangail nomination photos",
    "https://ich.unesco.org/en/01412?call=slideshow&id=02322&include=slideshow_inc.php&mode=scroll&width=620",
  ],
  // A zone's own service building at its entrance, not a surveyed visitor
  // centre: the closest Bangladesh reference found for the form.
  "visitor-centre": [
    "BEPZA — customs office building at Chattogram EPZ",
    "https://bepza.gov.bd/spotlight/executive-chairman-bepza-inaugurates-new-customs-office-building-at-cepz",
  ],
  "teaching-block": [
    "Bangladesh PWD — Chittagong Textile Institute",
    "https://old.pwd.gov.bd/document/yearly_annual_report_2017_2018.pdf#page=15",
  ],
};

// Roof, cladding, front cover, rise in metres. Cover is a projection above
// the existing gallery, plus up to 0.8 m overhang behind an enclosed wall.
const profiles = {
  warehouse: ["gable", "sheet", "full", 1.8],
  spinning: ["monitor", "sheet", "gallery", 1.28],
  extrusion: ["stepped", "sheet", "gallery", 3.15],
  wet: ["monitor", "service", "none", 1.8],
  plant: ["stepped", "service", "none", 2.4],
  workshop: ["gable", "brick", "gallery", 1.75],
  carton: ["barrel", "sheet", "full", 2.86],
  weaving: ["sawtooth", "brick", "gallery", 1.55],
  denim: ["gable", "screen", "full", 2.8],
  terry: ["sawtooth", "sheet", "full", 1.85],
  garment: ["flat", "fins", "gallery", 0.53],
  knit: ["monitor", "fins", "gallery", 0.92],
  sweater: ["flat", "brick", "gallery", 0.78],
  bonded: ["stepped", "fins", "gallery", 1.12],
  lab: ["flat", "masonry", "entry", 0.52],
  "clean-lab": ["stepped", "masonry", "entry", 0.85],
  office: ["flat", "glass", "entry", 0.72],
  studio: ["monitor", "fins", "entry", 1.02],
  showroom: ["flat", "glass", "full", 0.56],
  depot: ["gable", "sheet", "full", 2.75],
  nonwoven: ["barrel", "sheet", "gallery", 3.25],
  scour: ["monitor", "service", "full", 2.15],
  "silk-rearing": ["gable", "screen", "full", 3.1],
  "silk-reeling": ["monitor", "brick", "gallery", 1.6],
  recovery: ["stepped", "service", "full", 3.45],
  print: ["shed", "fins", "gallery", 1.98],
  "loom-pavilion": ["hip", "screen", "full", 3.05],
  market: ["hip", "brick", "full", 2.25],
  teaching: ["flat", "brick", "full", 0.48],
  "jute-hall": ["flat", "brick", "gallery", 0],
  "jute-weaving": ["sawtooth", "brick", "gallery", 1.15],
  "jute-services": ["flat", "service", "gallery", 0],
  "jute-mixed": ["flat", "masonry", "gallery", 0],
  "jute-workshop": ["gable", "brick", "gallery", 2.05],
};

const rect = (x0, x1, z0, z1) => Object.freeze({ x0, x1, z0, z1 });

export const FACADE_ENTRY_HALF_WIDTH = 1.7;
export const FACADE_PLINTH = Object.freeze({ height: 1.08, depth: 0.23 });
// The jute mill's solid wall bands (src/jute-building.js).
export const JUTE_WALL_DEPTH = 0.24;

export function formsFor(slug, keys, shell) {
  const [name, url] = schedules[slug] ?? [];
  if (!name || !url || !keys?.length)
    throw Error(`${slug} needs a referenced building form for its buildings`);
  const { halfWidth, hallHalfWidth, hallHalfDepth, north, south } = shell;
  // A production hall is wider and deeper than the standard storey.
  const wide = Math.max(hallHalfWidth, shell.lineHalfWidth ?? 0);
  const hall = rect(
    -wide,
    wide,
    -(shell.hallNorth ?? hallHalfDepth),
    hallHalfDepth,
  );
  const reference = Object.freeze({ name, url });
  return keys.map((profile) => {
    if (!profiles[profile])
      throw Error(`${slug} uses unknown building form ${profile}`);
    const [roof, skin, cover, rise] = profiles[profile];
    const jute = profile.startsWith("jute-");
    const face = hallHalfDepth + 0.15;
    const end = cover === "full" ? south : cover === "entry" ? 17.9 : 19.425;
    const span = cover === "entry" ? 6.5 : halfWidth;
    const eave = rect(-halfWidth, halfWidth, -north, face);
    const canopy = cover === "none" ? null : rect(-span, span, face, end);
    return Object.freeze({
      profile,
      roof,
      skin,
      rise,
      hall,
      eave,
      canopy,
      footprint: Object.freeze(canopy ? [eave, canopy] : [eave]),
      reference,
      basis: "design",
      ...(jute ? { inherited: true } : {}),
    });
  });
}

export const buildingMaterials = {
  sheet: {
    wall: "#c0c4b7",
    lower: "#b7afa0",
    frame: "#6a7d80",
    roof: "#59767b",
    window: 0.68,
    size: 5.5,
  },
  service: {
    wall: "#a7b6b3",
    lower: "#8a9d97",
    frame: "#4d635f",
    roof: "#647574",
    window: 0.55,
    size: 7,
  },
  brick: {
    wall: "#9b624e",
    lower: "#9c6453",
    frame: "#c4bcaa",
    roof: "#82645b",
    window: 0.7,
    size: 5,
  },
  screen: {
    wall: "#b79a71",
    lower: "#9b7360",
    frame: "#604c43",
    roof: "#82605a",
    window: 0.83,
    size: 5.8,
  },
  fins: {
    wall: "#d4c6b9",
    lower: "#bdb6ab",
    frame: "#956e5b",
    roof: "#718382",
    window: 0.77,
    size: 4.3,
  },
  glass: {
    wall: "#607b83",
    lower: "#c0c9ba",
    frame: "#bbc2b7",
    roof: "#98a3a0",
    window: 0.91,
    size: 5.2,
  },
  masonry: {
    wall: "#c4c8ba",
    lower: "#a4aaa0",
    frame: "#728181",
    roof: "#889594",
    window: 0.39,
    size: 4.6,
  },
};

export function roofSections(roof, rise) {
  switch (roof) {
    case "gable":
      return [
        [0, 0],
        [0.5, rise],
        [1, 0],
      ];
    case "shed":
      return [
        [0, 0],
        [1, rise],
      ];
    case "sawtooth":
      return [
        [0, 0],
        [1 / 3, rise],
        [1 / 3, 0],
        [2 / 3, rise],
        [2 / 3, 0],
        [1, rise],
      ];
    case "barrel":
      return Array.from({ length: 9 }, (_, i) => [
        i / 8,
        rise * Math.sin((Math.PI * i) / 8),
      ]);
    default:
      throw Error(`No roof section for ${roof}`);
  }
}
