// Independent academic yarn lessons. Registered factory routes remain the
// operational source of truth. A match is deliberately exact and optional so
// a lesson can also stand alone in the academic catalogue.

const exact = (name) =>
  new RegExp(`^(?:${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})$`);

export const YARN = Object.freeze([
  {
    id: "fibre-preparation",
    title: "Fibre preparation for staple-yarn spinning",
    category: "Fibre preparation",
    inputs:
      "Seed cotton or staple-fibre bales with lot identity and quality data",
    outputs:
      "Clean, opened and aligned sliver ready for the selected spinning route",
    lesson:
      "Preparation changes a compressed, variable bale into a controlled sliver. Opening and cleaning remove foreign matter without needless fibre damage, carding separates and aligns fibres, drawing doubles and equalises the sliver, and combing is an optional fine-yarn route that removes short fibres and additional trash.",
    steps: [
      "Inspect bale identity, fibre length, moisture and contamination before opening",
      "Blend and open tufts progressively, then remove trash with the blow-room line",
      "Card the opened fibre into sliver and keep waste streams identified",
      "Draw several slivers together to improve linear-mass evenness",
      "Choose carded delivery or comb, draw and deliver a combed sliver for finer yarn",
    ],
    checks: [
      "bale identity",
      "fibre damage and trash",
      "sliver mass variation",
      "short-fibre removal",
      "route release",
    ],
    references: [
      {
        title: "Fiber Preparation for Spinning, CottonWorks",
        url: "https://cottonworks.com/learning-hub/yarn-manufacturing/fiber-preparation-for-spinning/",
      },
      {
        title: "Introduction to Combing, NPTEL IIT Delhi",
        url: "https://archive.nptel.ac.in/content/storage2/courses/116102038/combing/introduction%20to%20combing.html",
      },
      {
        title:
          "The Cotton Industry in the United States, USDA Economic Research Service",
        url: "https://www.ers.usda.gov/media/7812/aer-739.pdf?v=60922#page=45",
      },
    ],
    match: exact("Carding"),
  },
  {
    id: "cotton-spinning",
    title: "Cotton staple spinning and route choice",
    category: "Cotton spinning",
    inputs:
      "Prepared carded or combed cotton sliver, approved count and twist target",
    outputs:
      "Cleared cotton yarn in a package for winding, doubling, dyeing or fabric formation",
    lesson:
      "Cotton spinning converts sliver into yarn by drafting fibres to the required linear density and inserting cohesion. Ring spinning adds twist with a traveller and builds a bobbin. Rotor spinning opens the sliver and collects fibres in a rotor groove. Air-jet spinning drafts sliver and uses air to wrap fibres around a core. The route must match the count, hand, strength, hairiness, productivity and end use.",
    steps: [
      "Select carded or combed sliver and confirm count, blend and moisture targets",
      "Draft the sliver or roving to the required linear density",
      "Insert twist by ring, rotor or air-jet method and monitor end breaks",
      "Wind yarn with clearing and package identification",
      "Compare evenness, imperfections, hairiness, strength and elongation with the specification",
    ],
    checks: [
      "route and count",
      "draft and twist",
      "end-break rate",
      "package build",
      "yarn quality",
    ],
    references: [
      {
        title: "Yarn Spinning, CottonWorks",
        url: "https://cottonworks.com/learning-hub/yarn-manufacturing/yarn-spinning/",
      },
      {
        title: "Yarn Manufacture II syllabus, NPTEL IIT Delhi",
        url: "https://archive.nptel.ac.in/content/syllabus_pdf/116102038.pdf#page=2",
      },
      {
        title:
          "Comparing Quality Parameters of Yarn Produced by Ring, Rotor, and Compact Spinning System, Bangladesh University of Textiles",
        url: "https://eujournal.org/index.php/esj/article/view/11723/0",
      },
    ],
    match: exact("Ring spinning"),
  },
  {
    id: "cotton-alternative-spinning-routes",
    title: "Cotton alternative routes: rotor and air-jet",
    category: "Cotton spinning",
    inputs:
      "Carded or drawn cotton sliver suitable for open-end or air-jet spinning",
    outputs:
      "Rotor-spun or air-jet yarn with route-specific structure and package form",
    lesson:
      "Alternative cotton routes remove the roving stage used by conventional ring spinning. Rotor spinning separates fibres at an opening roll and deposits them into a rotating rotor groove before withdrawing the yarn. Air-jet spinning drafts a sliver and uses a high-speed air vortex to wrap edge fibres around a straighter core. Both routes favour automation and production rate, while their yarn structure and suitable counts differ.",
    steps: [
      "Prepare a clean, even sliver and set the opening or drafting system",
      "For rotor, open fibres and collect them in the rotor groove before yarn withdrawal",
      "For air-jet, draft the sliver and tune nozzle airflow to form wrapper fibres",
      "Clear faults, doff the package and identify the route and settings",
      "Test yarn structure and end-use performance against ring-spun control yarn where required",
    ],
    checks: [
      "sliver cleanliness",
      "rotor or nozzle condition",
      "delivery and twist",
      "wrapper-fibre formation",
      "comparative yarn tests",
    ],
    references: [
      {
        title: "Yarn Spinning, CottonWorks",
        url: "https://cottonworks.com/learning-hub/yarn-manufacturing/yarn-spinning/",
      },
      {
        title:
          "Numerical Study on the Principle of Yarn Formation in Murata Air-Jet Spinning",
        url: "https://www.jstage.jst.go.jp/article/jte/53/5/53_5_173/_article/-char/ja",
      },
      {
        title:
          "Comparing Quality Parameters of Yarn Produced by Ring, Rotor, and Compact Spinning System, Bangladesh University of Textiles",
        url: "https://eujournal.org/index.php/esj/article/view/11723/0",
      },
    ],
    match: exact("Open-end (rotor) spinning"),
  },
  {
    id: "man-made-fibre-filament",
    title: "Man-made fibre and filament formation",
    category: "Man-made fibre",
    inputs:
      "Polymer chips or prepared polymer solution, spinneret, quench or coagulation medium",
    outputs:
      "Continuous filament yarn, drawn filament, textured yarn or cut staple fibre",
    lesson:
      "Man-made fibres are formed by forcing a polymer melt or solution through a spinneret. Melt spinning cools the extruded filaments and can produce POY or FDY after drawing. Dry spinning evaporates solvent from a dope, while wet spinning coagulates the dope in a bath. Finish application, drawing, heat setting, texturing and cutting turn the as-spun filament into the specified yarn or staple.",
    steps: [
      "Verify polymer moisture, viscosity or solution concentration before spinning",
      "Meter the melt or dope through a clean spin pack and spinneret",
      "Quench, evaporate or coagulate the filaments under the selected route",
      "Apply finish, draw and heat-set to develop orientation and dimensional stability",
      "Wind continuous filament, false-twist texture it, or crimp and cut it as staple fibre",
    ],
    checks: [
      "polymer or dope condition",
      "spinneret cleanliness",
      "filament denier",
      "drawing and heat history",
      "tenacity and elongation",
    ],
    references: [
      {
        title: "Manufactured Fibre Technology, NPTEL IIT Delhi",
        url: "https://nptel.ac.in/courses/116102010?tab=lessons",
      },
      {
        title: "Chemical Technology, Module VIII, NPTEL",
        url: "https://archive.nptel.ac.in/content/storage2/courses/103107082/module8/lecture7/lecture7.pdf#page=7",
      },
      {
        title: "Textured Yarn Technology, NPTEL IIT Delhi",
        url: "https://www.nptel.ac.in/courses/116102053?semester=jan2027",
      },
    ],
    match: exact("Melt spinning"),
  },
  {
    id: "jute-yarn",
    title: "Jute bast-fibre preparation and yarn",
    category: "Jute spinning",
    inputs:
      "Graded retted jute reeds or ribbons, batching emulsion and a yarn specification",
    outputs:
      "Jute sliver and flyer-spun yarn for sacking, hessian, cord or technical textile use",
    lesson:
      "Jute is a long bast fibre whose mesh and stiffness require a distinct long-staple route. Retting loosens the bark and pectins, then batching, oil-in-water emulsion, softening and conditioning make the reeds pliable. Breaker and finisher cards split the mesh into spinnable fibres. Screw-gill drawing equalises the sliver before flyer spinning inserts twist and winds the yarn.",
    steps: [
      "Grade the retted fibre and record moisture, colour, root content and strength",
      "Apply the batching emulsion, soften the reeds and condition the pile",
      "Break and split the mesh through breaker and finisher cards",
      "Draw the sliver through successive screw-gill passages for alignment and evenness",
      "Flyer-spin, wind and test the yarn for linear density, strength and faults",
    ],
    checks: [
      "retting and moisture",
      "emulsion pickup",
      "card waste",
      "drawn-sliver evenness",
      "jute yarn strength and count",
    ],
    references: [
      {
        title: "Manufacture of Jute, Office of the Jute Commissioner",
        url: "https://jutecomm.gov.in/about-jute/jute-in-india/manufacture",
      },
      {
        title:
          "Mechanical processing of jute fiber and winding, Bangladesh University of Textiles",
        url: "https://www.butex.edu.bd/wp-content/uploads/2023/08/ICTSE-126.pdf#page=5",
      },
      {
        title:
          "Comparative metagenomics and microbial dynamics of jute retting environment, Bangladesh Jute Research Institute",
        url: "https://pubmed.ncbi.nlm.nih.gov/37204507/",
      },
    ],
    match: exact("Jute carding: breaker and finisher"),
  },
  {
    id: "wool-yarn-routes",
    title: "Woollen and worsted yarn routes",
    category: "Wool spinning",
    inputs:
      "Classed greasy wool, scouring liquor and a woollen or worsted yarn specification",
    outputs:
      "Woollen yarn with a lofty random fibre arrangement or worsted yarn with aligned fibres",
    lesson:
      "Both wool routes start with sorting and scouring. The woollen route cards the shorter, more crimped fibre blend into a lofty web and spins it with a soft, bulky character. The worsted route adds gilling and combing to remove noil and align the longer fibres before drawing and spinning a smoother, stronger yarn. Carbonising is used when vegetable matter must be removed from the woollen feed.",
    steps: [
      "Class fleeces by fibre diameter, length, colour and contamination",
      "Scour, recover grease where practical and dry the wool to a controlled regain",
      "For woollen yarn, blend, oil and card the fibres before mule or ring spinning",
      "For worsted yarn, card, gill and comb to remove noil and align the top",
      "Draw, spin and test the chosen yarn for evenness, strength, handle and bulk",
    ],
    checks: [
      "classing",
      "scour cleanliness and regain",
      "vegetable-matter removal",
      "top alignment or woollen loft",
      "yarn handle and strength",
    ],
    references: [
      {
        title:
          "How Wool Is Made: Processing and Manufacturing, The Woolmark Company",
        url: "https://www.woolmark.com/industry/product-development/wool-processing",
      },
      {
        title: "Wool Processing, Woolwise educational resource",
        url: "https://www.woolwise.com/educational-resources/sheep-crc-educational-resources/wool-processing/",
      },
      {
        title:
          "Wool and Allied Fibre Spinning curriculum, Dhaka University of Engineering & Technology",
        url: "https://www.duet.ac.bd/storage/curriculum-rules/2022-11-13_1668327659_240.pdf#page=56",
      },
    ],
    match: exact("Gilling and combing"),
  },
  {
    id: "silk-reeling-and-throwing",
    title: "Silk cocoon reeling and thrown yarn",
    category: "Silk yarn",
    inputs:
      "Sorted silk cocoons, hot-water cooking system and a reeled-silk yarn specification",
    outputs:
      "Continuous raw silk, thrown silk yarn and spun silk from reeling waste",
    lesson:
      "Silk is obtained as a continuous fibroin filament rather than prepared as a staple sliver. Stifling preserves the cocoon, cooking softens sericin, and reeling combines filaments from several cocoons while controlling denier and cohesion. Re-reeling standardises the package. Throwing then winds, doubles, twists, sets and rewinds silk to make yarn for warp, weft or special effects. Floss and pierced-cocoon waste can enter spun-silk preparation.",
    steps: [
      "Receive, weigh and sort cocoons by shell quality and reelability",
      "Stifle and cook cocoons so sericin softens without damaging fibroin",
      "Brush for the filament end, combine the required ends and reel raw silk",
      "Re-reel and test denier, cohesion, cleanliness and winding regularity",
      "Wind, double, twist, set and rewind thrown yarn, while routing waste to spun silk",
    ],
    checks: [
      "cocoon grade",
      "cooking condition",
      "reeling denier",
      "filament cohesion",
      "twist and package quality",
    ],
    references: [
      {
        title: "Silkworm, Banglapedia",
        url: "https://en.banglapedia.org/index.php?title=Silkworm",
      },
      {
        title: "Silk Reeling and Testing Manual, FAO",
        url: "https://www.fao.org/4/x2099e/x2099e07.htm",
      },
      {
        title:
          "Key Components of Sericulture, International Sericultural Commission",
        url: "https://inserco.org/en/key_components",
      },
    ],
    match: exact("Reeling: multi-end basins"),
  },
  {
    id: "textile-recycling-yarn",
    title: "Mechanical and chemical textile-to-fibre recycling",
    category: "Textile recycling",
    inputs:
      "Traceable cutting waste or post-consumer textile, fibre composition and contamination data",
    outputs:
      "Reclaimed staple fibre and yarn, or regenerated filament from a cellulose-rich feed",
    lesson:
      "Recycling route selection starts with composition and contamination. Mechanical recycling sorts by fibre and colour, removes trims, cuts and tears cloth back to fibre, then blends the shorter fibre with compatible virgin fibre before carding and spinning. Chemical cellulose recycling removes contaminants, dissolves cellulose in a suitable solvent and dry-jet wet-spins regenerated fibre. Polyester can follow a separate thermoplastic melt or depolymerisation route.",
    steps: [
      "Identify fibre composition, colour and contamination, then remove trims and metals",
      "For mechanical recycling, cut, tear, dust-extract and grade the reclaimed fibre",
      "Blend short reclaimed fibre with compatible virgin fibre and card, draw and spin",
      "For cellulose recycling, pre-treat and dissolve the cellulose-rich feed before spinning",
      "Test fibre length, strength, blend ratio and yarn quality, and retain the material record",
    ],
    checks: [
      "composition and contamination",
      "trim removal",
      "fibre-length loss",
      "blend or solvent record",
      "recycled yarn quality",
    ],
    references: [
      {
        title:
          "Material circularity of pre-consumer textile solid waste: Learning from Bangladesh, PLOS",
        url: "https://journals.plos.org/sustainabilitytransformation/article?id=10.1371/journal.pstr.0000168",
      },
      {
        title:
          "Chemical fibre-to-fibre recycling, Telaketju / Turku University of Applied Sciences",
        url: "https://telaketju.turkuamk.fi/en/chemical-fibre-to-fibre-recycling/",
      },
      {
        title: "Progress toward Circularity of Polyester and Cotton Textiles",
        url: "https://www.mdpi.com/2673-4079/3/3/376",
      },
    ],
    match: exact("Tearing line of wire cylinders"),
  },
  {
    id: "academic-yarn-overview",
    title: "Academic yarn-process map",
    category: "Yarn science",
    inputs:
      "A fibre or filament feed, a target yarn structure and a named end use",
    outputs: "A justified process route with measurable quality criteria",
    lesson:
      "Yarn engineering begins by identifying whether the feed is staple, continuous filament, long bast fibre or a recoverable waste stream. The route then controls fibre preparation, drafting, twist or filament cohesion, package formation and testing. Use the route lessons to compare process choices before treating a registered floor sequence as a complete factory installation.",
    steps: [
      "Classify the feed by fibre origin, length, fineness, crimp and polymer behaviour",
      "Select preparation and yarn-formation operations that fit the end use",
      "Define the measurable target for count, twist, strength, evenness and appearance",
      "Trace material and quality records through each operation",
    ],
    checks: [
      "feed classification",
      "route rationale",
      "target yarn properties",
      "traceability",
    ],
    references: [
      {
        title: "Manufactured Fibre Technology, NPTEL IIT Delhi",
        url: "https://nptel.ac.in/courses/116102010?tab=lessons",
      },
      {
        title: "Yarn Spinning, CottonWorks",
        url: "https://cottonworks.com/learning-hub/yarn-manufacturing/yarn-spinning/",
      },
      {
        title: "Wool Processing, Woolwise educational resource",
        url: "https://www.woolwise.com/educational-resources/sheep-crc-educational-resources/wool-processing/",
      },
    ],
    match: /^$/,
  },
]);
