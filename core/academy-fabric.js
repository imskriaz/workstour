// Independent academic textile-process lessons.
// Operational routes remain in the campus registers. These records provide a
// teaching taxonomy and only link where a section or machine name is explicit.

const BPI_FABRIC = {
  title:
    "Bangladesh Technical Education Board, Fabric Manufacturing-I syllabus",
  url: "https://bpi.ac.bd/assets/uploads/syllabus/Textile_3RD_SEMESTER.pdf",
};
const BPI_WET = {
  title: "Bangladesh Technical Education Board, Wet Processing syllabus",
  url: "https://bpi.ac.bd/assets/uploads/syllabus/13-Wet_Processing_Technolgy.pdf",
};
const BUTEX_FABRIC = {
  title: "Bangladesh University of Textiles, Fabric Engineering",
  url: "https://www.butex.edu.bd/department-of-fabric-engineering-2/page/4/",
};
const BUTEX_WET = {
  title: "Bangladesh University of Textiles, Wet Process Engineering",
  url: "https://www.butex.edu.bd/department-of-wet-process-engineering-2/",
};
const NPTEL_FABRIC = {
  title: "IIT Delhi NPTEL, Fabric Manufacture-I",
  url: "https://nptel.ac.in/courses/116102005?tab=lessons",
};
const NPTEL_KNIT = {
  title: "IIT Delhi NPTEL, Science and Technology of Weft and Warp Knitting",
  url: "https://onlinecourses.nptel.ac.in/e-learning/preview/noc21_te08",
};
const NPTEL_NONWOVEN = {
  title: "IIT Delhi NPTEL, Nonwoven Technology",
  url: "https://nptel.ac.in/courses/116102014",
};
const NPTEL_PRINT = {
  title: "IIT Delhi NPTEL, Advanced Textile Printing Technology",
  url: "https://onlinecourses.nptel.ac.in/e-learning/preview/noc22_te04",
};
const NPTEL_FINISH = {
  title: "IIT Delhi NPTEL, Textile Finishing",
  url: "https://nptel.ac.in/courses/116102054?tab=lessons",
};
const COTTONWORKS_DENIM = {
  title: "CottonWorks, Denim basics and warp preparation",
  url: "https://cottonworks.com/learning-hub/denim/denim-basics/",
};
const SCHOLARS_WET = {
  title: "University of Scholars, Wet Process Engineering laboratory",
  url: "https://textile.wub.edu.bd/main/wet_process_lab",
};

/** @type {Array<{
 * id: string,
 * title: string,
 * category: string,
 * inputs: string,
 * outputs: string,
 * lesson: string,
 * steps: string[],
 * checks: string[],
 * references: Array<{title: string, url: string}>,
 * match: RegExp,
 * }>} */
export const FABRIC = [
  {
    id: "weaving",
    title: "Weaving: interlace warp and weft",
    category: "weaving",
    inputs: "Prepared warp beam, weft packages, weave plan and loom settings",
    outputs: "Grey woven fabric roll with a traceable loom and lot record",
    lesson:
      "Weaving forms fabric by repeating a controlled interlacement of warp and weft. The loom must keep the shed, insertion, beat-up, let-off and take-up in balance so the planned construction is produced without unsafe yarn breaks.",
    steps: [
      "Verify the warp beam, weft lot, draft, denting plan and loom recipe",
      "Gait the beam, draw ends through heddles and reed, then check the shed",
      "Run at a controlled speed while monitoring stop motions, tension and picks",
      "Inspect the first roll for construction, width, faults and correct lot identity",
    ],
    checks: [
      "warp and weft lot identity",
      "ends per centimetre and picks per centimetre",
      "fabric width and weave construction",
      "warp-stop, weft-stop and selvedge condition",
    ],
    references: [BPI_FABRIC, BUTEX_FABRIC, NPTEL_FABRIC],
    match:
      /(?:weaving shed|terry weaving shed|denim weaving shed|power loom|air[- ]jet loom|rapier loom|shuttle loom|jacquard loom)/i,
  },
  {
    id: "warp-preparation",
    title: "Warp preparation: wind, warp, size and beam",
    category: "warp preparation",
    inputs:
      "Yarn packages, warp plan, beam specification, size recipe and creel",
    outputs:
      "Parallel, tension-controlled and, where required, sized warp beam",
    lesson:
      "Warp preparation converts packages into a uniform sheet that can withstand shedding and beat-up. Winding removes package faults, warping arranges the required ends, and sizing protects yarn surfaces before drawing-in and weaving.",
    steps: [
      "Clear and splice yarn packages, then set the lot and winding tension",
      "Warp the required length and end count by direct, sectional or ball method",
      "Prepare the size, apply the specified pickup and dry the sheet evenly",
      "Beam, lease and record the ends, width, length, tension and recipe",
    ],
    checks: [
      "end count, warp length and beam width",
      "even tension and cross formation",
      "size pickup, moisture and yarn hairiness",
      "beam label, recipe and breakage record",
    ],
    references: [BPI_FABRIC, NPTEL_FABRIC, COTTONWORKS_DENIM],
    match:
      /(?:warping|ball warping|sectional warping|direct warping|sizing(?: and size cooking kitchen| and size kitchen)?|drawing[- ]in and knotting|warp beam)/i,
  },
  {
    id: "warp-preparation-denim-rope",
    title: "Indigo denim warp preparation: rope and slasher routes",
    category: "warp preparation",
    inputs:
      "Cotton warp yarn, ball-warp plan, indigo range recipe and section beams",
    outputs: "Indigo warp sheet with controlled shade, size and beam identity",
    lesson:
      "Denim warp preparation has a route choice. Rope dyeing groups ends into balls for repeated indigo dips, then rebeams them into a sheet. Slasher dyeing feeds section beams through preparation, indigo and sizing in one aligned route.",
    steps: [
      "Form the planned ends into ball warp or load section beams for the selected route",
      "Clean and dye through repeated indigo dips with oxidation between dips",
      "Wash, inspect shade and rebeam rope-dyed yarn into evenly spaced sections",
      "Size the sheet, label each beam and release it to drawing-in and weaving",
    ],
    checks: [
      "indigo shade and penetration across the yarn",
      "rope-to-sheet end order and beam count",
      "size pickup and warp tension",
      "lot, dye-set and beam traceability",
    ],
    references: [COTTONWORKS_DENIM, BPI_FABRIC],
    match:
      /(?:ball warping for rope dyeing|indigo rope dyeing range|slasher dyeing range)/i,
  },
  {
    id: "knitting",
    title: "Knitting: form fabric from intermeshing loops",
    category: "knitting",
    inputs:
      "Knitting yarn, machine program, needle bed or cylinder and take-down setting",
    outputs:
      "Knitted grey fabric or shaped panel with a machine and lot record",
    lesson:
      "Knitting forms a flexible fabric by drawing new loops through existing loops. Weft machines feed courses across a bed or cylinder, while warp machines feed many ends through guide bars. Loop length, yarn tension and take-down govern weight, width and stability.",
    steps: [
      "Confirm yarn count, package condition, machine gauge and approved design",
      "Thread feeders or guide bars and set loop length, take-down and fabric width",
      "Run slowly through the start-up, checking needle action, sinkers and yarn feed",
      "Doff the roll or panel bin, identify the lot and inspect loop and fabric faults",
    ],
    checks: [
      "needle, sinker and feeder condition",
      "loop length, courses and wales",
      "fabric weight, width and spirality",
      "holes, dropped stitches, barre and lot identity",
    ],
    references: [BUTEX_FABRIC, NPTEL_KNIT, BPI_WET],
    match:
      /(?:knitting floor|flat knitting floor|sock knitting|tights knitting|circular knitting|warp knitting for mosquito net|knitting machine)/i,
  },
  {
    id: "nonwovens",
    title: "Nonwovens: form and bond a fibre web",
    category: "nonwovens",
    inputs:
      "Specified staple fibre or polymer, web-forming line, bonding method and product target",
    outputs:
      "Uniform bonded nonwoven roll with measured basis weight and strength",
    lesson:
      "A nonwoven joins fibres without first making a yarn. Fibres are opened and formed into a web, then bonded mechanically, thermally or with a binder. The chosen route links web orientation and bonding energy to the product's strength, absorbency and permeability.",
    steps: [
      "Verify fibre or polymer lot, target basis weight and bonding route",
      "Form and spread the web with the required orientation and width",
      "Bond by needling, hydroentanglement, thermal fusion, adhesive or extrusion",
      "Trim, wind and inspect the roll before releasing it to coating or storage",
    ],
    checks: [
      "basis weight and cross-width uniformity",
      "web orientation and bonding coverage",
      "tensile, tear, thickness and permeability",
      "roll edge, splice and lot identity",
    ],
    references: [NPTEL_FABRIC, NPTEL_NONWOVEN, BUTEX_FABRIC],
    match:
      /(?:needle[- ]punch bonding|spunbond line|meltblown line|thermal bonding line|coating and laminating|nonwoven)/i,
  },
  {
    id: "nonwovens-independent-airlay",
    title: "Air-laid and wet-laid web formation",
    category: "nonwovens",
    inputs:
      "Opened short fibres or pulp, air or water suspension and a forming screen",
    outputs: "Laid fibre web ready for bonding, consolidation and testing",
    lesson:
      "Air-laying disperses dry fibres in an air stream, while wet-laying distributes fibres in water like a paper furnish. Both routes create a web before bonding, and the suspension, drainage and formation conditions control uniformity.",
    steps: [
      "Prepare the fibre length distribution and disperse it in the selected medium",
      "Form the web on the moving screen while controlling basis weight",
      "Drain or settle the web, then transfer it without disturbing formation",
      "Record formation quality before the chosen bonding operation",
    ],
    checks: [
      "fibre dispersion and web formation",
      "basis weight across machine and cross direction",
      "moisture or residual water before bonding",
      "web defects and transfer damage",
    ],
    references: [
      NPTEL_NONWOVEN,
      {
        title:
          "North Carolina State University, Introduction to Nonwovens Products and Processes",
        url: "https://catalog.ncsu.edu/course-descriptions/nw/",
      },
    ],
    match: /^$/,
  },
  {
    id: "dyeing",
    title: "Dyeing: prepare, exhaust, fix and wash",
    category: "dyeing",
    inputs:
      "Prepared textile lot, compatible dye class, recipe, liquor and machine",
    outputs:
      "Level dyed textile with target shade, fastness record and effluent record",
    lesson:
      "Dyeing transfers colour from a controlled liquor to a fibre, yarn or fabric and fixes it at the substrate. Preparation controls absorbency, while pH, temperature, time, liquor ratio and auxiliaries control levelness and fastness.",
    steps: [
      "Identify the fibre, substrate form, shade standard and dye class",
      "Pretreat when required, then load the machine and verify liquor ratio",
      "Add dye and auxiliaries on the approved time, temperature and pH profile",
      "Rinse, soap or wash off unfixed colour, dry and assess the shade",
    ],
    checks: [
      "substrate preparation and absorbency",
      "recipe, pH, temperature and time",
      "shade levelness and colour difference",
      "wash, rubbing and light fastness plus effluent record",
    ],
    references: [BPI_WET, BUTEX_WET, SCHOLARS_WET],
    match:
      /(?:dyeing:|yarn dyeing|fabric dyeing|knit dyeing|package dyeing|jet dyeing|indigo rope dyeing)/i,
  },
  {
    id: "dyeing-independent-natural",
    title: "Natural dyeing: mordant, colour and fastness",
    category: "dyeing",
    inputs:
      "Scoured textile, natural colourant, mordant or depth improver and dye bath",
    outputs:
      "Naturally coloured textile with a recorded recipe and fastness result",
    lesson:
      "Natural dyeing is a controlled extraction and adsorption process. Removing impurities first, selecting a compatible mordant and controlling pH and temperature make colour and fastness reproducible enough for an academic or small-batch process.",
    steps: [
      "Scour the textile and record fibre, mass and absorbency",
      "Extract or prepare the colourant and apply the selected mordant route",
      "Dye at the defined liquor ratio, temperature and time with gentle movement",
      "Rinse, dry, condition and compare shade and fastness against the target",
    ],
    checks: [
      "colourant identity and batch recipe",
      "mordant concentration and pH",
      "shade evenness and colour yield",
      "wash, rubbing and light fastness",
    ],
    references: [
      SCHOLARS_WET,
      {
        title: "NPTEL, Mordanting the Textiles for Natural Dyeing",
        url: "https://archive.nptel.ac.in/content/storage2/courses/116104046/14.pdf",
      },
    ],
    match: /^$/,
  },
  {
    id: "printing",
    title: "Printing: place colour in a defined pattern",
    category: "printing",
    inputs:
      "Prepared fabric or garment, artwork, screen or digital file, print paste or ink",
    outputs: "Patterned textile with fixation, wash-off or cure record",
    lesson:
      "Printing deposits colour locally rather than colouring the whole substrate. A stable design repeat, controlled paste or ink rheology, accurate registration and an appropriate fixation route determine the pattern's definition and fastness.",
    steps: [
      "Approve the artwork, repeat, substrate preparation and colour recipe",
      "Prepare the screen, stencil, rotary unit or digital file and check registration",
      "Apply paste or ink at the specified pressure, speed and coverage",
      "Dry, steam, cure or otherwise fix the colour, then wash or condition as required",
    ],
    checks: [
      "design repeat and screen or file revision",
      "registration, penetration and edge definition",
      "paste or ink viscosity and applied coverage",
      "wash, rubbing and crocking fastness",
    ],
    references: [NPTEL_PRINT, SCHOLARS_WET, BPI_WET],
    match:
      /(?:print(?:ing)? line|screen printing|all[- ]over print|print paste|heat transfer and sublimation|direct[- ]to[- ]garment printing|rotary|flat[- ]bed|digital printing)/i,
  },
  {
    id: "finishing",
    title: "Finishing: set the final fabric performance",
    category: "finishing",
    inputs:
      "Dyed, printed or grey textile, finish recipe, machine settings and target hand",
    outputs:
      "Finished textile with controlled dimensions, handle and performance record",
    lesson:
      "Finishing develops the final appearance, handle, dimensions or service performance after coloration. Mechanical actions such as stentering, compacting, calendering, raising or shearing can be combined with chemical softeners, repellents or cross-linkers.",
    steps: [
      "Confirm the substrate condition, target dimensions, hand and functional specification",
      "Set the stenter, compactor, calender or surface machine to the approved recipe",
      "Apply chemical finish uniformly and dry, cure or heat-set at the required profile",
      "Condition and inspect width, shrinkage, handle, appearance and performance",
    ],
    checks: [
      "finished width, GSM and dimensional stability",
      "temperature, dwell time and finish add-on",
      "handle, shade and surface appearance",
      "performance test and care or release record",
    ],
    references: [NPTEL_FINISH, BUTEX_WET, BPI_WET],
    match:
      /(?:stenter and finishing range|stenter, compactor and folding|sanforising and calendering|surface finishing|silk cloth finishing|pressing and steam forming|compaction)/i,
  },
  {
    id: "finishing-independent-mercerisation",
    title: "Mercerisation: improve cotton lustre and dye affinity",
    category: "finishing",
    inputs:
      "Scoured cotton yarn or fabric, caustic soda solution, tension frame and wash water",
    outputs:
      "Dimensionally controlled mercerised cotton with improved lustre and dye affinity",
    lesson:
      "Mercerisation treats cotton under strong alkali, usually with tension, then washes and neutralises it. The controlled swelling changes fibre morphology and can increase lustre, strength and dye affinity when concentration, temperature, dwell and tension are held to the recipe.",
    steps: [
      "Verify scouring, cotton identity, caustic concentration and tension setting",
      "Impregnate the textile and hold it under the specified tension and dwell",
      "Wash and neutralise thoroughly while controlling dimensional change",
      "Condition and test lustre, width, strength, absorbency and dye uptake",
    ],
    checks: [
      "caustic concentration, temperature and dwell",
      "tension and dimensional stability",
      "neutralisation and residual alkali",
      "lustre, strength, absorbency and dye affinity",
    ],
    references: [
      BUTEX_WET,
      {
        title: "NPTEL, Textile Processing Chemistry: Mercerization",
        url: "https://archive.nptel.ac.in/content/storage2/courses/116104045/lecture2.pdf",
      },
    ],
    match: /^$/,
  },
];
