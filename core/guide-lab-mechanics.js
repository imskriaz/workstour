const giant = {
  title: "Giant Technologies, Bangladesh · Physical testing equipment",
  url: "https://giant-bd.com/textile-testing-equipment/",
  supports:
    "Lists sample cutters and balances for GSM, separate Elmendorf testers, universal strength testers, bursting testers, pilling instruments and dimensional-change equipment available in Bangladesh.",
};

const fakir = {
  title: "Fakir Apparels, Bangladesh · Physical testing laboratory",
  url: "https://fakirapparels.com/business-units/",
  supports:
    "Describes checks on yarn count, twist and evenness before knitting and checks on dimensional stability, GSM, pilling and bursting strength during manufacturing.",
};

const daffodil = {
  title:
    "Daffodil International University, Bangladesh · Textile testing lab II",
  url: "https://www.daffodilvarsity.edu.bd/lab-facilities/te/textile_testing_and_quality_control_lab_ii",
  supports:
    "Lists the digital balance, washing machine, pilling tester, tearing strength tester and hydraulic bursting tester used for textile testing, and identifies yarn count and strength as teaching tests.",
};

const grameen = {
  title: "Grameen Fabrics & Fashions, Bangladesh · Laboratory equipment",
  url: "https://www.grameenfashions.com.bd/laboratories",
  supports:
    "Identifies a reel for yarn count, a six-position Martindale and an ICI box pilling tester at a named Bangladesh factory laboratory.",
};

const bangladeshMethods = {
  title: "TÜV Rheinland Bangladesh · Textile and apparel testing services",
  url: "https://www.tuv.com/content-media-files/bangladesh/pdfs/tuv-rheinland-brochure_textile-apparel-testing-services_bd_en.pdf#page=4",
  supports:
    "Lists textile laboratory methods for dimensional stability, tear, tensile strength, abrasion, pilling and bursting strength.",
};

const gsmMethod = {
  title: "ASTM D3776/D3776M · Fabric mass per unit area",
  url: "https://store.astm.org/d3776_d3776m-20r25.html",
  supports:
    "Distinguishes measurement of whole pieces, full-width samples, small swatches and narrow fabrics, including limits on interpreting a small swatch.",
};

const skeinMethod = {
  title: "ISO 2060 · Yarn linear density by the skein method",
  url: "https://www.iso.org/standard/6837.html",
  supports:
    "Defines the scope and conditioning choices for finding mass per unit length of yarn taken from packages, with limits for stretch and linear density.",
};

const singleEndMethod = {
  title: "ISO 2062 · Single-end yarn breaking force and elongation",
  url: "https://committee.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/04/56/45642.html",
  supports:
    "Specifies constant-rate-of-extension methods for breaking force and elongation at break of individual yarn strands taken from packages, with material-specific scope limits.",
};

const tenacityMethod = {
  title: "ASTM D2256 · Single-strand yarn tensile properties",
  url: "https://store.astm.org/standards/d2256",
  supports:
    "Explains conversion to breaking tenacity and interpretation of the force–elongation curve for yarn.",
};

const fabricMassCutter = {
  principle:
    "A fixed-area cutter turns an irregular swatch into a specimen with a known area. For a circular cutter, the cutting edge and backing determine the shape of the disc. The balance supplies the mass and division by the actual area gives grams per square metre, commonly written GSM.",
  control:
    "Condition the fabric as specified, lay it flat and avoid pulling it while cutting. Use an undamaged backing and cut through the full specimen perimeter. Identify each swatch position and follow the agreed rules for including or excluding selvages. The sampled area must represent the part of the fabric the report describes.",
  example:
    "A 100 cm² disc occupies 0.0100 m². At 1.82 g, its areal mass is 182 g/m². A specimen with the same mass cut with a 50 cm² cutter would give 364 g/m². The factor of 100 applies only when the cutter area is 100 cm² and the balance reading is in grams.",
  handoff:
    "Send the disc area, conditioned mass, roll identity and sampling position with the calculated result. If the difference is confined to one edge or one section of a roll, retain that map so the fabric team can compare stretching and finishing conditions at the corresponding location.",
  sources: [giant, gsmMethod],
};

const fabricMassBalance = {
  principle:
    "The balance weighs a specimen whose area was established at cutting. A balance with a GSM display divides the measured mass by a preset area. It can give a stable reading even when that setting and the actual cutter disagree.",
  control:
    "Zero the balance with any weighing container in place, verify its performance with an appropriate check mass and confirm the selected unit. Keep small specimens clear of drafts and vibration and protect their edges from fibre loss. Keep the conditioned specimen and its identification together until the reading stabilises.",
  example:
    "Three equal 100 cm² discs weigh 1.76, 1.82 and 1.90 g. Their values are 176, 182 and 190 g/m², with a mean of about 182.7 g/m² and a range of 14 g/m². Rounding each disc to a whole gram before calculating would largely erase that variation.",
  handoff:
    "Report the individual observations and sampling plan with the average. A small swatch can describe the submitted sample, while a whole roll or commercial lot requires the specified sample and applicable acceptance rules. Keep those two reporting scopes explicit on the worksheet.",
  sources: [giant, gsmMethod],
};

const yarnCount = {
  principle:
    "A wrap reel delivers a known length of yarn, and the balance measures the conditioned skein. Direct counts such as tex express mass per length. Cotton count Ne expresses how many 840-yard lengths make one pound, so a finer yarn has a smaller tex value and a larger Ne value.",
  control:
    "Verify reel circumference and revolution count and use the specified winding tension. Stretch during winding and variation in yarn moisture can bias the calculated count. Compare packages using the same preparation procedure, and record whether the specimen is a single yarn or the finished plied assembly.",
  example:
    "A 100 m skein weighing 2.50 g has a linear density of 25.0 tex. That equals 225 denier because a 9,000 m length has a mass of 225 g. It also equals approximately 23.6 Ne using 590.5 divided by tex.",
  handoff:
    "Send lot and package identifiers, skein length, mass, count system and conditioning procedure with each result. A package that differs from its neighbours can merit separate investigation even when the lot average meets specification. Use the same measured linear density when converting that yarn's breaking force to tenacity.",
  sources: [grameen, skeinMethod],
};

const countReel = {
  principle:
    "The reel prepares the length input for a yarn count calculation. One revolution places one reel circumference of yarn on the arms. The traverse separates successive wraps and a revolution counter stops the reel after the specified length has been collected.",
  control:
    "Confirm the actual circumference, count programme and tension before winding. Avoid overlapping loaded wraps or stretching the specimen while tying it off. If yarn is too extensible for the selected skein procedure, consult the applicable method for that material before reporting the result.",
  example:
    "An illustrative 1 m reel makes a 100 m skein in 100 revolutions. If the programme stops at 98 and the operator still enters 100 m, a 2.45 g skein is reported as 24.5 tex. Dividing by its actual 98 m gives 25.0 tex.",
  handoff:
    "Tie off each skein and pass it to the balance with its intended length, reel setting, package number and any interrupted count. Keep replicate skeins identifiable so repeatability can be checked for one package at a time.",
  sources: [
    {
      title:
        "Green University of Bangladesh · Textile Testing and Quality Control Lab",
      url: "https://tex.green.edu.bd/labs/textile-testing-and-quality-control-lab",
      supports:
        "Lists a wrap reel as part of its physical textile testing laboratory.",
    },
    skeinMethod,
  ],
};

const yarnSkeinBalance = {
  principle:
    "A skein balance measures the mass input to a yarn count calculation after the reel supplies length. A conventional balance displays mass. A direct count display interprets mass using an entered skein length and count system.",
  control:
    "Check zero, the appropriate mass range and the programmed length against the reel ticket. Keep yarn off the enclosure and remove any temporary tie or holder mass in the manner prescribed by the procedure. Check whether the report calls for the component count or the finished yarn count.",
  example:
    "If a finished thread weighs 3.60 g per 100 m, it is 36 tex. Two equal components would each contribute about 18 tex if the process caused no length change. Twist contraction can change the resulting length, so the finished thread count comes from weighing the assembled thread.",
  handoff:
    "Keep the measured mass and skein length alongside the displayed count so the reviewer can reconstruct it. Identify component and finished yarn results on separate rows and use the customer's unit consistently when comparing with a purchase specification.",
  sources: [fakir, skeinMethod],
};

const silkSkeinBalance = {
  principle:
    "For a silk skein, denier expresses the equivalent mass in grams of 9,000 metres. Re-reeling and weighing a defined shorter sample gives this value by proportion. The silk sizing procedure distinguishes the scope for filament silk from testing for spun silk.",
  control:
    "Use the specified preparation, tension and conditioning for the particular silk product. Keep different skeins identifiable and avoid losing filament during handling. Distinguish a set of parallel ends from one strand intended for the reported yarn size.",
  example:
    "A 450 m silk specimen weighing 1.10 g gives 22 denier because 9,000 m is twenty times as long. That corresponds to approximately 2.44 tex. If a similar specimen loses 0.05 g during handling, its reported value would be 1 denier lower.",
  handoff:
    "Record product designation, re-reeling stage, package identity and each measured length and mass. Send the skein-by-skein results to the silk laboratory so variation within a delivery is visible before yarns are combined.",
  sources: [
    grameen,
    {
      title: "ISO 21046 · Determining the size of silk yarns",
      url: "https://www.iso.org/standard/69734.html",
      supports:
        "Specifies size testing for silk yarns in packages and explicitly excludes spun silk yarns.",
    },
  ],
};

const yarnTensile = {
  principle:
    "A single yarn spans two grips while one grip moves away at the test rate. A load cell measures force and the tester records extension. Breaking force and elongation are distinct properties. Tenacity relates the breaking force to the yarn's measured linear density.",
  control:
    "Use the gauge length, pretension, extension rate and grips required by the selected procedure. Check for yarn slip and breaks at the grip because these can distort the apparent extension or force. Do not pool results from different rates or yarn conditions under one method label.",
  example:
    "A 25 tex yarn breaking at 4.50 N has a tenacity of 450 cN divided by 25 tex, or 18 cN/tex. If the extension at break is 30 mm from a 500 mm gauge length, elongation at break is 6%. Both figures describe this specimen under the chosen test programme.",
  handoff:
    "Report package IDs, sample count, test settings and replicate force and elongation with the average. Review repeated low results and the shapes of the force curves before the spinning or incoming-material team disposes of a lot. Apply the method's applicability limits, especially for technical or highly extensible yarns.",
  sources: [daffodil, singleEndMethod, tenacityMethod],
};

const yarnTwist = {
  principle:
    "A twist tester holds a defined length of yarn while one clamp turns to undo its helix. With the direct counting method, the observer identifies the point at which the relevant strands or fibres can be separated. The rotations and gauge length give turns per metre, and the original helix gives the S or Z direction.",
  control:
    "Preserve the yarn's twist when removing it from the package. Select pretension, gauge length and the endpoint for the construction under test. In plied yarn, report the ply twist separately from any component twist. Check the agreed method for extensible yarns, rotor-spun yarns and interlaced filaments.",
  example:
    "Removing 210 turns from a 250 mm specimen corresponds to 840 turns per metre. If the same count is divided by an incorrectly entered 200 mm, the reported twist rises to 1,050 turns per metre. In both cases the S or Z direction remains a separate observation.",
  handoff:
    "Report the direction, turns per metre, construction and measurement method against the lot and package. Ground and pile yarns for terry may have separate specifications. Keep their readings separate so a change on one yarn can be traced to the relevant supplier or spinning setting.",
  sources: [
    fakir,
    {
      title: "ISO 2061 · Yarn twist by direct counting",
      url: "https://committee.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/06/51/65146.html",
      supports:
        "Defines how direct counting determines direction, turns per unit length and length change on untwisting, with different procedures and exclusions for particular yarn constructions.",
    },
  ],
};

const yarnEvenness = {
  principle:
    "An evenness tester feeds yarn past a sensor while the machine measures the length tested. A capacitance sensor infers variation in linear density from changes in the electric field. The mass variation trace can reveal isolated faults or a pattern that repeats at a characteristic interval.",
  control:
    "Match measuring slot, speed, sample length, atmosphere and fault thresholds when comparing results. Moisture and non-uniform fibre blends can change the capacitance signal. For conductive or fancy yarns, verify that the chosen measurement principle fits the material before interpreting the report.",
  example:
    "An illustrative test detects 24 thick places above the chosen threshold in 800 m. The normalised result is 30 thick places per kilometre. A mean sensor-equivalent linear density of 20 tex and standard deviation of 2.4 tex give a mass coefficient of variation of 12%. The two values describe different aspects of the yarn.",
  handoff:
    "Send the trace and length scale with the test settings and package identity. If a peak recurs at the same wavelength on related packages, compare that interval with the yarn path and machine speeds before changing a drafting or winding setting.",
  sources: [
    fakir,
    {
      title: "ISO 16549 · Unevenness of textile strands by capacitance",
      url: "https://committee.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/08/00/80024.html",
      supports:
        "Defines capacitance measurement of linear-density variation, periodicity analysis and exclusions for several yarn classes.",
    },
    {
      title: "Uster Technologies · Laboratory testing services",
      url: "https://www.uster.com/laboratory-testing-services/",
      supports:
        "Identifies commercial equipment for yarn evenness and for common thin places, thick places and neps.",
    },
  ],
};
const fabricTensile = {
  principle:
    "A fabric tensile frame loads a textile along one axis and records the force as the grips separate. A strip fixture grips the strip across its full width. A grab fixture grips its central portion, where neighbouring yarns can still share load. The two specimen arrangements produce different measurements.",
  control:
    "Identify warp and weft or the material's corresponding axes before cutting. Use the specified width, jaw geometry, gauge length and speed. Check each specimen for jaw slip and record unusual break positions. Select a method suited to the material, since technical products may require methods outside the main woven-fabric scope of ISO 13934.",
  example:
    "In an illustrative strip test, the force peaks at 480 N when a 200 mm gauge length has increased by 36 mm. The elongation at maximum force is 18%. If a grab test peaks at 530 N on the same construction, the difference cannot be used as a correction between methods.",
  handoff:
    "Report the specimen geometry, axis, wet or conditioned state and the applicable force metric. Tie each replicate curve to the sample location. When one direction weakens, the quality team can compare the relevant yarn system and finishing history before making a release decision.",
  sources: [
    bangladeshMethods,
    {
      title: "ISO 13934-1 · Fabric tensile properties by the strip method",
      url: "https://www.iso.org/standard/60676.html",
      supports:
        "Specifies maximum force and elongation at maximum force for applicable fabrics tested as strips on constant-rate-of-extension equipment.",
    },
    {
      title: "ISO 13934-2 · Fabric tensile properties by the grab method",
      url: "https://www.iso.org/standard/60677.html",
      supports:
        "Defines the grab-method scope and the determination of maximum force on constant-rate-of-extension equipment.",
    },
  ],
};

const fabricTear = {
  principle:
    "A fabric tear test measures resistance as a pre-existing cut grows. An Elmendorf tester uses the energy lost by a swinging pendulum to determine tear force over a prescribed distance. A constant-rate-of-extension fixture measures force as a shaped specimen is pulled apart. Each method has a different specimen and data reduction procedure.",
  control:
    "Use the prescribed slit, clamping arrangement and sample orientation. Confirm whether the direction label refers to the tear path or to the yarn system being torn. Observe where the tear actually travels and handle out-of-path tears according to the selected method.",
  example:
    "Three eligible results from one direction and the same tear method are 16, 20 and 18 N. The mean is 18 N and the spread is 4 N. The mean of those results must be kept separate from a second direction or a test performed with a different method.",
  handoff:
    "Record the fixture and method, individual tear values, direction and any invalidated path. A fabric can resist uniform tension and still tear readily at a notch. Give the tear report its own row in the batch disposition so the relevant requirement is applied.",
  sources: [
    bangladeshMethods,
    {
      title: "James Heal · ElmaTear electronic Elmendorf tester",
      url: "https://login.james-heal.co.uk/Media/Default/Images/Elmatear/NEW/James%20Heal%20ElmaTear%20-English.pdf#page=2",
      supports:
        "Documents a named pendulum-based textile tear tester and its range of selectable weights.",
    },
    {
      title: "ISO 13937-2 · Trouser-shaped specimen tear force",
      url: "https://www.iso.org/standard/23370.html",
      supports:
        "Identifies the single-tear procedure for trouser-shaped test specimens.",
    },
  ],
};

const shapedTear = {
  principle:
    "A shaped specimen starts tearing from a defined cut as the tensile grips move apart. The trouser specimen propagates one tear from a slit between two legs. The tongue method loads a tongue so two tears propagate, and the wing method uses a separate single-tear specimen geometry.",
  control:
    "Use the cutting pattern, grip arrangement and valid-trace window for the selected method. In a woven cloth the yarns may gather, slip or break in groups, creating peaks. Apply the specified peak-selection procedure to each trace before averaging results across specimens.",
  example:
    "After individual traces have been evaluated by the agreed trouser method, four reportable specimen forces of 15, 16, 19 and 22 N give a mean of 18 N and a range of 7 N. A tongue-test result on the same fabric stays with its own method because its two tear paths change how the load is carried.",
  handoff:
    "Preserve the raw traces, sample axis and specimen shapes with the values. A trace from a tear that crossed a specimen edge warrants method-specific review. Pass the measurement, method and acceptance criterion together when a technician investigates damage around an opening.",
  sources: [
    bangladeshMethods,
    {
      title: "ISO 13937-2 · Trouser-shaped specimen tear force",
      url: "https://www.iso.org/standard/23370.html",
      supports:
        "Defines the geometry as a trouser shape and identifies the procedure as a single tear.",
    },
    {
      title: "ISO 13937-4 · Tongue-shaped specimen tear force",
      url: "https://www.iso.org/standard/23373.html",
      supports:
        "Defines the tongue-shaped specimen and identifies the procedure as a double tear.",
    },
  ],
};

const fabricBurst = {
  principle:
    "A bursting tester clamps fabric over a flexible diaphragm and applies hydraulic or pneumatic pressure below it. The expanding diaphragm stretches the specimen in more than one direction. The test reports pressure at rupture after accounting for the diaphragm and may also report how far the specimen distended.",
  control:
    "Use the specified test area, pressure medium and test rate. Inspect the diaphragm and clamp the specimen flat so it cannot slip. Obtain the diaphragm-only correction for the relevant distension according to the procedure. Keep results from different test areas identified.",
  example:
    "A specimen ruptures at an indicated 420 kPa. If the method's diaphragm correction at the relevant distension is 18 kPa, bursting strength is 402 kPa. Retain the distension separately so a reviewer can distinguish specimens that rupture at similar pressures but stretch to different heights.",
  handoff:
    "Report the test area, hydraulic or pneumatic method, corrected pressure, any distension and the rupture location. Distinguish a valid rupture within the test area from a slip or a failure that starts at the clamp and requires review under the agreed test method.",
  sources: [
    daffodil,
    {
      title: "ISO 13938-2 · Pneumatic bursting strength and distension",
      url: "https://www.iso.org/standard/74896.html",
      supports:
        "Specifies pneumatic bursting and distension and identifies ISO 13938-1 as the corresponding hydraulic method.",
    },
    {
      title: "BSI preview · BS EN ISO 13938-2:2019",
      url: "https://webstore.ansi.org/preview-pages/BSI/preview_30369567.pdf#page=7",
      supports:
        "Defines test area, pressure and distension terminology for testing with a diaphragm.",
    },
  ],
};

const fabricAbrasion = {
  principle:
    "A Martindale moves the fabric against a specified abradant along a multidirectional Lissajous path, a figure-eight-like pattern. Applied pressure, the contact materials and the number of rubs control exposure. The test can assess specimen breakdown, mass loss or appearance change under different parts of the method.",
  control:
    "Mount the specimens flat and use the required abradant, backing and loading pieces. Verify the counting convention and inspection intervals. Apply the endpoint defined for the fabric construction, and replace consumables according to the method to keep exposure comparable between stations.",
  example:
    "A specimen has no qualifying breakdown at 10,000 rubs and meets the breakdown criterion at the 12,000-rub inspection. The first observed breakdown is at 12,000, with onset somewhere after 10,000 and by 12,000. The check interval prevents assigning an exact rub to the onset.",
  handoff:
    "Pass the abrasion method, contact materials, pressure, inspection intervals and specimen-level endpoints with the batch result. For a claim about retained appearance, apply the appearance procedure and capture its grade or description alongside any separate breakdown result.",
  sources: [
    grameen,
    {
      title: "ISO 12947-2 · Martindale specimen breakdown",
      url: "https://www.iso.org/standard/61058.html",
      supports:
        "Specifies breakdown assessment at fixed inspections and identifies coated and laminated fabrics as outside this part's scope.",
    },
    {
      title: "James Heal · Martindale test principles",
      url: "https://www.james-heal.co.uk/sites/default/files/brochures/2021-09/Martindale-Sales-Tool-Kit-Update.pdf#page=2",
      supports:
        "Shows how the Martindale uses a Lissajous path and distinguishes abrasion and pilling applications.",
    },
  ],
};

const fabricPilling = {
  principle:
    "Pills form when fibres raised by wear entangle on a fabric surface. A pilling box tumbles specimens mounted on tubes. A random tumbler agitates freely moving specimens in a chamber. A modified Martindale can also apply a specified rubbing exposure. The chosen apparatus determines how wear is applied.",
  control:
    "Mount and expose specimens according to the selected method and use its specified assessment conditions. After exposure, compare the correct fabric face with the designated visual references. Separate pilling, fuzzing and matting when the procedure calls for distinct ratings.",
  example:
    "A buyer asks for grade 4 or higher after the agreed exposure. Three illustrative ratings of 4, 4 and 3 leave one of three specimens one grade below that target. Use the agreed aggregation rule before interpreting the lot, since these are ordered visual categories.",
  handoff:
    "Report the apparatus, exposure, fabric face, individual grades and acceptance rule. Keep the tested specimens or agreed images available for review. If pilling changes after a yarn or finishing change, compare the two lots with the same method and exposure.",
  sources: [
    grameen,
    {
      title: "ISO 12945-1 · Pilling box method",
      url: "https://www.iso.org/standard/75374.html",
      supports:
        "Specifies the use of a rotating pilling box for a controlled wear exposure.",
    },
    {
      title: "ISO 12945-3 · Random tumble pilling method",
      url: "https://www.iso.org/standard/75376.html",
      supports:
        "Defines a separate tumbling method for fabrics that can move freely.",
    },
    {
      title: "ISO 12945-4 · Visual assessment",
      url: "https://www.iso.org/standard/75377.html",
      supports: "Defines visual assessment of pilling, fuzzing and matting.",
    },
  ],
};

const laundering = {
  title: "ISO 6330 · Domestic washing and drying procedures",
  url: "https://www.iso.org/standard/75934.html",
  supports:
    "Specifies reference washing procedures and six ways to dry specimens, and identifies equipment and procedure choices that can affect the result.",
};

const dimensions = {
  title: "ISO 5077 · Dimensional change in washing and drying",
  url: "https://www.iso.org/standard/41877.html",
  supports:
    "Defines dimensional-change testing for fabrics and made-up articles exposed to a specified combination of washing and drying.",
};

const shrinkageWasher = {
  principle:
    "A laboratory washer reproduces a selected laundering exposure for specimens marked in both fabric directions. Dimensional change is determined from the distances between marks before the exposure and after the prescribed drying and conditioning. Washing and drying together define the exposure.",
  control:
    "Match the reference machine, programme, detergent and loading arrangement required by the method. Use stable marks on material laid flat without stretching it. Record the number of exposures and keep the two directions distinct when a specimen can shrink lengthwise while growing widthwise.",
  example:
    "Two sets of marks both start 350 mm apart. After the specified wash and dry cycle they measure 336 mm lengthwise and 353.5 mm widthwise. Relative change is (final minus initial) divided by initial, giving −4% in length and +1% in width.",
  handoff:
    "Send both signed changes with the original and final distances, specimen orientation, wash programme and drying procedure. If the customer report expresses shrinkage as a positive loss, identify that convention so a reader can distinguish shrinkage from growth.",
  sources: [fakir, laundering, dimensions],
};

const shrinkageDryer = {
  principle:
    "A reference dryer supplies the drying stage of a dimensional-stability test. Tumble drying adds heat and movement while specimens lose water. Prescribed alternatives such as line or flat drying leave the textile under different conditions, so the dryer setting is part of the test definition.",
  control:
    "After the specified wash, use the required dryer cycle, load and endpoint. Condition the specimens as directed before reading the original marks and lay them flat without extension. Keep repeat exposures on the same wash-and-dry programme so the changes can be compared.",
  example:
    "Two matched specimens both start with 400 mm marks. After the same wash, the tumble-dried specimen measures 380 mm and the flat-dried specimen measures 392 mm. Their signed changes are −5% and −2%, a difference of 3 percentage points between the two complete procedures.",
  handoff:
    "Link the drying record to the wash batch and mark measurements. Report the combination named by the purchase specification. If a second drying procedure was run to support investigation, keep its results identified so it is clear which figure applies to release.",
  sources: [fakir, laundering, dimensions],
};

export const labMechanicsGuides = {
  "GSM cutter and balance": fabricMassCutter,
  "Fabric weight (GSM) cutter": fabricMassCutter,
  "Fabric weight balance, GSM": fabricMassBalance,
  "Fabric weight balance": fabricMassBalance,
  "Yarn count balance and wrap reel": yarnCount,
  "Wrap reel and balance": yarnCount,
  "Yarn count balance (wrap reel)": yarnCount,
  "Thread count balance (wrap reel)": yarnCount,
  "Yarn count wrap reel": countReel,
  "Yarn count balance": yarnSkeinBalance,
  "Yarn count and denier skein balance": silkSkeinBalance,
  "Yarn strength tester (tensile)": yarnTensile,
  "Yarn tensile tester": yarnTensile,
  "Yarn tensile tester, CRE": yarnTensile,
  "Yarn tensile tester, teaching": yarnTensile,
  "Yarn twist tester": yarnTwist,
  "Twist tester": yarnTwist,
  "Twist tester, direct counting": yarnTwist,
  "Digital twist tester": yarnTwist,
  "Yarn evenness tester": yarnEvenness,
  "Yarn evenness tester, capacitance": yarnEvenness,
  "Fabric tensile tester": fabricTensile,
  "Fabric tensile tester, strip and grab": fabricTensile,
  "Tear tester": fabricTear,
  "Fabric tear tester, trouser and tongue": shapedTear,
  "Fabric bursting tester, diaphragm": fabricBurst,
  "Abrasion tester": fabricAbrasion,
  "Martindale abrasion tester": fabricAbrasion,
  "Martindale abrasion tester, teaching": fabricAbrasion,
  "Pilling tester": fabricPilling,
  "Pilling tester, box and tumbler": fabricPilling,
  "Pilling tester, teaching": fabricPilling,
  "Shrinkage washer": shrinkageWasher,
  "Shrinkage dryer": shrinkageDryer,
};
