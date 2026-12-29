// The section-to-floor table for core/section-fit.js: which compact-park
// floor template does a register section's work, which building form holds
// it, and whether it must stand on the ground in a single-storey building.
// Templates are the nearest of the 64 floors: design values.

const G = true,
  S = false;
// [name pattern, template, form profile, ground]. The first match wins, so
// the narrow patterns come before the broad ones.
export const RULES = [
  // Teaching rooms show the machines of their subject.
  [/wet processing and dyeing teaching/, 22, "teaching", S],
  [/spinning teaching/, 5, "teaching", S],
  [/weaving and knitting teaching/, 17, "teaching", S],
  [/garment and sewing teaching/, 36, "teaching", S],
  [/library|seminar/, 59, "teaching", S],

  // Jute: the Phase 3 mill keeps its own bast-fibre floors.
  [
    /raw jute|jute godown|batching and selection|emulsion plant|jute softener|conditioning piles/,
    7,
    "jute-hall",
    G,
  ],
  [/jute carding|jute drawing/, 8, "jute-hall", G],
  [
    /flyer spinning|spool and cop|dressing and beaming|jute twine/,
    9,
    "jute-hall",
    G,
  ],
  [/hessian|sacking weaving/, 9, "jute-weaving", G],
  [/jute bale press|damping, calendering/, 9, "jute-hall", G],
  [/sack and bag sewing/, 36, "jute-mixed", G],
  [/jute waste baling/, 64, "jute-services", G],
  [/sample loom/, 17, "jute-weaving", G],

  // Effluent, recovery and utilities: their own plant, at grade.
  // Its samples come from the plant it stands beside.
  [/effluent laboratory|environmental/, 63, "plant", G],
  [
    /effluent|sludge|soakpit|neutralis|caustic recovery|sericin recovery|grease recovery|solvent, carbon/,
    63,
    "plant",
    G,
  ],
  [/electrical|electricity|generator|lighting/, 61, "plant", G],
  [
    /humidif|quench air|water heating and steam|compressed|gas supply|vacuum|dust extraction|filter room|water and spray|boiler/,
    62,
    "plant",
    G,
  ],
  [/fire and safety|fire pump/, 64, "plant", G],

  // Garment washing: one ground-floor plant with its dry process, as built in Bangladesh.
  [/dry process|scraping|whisker/, 41, "wet", G],
  [/spray and laser|resin|crinkle/, 42, "wet", G],
  [/ozone/, 45, "wet", G],
  [
    /sample washing|stone handling|washing plant$|washing plant maintenance/,
    43,
    "wet",
    G,
  ],
  [/sweater washing/, 43, "wet", G],
  [/extraction and drying/, 44, "wet", G],
  [/wash quality|shade sorting/, 46, "wet", G],
  [/wash chemical|wash recipe/, 20, "wet", G],

  // Accessory units: each is a small single-storey shed on the estate road.
  [/polybag unit: film/, 10, "extrusion", G],
  [/carton unit: (corrugating|printing)/, 55, "carton", G],
  [/tape dyeing|thread dyeing|thread dye chemical/, 23, "wet", G],
  // Needle looms vibrate like any loom: a single-storey bay of their own.
  [/needle looms|narrow fabric and lace weaving/, 54, "workshop", G],
  [/label unit: (woven|printed)|hang tag unit: tag/, 52, "workshop", S],
  [
    /(button|zipper|hanger) unit: (?!receiving|quality|packing)/,
    53,
    "workshop",
    S,
  ],
  [/(button|zipper|hanger) unit: quality/, 48, "workshop", S],
  [
    /(elastic|sewing thread|lace and narrow fabric) unit: (?!receiving|quality|packing)/,
    54,
    "workshop",
    S,
  ],
  [/polybag unit: bag/, 55, "workshop", S],
  [/unit: receiving/, 55, "workshop", S],
  [/unit: quality/, 57, "workshop", S],
  [/unit: packing/, 51, "workshop", S],

  // Wet processing of fibre, yarn and fabric: ground-floor bays with trenches.
  [
    /colour kitchen|ink kitchen|paste kitchen|dispensing|chemical (and|store)|dye and chemical|acid and detergent|caustic, acid/,
    20,
    "wet",
    G,
  ],
  [/knit dyeing|piece dyeing|fabric dyeing|^dyeing: jet/, 22, "wet", G],
  [
    /rope dyeing|slasher dyeing|package dyeing|yarn dyeing|top dyeing|thread dyeing|tape dyeing|degumming|dye yard|^dyeing:|dye house: (scouring|drying)/,
    23,
    "wet",
    G,
  ],
  [/dye house: soft winding/, 6, "wet", G],
  [
    /pretreatment|pre-treatment|singeing|desizing|scouring|bleach|mercer|carbonising|^cooking$|wool drying/,
    21,
    "scour",
    G,
  ],
  [/fabric turning/, 22, "wet", G],
  [/engraving|screen making/, 24, "print", G],
  [
    /printing: rotary|print line|all-over print|rotary, flat-bed/,
    24,
    "print",
    G,
  ],
  [/spunlace/, 18, "wet", G],
  [/wet-spinning/, 10, "wet", G],
  [/sizing|size kitchen/, 16, "wet", G],
  [/tufting/, 19, "weaving", G],

  // Long finishing ranges: stenters and calenders in long ground bays.
  [
    /stenter|compact|sanfor|skewing|calender|raising|sueding|shearing|surface finishing|milling|decatis|dewatering|relax drying|tarpaulin|coating and laminating/,
    25,
    "wet",
    G,
  ],
  [/slitting and winding/, 25, "warehouse", G],

  // Fibre, opening and spinning: one wide shed in process order.
  [
    /bale receiving|fibre receiving|greasy wool receiving|cocoon receiving|chip receipt|cutting waste receiving/,
    1,
    "warehouse",
    G,
  ],
  [/godown|bale store|waste bale|raw cotton|^fibre store/, 1, "warehouse", G],
  [
    /ginning|laydown|plucking|blending|sorting by colour|wool sorting|stifling|oiling/,
    1,
    "spinning",
    G,
  ],
  [/rag cutting|tearing/, 64, "recovery", G],
  [/blow ?room|worsted carding/, 2, "spinning", G],
  [
    /carding and crosslap|needle-punch|spunbond|meltblown|thermal bonding|fibre opening/,
    18,
    "nonwoven",
    G,
  ],
  [/^drawing$|combing|gilling|lap form/, 3, "spinning", G],
  [/^carding$/, 2, "spinning", G],
  [/roving/, 4, "spinning", G],
  [
    /ring spinning|open-end|rotor|spinning reclaimed|woollen route|floss|pilot and sample spinning/,
    5,
    "spinning",
    G,
  ],
  [/melt spinning|chip drying|take-up/, 10, "extrusion", G],
  [/draw-textur/, 11, "extrusion", G],
  [/reeling: |re-reeling|throwing|sample reeling/, 6, "silk-reeling", G],
  [/mulberry|rearing house/, 1, "silk-rearing", G],
  [
    /winding|doubling|twisting|conditioning and packing|ageing store|grading and packing/,
    6,
    "spinning",
    G,
  ],

  // Weaving: preparation beside a single-storey shed on a solid floor.
  [/warp knitting/, 15, "weaving", G],
  [/rope and net/, 19, "nonwoven", G],
  [
    /warping|beaming|drawing-in|reed and heald|warp beam store|charkha/,
    16,
    "weaving",
    G,
  ],
  [
    /weaving shed|power-loom|handloom|sample weaving|cloth doffing|^weaving$/,
    17,
    "weaving",
    G,
  ],
  [/loom workshop|loom repair|loom accessories/, 60, "workshop", G],
  [
    /grey (fabric |denim )?inspection|greige|burling|cloth inspection|cloth checking|finished (fabric|roll|denim) inspection|silk cloth inspection/,
    27,
    "warehouse",
    G,
  ],
  [
    /grey (fabric |denim )?store|greige .*store|customer lot store|finished customer lot/,
    19,
    "warehouse",
    G,
  ],
  [
    /rolling and packing|finished roll store|finished fabric store|hand calendering/,
    27,
    "warehouse",
    G,
  ],

  // Knitting and garment making: stacked floors, stores and cutting low.
  [/circular|knitting floor|sock knitting/, 12, "knit", S],
  [/knitting quality/, 27, "knit", S],
  [/knitting machine maintenance/, 60, "knit", S],
  [/flat knitting|tights knitting|dial linking/, 14, "knit", S],
  [
    /fabric relaxation|incoming fabric inspection|woven fabric receiving|lingerie fabric receiving/,
    30,
    "garment",
    S,
  ],
  [/spreading/, 31, "garment", S],
  [/die cutting/, 32, "garment", S],
  [/^cutting$|bed linen cutting/, 31, "garment", S],
  [
    /fusing|numbering|bundling|cut-panel|cut panel|send-out|return$|panel receiving|panel inspection|finished panel/,
    33,
    "garment",
    S,
  ],
  [/knit garments|toe closing/, 34, "garment", S],
  [/shirt sewing|lingerie sewing|hemming/, 36, "garment", S],
  [/jeans|trousers/, 37, "garment", S],
  [
    /jacket|workwear|conversion and sewing|cup moulding|bonding and lamination|seam sealing/,
    38,
    "garment",
    S,
  ],
  [
    /embroidery|sequin|screen printing|heat transfer|direct-to-garment|print and embroidery quality/,
    39,
    "garment",
    S,
  ],
  [/sewing mechanics|needle|inline|sock machine/, 40, "garment", S],
  [/underwire|hook-and-eye|hardware/, 48, "garment", S],
  [
    /thread trimming|ironing|pressing|trimming and mending|sock boarding|labelling and finishing|tumbling, length/,
    47,
    "garment",
    S,
  ],
  [
    /measurement and quality|^measurement$|final inspection|fit room|sock turning|finished towel inspection/,
    49,
    "garment",
    S,
  ],
  [/metal detection|pairing|hang-tagging|assortment/, 50, "garment", S],
  [
    /packing and carton|towel folding|lingerie finishing|rolling, packing and cartoning/,
    51,
    "garment",
    S,
  ],
  [
    /carton store|trims|fabric, foam|swatch|duty-paid|^bonded store/,
    55,
    "warehouse",
    G,
  ],
  [
    /finished goods|loading bay|despatch|delivery documents|cloth market|stuffing|container yard|truck parking|docks|warehouse and bonded|cold store|yarn trader|weighbridge|customs examination|fuel and spares/,
    64,
    "warehouse",
    G,
  ],
  [
    /yarn (store|receiving)|weaving yarn store|raw silk|finished yarn store|yarn and cloth store|bobbin and paper tube|^fabric store/,
    6,
    "warehouse",
    G,
  ],

  // Laboratories, design and offices: stacked blocks.
  [/^visitor amenities:/, 59, "office", G],
  [
    /conditioning room|sample preparation|fabric physical|colourfastness|dimensional|flammability|thermal comfort|garment and seam|quality control laboratory|technical textile laboratory|customer lot testing|fabric testing|curing and fastness/,
    57,
    "lab",
    S,
  ],
  [/chemical testing|microbiology|colour measurement|chemistry/, 58, "lab", S],
  [
    /lab-dip|shade lab|colour room|shade approval|physics and colour/,
    26,
    "lab",
    S,
  ],
  [
    /yarn testing|fibre testing|spinning laboratory|fibre and yarn|jute quality|wool and yarn|silk laboratory|reclaimed fibre|in-process quality|incoming (fibre|chip|waste)|fibre and microscopy|lot sample|statistics/,
    56,
    "lab",
    S,
  ],
  [/design|pattern|digitising|artwork|draping|drawing office/, 28, "studio", S],
  [/sample room|proto|sample development/, 29, "studio", S],
  [
    /maintenance|mechanic|workshop|card clothing|roller and cot|spin pack|calibration|repair|engineering room/,
    60,
    "workshop",
    G,
  ],
  [
    /incoming inspection|estate incoming|sample login|login, receipt|reference material|retention|gas cylinder|reagent|block store/,
    57,
    "lab",
    S,
  ],
];

// What a section is when its name says nothing more specific.
export const BY_KIND = {
  gate: [64, "office", G],
  transport: [64, "depot", G],
  receiving: [64, "warehouse", G],
  despatch: [64, "warehouse", G],
  store: [55, "warehouse", G],
  utilities: [62, "plant", G],
  effluent: [63, "plant", G],
  maintenance: [60, "workshop", G],
  inspection: [57, "lab", S],
  laboratory: [57, "lab", S],
  quality: [59, "office", S],
  sample: [29, "studio", S],
  design: [28, "studio", S],
  planning: [59, "office", S],
  office: [59, "office", S],
  welfare: [59, "office", S],
  safety: [59, "office", S],
  teaching: [59, "teaching", S],
};
