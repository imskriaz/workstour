// Sound evidence and routing data.  The numbers are deliberately kept beside
// the source that supports them.  Values marked design are useful synthesis
// defaults, but do not claim that Works Tour has measured that installation.
import { createRegistry } from "./kernel.js";

import { kindOf } from "./machine-kinds.js";

const SOURCES = Object.freeze({
  wash: {
    url: "https://tools.electroluxprofessional.com/Mirror/Doc/ELS/IN/IN_438917550EN_WH6-7-WH6-33_Compass%20Pro_EN.pdf?version=1672962737#page=11",
    supports:
      "Electrolux Professional WH6-33 washer-extractor. Wash 40 rpm and 50 dB(A) pressure, spin 1007 rpm and 66 dB(A) pressure. Reference machine only.",
  },
  band: {
    url: "https://www.rexelpoland.com/en/product/band-knife-machine-r1250",
    supports: "Rexel R1250 band length 5.24 m, travel up to 18 m/s.",
  },
  jetFilm: {
    url: "https://www.youtube.com/watch?v=NiC8mmjzBc0",
    supports:
      "Textile TV, Jet Dyeing Machine and Working Principle. Description of winch and fabric circulation only.",
  },
  sail: {
    url: "https://commons.wikimedia.org/wiki/File:Boat_on_Shitalakshya_River_in_Dhaka,_Bangladesh.jpg",
    supports: "Shitalakshya country boat. Sail and hull reference only.",
  },
  bdNoise: {
    url: "https://www.banglajol.info/index.php/JESNR/article/view/32187/21716",
    supports:
      "Mirzapur daytime workplace averages in dB (weighting and distance unassigned): textile 81.5, cotton 104.2, spinning 95.9, jute 90.5, knit and garment 89.25, knitting 83.5.",
  },
  bdJute: {
    url: "https://agris.fao.org/search/en/providers/122479/records/6471e4d577fd37171a704a7d",
    supports:
      "Bangladesh jute-industry section readings, including 107 dB(A) weaving and 82 dB(A) softening",
  },
  indiaTextile: {
    url: "https://dgfasli.gov.in/en/public/Admin/Cms/NewsLetter/656068753c5ef8.83044899.pdf",
    supports:
      "DGFASLI Kanpur table 3 in dB(A): card passage 94.4, between ring frames 94.4, near air jets 90.5, between jets 91.6, loom maximum 103. Section references only.",
  },
  jukiLockstitch: {
    url: "https://juki.com/pub/media/wysiwyg/products/DDL9000CSeries_manual.pdf#page=5",
    supports:
      "JUKI DDL-9000C 5,000 stitches/min and 81.5 dB(A) at the workstation",
  },
  jukiOverlock: {
    url: "https://www.juki.co.jp/industrial_e/products_e/apparel_e/overlock_e/detail.php?cd=MO-6800S_E",
    supports:
      "JUKI MO-6800S 7,000 stitches/min and the maker's low-noise/low-vibration design claim",
  },
  rieter: {
    url: "https://www.rieter.com/products/systems/ring-spinning-machines/ring-spinning-machine-g-38",
    supports:
      "Rieter G 38 spindle speed up to 28,000 rpm with high-speed package and delivery speed up to 40 m/min",
  },
  bdFactoryVideo: {
    url: "https://www.youtube.com/watch?v=C4BZ4Gb0kVw",
    supports:
      "Inside a Bangladesh Garment Factory, garmentsknowledgebd. Process context only. recording was read by title/description, not heard or downloaded",
  },
  bdSewingVideo: {
    url: "https://collectivestudioltd.com/videos/sewing-floor-narayanganj",
    supports:
      "Narayanganj sewing-floor walk-through; the page states the clip has no sound, so it is visual/process evidence only",
  },
  transformer: {
    url: "https://cms.eirgrid.ie/sites/default/files/publications/EirGrid-Evidence-Based-Environmental-Study-8-Noise.pdf#page=28",
    supports:
      "Transformer hum at twice line frequency with harmonics at 100/120 Hz and above",
  },
  pump: {
    url: "https://pure.tue.nl/ws/files/3411209/423649.pdf#page=138",
    supports:
      "TU Eindhoven p.138: pump pipe pressure peaks at 145 and 290 Hz. Airborne transfer assumed.",
  },
  cooling: {
    url: "https://www.lenntech.com/Data-sheets/Marley-MD-TS-10-L.pdf#page=40",
    supports:
      "Cooling-tower sound reduction of about 7 dB(A) at two-thirds fan speed and 10 dB(A) at half speed, and 5 to 6 dB(A) per distance doubling",
  },
  generator: {
    url: "https://mmenergy.bg/en/products/dizel-generatori/arken-ark-b-500-n5/",
    supports: "500 kVA diesel generator rating of 85.2 dB(A) at 7 m (canopied)",
  },
  generatorQuiet: {
    url: "https://www.fengqiair.com/en/generators/qas/qas-500/",
    supports: "A quieter 500 kVA generator example rated 69 dB(A) at 7 m",
  },
  ambient: {
    url: "https://www.sciencedirect.com/science/article/pii/S0048969726007692",
    supports:
      "Dhaka soundscape medians of 65.0 dB(A) daytime and 59.6 dB(A) nighttime",
  },
  traffic: {
    url: "https://ewsdata.rightsindevelopment.org/files/documents/24/ADB-42169-024_MW6Ze0n.pdf",
    supports:
      "Bangladesh road-noise reference of about 70 dB(A) day and 60 dB(A) night in commercial areas",
  },
  foliage: {
    url: "https://www.jstage.jst.go.jp/article/souonseigyo1977/24/4/24_4_268/_article/-char/en",
    supports:
      "Wind-in-foliage spectrum concentrated through 100 to 1000 Hz with high-frequency loss as distance increases",
  },
  cart: {
    url: "https://www.excar.com.cn/sale-52503287/enclosed-utility-cart-rear-cargo-box-with-48v-trojan-battery-for-long-range-and-high-climbing-capaci.html",
    supports: "Electric utility cart example with a 24 km/h maximum speed",
  },
  launch: {
    url: "https://www.youtube.com/watch?v=A81kUjBUerw",
    supports:
      "Ruposhi TV, Lost Launches of Bangladesh, river engine context; description was read, recording was not heard or downloaded",
  },
  launchHorn: {
    url: "https://www.youtube.com/watch?v=wtaaw8B2y0k",
    supports:
      "Barishal launch departure and horn context; description was read, recording was not heard or downloaded",
  },
  lift: {
    url: "https://facilities.utk.edu/wp-content/uploads/2025/03/UTK_Elevator_Design_Criteria_ADA_01.pdf#page=36",
    supports: "Side-opening elevator door timing of 2.7 seconds",
  },
  ringFilm: {
    url: "https://www.youtube.com/watch?v=i1EO50xVHis",
    supports:
      "Tech Lab Bangladesh, Tonghe ring frame in Bangladesh 1200 spindle. Different make, description only.",
  },
  loomFilm: {
    url: "https://www.youtube.com/watch?v=n5yGxoigxcc",
    supports:
      "Kingtex, FLYING rapier loom running in Bangladesh Textile Mill. Title only.",
  },
  sewFilm: {
    url: "https://www.youtube.com/watch?v=cbK_gvfEp6Y",
    supports:
      "Ha-Meem Group Official, Knit Garments Sewing Floor. Floor context from description only.",
  },
  rotor: {
    url: "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/end-spinning/rieter-r-70-v2-rotor-spinning-machine-brochure-3313-v4-95393-en.pdf#page=9",
    supports:
      "Rieter R 70 v4 rotor provision up to 180000 rpm. Operating point assumed.",
  },
  card: {
    url: "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/fiber-preparation/c-81/rieter-c-81-card-brochure-3586-v1-98697-en.pdf#page=24",
    supports: "Rieter C 81 cylinder 340 to 650 rpm.",
  },
  comber: {
    url: "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/spinning-preparation/rieter-e-90-comber-brochure-3311-v3-96652-en.pdf#page=19",
    supports: "Rieter E 90 maximum 600 nips/min.",
  },
  flyer: {
    url: "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/spinning-preparation/rieter-f-20-f-40-roving-frame-brochure-3310-v2-96623-en.pdf#page=10",
    supports: "F 20/40 mechanical limit 1500 rpm.",
  },
  winding: {
    url: "https://www.rieter.com/products/systems/winding-machines/automatic-package-winding-machine-autoconer",
    supports:
      "Autoconer X6 yarn speed 300 to 2200 m/min. Drum circumference assumed.",
  },
  spin: {
    url: "https://www.sciencedirect.com/science/article/abs/pii/0022460X67901125",
    supports:
      "Noise of rotating spindles and bobbins. Discrete rotation noise and broadband bearing contributions.",
  },
  knit: {
    url: "https://www.mayercie.com/en/circular-knitting-machines/machine-selection/",
    supports:
      "Mayer & Cie circular machines include 25 and 40 rpm limits on 30 inch cylinders.",
  },
  jet: {
    url: "https://archive.epa.gov/compliance/resources/publications/assistance/sectors/web/pdf/textilsn.pdf#page=35",
    supports:
      "US EPA Textile Industry profile. Water jets 400 to 600 and air jets 800 to 1000 picks/min.",
  },
  picker: {
    url: "https://downloads.unido.org/ot/47/93/4793127/10001-15000_12227.pdf#page=40",
    supports:
      "UNIDO China textile mill noise report. Picker impacts around 2 and 4 kHz on shuttle loom.",
  },
  bartack: {
    url: "https://www.juki.co.jp/industrial_e/products_e/apparel_e/lether_e/non_tacking_e/detail.php?cd=LK-1900CH_LK-1900CW_E",
    supports: "JUKI LK-1900C maximum 3300 stitches/min.",
  },
  hum: {
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10655985/",
    supports:
      "Dry transformer measured FFT Fig. 3B, 100 through 500 Hz in 100 Hz steps.",
  },
  compressor: {
    url: "https://www.atlascopco.com/content/dam/atlas-copco/compressor-technique/industrial-air/documents/brochures/ga-30-45plus-2935089241-lr.pdf#page=8",
    supports:
      "Atlas Copco GA 30+ pressure variant 100, workstation 66 dB(A), uncertainty 3 dB.",
  },
  power: {
    url: "https://www.fgwilson.com/en_GB/products/new/fg-wilson/diesel-generators/large-range-800-kva/127281.html",
    supports:
      "FG Wilson P1100-1, 1 MVA prime, 50 Hz at 1500 rpm. Separate reference from acoustic canopy.",
  },
  utility: {
    url: "https://indesore.com/Sustainability/Audit%20Report/EMP%20Report.pdf#page=91",
    supports:
      "Indesore Sweater Bangladesh EMP. Separate room for boiler and generator, compressor noise context.",
  },
  truck: {
    url: "https://testcv.tatamotors.com/assets/cv/files/investors/2023/12/20F-2005.pdf#page=31",
    supports: "Tata LPS 3516 TC EX six cylinder diesel reference.",
  },
  van: {
    url: "https://cv.tatamotors.com/blogs/what-is-the-mileage-of-tata-407-truck",
    supports:
      "Tata 407 commercial vehicle proxy, four cylinders and 1400 to 1500 rpm torque band.",
  },
  diesel: {
    url: "https://www.cummins.com/en-na/engines/products/kta19-ccec?v=746",
    supports:
      "Cummins KTA19-M3 continuous 1800 rpm, six cylinders, four-stroke.",
  },
  outboard: {
    url: "https://global.yamaha-motor.com/business/outboards/products/2st/40-25/",
    supports: "Yamaha two-cylinder two-stroke 25 hp at 5000 rpm.",
  },
  floor: {
    url: "https://www.sciencedirect.com/science/article/pii/S0003682X15001747",
    supports:
      "Footstep sounds synthesis. Shoe contact and material-dependent solid and aggregate models.",
  },
  access: {
    url: "https://transmittersolutions.com/wp-content/uploads/2016/11/Prima-Nexus-readers.pdf#page=4",
    supports: "Prima Nexus. Short grant beep and longer error beep.",
  },
  turn: {
    url: "https://www.boonedam.com/products/tripod-turnstiles/trilock-900",
    supports: "Boon Edam Trilock 900 three arms, one third turn per passage.",
  },
  door: {
    url: "https://www.mdpi.com/2071-1050/12/21/8924",
    supports:
      "Elevator noise and vibration study. Door impacts, friction, motor and arrival alarm.",
  },
  bird: {
    url: "https://avifauna.hkbws.org.hk/species/0400/047400",
    supports:
      "Oriental magpie-robin. Variable high calls down to 2 kHz and pre-dawn singing. Species choice illustrative.",
  },
  river: {
    url: "https://sonicdictionary.duke.edu/exhibits-pages/freshwater.html",
    supports:
      "Duke Sonic Dictionary, Freshwater. Above-water context only, descriptions read, audio unheard.",
  },
  office: {
    url: "https://arxiv.org/abs/2305.01762",
    supports:
      "Sound in occupied open-plan offices. Speech, impact noise and effect of carpeting.",
  },
  food: {
    url: "https://publications.ibpsa.org/proceedings/bs/2021/papers/bs2021_31085.pdf#page=2",
    supports:
      "IBPSA canteen study. Empty kitchen and ventilation background, busy room approximately 72 to 73 dB(A).",
  },
});
for (const source of Object.values(SOURCES)) {
  if (source.url.includes("youtube.com")) source.heard = false;
  Object.freeze(source);
}
export const SOUND_SOURCE_INDEX = SOURCES;

// Every row specifies its physical clock separately from audible resonances.
// Reference levels are mix anchors, never a calibration of the visitor's SPL.
const valid = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
export function validateSound(s) {
  if (
    !s.label ||
    !s.sources?.length ||
    s.sources.some((x) => !x?.supports || !/^https:\/\//.test(x.url))
  )
    throw Error("missing source or description");
  if (
    !valid(s.rateHz, 0.01, 10000) ||
    !s.speed?.unit ||
    !valid(s.speed.value, 0.01, 1e6) ||
    !valid(s.order, 0.001, 10000) ||
    Math.abs(
      s.rateHz -
        (s.speed.value * s.order) /
          (s.speed.unit.endsWith("/min") || s.speed.unit === "rpm" ? 60 : 1),
    ) > 1e-7
  )
    throw Error("inconsistent speed or order");
  if (
    !valid(s.levelDbA, 20, 120) ||
    !valid(s.distanceM, 0.1, 500) ||
    !s.levelBasis
  )
    throw Error("invalid reference level or distance");
  if (
    !valid(s.startupSec, 0.001, 60) ||
    !valid(s.rundownSec, 0.001, 60) ||
    !valid(s.duration, 0, 30)
  )
    throw Error("invalid envelope");
  if (
    !valid(s.noise, 0, 1) ||
    !valid(s.impact, 0, 1) ||
    !valid(s.tone, 0, 1) ||
    !valid(s.resonance, 25, 9000) ||
    !valid(s.band?.[0], 1, 8000) ||
    !valid(s.band[1], s.band[0] + 1, 12000) ||
    !s.spectrum?.length ||
    s.spectrum.some(
      (p) => !valid(p.ratio, 0.01, 10000) || !valid(p.levelDb, -100, 0),
    )
  )
    throw Error("invalid spectrum");
}
const registry = createRegistry("sound kind", validateSound);
const mechanisms = new Map();
const order = (value, unit = "rpm", multiple = 1, basis = "design") => ({
  value,
  unit,
  multiple,
  basis,
});
const rated = (value, unit = "rpm", multiple = 1) =>
  order(value, unit, multiple, "published reference, not installed speed");
const cycles = (value, unit = "cycles/s") => order(value, unit);
const needle = (n) => order(n, "stitches/min");
const pick = (n) => order(n, "picks/min");
const extraSources = (key) => {
  const fact = kindOf(key);
  return fact.source
    ? [
        Object.freeze({
          url: fact.source,
          supports:
            fact.model +
            (fact.ratedSpeed
              ? " rated throughput or line speed."
              : " model reference only."),
        }),
      ]
    : [];
};
// The level, distance, attack, coast and noise colour are shared only for
// machines with the same mechanism. Source notes specify the exceptions.
function register(keys, label, speed, db, refs, shape, options = {}) {
  const { value, unit, multiple, basis } = speed;
  const [startupSec, rundownSec, low, high, resonance, noise, impact, tone] =
    shape;
  const rateHz = (value * multiple) / (/\/min$|^rpm$/.test(unit) ? 60 : 1);
  const harmonics = options.harmonics ?? [0, -7, -13, -19];
  const spectrum = Object.freeze(
    harmonics.map((levelDb, i) => Object.freeze({ ratio: i + 1, levelDb })),
  );
  const sources = refs.split(" ").map((key) => SOURCES[key]);
  const profile = registry.define(keys.split(" ")[0], {
    label,
    rateHz,
    speed: Object.freeze({ value, unit, basis }),
    order: multiple,
    levelDbA: db,
    distanceM: options.distance ?? 1,
    levelBasis: options.level ?? "design dB(A) and distance",
    startupSec,
    rundownSec,
    envelopeBasis: "design seconds",
    spectrum,
    band: Object.freeze([low, high]),
    resonance,
    noise,
    impact,
    tone,
    character: options.character ?? "mechanical",
    duration: options.duration ?? 0,
    note:
      options.note ??
      "Design spectrum, timing and level except where a source specifies them.",
    sources: Object.freeze(sources),
  });
  for (const key of keys.split(" ")) {
    if (mechanisms.has(key)) throw Error("Duplicate sound for " + key);
    const ratedSpeed = kindOf(key).ratedSpeed;
    const entry = Object.freeze({
      ...profile,
      machineKey: key,
      ratedSpeed,
      sources: Object.freeze([...sources, ...extraSources(key)]),
    });
    validateSound(entry);
    mechanisms.set(key, entry);
  }
}
// Seconds up/down, lower/upper noise edges and impact resonance in Hz,
// then noise, impact and harmonic weights.
const rollers = [0.85, 1.2, 90, 2600, 410, 0.37, 0.18, 0.46],
  spindle = [2.6, 4, 180, 6500, 1500, 0.45, 0.045, 0.55],
  head = [0.16, 0.22, 330, 6200, 1850, 0.21, 0.76, 0.39],
  shed = [0.75, 1.1, 170, 5900, 1150, 0.32, 0.94, 0.27],
  hydraulic = [0.15, 0.4, 65, 3200, 190, 0.18, 1, 0.13],
  blower = [1.9, 3.2, 65, 2400, 510, 0.74, 0.05, 0.21],
  liquid = [1.1, 1.65, 85, 3600, 660, 0.69, 0.14, 0.26],
  cutter = [0.42, 0.73, 200, 6700, 2350, 0.47, 0.43, 0.34],
  testRig = [0.21, 0.32, 110, 3100, 720, 0.31, 0.28, 0.38];
const mill = "bdNoise indiaTextile",
  line = "bdNoise sewFilm",
  wet = "bdNoise utility";
register(
  "plucker cleaner garnett",
  "Opening beater",
  order(720, "rpm", 6),
  86,
  mill,
  cutter,
);
register("mixer", "Blending paddles", order(180, "rpm", 4), 80, mill, rollers);
register(
  "card",
  "C 81 cylinder",
  order(540),
  94.4,
  "card indiaTextile bdNoise",
  rollers,
  {
    level:
      "Kanpur card passage, distance assumed. C 81 speed chosen within range.",
  },
);
register("coiler", "Sliver coiler", order(300), 76, mill, rollers);
register("draw screwgill", "Draft rollers", order(1500), 84, mill, rollers);
register("lap ribbonlap lapping", "Lap roll", order(240), 80, mill, rollers);
register(
  "comber",
  "E 90 nip",
  rated(600, "nips/min"),
  88,
  "comber indiaTextile",
  shed,
);
register("flyer", "F 40 flyer", rated(1500), 86, "flyer indiaTextile", spindle);
register(
  "spindles",
  "G 38 high-speed spindle",
  rated(28000),
  94.4,
  "rieter spin indiaTextile bdNoise ringFilm",
  spindle,
  {
    level:
      "Kanpur between ring frames, distance assumed. Reference maximum only.",
  },
);
register(
  "compactring twister doubler",
  "Twisting spindle",
  order(15000),
  92,
  "spin indiaTextile ringFilm",
  spindle,
);
register("rotor", "R 70 rotor", order(105000), 90, "rotor bdNoise", spindle);
register(
  "jetframe vortex airtexture commingler",
  "Air texturing and jet suction",
  order(2900),
  85,
  "bdNoise spin",
  blower,
);
register(
  "winder precisionwinder copwinder",
  "Grooved winding drum",
  order(1500, "m/min", 1 / 0.3),
  83,
  "winding bdNoise",
  rollers,
  { note: "Assumed 0.30 m circumference. One turn per wrap." },
);
register(
  "directwarper sectionalwarper jutebeamer",
  "Warp beam",
  order(400),
  84,
  mill,
  rollers,
);
register(
  "shuttleloom shuttlelabel sackingloom hessianloom backingloom",
  "Shuttle and picker",
  pick(210),
  103,
  "picker bdJute indiaTextile",
  [0.67, 1.08, 1000, 5500, 2000, 0.18, 1, 0.11],
  {
    character: "picker",
    level:
      "Kanpur loom maximum proxy, distance assumed. Bangladesh jute weaving reached 107.",
  },
);
register(
  "rapierloom dobbyloom jacquardloom preformloom",
  "Rapier and reed",
  pick(480),
  96,
  "loomFilm indiaTextile",
  shed,
);
register("projectileloom", "Projectile return", pick(330), 97, mill, shed);
register(
  "airjetloom",
  "Air jet and beat-up",
  rated(1000, "picks/min"),
  91.6,
  "jet indiaTextile",
  [0.6, 0.89, 420, 6800, 1350, 0.54, 0.82, 0.2],
  { level: "Between air jets in Kanpur, distance assumed." },
);
register(
  "waterjetloom",
  "Water jet insertion",
  rated(600, "picks/min"),
  90,
  "jet indiaTextile",
  liquid,
);
register(
  "circular",
  "Cylinder feed passes",
  order(25, "rpm", 72),
  83,
  "knit bdNoise",
  rollers,
  { note: "Assumed 72 feeds per turn at a published cylinder speed." },
);
register(
  "flat warpknit crochetframe needleloom needlelabel",
  "Needle bed",
  order(960, "strokes/min"),
  85,
  mill,
  shed,
);
register(
  "needler",
  "Needle punching",
  order(1400, "strokes/min"),
  92,
  mill,
  shed,
);
register(
  "braider",
  "Carrier crossings",
  order(180, "rpm", 8),
  84,
  mill,
  rollers,
);
register(
  "spunbond meltblown wetspinner dryspin extruder filmline",
  "Extrusion drive",
  order(120, "rpm", 8),
  82,
  wet,
  blower,
);
register("godet dty", "Filament godet", order(8000), 85, mill, spindle);
register(
  "chipdryer spraydryer airdryer rfdryer thermosol tunnel ovencure stenter vocunit ozonedestroy chiller",
  "Process fan",
  order(960, "rpm", 6),
  78,
  wet,
  blower,
);
register(
  "fabricinspection",
  "LM79 cloth roller",
  order(kindOf("fabricinspection").ratedSpeed.value, "m/min", 1 / 0.25),
  71,
  "bdFactoryVideo",
  rollers,
  { note: "Rated web speed, design circumference 0.25 m." },
);
register(
  "rollers feeder slashersizing warpdrawin warptying crosslapper laminator rotaryscreen flatbedscreen rotaryprint sanforizer opencompactor tubecompactor raiser squeezer dyejigger coldbatch carousel corrugator cartonfolder boxprint",
  "Feed rollers",
  order(480),
  79,
  mill,
  rollers,
);
register(
  "detector cuttable spreader bagger erector cartonsealer bagcut overhead rail hoist trolley",
  "Conveyor and wheels",
  order(220, "rpm", 2),
  68,
  "bdFactoryVideo",
  rollers,
);
register(
  "sewing",
  "DDL-9000C SMS needle",
  rated(5000, "stitches/min"),
  81.5,
  "jukiLockstitch bdNoise sewFilm",
  head,
  {
    level:
      "JUKI workstation at 5000 sti/min including K=2.5 dB. Distance assumed.",
  },
);
register(
  "overlock",
  "MO-6800S needle and loopers",
  rated(7000, "stitches/min"),
  83,
  "jukiOverlock sewFilm",
  head,
);
register(
  "bartack",
  "LK-1900C tack",
  rated(3300, "stitches/min"),
  80,
  "bartack sewFilm",
  head,
);
register(
  "flatlock coverstitch chainstitch feedoffarm waistband ribattach",
  "Multi-thread needle",
  needle(4500),
  82,
  "jukiOverlock sewFilm",
  head,
);
register(
  "placketsetter pocketsetter beltloop welter jstitch sealtape",
  "Programmed seam",
  needle(3000),
  79,
  line,
  head,
);
register(
  "eyeletbuttonhole buttonsew buttonhole",
  "Button cycle",
  needle(2400),
  77,
  line,
  head,
);
register("quilting embroidery", "Pattern needle", needle(900), 78, line, head);
register(
  "collarturn collarpress press atom-se20c compositepress transferpress baler cottonbaler strapper trimstamp mould filterpress aglet pneumaticrig",
  "Clamp and release",
  cycles(0.65, "strokes/s"),
  83,
  line,
  hydraulic,
);
register("assembly sliderassembly", "Part feed", cycles(3), 76, line, testRig);
register(
  "straightknife eastman-629x",
  "Reciprocating knife",
  order(3000, "strokes/min"),
  83,
  line,
  cutter,
);
register(
  "bandknife rexel-r1250",
  "R1250 blade circuit",
  rated(18, "m/s", 1 / 5.24),
  80,
  "band bdNoise",
  cutter,
);
register(
  "slitter cutter cardinal-534",
  "Continuous knife",
  order(1440),
  80,
  line,
  cutter,
);
register(
  "cnc vector-ix laser screenengraver plotter textileinkjet directgarment thermalprint",
  "Carriage travel",
  cycles(38, "drive Hz"),
  76,
  line,
  rollers,
);
register(
  "grinder knife-sharpener buttondrill lathe mill cncmill shredder",
  "Cutting spindle",
  order(2800, "rpm", 2),
  88,
  mill,
  cutter,
);
register(
  "drum garmentdye",
  "Wash drum lifters",
  rated(40, "rpm", 3),
  50,
  "wash bdNoise",
  [1.4, 2.3, 40, 1200, 115, 0.36, 0.76, 0.2],
  { level: "WH6-33 wash pressure, distance and three lifters assumed." },
);
register(
  "extractor",
  "Spin extraction",
  rated(1007),
  66,
  "wash bdNoise",
  [3, 5, 60, 1700, 130, 0.42, 0.21, 0.61],
  { level: "WH6-33 extraction pressure, distance assumed." },
);
register(
  "pump",
  "Centrifugal blade pass",
  order(1450, "rpm", 6),
  82,
  "pump utility",
  [0.75, 1, 70, 2300, 145, 0.33, 0.09, 0.65],
  {
    note: "Six vanes at 1450 rpm inferred to reproduce 145 and 290 Hz pipe peaks.",
  },
);
register(
  "dosing hplc ro softflow jetdye overflow airflow packagedye beamdye labvessel prepwet mercer printwash scfluid watersoftener",
  "Liquor circulation",
  order(1450, "rpm", 5),
  78,
  "pump bdNoise jetFilm",
  liquid,
);
register(
  "basin equalization jets clarifier scrubber chemicalbinder foamfinisher nebulizer mist",
  "Water and aeration",
  cycles(3, "surges/s"),
  73,
  "river utility",
  [0.75, 1, 140, 4000, 530, 0.87, 0.1, 0.026],
  { character: "water" },
);
register(
  "iron seamseal singe formfinisher loopsteam padsteam yarnconditioner plasma quench",
  "Steam and gas flow",
  cycles(1.7, "pulses/s"),
  72,
  wet,
  [0.12, 0.36, 480, 6800, 1200, 0.95, 0.13, 0.02],
);
register(
  "fan hood booth duct trimbench cad plcrack bodincubator chamber gcms xenon",
  "Cooling or extraction fan",
  order(1080, "rpm", 5),
  62,
  "cooling office",
  blower,
);
register(
  "boiler",
  "Burner draft",
  order(1450, "rpm", 8),
  81,
  "utility cooling",
  [2, 3, 42, 1700, 220, 0.81, 0.11, 0.19],
);
register(
  "compressor",
  "Enclosed screw compressor",
  order(2940, "rpm", 4),
  66,
  "compressor utility",
  [0.88, 1.15, 160, 4200, 885, 0.47, 0.15, 0.43],
  {
    level:
      "GA 30+ workstation, distance assumed. Rotor speed and lobes assumed.",
  },
);
register(
  "coolingtower",
  "Axial blades and falling water",
  order(360, "rpm", 6),
  74,
  "cooling river",
  [3, 4, 95, 3200, 350, 0.78, 0.12, 0.21],
  { distance: 3, character: "water" },
);
register(
  "generator",
  "Generator combustion",
  rated(1500, "rpm", 4),
  85.2,
  "power generator generatorQuiet utility",
  [2, 2.6, 50, 2800, 180, 0.34, 0.57, 0.55],
  {
    distance: 7,
    level:
      "ARK-B 500 N5 canopy at 7 m. Separate FG Wilson speed reference. Eight cylinders and four-stroke firing order assumed.",
  },
);
register(
  "transformer",
  "Magnetostriction",
  rated(50, "grid Hz", 2),
  63,
  "hum transformer",
  [0.14, 0.22, 80, 900, 200, 0.055, 0, 0.93],
  { harmonics: [0, -4, -10, -15, -19] },
);
register(
  "motorbench testbench hooktiming feeddogtiming hvi afis evenness yarnfault hairiness tensile twisttest leastrength reel abrasion pillbox burst crockmeter",
  "Intermittent test drive",
  order(600),
  64,
  "bdNoise office",
  testRig,
);

const engine = [0.67, 0.95, 40, 2300, 146, 0.36, 0.48, 0.66];
register(
  "vehicle-electric-cart",
  "Electric traction drive",
  order(2100, "rpm", 6),
  62,
  "cart",
  [0.32, 0.53, 150, 3250, 900, 0.39, 0.043, 0.46],
  {
    distance: 5,
    note: "24 km/h vehicle example. Assumed six electrical orders.",
  },
);
register(
  "vehicle-truck",
  "Six cylinder diesel",
  order(1200, "rpm", 3),
  78,
  "truck traffic",
  engine,
  { distance: 10 },
);
register(
  "vehicle-van",
  "Covered van four cylinder diesel",
  order(1450, "rpm", 2),
  74,
  "van traffic",
  engine,
  { distance: 10 },
);
register(
  "vehicle-launch",
  "Launch diesel",
  rated(1800, "rpm", 3),
  82,
  "diesel launch launchHorn",
  [1.4, 2, 45, 1800, 135, 0.52, 0.51, 0.56],
  { distance: 20 },
);
register(
  "vehicle-river-craft",
  "Two-stroke outboard",
  rated(5000, "rpm", 2),
  76,
  "outboard launch",
  engine,
  { distance: 15 },
);
register(
  "vehicle-nouka",
  "Country boat wake",
  cycles(0.87, "waves/s"),
  48,
  "sail river foliage",
  [0.86, 1.1, 110, 2800, 460, 0.8, 0.21, 0],
  { distance: 4, character: "water" },
);
register(
  "lift",
  "Lift traction",
  order(960, "rpm", 4),
  58,
  "door lift",
  [0.52, 0.7, 65, 1600, 320, 0.33, 0.06, 0.58],
);
function event(
  id,
  label,
  rate,
  db,
  refs,
  seconds,
  resonance,
  high,
  noise,
  impact,
  character = "strike",
) {
  register(
    id,
    label,
    rate,
    db,
    refs,
    [
      0.005,
      Math.min(0.1, seconds / 3),
      68,
      high,
      resonance,
      noise,
      impact,
      character === "beep" ? 0.82 : 0,
    ],
    { duration: seconds, character },
  );
}
event(
  "door",
  "Sliding door and latch",
  cycles(1),
  70,
  "door",
  0.94,
  245,
  3300,
  0.49,
  0.95,
  "slide",
);
event(
  "lift-door",
  "Lift leaves",
  cycles(1 / 2.7),
  61,
  "lift door",
  2.7,
  390,
  2400,
  0.32,
  0.6,
  "slide",
);
event(
  "turnstile",
  "Ratchet",
  cycles(3, "clicks/s"),
  61,
  "turn",
  0.78,
  1280,
  4900,
  0.22,
  0.95,
);
event(
  "card-reader",
  "Grant",
  cycles(1740, "Hz"),
  59,
  "access",
  0.103,
  1740,
  4400,
  0.01,
  0,
  "beep",
);
event(
  "deny",
  "Reject",
  cycles(480, "Hz"),
  62,
  "access",
  0.29,
  480,
  3000,
  0.035,
  0,
  "beep",
);
event(
  "arrival",
  "Lift arrival",
  cycles(880, "Hz"),
  60,
  "door",
  0.39,
  880,
  3200,
  0.01,
  0,
  "beep",
);
for (const [surface, db, hz, cutoff, noise, impact] of [
  ["concrete", 57, 213, 3300, 0.44, 0.85],
  ["tile", 59, 840, 5000, 0.29, 0.94],
  ["grass", 46, 122, 4400, 0.91, 0.18],
  ["metal", 64, 1370, 6400, 0.27, 1],
  ["wood", 54, 334, 2100, 0.3, 0.82],
])
  event(
    "footstep-" + surface,
    surface,
    cycles(1.9, "steps/s"),
    db,
    "floor",
    0.32,
    hz,
    cutoff,
    noise,
    impact,
    "step",
  );

function place(key, refs, db, rate, low, high, hz, character, distance = 1) {
  register(
    "ambient-" + key,
    key,
    cycles(rate, "events/s"),
    db,
    refs,
    [0.72, 1.1, low, high, hz, 0.8, character === "birds" ? 0.9 : 0.12, 0],
    { character, distance },
  );
}
place("wind", "foliage", 48, 0.35, 100, 1000, 340, "wind");
place("river", "river", 52, 1.25, 130, 3800, 630, "water");
place("road", "ambient traffic", 55, 0.54, 55, 1130, 220, "traffic", 20);
place("birds", "bird", 47, 0.42, 1800, 5600, 2600, "birds", 5);
place("canteen", "food", 70, 3.8, 210, 4200, 2400, "crowd");
place("office", "office", 49, 1.7, 125, 2600, 1300, "crowd");
place(
  "crowd-sewing",
  "sewFilm bdNoise office",
  67,
  4.2,
  190,
  3400,
  840,
  "crowd",
);
// No evidence establishes an audible prayer call at a particular campus.
// An unknown or passive subject must never acquire a motor from its title.
const silent = new Set(
  "bales sparkdetector cans rack tank bin valves silo spinbeam creel rollrack table cabinet exchanger mannequin busbar legform drain filter racks board display switchgear capacitorbank syncpanel economizer gate weldbench dock bench scale spectro lightbox meter digitizer ticket lighttable perspirometer elmendorf ftir uvvis jute-moisture analyzer cutting-table".split(
    " ",
  ),
);
const titles = [
  [
    /\b(?:pre-cleaner|opener and cleaner|cleaner \(beater|bale breaker|floss opener)/,
    "cleaner",
  ],
  [/\b(?:mixer|mixing tank|blender|agitator|stirrer)\b/, "mixer"],
  [/\b(?:lap former|lapping machine)\b/, "lap"],
  [/\b(?:worsted|woollen) card\b/, "card"],
  [/\b(?:doubling machine|doubling frame)\b/, "doubler"],
  [/\b(?:yarn conditioner|steam and air demonstration)\b/, "yarnconditioner"],
  [/\b(?:carton strapping machine|strapper)\b/, "strapper"],
  [/\b(?:jet dyeing|jet pre-treatment|scouring and bleaching jet)\b/, "jetdye"],
  [/\b(?:package dyeing|package scouring)\b/, "packagedye"],
  [/\b(?:soft-flow dyeing|winch dye)\b/, "softflow"],
  [/\b(?:sample|laboratory) dyeing machine\b/, "labvessel"],
  [/\b(?:dosing pumps?|dye dosing unit)\b/, "dosing"],
  [
    /\b(?:yarn|package|screen|chip|tow|relax|wool|spunlace) dryer\b/,
    "chipdryer",
  ],
  [/\b(?:godets?|kiss roll)\b/, "godet"],
  [/\bdraw-texturing machine\b/, "dty"],
  [/\b(?:cloth baling|steeping|packing) press\b/, "press"],
  [/\bfilter press\b/, "filterpress"],
  [/\b(?:grinder|grinding machine)\b/, "grinder"],
  [/\b(?:drilling machine|bench drill)\b/, "buttondrill"],
  [/\b(?:lathe|centre lathe)\b/, "lathe"],
  [/\b(?:corrugator|single facer)\b/, "corrugator"],
  [/\b(?:rotary die cutter|rag cutter)\b/, "cutter"],
  [/\b(?:conveyor|chute feeder)\b/, "feeder"],
  [/\b(?:automatic reeling|re-reeling)\b/, "reel"],
  [/\b(?:rewinding machine|silk winding machine)\b/, "winder"],
  [
    /\b(?:direct warper|ball warper|warping machine|long-chain beamer)\b/,
    "directwarper",
  ],
  [/\bsectional warper\b/, "sectionalwarper"],
  [/\b(?:sizing machine|squeeze roller)\b/, "slashersizing"],
  [/\b(?:stitching machine|sewing unit)\b/, "sewing"],
  [/\b(?:singeing machine|singeing range)\b/, "singe"],
  [
    /\b(?:desizing|bleaching range|indigo rope dyeing|slasher dyeing)\b/,
    "prepwet",
  ],
  [/\bmercerising\b/, "mercer"],
  [/\b(?:heat-setting machine|stenter|drying tenter)\b/, "stenter"],
  [
    /\b(?:padder|calender|folding machine|rolling machine|padding range)\b/,
    "rollers",
  ],
  [/\bpad-steam\b/, "padsteam"],
  [/\bjigger\b/, "dyejigger"],
  [/\bbeam dyeing machine\b/, "beamdye"],
  [/\bscreen engraver\b/, "screenengraver"],
  [/\brotary screen printer\b/, "rotaryscreen"],
  [/\bflat-bed screen printer\b/, "flatbedscreen"],
  [/\b(?:digital printer|printer-slotter)\b/, "textileinkjet"],
  [/\b(?:steamer|steam ager)\b/, "loopsteam"],
  [/\b(?:drying|curing|carbonising) oven\b/, "ovencure"],
  [/\b(?:sanforiser|sanforizer)\b/, "sanforizer"],
  [/\b(?:raising|sueding|shearing) machine\b/, "raiser"],
  [/\bclarifier\b/, "clarifier"],
  [/\b(?:terry|denim) loom\b/, "rapierloom"],
  [/\b(?:shuttle power loom|power loom with jacquard)\b/, "shuttleloom"],
  [/\b(?:tubular slitting|edge trimmer)\b/, "slitter"],
  [/\btubular compactor\b/, "tubecompactor"],
  [/\bcompactor\b/, "opencompactor"],
  [/\b(?:industrial|belly|lab) washer\b/, "drum"],
  [/\b(?:open-end spinning machine)\b/, "rotor"],
  [/\b(?:flat knitting machine)\b/, "flat"],
  [/\bbutton attaching machine\b/, "buttonsew"],
  [/\b(?:pump training rig|water purification unit)\b/, "pump"],
  [/\b(?:industrial vacuum cleaner|fume hood|spray booth)\b/, "hood"],
  [/\bband knife\b/, "bandknife"],
  [/\btensile tester\b/, "tensile"],
  [/\bwrap reel\b/, "reel"],
  [/\bfabric inspection frame\b/, "fabricinspection"],
  [/\b(?:twist tester)\b/, "twisttest"],
  [/\b(?:abrasion tester)\b/, "abrasion"],
  [/\bpilling tester\b/, "pillbox"],
  [/\blea strength tester\b/, "leastrength"],
  [/\b(?:plotter|pass printer)\b/, "plotter"],
  [/^country boat$/, "vehicle-nouka"],
  [/^passenger launch$/, "vehicle-launch"],
  [/^passenger cart$/, "vehicle-electric-cart"],
  [/^delivery truck$/, "vehicle-truck"],
  [/\b(?:rotor spinning machine|open-end spinner)\b/, "rotor"],
  [/\b(?:balers?|bale press)\b/, "baler"],
  [/\b(?:automatic )?comber\b/, "comber"],
  [/\b(?:yarn )?twister\b/, "twister"],
  [/\bhydro[ -]?extractor\b/, "extractor"],
  [/\b(?:air |extraction |ventilation )fan\b/, "fan"],
  [/\bneedle loom\b/, "needleloom"],
  [/\b(?:die cutting press|atom se20c)\b/, "atom-se20c"],
  [/\b(?:dye liquor|booster|recirculation|feedwater) pump\b/, "pump"],
  [/\b(?:card reader|pass reader)\b/, "card-reader"],
  [/\bturnstile\b/, "turnstile"],
  [/\b(?:passenger|goods|freight) lift\b/, "lift"],
  [/\b(?:washing machine|tumble dryer|garment washer)\b/, "drum"],
  [/\b(?:coverstitch|cover stitch)\b/, "coverstitch"],
  [/\b(?:buttonhole|button hole)\b/, "buttonhole"],
  [/\bbutton sewing machine\b/, "buttonsew"],
  [/\bembroidery machine\b/, "embroidery"],
  [/\b(overlock|serger)\b/, "overlock"],
  [/\bflatlock\b/, "flatlock"],
  [/\b(lockstitch|sewing (?:head|machine))\b/, "sewing"],
  [/\b(?:bar ?tack|bartacking)\b/, "bartack"],
  [/\b(?:ring (?:spinning )?(?:machine|frame)|rieter g ?38)\b/, "spindles"],
  [/\b(?:carding machine|rieter c ?81|carding engine)\b/, "card"],
  [/\b(?:draw frame|drawing frame)\b/, "draw"],
  [/\b(?:flyer|roving|speed) frame\b/, "flyer"],
  [/\b(?:yarn |soft |automatic |cone |package )?(?:re)?winder\b/, "winder"],
  [/\b(?:bale opener|bale plucker)\b/, "plucker"],
  [/\bcircular knitting (?:machine|frame)\b/, "circular"],
  [/\bair[ -]?jet loom\b/, "airjetloom"],
  [/\bwater[ -]?jet loom\b/, "waterjetloom"],
  [/\brapier loom\b/, "rapierloom"],
  [/\bshuttle loom\b/, "shuttleloom"],
  [/\b(?:fabric inspection machine|lm79)\b/, "fabricinspection"],
  [/\b(?:cnc cutter|lectra vector)\b/, "cnc"],
  [/\bstraight knife cutter\b/, "straightknife"],
  [/\bband knife cutter\b/, "bandknife"],
  [/\b(?:air |screw )?compressor\b/, "compressor"],
  [/\bcooling tower\b/, "coolingtower"],
  [/\b(?:diesel |power )?generator(?: set)?\b/, "generator"],
  [/\b(?:distribution |power )?transformer\b/, "transformer"],
  [/\b(?:steam )?boiler\b/, "boiler"],
  [/\b(?:fire|jockey|water|centrifugal|feed) pump\b/, "pump"],
  [/\b(?:aeration tank|aerator)\b/, "basin"],
  [/^clarifier$/, "clarifier"],
  [/^electric cart$/, "vehicle-electric-cart"],
  [/^covered van$/, "vehicle-van"],
];
const aliases = {
  cart: "vehicle-electric-cart",
  nouka: "vehicle-nouka",
  cooling: "coolingtower",
  aeration: "basin",
  equalisation: "equalization",
  "cooling-tower": "coolingtower",
  "sewing-machine": "sewing",
  "overlock-machine": "overlock",
  "ring-spindle": "spindles",
  loom: "shuttleloom",
  "covered-van": "vehicle-van",
  "vehicle-covered-van": "vehicle-van",
  "electric-cart": "vehicle-electric-cart",
  truck: "vehicle-truck",
  van: "vehicle-van",
  launch: "vehicle-launch",
  "river-craft": "vehicle-river-craft",
};
const normalize = (k) =>
  String(k ?? "")
    .trim()
    .toLowerCase();
export function hasSoundDecision(key) {
  return silent.has(key) || mechanisms.has(key);
}
export function soundForMachine(key, title = "") {
  const k = normalize(typeof key === "object" ? key?.key : key);
  if (silent.has(k)) return null;
  const direct = mechanisms.get(k) ?? mechanisms.get(aliases[k]);
  if (direct) return direct;
  const name = normalize(title);
  const literal = mechanisms.get(name.replace(/[\s-]/g, ""));
  if (literal) return literal;
  if (
    !name ||
    /\b(?:room|manual|label|record|log|operator|spare|stand|rack|table|panel|board|guard|sign|house|tool|belt|line|parts|stationery|floor|checklist|kit|building|door)\b/.test(
      name,
    )
  )
    return null;
  return (
    mechanisms.get(titles.find(([pattern]) => pattern.test(name))?.[1]) ?? null
  );
}
export const soundKind = (id) => mechanisms.get(aliases[id] ?? id) ?? null;
export const SOUND_KINDS = Object.freeze(Object.fromEntries(mechanisms));
export const allSoundKinds = registry.all;
