const source = (title, url, supports) => ({ title, url, supports });

const esquire = source(
  "Esquire Knit Composite, cutting department (Bangladesh)",
  "https://esquire.com.bd/Cutting/",
  "Documents computer marking, automatic spreading and cutting, band knives, bundle cards and plotters.",
);
const urmi = source(
  "Lectra, Urmi Group cutting room case study (Bangladesh)",
  "https://www.lectra.com/sites/default/files/2021-12/customer-story-urmi-en_0.pdf",
  "Identifies linked patternmaking, marker nesting and Vector cutting at Urmi Group.",
);
const lailagroup = source(
  "Laila Group, BDL factory profile (Bangladesh)",
  "https://www.lailagroupbd.com/BDL%20Profile2020%20-10-06-2020.pdf#page=14",
  "Lists manual spreading tables with layer-end cutters and automatic spreading and cutting equipment.",
);
const jagl = source(
  "JAGL, cutting department (Bangladesh)",
  "https://www.joyauto-bd.com/sections/",
  "Documents fabric inspection, CAD equipment, spreading tables and KM cutting machines.",
);
const emon = source(
  "Emon Fashion, manufacturing capabilities (Bangladesh)",
  "https://www.efl.com.bd/capabilities.html",
  "Identifies garment screen printing and embroidery among the factory’s decoration services.",
);
const vertexFusing = source(
  "Vertex RMG division, woven garment process (Bangladesh)",
  "https://vertexgroup.com.bd/vrmg1.html",
  "Places fusing between cutting and sewing in woven tops production.",
);
const fashionPowerFinishing = source(
  "Fashion Power Group, garment finishing (Bangladesh)",
  "https://fpg.com.bd/finishing/",
  "Identifies steam pressing in garment finishing and the inspection before packing.",
);
const fashionPowerMachines = source(
  "Fashion Power Group, machinery list (Bangladesh)",
  "https://fpg.com.bd/wp-content/uploads/2023/07/FPG-Profile-160723.pdf#page=10",
  "Lists a carton binding machine among the group’s garment factory equipment.",
);
const barnali = source(
  "Barnali Textile & Printing Industries, finishing equipment (Bangladesh)",
  "https://barnalitextile.com.bd/finishing.html",
  "Lists vacuum tables and spot-removal machines in the finishing section.",
);
const fashionPower = source(
  "Fashion Power Group, printing and packaging (Bangladesh)",
  "https://fpg.com.bd/printing-packaging/",
  "Identifies polybags, cartons and wrapping as garment shipment packaging.",
);
const towelTex = source(
  "BGMEA member directory, Towel Tex Limited (Bangladesh)",
  "https://www.bgmea.com.bd/member/3997",
  "Identifies terry towels as the factory’s principal export.",
);
const schmale = source(
  "Schmale Durate 670, terry cross-cutting and hemming",
  "https://www.schmale.com/schmaledurate-670",
  "Shows fabric alignment, transverse cutting, label positioning and cross hemming in a modular towel line.",
);

const artwork = {
  principle:
    "The workstation splits artwork into separate ink layers for screen printing. Each stencil receives a shared set of registration marks so that its layer aligns with the other colours. A dark garment may need a white underbase to reproduce the approved colours.",
  control:
    "Inspect the separations at actual size and verify the registration marks, minimum printable line widths and underbase edges. Check the combined impression on the production fabric before releasing the screens.",
  example:
    "Two spot colours over a white underbase require three screens. A 40 mm square in the approved proof outputs at 39.2 mm, a 2% scaling error. Correct the output scale before exposing the screens.",
  handoff:
    "Send the screen room the layer files, ink references, print order, dimensions and placement marks. Keep that revision with the accepted strike-off.",
  sources: [
    emon,
    source(
      "FESPA, Screen separations in printing",
      "https://www.fespa.com/en/news-media/screen-separations-in-printing/",
      "Explains spot-colour stencil separation and registration marks.",
    ),
    source(
      "PRINTING United Alliance, Artwork Separations",
      "https://www.printing.org/docs/default-source/default-document-library/clement_win20app_artseparations.pdf#page=1",
      "Describes the role of a white underbase on dark garments.",
    ),
  ],
};

const textileDesign = {
  principle:
    "Textile CAD establishes the motif, repeat and colourway. A weaving design also assigns weave structures and exports the warp and pick instructions in a form the intended loom can read. A print design carries the repeated image and colour data for the printer.",
  control:
    "Inspect horizontal and vertical repeat joins at production scale. For weaving, check warp and pick counts, float lengths, yarn order and the loom export against a trial piece.",
  example:
    "At 32 picks/cm a 160-pick row repeat spans 5 cm before finishing. A finished swatch measures 4.75 cm per repeat, indicating 5% contraction. Record the result before updating the production construction.",
  handoff:
    "Send sampling the approved repeat, colourway and scale. Attach yarn and construction data to loom files, or separations and strike-off instructions to print files. Retain a swatch against the revision.",
  sources: [
    source(
      "TRU Fabrics, woven dyeing and printing (Bangladesh)",
      "https://trugroup.com.bd/woven-dyeing-printing/",
      "Identifies in-house textile design and fabric printing.",
    ),
    source(
      "Pointcarre, Weave Design and Dobby software",
      "https://pointcarre.com/Dobby-Software.php",
      "Describes cloth construction, yarn and colour definition, and output for loom production.",
    ),
    source(
      "Pointcarre, textile print design software",
      "https://pointcarre.com/Textile-Printing-Software.php",
      "Describes seamless print repeats, prepared colours and print proofing.",
    ),
  ],
};

const digitising = {
  principle:
    "Embroidery digitising turns artwork into ordered needle penetrations. The design assigns stitch direction and spacing, underlay, thread changes and trims so the embroidered image holds its shape on the fabric.",
  control:
    "Test the design on production fabric and backing. Compare dimensions, coverage, registration and puckering with the approved artwork. Review stitch spacing and pull compensation where a design distorts consistently.",
  example:
    "A 30.0 mm satin motif stitches out at 29.2 mm, 0.8 mm narrow. A trial that adds 0.4 mm on each edge gives a symmetric correction to test on the same fabric and backing.",
  handoff:
    "Give the embroidery station the machine file, placement, hoop and backing instructions, thread sequence and approved sew-out. Retain the editable file with the test revision.",
  sources: [
    emon,
    source(
      "Wilcom EmbroideryStudio, pull compensation",
      "https://docs.wilcom.com/embroiderystudio/27/en/OnlineHelp/Quality/stabilizing/stabilizing-16.htm",
      "Explains stitch pull and the roles of compensation, underlay and backing.",
    ),
  ],
};

const cnc = {
  principle:
    "A CNC fabric cutter traces a digital marker with a software-controlled knife. Vacuum holds the lay flat during cutting, and the marker defines contours and construction features such as notches.",
  control:
    "Match the marker revision with the lay ticket. Check top, centre and bottom plies at critical corners and notches. A growing offset through the stack warrants checking ply restraint and knife condition.",
  example:
    "A 120.0 mm cut opening allows ±0.5 mm. Measurements of 119.8, 120.1 and 120.6 mm along the stack show that the last ply exceeds the upper limit by 0.1 mm. Hold the affected lay for diagnosis.",
  handoff:
    "Pass numbered panels to bundling with marker, style, size, roll shade and lay identity. Attach inspection and any recut records.",
  sources: [
    urmi,
    source(
      "Lectra, Vector Fashion iX6 and iX9",
      "https://www.lectra.com/en/fashion/products/vector-fashion",
      "Explains the software-driven cutting head and multi-ply cutting, and identifies the iX6 and iX9 models.",
    ),
    source(
      "Sabah Designers, Gazipur factory",
      "https://sabahdesigners.com/factory.html",
      "Identifies vacuum cutting tables and automated spreading.",
    ),
  ],
};

const bandKnife = {
  principle:
    "A band knife runs a continuous blade through a stationary table. The operator guides a manageable stack of fabric against the blade. An air-cushion table, where fitted, reduces drag on the stack.",
  control:
    "Confirm the pattern orientation and permitted stack height. Compare corresponding edges through the stack, especially after a tight change of direction where the blade or plies can deflect.",
  example:
    "A 68 mm collar feature has a ±0.7 mm tolerance. The top ply is 68.2 mm and the bottom is 67.1 mm. The bottom is 0.2 mm below the limit, indicating a depth-dependent fault.",
  handoff:
    "Send trimmed panels with part, outline revision, shade lot and bundle identity. Keep distorted stacks and misplaced notches aside for recut.",
  sources: [
    esquire,
    source(
      "Rexel, industrial band knives",
      "https://www.rexelpoland.com/en/news-2/band-knife-machine-characteristics_-types_-advantages_-disadvantages",
      "Describes continuous band blades and table configurations including air cushions.",
    ),
  ],
};

const straightKnife = {
  principle:
    "A portable straight knife uses a vertically reciprocating blade and a low baseplate. The plate travels beneath the lay as the cutter follows the marker, keeping the tool supported while it cuts through the stack.",
  control:
    "Check the blade condition and qualified lay height. Match the top and bottom edges at turns and straight runs. A mainly bottom-ply error warrants checking blade lean and ply movement.",
  example:
    "The top and bottom of a 45 mm lay differ by 1.5 mm at a corner. The order allows a 1 mm difference, so the stack is 0.5 mm over the limit at that point.",
  handoff:
    "Number the cut parts and retain size, shade and ply order through bundling. Record isolated parts and replacements against the original bundle ticket.",
  sources: [
    jagl,
    source(
      "Eastman, Blue Streak and Brute straight knives",
      "https://www.eastmancuts.com/manual-cutting/straight-knives/",
      "Documents reciprocating motion, low-profile baseplates and blade choices for stacked fabric.",
    ),
  ],
};

const dieCutting = {
  principle:
    "The press drives a shaped die through the fabric against a cutting pad. Each stroke reproduces a fixed outline suitable for repeated small components.",
  control:
    "Match the die revision to the part and inspect the first-off top and bottom pieces. Attached fibres in the same place can follow a damaged die section or uneven pad.",
  example:
    "A two-cavity die cutting six plies should produce 12 pieces per stroke. If one cavity leaves an uncut corner on both bottom plies, only 10 pass, a first-off yield of about 83%.",
  handoff:
    "Send the next operation the approved part count, material lot, die ID and first-off result. Track replacements and scrap against the cut order.",
  sources: [
    source(
      "Tradesol Engineering Solution, garment accessories equipment (Bangladesh)",
      "https://tradesol.com.bd/tradesol-garment-machines/",
      "Identifies punching and die-cutting equipment for fabric.",
    ),
    source(
      "Atom, swingbeam die-cutting machines",
      "https://atom.it/en/serie/swingbeam-die-cutting-machines/",
      "Describes hydraulic die cutting and adjustments for die height and material resistance.",
    ),
  ],
};

const laser = {
  principle:
    "A focused laser follows a programmed contour without applying blade pressure. Heat can seal a suitable synthetic textile edge, while other materials can shrink, discolour or give unsuitable emissions.",
  control:
    "Verify the material and approved program, and use a first article to check edge colour, complete separation and dimensional change. Check the edge against the intended sewing or bonding operation.",
  example:
    "A 30.0 mm detail with ±0.3 mm tolerance comes out at 29.5 mm, 0.2 mm under the lower limit. Check whether the loss follows the cut path or the material’s response to heat before revising the file.",
  handoff:
    "Route approved pieces to sewing or bonding with the material lot, program revision, quantity and first-off results. Segregate pieces with distorted edges.",
  sources: [
    source(
      "L’Esquire, product development and manufacturing (Bangladesh)",
      "https://esquire.com.bd/l-esquire/",
      "Identifies laser cutting among apparel production capabilities.",
    ),
    source(
      "Trotec, laser processing textiles",
      "https://www.troteclaser.com/en-us/helpcenter/materials/material-usage-hints/material-handling-textiles",
      "Describes the effects of heat and focus on textile edges.",
    ),
    source(
      "Trotec, laser processing foam",
      "https://www.troteclaser.com/en-us/laserable-materials/laser-cutting-foam",
      "Describes contactless foam cutting and identifies applicable materials.",
    ),
  ],
};

const specimen = {
  principle:
    "A laboratory circular cutter removes a disc of a fixed diameter from fabric supported on a cutting pad. The test method specifies disc diameter, orientation, sampling locations and specimen count.",
  control:
    "Distinguish specimen, backing and abradant cutters. Cut the sample flat without stretching it and inspect the circumference for incomplete or damaged edges.",
  example:
    "A 38 mm disc covers about 1,134 mm². Substituting a 40 mm cutter gives 1,257 mm², nearly 11% more area, and the sample may no longer fit the method’s holder.",
  handoff:
    "Give the test operator the disc identifiers, roll and sampling positions, test diameter and conditioning record.",
  sources: [
    source(
      "Grameen Fabrics & Fashions, laboratory (Bangladesh)",
      "https://www.grameenfashions.com.bd/laboratories",
      "Lists abrasion and pilling testing.",
    ),
    source(
      "James Heal, Martindale 900 Series operator’s guide",
      "https://customercare.pptgroup.com/hubfs/Martindale%20900%20series_E_EN.pdf#page=22",
      "Lists a 38 mm Martindale specimen cutter and other fixed diameters.",
    ),
  ],
};

const endCutting = {
  principle:
    "An end cutter severs a spread ply across the width at the lay end. A handheld powered unit can travel along a guided track while the fabric rests flat on the spreading table.",
  control:
    "Check the end marks and guide squareness. Confirm the cut matches the end allowance on both sides and no ply falls short of the marker.",
  example:
    "A 4,000 mm marker plus 20 mm at each end needs a 4,040 mm ply. Readings of 4,040 and 4,028 mm on opposite edges show a 12 mm difference that consumes part of the allowance.",
  handoff:
    "Pass the trimmed lay to cutting with the lay ticket, marker length, ply tally and marked splice or end exceptions.",
  sources: [
    lailagroup,
    source(
      "Rexel OT-1/R, manual fabric end-cutter",
      "https://www.rexelpoland.com/en/product/manual-fabric-end-cutter-ot-1r-",
      "Describes a powered blade and a manually moved cutter in a guide.",
    ),
  ],
};

const spreader = {
  principle:
    "A spreading carriage carries the roll along the table while metered payout and edge guidance lay fabric flat with low tension. The stack is built to the lay plan’s length, facing direction and ply count.",
  control:
    "Match roll, shade and usable width to the lay plan. Check edges at several positions, confirm count and mark defects and splices for the cutter.",
  example:
    "Fifty plies at 12 m with 20 mm allowance at each end require 50 × 12.04 m = 602 m of cloth before splice losses. The stack itself occupies about 12.04 m along the table.",
  handoff:
    "Release the lay with roll lots, marker revision, ply count, facing direction and defect marks. Keep roll identity through cut-panel bundling.",
  sources: [
    esquire,
    source(
      "Lectra, Gerber Spreader for Fashion",
      "https://www.lectra.com/it/node/35",
      "Describes automated tension-free spreading and edge alignment.",
    ),
  ],
};

const spreadingTable = {
  principle:
    "For manual spreading, operators lay fabric against length and edge marks on a flat table and build the lay one ply at a time. The table supports the cloth during alignment and relaxation.",
  control:
    "Confirm facing and usable width with each roll change. Check that every ply covers the full marker after relaxation and mark defects or splices where they intersect planned parts.",
  example:
    "A marker needs 1,580 mm of usable width. With 1,600 mm available, a 24 mm displacement can leave one marker edge short by 4 mm. Realign the displaced ply before cutting.",
  handoff:
    "Give cutting the signed tally, lay-end marks, marker revision, roll/shade identifiers and every splice or excluded area.",
  sources: [
    lailagroup,
    source(
      "Eastman, Blue Jay End Cutting System",
      "https://www.eastmancuts.com/products/blue-jay-spreadend-cutting/",
      "Shows cross-width guided cutting to establish a ply end at the table.",
    ),
  ],
};

const ironing = {
  principle:
    "Steam and heat relax fabric while the table supports the garment. Vacuum, where fitted, draws air through the work, holds the garment flat and removes residual steam.",
  control:
    "Confirm steam delivery and vacuum pickup before the first sample. Inspect the cooled garment for sheen, impressions and water marks. Measure the relevant points after the garment relaxes.",
  example:
    "A 500 mm panel with a ±3 mm tolerance cools at 496 mm. That is 4 mm short of nominal and 1 mm beyond the limit. Compare the before-press measurement to locate the dimensional change.",
  handoff:
    "Send cooled garments to appearance and dimensional inspection with the style, lot, pressing recipe and first-piece results.",
  sources: [
    barnali,
    source(
      "Pony, VB and VC industrial finishing tables",
      "https://ponyitaly.com/pub/media/pdf/pdf_commerciale/Pony%20-%20VB%20VC.pdf#page=4",
      "Describes the vacuum and steam functions and built-in or external boiler options.",
    ),
  ],
};

const steamTable = {
  principle:
    "A knitwear pressing table supports the piece across a broad, flat board. On an up-steaming model, steam reaches the knit through the board. The operator arranges the fold and lets the fabric settle on the support before removal.",
  control:
    "Compare the folded dimensions with the pack sample after cooling. Check for sheen, flattened texture and impressions from seams or thick overlapping folds.",
  example:
    "The folded width should be 280 ± 3 mm. A cooled sweater measures 285 mm, 2 mm beyond the upper limit. Review the original fold setting and compare a fresh sample before and after steaming.",
  handoff:
    "Send cooled sweaters to presentation inspection with the style and folding or pressing instructions. Hold pieces with uneven folds or damaged surface texture.",
  sources: [
    fashionPowerFinishing,
    source(
      "Pony Superplatine SC and SD, knitwear finishing tables",
      "https://ponyitaly.com/products/ironing-tables/superplatine%20sc-sd",
      "Documents a rectangular knitwear table with steam heating, up-steaming and vacuum on the SC model.",
    ),
  ],
};

const formFinishing = {
  principle:
    "A form supports the garment as steam makes the material pliable. Airflow dries the garment under support. Support size, orientation and tension determine the set shape.",
  control:
    "Use the approved form and cycle. Check folded or doubled areas for creasing and confirm the position of elastic and seams before steaming. Assess shape after cooling.",
  example:
    "A relaxed garment must measure at most 364 mm in width. It measures 369 mm after the cycle, 5 mm over the limit. Review form fit or garment tension on a fresh first piece.",
  handoff:
    "Send the cooled and dry garments to inspection with the style, support and cycle ID. Hold shape exceptions before folding.",
  sources: [
    fashionPowerFinishing,
    source(
      "Pony MG-321, garment form finisher",
      "https://ponyitaly.com/pub/media/pdf/pdf_commerciale/Pony%20-%20MG321.pdf#page=4",
      "Describes automatic steam and hot air cycles for a garment supported on a form.",
    ),
  ],
};

const flatFusing = {
  principle:
    "A heated platen presses a small stationary group of parts through a timed cycle. For fusing, the heat and load activate the interlining adhesive before cooling. Hashima classifies the HP-54N as a heat-transfer press. Fusing with this reference requires separate qualification on the actual material pairing.",
  control:
    "Check the adhesive orientation and platen cleanliness. Test bond strength after cooling at both centre and edge positions and look for strike-through, bubbles or an imprint.",
  example:
    "A hypothetical minimum peel strength is 15 N per 25 mm. The centre strip measures 18 N and the edge strip 13 N. The edge falls 2 N short, so the trial does not qualify the full platen area.",
  handoff:
    "Issue fully cooled parts to sewing with material lots, recipe revision and approved test results. Use the trial window to identify parts that need to stay on hold.",
  sources: [
    vertexFusing,
    source(
      "Hashima HP-54N/84N, plate heat-transfer press",
      "https://www.hashima.co.jp/en/products/fully-automatic-heat-transfer-press-2/",
      "Identifies the reference as a heat-transfer press and specifies its heated platen size.",
    ),
  ],
};

const beltFusing = {
  principle:
    "A continuous press carries fabric and interlining between belts through a heated zone and a pressure roller nip. Belt travel determines heating time for a given zone length. The bonded part cools before handling or peel assessment.",
  control:
    "Confirm adhesive orientation, belt tracking and qualified heat, pressure and speed. Inspect cooled panel samples from the centre and both edges for poor bond, strike-through and puckering.",
  example:
    "With an illustrative heating-zone length of 1.2 m, 6 m/min gives 12 seconds of heating. At 8 m/min the time falls to 9 seconds, a 25% reduction at the same temperature setpoint.",
  handoff:
    "Give sewing the fused panels with the material pairing, recipe revision, cooling and bond-test record. Use belt position and processing time to trace any failed zones.",
  sources: [
    vertexFusing,
    source(
      "Hashima HP-600LF/LFS, linear fusing press",
      "https://www.hashima.co.jp/en/products/straight-linear-fusing-press-hp-600lfhp-600lfs/",
      "Documents continuous feed and pressure-roller adjustment for a 600 mm press.",
    ),
    source(
      "Hashima HP-1200LS, linear fusing press",
      "https://www.hashima.co.jp/en/products/straight-linear-fusing-press-hp-1000ls-hp-1000ls%E2%85%B1-1200ls/",
      "Documents a 1,200 mm fusing width, belt, pressure roller and cooling fan.",
    ),
  ],
};

const spotting = {
  principle:
    "Spotting treats a localized stain before appearance reinspection. Approved stations use a spot gun, air or steam with a supporting surface. Vacuum draws liquid away from the local area and helps it dry.",
  control:
    "Identify the fabric and stain and verify the treatment on an approved swatch or hidden area. Examine the dry garment for a remaining stain, tide line, colour change or fabric damage.",
  example:
    "A batch of 40 yields 34 accepted pieces, four remaining stains and two rings. Recovery is 34 ÷ 40 = 85%. Record the distinct rejection types before any repeat treatment.",
  handoff:
    "Return accepted dry garments to appearance inspection. Log the bundle, stain type, treatment and disposition of each reject.",
  sources: [
    barnali,
    source(
      "Pony Jolly, garment spotting table",
      "https://ponyitaly.com/products/spotting/jolly",
      "Describes garment stain treatment, vacuum zones and an air drying gun.",
    ),
  ],
};

const bagSealing = {
  principle:
    "A polybag sealer closes compatible film by clamping both layers and applying heat. In an impulse sealer, a short electrical pulse heats the sealing bar and the seam cools under pressure.",
  control:
    "Check the approved film and pack size. Keep the article and stray folds clear of the jaws. Inspect the cooled seam for weak spots, channels or burn-through.",
  example:
    "A bag mouth needs a continuous 260 mm seam. A fold leaves an 8 mm open channel and the remaining 252 mm is closed. The pack fails the continuous-seal check.",
  handoff:
    "Send sealed packs by style and size to assortment or cartoning. Identify the packs made since the last passing seam check if any seal fails.",
  sources: [
    fashionPower,
    source(
      "Audion, Industrial Magneta impulse sealer",
      "https://www.audion.com/uk/webshop/products-webshop/industrial-magneta/421-mgmi-2",
      "Identifies suitable films, electrically driven sealing and the heated seal wire.",
    ),
  ],
};

const folding = {
  principle:
    "A folding unit sets the finished footprint of textiles before bagging or stacking. Movements of the guides or mechanisms fold the article in a set sequence. Settings account for size, fabric thickness and final presentation.",
  control:
    "Check the feed position and fold pattern against the approved pack. Measure the article after release and confirm that the required presentation area and label remain visible.",
  example:
    "A pack allows a maximum folded footprint of 280 × 360 mm. A trial at 287 × 352 mm is 7 mm too wide. Correct the width fold and test the fit in the actual bag.",
  handoff:
    "Send folded goods to the compatible bagging or stacking station with the approved sample and recipe.",
  sources: [
    source(
      "Success Corporation, apparel manufacturing and packing (Bangladesh)",
      "https://successcorporation.com.bd/oem-private-label-clothing-manufacturer",
      "Identifies customer-specific folding, polybags and carton packing.",
    ),
    source(
      "Thermotron STP1000, automatic folding machine",
      "https://stag.thermotron.gr/product/auto-folding-garment-stp1000/",
      "Describes adjustable folding for different finished garment sizes and materials.",
    ),
  ],
};

const cartonErecting = {
  principle:
    "An erector pulls a flat corrugated blank from a magazine, opens it into a case, folds the bottom flaps and applies the bottom closure. The open top is ready for filling.",
  control:
    "Check that the blank matches the required case and inspect formed cartons for squareness, complete flap engagement and bottom seam strength.",
  example:
    "A packing specification allows a difference of at most 5 mm between the floor diagonals. A formed case measures 500 mm and 509 mm. Its 9 mm difference exceeds that limit by 4 mm.",
  handoff:
    "Feed square, bottom-closed cases to filling by order and carton type. Segregate damaged blanks and incomplete closures.",
  sources: [
    fashionPower,
    source(
      "Siat BoxR, automatic case erector",
      "https://www.siat.com/product/boxr-2/",
      "Explains magazine-fed case forming, bottom flap folding and bottom sealing.",
    ),
  ],
};

const cartonSealing = {
  principle:
    "A tape sealer carries the filled carton past a taping head to close its flap seam. Configurations differ in belt location, case-size adjustment and whether the machine folds the flaps before taping.",
  control:
    "Check case size, flap fit and load height. Inspect the centre seam and both end faces for adequate tape, wrinkles and poor adhesion.",
  example:
    "A 450 mm seam needs 55 mm of tape down each end, so the nominal tape path is 560 mm. A carton with only 45 mm coverage at one end fails the placement check even if the tape length is correct.",
  handoff:
    "Give weighing or dispatch sealed cartons with their order and carton IDs. Hold cases with torn board or incomplete closure for rework.",
  sources: [
    fashionPower,
    source(
      "3M-Matic, commercial case sealers",
      "https://www.3m.com/3M/en_US/packaging-shipping-fulfillment-us/products/packaging-equipment/3m-matic-case-sealers/",
      "Describes drive belts, case-size adjustment, flap folding and seam taping.",
    ),
  ],
};

const cartonWeighing = {
  principle:
    "A carton scale measures gross shipment mass. The expected gross combines the packed goods with the carton and inserts. The measured result helps identify packs that need a physical count or packaging check.",
  control:
    "Confirm a stable platform and zero reading. Compare measured weight with the order range and investigate outliers against the packing list, scale accuracy and actual contents.",
  example:
    "Twenty-four units averaging 0.38 kg plus 0.42 kg of packaging give 9.54 kg gross. A measured 9.96 kg is 0.42 kg high. Check counts, tare and permitted variation before release.",
  handoff:
    "Associate the accepted weight and any exception or recount with the carton ID and dispatch record.",
  sources: [
    fashionPower,
    source(
      "Mettler Toledo BC shipping scales, service manual",
      "https://www.mt.com/dam/ind/IND_PDF/30126862_R02_BC_Scale_SM_EN.pdf#page=43",
      "Describes zero, tare, item verification in packing and final shipping gross weight.",
    ),
  ],
};

const cartonStrapping = {
  principle:
    "A carton strapper loops strap around a case or bundle, takes up slack and joins the overlapping ends. The tension holds the pack for handling while protecting corrugated edges from damage.",
  control:
    "Verify strap specification and position, check the join and look for box distortion. Investigate loose loops, weak joins or crushed corners before accepting a run.",
  example:
    "For a box 500 mm wide and 300 mm high, the nominal strap path is 2 × (500 + 300) = 1,600 mm before overlap. A pair of straps uses 3,200 mm before joint and feed allowances.",
  handoff:
    "Pass restrained cases to palletizing with the original pack IDs. Segregate weak joints and crushed boxes for rework.",
  sources: [
    fashionPowerMachines,
    source(
      "Transpak TP-202, semi-automatic carton strapper",
      "https://www.transpakcorp.com/productdetail.php?id=40&lang=en",
      "Documents adjustable tension, strap width and a weld-cooling option.",
    ),
  ],
};

const palletStrapping = {
  principle:
    "A vertical pallet strapper threads strap around the load and through the pallet opening, then tightens and joins the loop. This secures the cases to the pallet so the complete load can be handled together.",
  control:
    "Check stack alignment, pallet condition, strap pattern, corner protection and joint quality. Ensure strapping leaves the required fork access.",
  example:
    "Two longitudinal and two transverse straps per pallet require 40 accepted joints across ten pallets. A total of 38 calls for finding the two missing straps by pallet ID before dispatch.",
  handoff:
    "Transfer completed loads with the pallet ID, carton range and load inspection result. Hold pallets with shifted loads, broken boards or loose straps.",
  sources: [
    fashionPower,
    source(
      "Transpak TP-602MV, vertical pallet strapper",
      "https://www.transpakcorp.com/_i/assets/upload/files/TP-602MV%20%2802_2025%29.pdf#page=2",
      "Describes feeding the strap through the pallet void, friction welding and tension adjustment.",
    ),
  ],
};

const rolling = {
  principle:
    "Driven rollers unwind the supplied material and rewind it onto a core while a counter measures running length. Steady feed and lateral alignment help prevent stretch, creases and uneven roll edges.",
  control:
    "Verify the core and winding direction. Compare the length counter with a marked reference and check for edge wander, skew or excessive winding pressure during the first roll.",
  example:
    "A marked 20.0 m reference reads 20.3 m at the counter, which is 1.5% high. Check the measuring wheel and calibration before printing length labels.",
  handoff:
    "Send rolls to wrapping or storage with the roll ID, measured length, width, shade and recorded defects or joins.",
  sources: [
    jagl,
    source(
      "CTM AR100-A, fabric rolling machine",
      "https://www.officina-ctm.com/ar100-a.asp?l=EN&v_art=AR100-A&v_cat=0",
      "Describes driven winding and unwinding cylinders and the length counter.",
    ),
  ],
};

const rollWrapping = {
  principle:
    "A wrapping machine encloses a fabric roll in protective film and closes the film seam with heat. The ends are finished to the required shipping pack configuration.",
  control:
    "Match film width to the roll, inspect seam continuity after cooling and check that labels match the actual roll. Look for punctures and exposed fabric near the ends.",
  example:
    "A 400 mm diameter roll has a circumference of about 1,257 mm. One wrap plus 60 mm overlap needs about 1,317 mm of film in the wrapping direction before processing and trim allowances.",
  handoff:
    "Send wrapped rolls to storage or dispatch with the roll number, length, width, shade and inspection status available from the label.",
  sources: [
    fashionPower,
    source(
      "Suntech ST-SRPM, fabric roll wrapping and sealing",
      "https://www.suntech-machine.com/product/st-srpm-semi-automatic-fabric-roll-packing-machine-103.html",
      "Describes enclosing rolls in polyethylene and closing the film with a heat-sealing cutter.",
    ),
  ],
};
const terryCutting = {
  principle:
    "A cross cutter separates the web across its width between successive towels. The blade aligns to the border or planned cutting lane to leave enough fabric for the short-edge hems.",
  control:
    "Check cut length, angle and available fold margin on the first pieces. If the cut drifts toward the pile, compare the repeat pitch with the feed setting and check web squareness.",
  example:
    "A 700 mm finished towel needs 15 mm at each end for hems, giving a 730 mm blank. A piece cut at 724 mm can finish at only 694 mm with both allowances preserved.",
  handoff:
    "Send cross-cut pieces in order to hemming with their lot, length setting and first-piece approval. Hold pieces with cut pile or insufficient fold margin.",
  sources: [towelTex, schmale],
};

const terryCrossHem = {
  principle:
    "A cross hemming station turns and sews each short edge after transverse cutting. The fold captures the raw edge to resist fraying. A combined line can also position a label before closing the designated seam.",
  control:
    "Check that the fold captures each raw edge end to end. Compare opposite corners and finished towel length with the approved sample.",
  example:
    "A 730 mm blank with two 15 mm hems finishes at 700 mm. If one fold instead consumes 19 mm, finished length falls to 696 mm.",
  handoff:
    "Send the hemmed towels to grading and label inspection with the lot and approved seam sample. Segregate exposed raw edges or open stitches.",
  sources: [towelTex, schmale],
};

const terryLongHem = {
  principle:
    "A longitudinal hemming unit folds both continuous edges while fabric feeds through the sewing heads. Guides keep the hems aligned with the selvages and pile borders.",
  control:
    "Check feed alignment, fold width and stitch capture on both edges. Check again at web joins and width changes that can disturb the side guides.",
  example:
    "A 520 mm width with two 10 mm hems finishes at 500 mm. If the guides consume 14 mm per side, the towel loses 8 mm against that finished width.",
  handoff:
    "Give the cross-processing station the hemmed web and the lot, measured width and seam sample. Mark any length affected by side seam faults.",
  sources: [
    towelTex,
    source(
      "Schmale Durate, terry towel installations",
      "https://www.schmale.com/terry",
      "Identifies longitudinal processing and cross processing as separate stages in terry manufacturing.",
    ),
  ],
};

const terryLabel = {
  principle:
    "A label stitching operation places the specified label at the seam or marked position and secures it as the sewing head completes the label stitch. On a combined towel line, a feeder can position the label during end hemming.",
  control:
    "Match the label code, side and reading direction to the style specification. Check insertion depth and verify the stitch through the label at first-off and at changeover.",
  example:
    "A label should be sewn 20 mm from the towel edge with a ±2 mm placement tolerance. Positions of 18 mm and 21 mm pass, while 24 mm exceeds the upper limit by 2 mm.",
  handoff:
    "Send labelled towels to grading with the label-lot and product-lot identity. Hold pieces with wrong labels, reverse orientation or incomplete stitch capture.",
  sources: [towelTex, schmale],
};

export const garmentToolsGuides = {
  "Artwork CAD workstation": artwork,
  "Design workstation with CAD software": textileDesign,
  "CAD workstation, pattern and weave": textileDesign,
  "Digitising workstation": digitising,
  "Automatic CNC cutter (Lectra Vector iX type)": cnc,
  "Band knife cutter": bandKnife,
  "Straight knife cutter": straightKnife,
  "Die cutting press": dieCutting,
  "Laser cutter, fabric and foam": laser,
  "Circular fabric cutter": specimen,
  "Cross cutter": terryCutting,
  "Hand-held end cutter": endCutting,
  "Automatic fabric spreader": spreader,
  "Manual spreading table, 2 m wide": spreadingTable,
  "Ironing table with vacuum and boiler": ironing,
  "Steam pressing table": steamTable,
  "Steam form press": formFinishing,
  "Form finisher": formFinishing,
  "Flat fusing press, small plate (Hashima HP-54N type)": flatFusing,
  "Straight linear fusing press, 1,200 mm (Hashima HP-1200LS type)": beltFusing,
  "Straight linear fusing press, 600 mm (Hashima HP-600LF type)": beltFusing,
  "Poly-bag sealer": bagSealing,
  "Folding machine": folding,
  "Carton erector": cartonErecting,
  "Carton sealer": cartonSealing,
  "Carton weighing scale": cartonWeighing,
  "Carton strapping machine": cartonStrapping,
  "Pallet strapper": palletStrapping,
  "Roll wrapping and sealing machine": rollWrapping,
  "Cloth rolling machine": rolling,
  "Cross hemming machine": terryCrossHem,
  "Long hemming machine": terryLongHem,
  "Label stitching machine": terryLabel,
  "Spot gun booth": spotting,
};
