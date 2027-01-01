const squareStudy = {
  title:
    "Sayed and colleagues, compact spinning experiments at SQUARE Textiles Limited, Bangladesh",
  url: "https://www.tlr-journal.com/wp-content/uploads/2022/06/TLR_2022_28_SAYED.pdf#page=5",
};

const jalalabadRoute = {
  title: "Jalalabad Spinning Mills Limited, Bangladesh, spinning technology",
  url: "https://jsml-bd.com/index.php/spinning-technology/",
};

const divineRoute = {
  title: "Divine Group, spinning machinery in Bangladesh",
  url: "https://www.divinetextile.com/index.php?page=spinning",
};

const drawFrameBrochure = {
  title: "LMW draw-frame brochure, LDB3 and LDF3 configurations",
  url: "https://www.lmwtmd.com/pdf/downloads/Drawframe-LDB3.pdf",
};

const blowroomBrochure = {
  title: "Trützschler, cotton blowroom technical brochure",
  url: "https://www.truetzschler.com/fileadmin/user_upload/truetzschler_spinning/downloads/broschuere/Putzerei/Putzerei_GB.pdf#page=10",
};

export const spinningGuides = {
  "Bale plucker (Trutzschler Blendomat type)": {
    principle:
      "A travelling bale opener lifts small tufts from the exposed faces of the bales in a planned laydown. The extracted tufts are carried by air to the next blowroom stage. Repeated passes spread the contribution of each bale across time, provided the opened area and mass removed from each part of the laydown remain consistent with the blend plan.",
    control:
      "Match the recorded laydown to the bale identities and conditioning results. If a fibre property starts drifting at a lot boundary, compare changes in the laydown with the blend and laboratory records. When nominally identical laydowns give different results, investigate whether low or uneven bale faces have caused one group to contribute less than planned. A steady flow can hide a change in composition.",
    example:
      "An illustrative 20-bale laydown contains 12 bales from lot A and eight from lot B. With equal mass withdrawn per bale, lot A contributes 60%. If each A bale contributes 5 kg and each B bale contributes 4 kg in the same interval, A contributes 60 of 92 kg, or about 65.2%. Check withdrawn mass alongside the number of bales when investigating the drift.",
    handoff:
      "Carry the bale-lot list and laydown identifier forward to cleaning and mixing. Mark changes at a time boundary so downstream samples can be correlated with the material delivered by the opener. The recipe and traceability records establish which lots contributed to a given feed run.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Documents an automatic opener as the first named component of the blowroom route used for a Bangladesh spinning trial.",
      },
      {
        ...blowroomBrochure,
        supports:
          "Shows the BLENDOMAT in a cotton blowroom installation and distinguishes bale opening from later cleaning.",
      },
    ],
  },
  "Weigh-pan blender": {
    principle:
      "A weigh-pan blender meters tufts of each component by mass before combining them into a common feed. The recipe defines the proportion of each fibre and the hardware repeats that ratio as weighed charges. Accurate dosing sets the average composition. The distribution of each component through the fibre stream also depends on tuft size and the subsequent mixing process.",
    control:
      "Compare recorded net weights to the recipe and look for drift in one component or one period. A fibre-stream composition discrepancy can arise from a weighing bias, moisture difference, carryover or nonrepresentative sample. Check the balance records and confirm the basis of the reported composition before attributing the discrepancy to dosing.",
    example:
      "A 60/40 polyester-viscose recipe calls for 12 kg of polyester and 8 kg of viscose in a 20 kg charge on the specified basis. If the measured viscose charge is 7.5 kg, its share is 7.5 ÷ 19.5, or about 38.5%, assuming the polyester weight is correct. Repeating this check across successive charges separates a single missed charge from a dosing bias.",
    handoff:
      "Transfer the charge or recipe identifier, constituent bale lots and any deviations to the mixing and carding records. At a product change, record when the new ratio reached the downstream stream. A blend verification sample can then be assigned to the correct recipe and feed interval.",
    sources: [
      {
        title: "Matin Spinning, blended yarn production in Bangladesh",
        url: "https://matinspinning.com/products/blended-yarn/",
        supports:
          "Identifies polyester-viscose blends and the use of blowroom blending in the company’s product routes.",
      },
      {
        title: "Trützschler T-BLEND technical product guide",
        url: "https://www.truetzschler.com/en/spinning/products/blow-room/detailed-information/tuft-blender/",
        supports:
          "Illustrates component dosing, recipe memory, taring and calibration on a commercial tuft-blending system.",
      },
    ],
  },
  "Multi-mixer": {
    principle:
      "A multi-mixer combines streams of opened tufts to reduce variation between successive small quantities of material. In chamber systems, fibre stored in different trunks is drawn from the resulting layers into a common discharge. This merges portions that entered at different times and buffers the downstream feed. Recipe weighing and physical mixing address different aspects of the blend.",
    control:
      "Compare variation between consecutive outlet samples with the averages over a longer interval. A constant average with strong short-period swings points toward mixing, uneven chamber filling or feed surges. A shifted average over the whole run points toward the incoming recipe or lot balance. Trace both the dosing history and chamber records to determine where the problem first appeared.",
    example:
      "Four successive outlet samples contain 35%, 45%, 34% and 46% viscose by the same test method. Their simple mean is 40% for equal-mass samples, yet the individual results span 12 percentage points. Pair these measurements with earlier dosing samples to determine whether the variability was already present at the mixer inlet or persisted through a stage expected to reduce it.",
    handoff:
      "Carry the recipe and production time through the mixer into subsequent opening, cleaning or card feeding. Identify transition output when successive recipes are in the system together. Inspect samples across time when the receiving process requires a uniform local composition as well as an agreed lot-average composition.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Documents a Unimix unit in a Bangladesh mill’s blowroom line.",
      },
      {
        title: "Trützschler blowroom mixers",
        url: "https://www.truetzschler.com/en/spinning/products/blow-room/detailed-information/mixers/",
        supports:
          "Explains multi-trunk mixing and its downstream buffering function on named machines.",
      },
    ],
  },
  "Cleaner (beater)": {
    principle:
      "A blowroom beater opens tufts and exposes embedded contaminants so they can separate from the fibre stream. The rotating opening element and waste-separation geometry determine how the material is presented. Air conveys the retained tufts onward and separated waste is collected. The cleaning stage balances removal of foreign material against preservation of usable fibres.",
    control:
      "Check the inlet and delivery trash measures along with the weight and fibre content of the waste. A rise in collected waste can reflect a dirtier inlet or needless removal of spinnable fibre. Compare the same blend and sampling window, then check whether downstream cleanliness improved and whether short fibres or neps increased.",
    example:
      "In two illustrative 100 kg trials on comparable feed, one cleaner pass rejects 2 kg and the other rejects 3 kg. Waste analysis finds 0.5 and 1.4 kg of reusable fibre respectively. The second trial removes only 0.1 kg more non-reusable material while rejecting 0.9 kg more reusable fibre. Check the remaining trash in the output before judging the practical value of the second result.",
    handoff:
      "Send the opened and cleaned tufts to the next registered blowroom operation or card-feed system. Keep the reject stream identified for waste accounting and retain the sample interval. The receiving process can then link any change in cleanliness or fibre damage to the correct cleaning pass.",
    sources: [
      {
        ...jalalabadRoute,
        supports:
          "Describes successive opening and clearing operations in the blowroom at a Bangladesh spinner.",
      },
      {
        ...blowroomBrochure,
        supports:
          "Distinguishes coarse and fine cleaning operations and relates cleaner selection to incoming material and production.",
      },
    ],
  },
  "Pre-cleaner": {
    principle:
      "The pre-cleaner removes coarse contaminants early in the blowroom while the opened cotton is still in tufts. Loosening the tufts exposes leaf, seed and similar particles for separation. This early stage reduces the contaminant load on later equipment while reserving more intensive opening and fine cleaning for the appropriate steps in the line.",
    control:
      "Compare coarse trash at the inlet and the outlet together with the amount of usable fibre in the reject. If a higher outlet trash load coincides with a higher inlet load, compare removal as a fraction of inlet trash as well as the output result. Retain the waste classification, since larger rejects can be associated with unnecessary fibre loss.",
    example:
      "Two illustrative trial runs start with 4.0 and 6.0 kg of coarse trash per 100 kg feed. Following mass reconciliation, the outlet contains 2.0 and 2.4 kg of that trash. Estimated removal rises from 50% to 60% even though outlet trash increases. Use the next process’s allowable load and the measured fibre loss alongside the percentage when comparing these trials.",
    handoff:
      "Record the feed lot and cleaning stage with the retained tufts and keep the waste separately measured. Deliver the accepted fibre to the mixer or fine-cleaning stage specified for the installation so that observations made at the card can be traced upstream.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Documents opening, heavy-particle separation and cleaning stages used ahead of carding at SQUARE Textiles.",
      },
      {
        ...blowroomBrochure,
        supports:
          "Places the CL-P coarse pre-cleaner upstream of mixers and fine cleaners in a reference cotton line.",
      },
    ],
  },
  "Lap former with condenser": {
    principle:
      "On a conventional lap-fed carding line, a condenser separates opened cotton tufts from conveying air and presents them for formation into a sheet. Consolidating rollers and the winding arrangement build the sheet into a transportable lap. The lap’s mass and edge profile determine how steadily the card receives material. The feed in this arrangement is the cleaned tuft stream from the blowroom.",
    control:
      "Assess variation along the lap and at its edges. Isolated thin stretches after a feed interruption point toward checking condenser and upstream flow records. Repeated light edges suggest comparing the width profile and visible deposit pattern under the mill’s inspection procedure. Check the card results as well, since a visually sound roll can still hide substantial lengthwise mass variation.",
    example:
      "Two illustrative 2 m sections weigh 0.80 and 0.92 kg. Their linear masses are 400 and 460 g/m, a 15% difference relative to the lighter section. Inspect the roll locations and compare their times with airflow or feed interruptions. A correct whole-lap weight can hide this excursion because thick and thin lengths average together.",
    handoff:
      "Label released rolls with blowroom lot, lap-former batch and sample information, then send them to the lap-fed carding route. Mark damaged edges and suspect lengths so the receiver can correlate them with changes in feed or sliver quality.",
    sources: [
      {
        ...jalalabadRoute,
        supports:
          "Describes forming cleaned cotton into blowroom laps and feeding lap or chute mat to the card.",
      },
      {
        title: "SMEDA and JICA, spinning best-practices manual",
        url: "https://smeda.org/phocadownload/Best_Practices_Manuals/BPM_Spinning.pdf#page=23",
        supports:
          "Describes blowroom condensers, lap weight defects and lap edge defects in conventional installations.",
      },
    ],
  },
  "Carding machine (card)": {
    principle:
      "The card converts loose tufts from the blowroom into the first continuous strand in the staple route. The licker-in transfers opened fibres to the clothed cylinder. Relative motion between the cylinder and its flats separates fibre bundles and helps remove impurities and tangled knots called neps. A doffer takes off the web, which is condensed and coiled into a can as card sliver.",
    control:
      "Evaluate sliver linear density, nep count and waste composition together. Correct sliver mass can coexist with poor opening. If neps rise on one card while sister cards receiving the same blend remain stable, compare that machine’s inlet tuft sample, waste and clothing maintenance record. If the increase follows a blend across several cards, trace the raw material and blowroom before attributing the change to a single card.",
    example:
      "In an illustrative comparison, a 10 m sliver sample weighs 49 g, or 4.9 ktex, at each of two cards. Laboratory fibre-nep counts under the same procedure are 95 and 150 per gram. The equal sliver masses establish equal sampled linear density. The card with the higher nep count warrants a paired feed-and-delivery check to see whether the difference arrived in its feed or developed during carding.",
    handoff:
      "Mark the can with blend, card and production time so a draw-frame sample can be traced back to the originating card. Feed released cans to breaker drawing or the designated preparation route. Preserve the identity of an affected can during a quality hold, since doubling later would disperse its fibres across several output cans.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Documents the blowroom, C 70 card and breaker drawing sequence and reports card sliver linear density at a Bangladesh mill.",
      },
      {
        title: "Rieter card enhancements technical brochure",
        url: "https://www.rieter.com/fileadmin/user_upload/products/documents/after-sales/parts/rieter-card-enhancements-brochure-en.pdf#page=7",
        supports:
          "Explains the cylinder, flats, doffing and conversion of loose fibre into a continuous card sliver.",
      },
    ],
  },
  "Breaker draw frame (LMW LDB3 type)": {
    principle:
      "Breaker drawing combines several feed slivers and passes them together through successive roller pairs with increasing surface speeds. Doubling averages independent variation between feed cans. Drafting draws fibres along the direction of travel and reduces the combined strand to the intended linear density. The delivery funnel condenses the drafted web into one sliver for the coiler.",
    control:
      "A feed interruption and a drafting problem leave different evidence. A missing end reduces the combined incoming mass immediately. Irregularity that recurs at a steady interval with all feed ends present warrants comparison with the drafting and coiler histories. Use feed and delivered measurements together, and retain the machine configuration when comparing a fixed-draft breaker with one equipped for electronic correction.",
    example:
      "Six card slivers at 5.0 ktex give a combined feed of 30.0 ktex. At draft 6, theoretical delivery is 5.0 ktex. If one end drops out for a sustained interval and there is no correction or feed stop, the calculated delivery falls to 25.0 ÷ 6, or about 4.17 ktex. An isolated dip of this scale and a matching creel event provide a testable explanation for the affected length.",
    handoff:
      "Identify the breaker delivery and its contributing card cans. On the carded ring route, the next drawing passage can further equalise the sliver. On a combed route, pre-comb drawing may instead feed lap preparation. The product routing record determines which destination collects each can.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Identifies the breaker and finisher draw-frame passages and reports the doubling used in one Bangladesh spinning trial.",
      },
      {
        ...drawFrameBrochure,
        supports:
          "Documents the LDB3 breaker family, drafting drives, creel and coiler configurations.",
      },
      {
        ...jalalabadRoute,
        supports:
          "Distinguishes the drawing passages on carded and combed routes.",
      },
    ],
  },
  "Finisher draw frame (LMW LDB3 type)": {
    principle:
      "Finisher drawing delivers a sliver with the linear-density profile required by the next machine. It doubles incoming slivers and drafts them through successive roller pairs. In an autolevelling configuration, measured changes in incoming mass are matched to draft corrections as the corresponding fibre reaches the drafting zone. A delivery monitor can provide a separate check on the resulting sliver.",
    control:
      "Check the delivery mean and variation over a common test length, and compare the results with the feed history. A persistent shift across several cans calls for a comparison with the specified count and an independent sliver mass measurement. A defect confined to short lengths near feed changes warrants examination of the creel and correction timing records. Confirm the exact model and levelling equipment, since the LMW brochure separates LDB3 breaker models from LDF3 autolevellers.",
    example:
      "For a target of 4.8 ktex, a 10 m cut should weigh 48 g. Three successive cuts weigh 48, 46 and 48 g. The middle cut is about 4.2% light, while the three-cut mean is about 1.4% light. Keep the cut positions in the report, since the mean understates the size of the local deviation that a downstream machine receives.",
    handoff:
      "Keep the delivery, lot and sample identifiers with the cans. Depending on the specified route, released sliver moves to the roving frame ahead of ring spinning or goes directly to a rotor spinning machine. Supply the next operator with both the mean count and any interval on hold.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Documents use of an autoleveller on the finisher passage and the subsequent conversion of drawn sliver to roving in Bangladesh.",
      },
      {
        ...drawFrameBrochure,
        supports:
          "Distinguishes the manufacturer’s LDB3 and LDF3 families and describes electronic and mechanical variants.",
      },
      {
        title: "Rieter RSB-D 55 and SB-D 55 draw frames",
        url: "https://www.rieter.com/products/systems/spinning-preparation/draw-frame-rsb-dsb-d-55",
        supports:
          "Identifies levelling and separate monitoring of delivered sliver as model-dependent functions.",
      },
    ],
  },
  "Lap former": {
    principle:
      "The combing lap former turns drawn slivers into a wide, rolled batt that the comber can feed a small distance with each cycle. Several strands are drafted and spread into a sheet, then consolidated and wound. Batt mass across the width, fibre orientation and lap build determine how consistently the comber can grip each fringe.",
    control:
      "Measure mass along the lap and inspect its width profile. Equal whole-width mass can hide a light edge compensated by extra material in the centre. If one comber head gives a high noil rate, trace the lap identity and width profile alongside the head’s records. Changes that consistently follow laps from one preparation lot justify investigation at the lap former before a head-specific diagnosis.",
    example:
      "A 10 m sample of batt weighs 720 g, giving a mean of 72 g/m. Separate equal-width samples at two positions both total 72 g/m, but their edge, centre and edge contributions are 24/24/24 and 20/32/20 g/m. The second sample presents less fibre at each edge on every feed, even though the whole-width mean matches. The comparison calls for a width-profile check.",
    handoff:
      "Preserve drawing-lot and lap-former identifiers when grouping laps for the comber. Inspect lap edges and unwinding behaviour against the product specification before release. The lap is a prepared fibre sheet for combing, and the comber’s accepted output returns to the sliver form for further drawing.",
    sources: [
      {
        ...divineRoute,
        supports:
          "Lists an OMEGAlap and combers in the machinery of a named Bangladesh spinner.",
      },
      {
        title: "Rieter OMEGAlap E 36 combing preparation",
        url: "https://www.rieter.com/products/systems/spinning-preparation/omegalap-e-36",
        supports:
          "Relates fibre orientation, batt structure, uniform weight and lap buildup to preparation for combing.",
      },
    ],
  },
  Comber: {
    principle:
      "The comber repeatedly grips the incoming lap in nippers and presents the projecting fringe to a circular comb. A top comb acts as retained fibres are drawn off, and detaching rollers overlap successive fringes to form a continuous web. The process improves fibre alignment and removes a fraction rich in short fibres and neps, called noil. The webs from the combing heads are combined and delivered as sliver.",
    control:
      "Interpret noil extraction together with the incoming fibre-length distribution and output quality. A rise in noil can reflect shorter material entering the machine or a change in the selection at the heads. Compare noil rate, usable fibre in the waste and nep or short-fibre results for matched laps before concluding that additional extraction improves the product.",
    example:
      "In an illustrative trial, 100 kg of lap on the same moisture basis yields 83 kg of combed sliver and 17 kg of noil, assuming other losses are negligible. Noil extraction is therefore 17% of lap feed. A rerun yielding 20 kg of noil consumes 3 kg more per 100 kg. Compare the resulting slivers against the same laboratory criteria before accepting the extra loss.",
    handoff:
      "Route the combed sliver to the specified post-comb drawing passage with lap and head traceability. Keep noil as a separate identified stream for grading and any authorised reuse. The value of the combing stage is assessed through the released sliver and subsequent yarn performance along with the fibre yield.",
    sources: [
      {
        ...divineRoute,
        supports:
          "Lists combing preparation and Rieter combers at a Bangladesh operation.",
      },
      {
        ...jalalabadRoute,
        supports:
          "Identifies the drawing passage after combing on its combed route.",
      },
      {
        title:
          "Felix Hasler, circular comb and top comb, Rieter Spinnovation 27",
        url: "https://www.rieter.com/fileadmin/user_upload/services/documents/customer-magazines/spinnovation/Spinnovation-no-27-en.pdf#page=13",
        supports:
          "Explains removal of shorter fibres during combing and the role of the combing fringe.",
      },
      {
        title: "Rieter E 90 comber",
        url: "https://www.rieter.com/products/systems/spinning-preparation/comber-e-90/",
        supports:
          "Identifies batt feed, circular comb, drafting and delivered sliver monitoring on a reference model.",
      },
    ],
  },
  "Speed frame (LMW LF4280 type)": {
    principle:
      "The speed frame drafts finisher sliver into a finer strand and uses a rotating flyer to give that strand enough twist to survive handling. The bobbin and flyer rotate at different speeds to wind the roving. The package build has to keep the strand supported during transport while allowing reliable withdrawal at the ring-frame creel.",
    control:
      "Investigate roving linear density, twist and package build separately. Frequent breaks at the same package layer can justify checking the winding history and package shape. Difficult drafting across otherwise sound packages points toward comparing roving count and twist by position and lot. A weak roving can break in withdrawal, while excessive cohesion can make ring drafting less stable.",
    example:
      "If finisher sliver is 4.8 ktex and the target roving is 0.60 ktex, the nominal mass draft is 8. A 10 m roving sample should weigh 6.0 g. A sample weighing 6.6 g is 10% heavier. Confirm the input count and repeat the measurement at other positions to distinguish a common feed shift from a position-specific result.",
    handoff:
      "Transfer identified roving bobbins to the ring-frame creel with the lot, count and doff record. Keep a damaged or out-of-count bobbin traceable to the speed-frame position. Ring drafting depends on both the roving weight and the condition in which it unwinds.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Reports the simplex stage, finisher sliver, roving linear density and flyer twist for a Bangladesh trial.",
      },
      {
        title: "LMW LF4280 series speed-frame brochure",
        url: "https://www.lmwtmd.com/pdf/downloads/Speedframe-LF42800-Series.pdf",
        supports:
          "Identifies the LF4280 drafting and flyer system and bobbin arrangement.",
      },
      {
        title: "Rieter F 37 roving-frame technical brochure",
        url: "https://www.rieter.com/fileadmin/user_upload/products/documents/systems/spinning-preparation/rieter-f-37-roving-frame-brochure-3792-v1-101802-en.pdf#page=7",
        supports:
          "Identifies the separate drafting, flyer, bobbin and bobbin rail drives, and specifies roving twist and draft ranges on a reference machine.",
      },
    ],
  },
  "Ring frame, 1,200 spindles": {
    principle:
      "In ring spinning, a creel supplies roving to the drafting system, which reduces it to the required yarn linear density. The yarn passes through a traveller that turns around the ring as the spindle drives the cop. Traveller rotation inserts twist, and its speed difference from the spindle allows yarn to wind onto the cop. The ring rail builds the shape over the doff.",
    control:
      "Assess yarn count, twist, tension-related breaks and cop build as separate measures. A sustained count shift across a row suggests checking the roving lots and shared drafting data. A higher break rate at one position merits comparison of its samples, cop build and ring or traveller maintenance history. Match observations by the stage of the cop build, since tension changes as the package grows.",
    example:
      "A 0.60 ktex roving contains 600 tex. At theoretical mass draft 30 it yields 20 tex before allowing for contraction and other process effects. If a lot at 0.63 ktex ran at the same draft, the theoretical yarn would be 21 tex. This 5% difference illustrates why feed checks belong in the investigation of heavy yarn.",
    handoff:
      "Send the correctly identified cops to winding and retain spindle or doff information wherever the tracing system supports it. Winding can clear detected faults and join the yarn into a larger package. Count drift, twist and strength still require evaluation against the spinning lot specification.",
    sources: [
      {
        ...jalalabadRoute,
        supports:
          "Documents simplex, ring spinning and automatic winding as successive operations at a Bangladesh mill.",
      },
      {
        title: "Bräcker short-staple ring and traveller manual",
        url: "https://www.rieter.com/fileadmin/user_upload/services/documents/expertise/bracker-manuals/bracker-short-staple-manual-97333-en.pdf#page=49",
        supports:
          "Relates ring traveller motion and yarn tension to the ring rail stroke and the stage of cop buildup.",
      },
    ],
  },
  "Compact spinning attachment (on ring frames)": {
    principle:
      "Compact spinning narrows the fibre ribbon after final drafting and before ring twist takes hold. In pneumatic designs, a pressure difference draws the strand through a controlled condensing zone. Gathering outside fibres reduces the width of the spinning triangle, so more of the fibres can be incorporated into the yarn body. Conventional ring twist and winding onto the cop still follow.",
    control:
      "Compare hairiness and breaking tenacity across spindles at matched yarn count, twist and fibre lot. With pneumatic compacting, a cluster of poorer results on positions sharing a vacuum branch gives a reason to compare its pressure records and condensing components with a stable branch. A general increase across several branches calls for review of the common roving and process data as well.",
    example:
      "In an illustrative matched test, groups using the same roving and count measure a hairiness index of 6.0 and 4.8 on the same instrument. The second group measures 20% lower on that index. Check replicate cops and confirm twist, count and tenacity before relating the difference to compaction. Classify and report the specific index used so results from different measurement systems are interpreted correctly.",
    handoff:
      "Keep compact-spun cops identified by product route and traceable to their spindle positions or production groups. At winding and yarn testing, compare them with the specified compact-yarn acceptance criteria and carry the results into downstream assessment for the intended fabric.",
    sources: [
      {
        ...squareStudy,
        supports:
          "Compares compact spinning vacuum arrangements on ring frames supplied with the same cotton roving at SQUARE Textiles.",
      },
      {
        title: "Rieter COMPACTeasy compacting device",
        url: "https://www.rieter.com/products/components/ring-and-compact-spinning/compacteasy",
        supports:
          "Documents a mechanical compacting alternative and supports distinguishing the types of attachment.",
      },
    ],
  },
  "Open-end rotor spinning machine": {
    principle:
      "The rotor machine feeds drawn sliver to an opening roller that separates its fibres and sends them in an airstream to a spinning rotor. Fibres accumulate around the rotor groove and join the open end of the withdrawing yarn. Rotor rotation supplies twist, and the yarn is wound directly into a package. The drawn sliver therefore bypasses the roving stage used for ring spinning.",
    control:
      "Use position-level end breaks, piecing rejects and yarn tests to distinguish an individual spinning unit from a feed-wide issue. A recurring fault on one rotor position warrants comparison of its opening and rotor service records with the adjacent units. If faults increase across the positions fed from one lot, compare sliver mass, fibre composition and contamination with a stable lot.",
    example:
      "An illustrative 4.8 ktex sliver fed at 1.5 m/min supplies 7.2 g/min. At a yarn withdrawal speed of 240 m/min, a loss-free mass balance gives 0.030 g/m, or 30 tex. A 5% sustained fall in feed mass at the same withdrawal rate would give 28.5 tex under those assumptions. Actual count still requires a weighed length because the opening stage can reject material.",
    handoff:
      "Send completed packages to the lot’s yarn testing, conditioning or dispatch route. Link suspect packages to the source sliver can and spinning position before the packages are combined for shipment. Record piecing behaviour separately from persistent count variation because it represents a different interruption mechanism.",
    sources: [
      {
        ...divineRoute,
        supports:
          "Lists rotor spinning and dedicated drawing passages at a named Bangladesh spinner.",
      },
      {
        title: "Rieter rotor spinning components technical brochure",
        url: "https://www.rieter.com/fileadmin/user_upload/products/documents/after-sales/parts/rieter-rotor-auto-brochure-en.pdf#page=22",
        supports:
          "Explains how separated fibres travel to the rotor, collect in the groove and become part of the withdrawing yarn.",
      },
      {
        title: "Rieter R 70 rotor spinning machine",
        url: "https://www.rieter.com/products/systems/rotor-spinning-machines/rotor-spinning-machine-r-70",
        supports:
          "Describes rotor cleaning during piecing and addresses spinning of material with higher trash content.",
      },
    ],
  },
  "Automatic winder (Rieter Autoconer X6 type)": {
    principle:
      "The winder transfers yarn from small spinning cops onto the package required by the next process. Yarn passes a clearer that detects defined faults. A cut removes a defect, separated ends are recovered and spliced, and winding resumes. Controlled yarn tension and traverse determine the package build and how the yarn will withdraw at the customer’s machine.",
    control:
      "Review clearer cuts, splice outcomes and package condition together. A high cut rate across winders receiving one spinning lot points toward a lot-level investigation. Repeated splice rejection at one winding position calls for comparison with stable positions handling the same yarn. Confirm the intended package use before deciding whether a variation in firmness or build will affect the next stage.",
    example:
      "In a trial comparison, one position records 18 clearing cuts over 90 km and a second records 14 over 50 km. The comparable rates are 0.20 and 0.28 cuts/km, making the second rate 40% higher despite the lower event total. Keep clearing cuts, package changes and splice retries in distinct fields so the analysis can distinguish upstream defects from winding events.",
    handoff:
      "Identify the finished package by yarn lot, winding route and inspection outcome for warping, knitting, dyeing or dispatch. Retain any available association with the incoming ring position to investigate recurring faults. Release against the agreed product criteria, including the splice quality and package presentation required by the receiver.",
    sources: [
      {
        ...jalalabadRoute,
        supports:
          "Documents transfer from ring bobbins to winding and identifies clearing, splicing and optional processing functions in Bangladesh.",
      },
      {
        title: "Rieter Autoconer X6",
        url: "https://www.rieter.com/products/systems/winding-machines/automatic-package-winding-machine-autoconer",
        supports:
          "Describes different cop feed arrangements, splice technology and package build controls for the machine family.",
      },
      {
        title: "Rieter, new perspectives with the Autoconer X6",
        url: "https://www.rieter.com/company/news-and-success-stories/details/new-perspectives-with-the-autoconer-x6",
        supports:
          "Explains yarn clearing, splicing and checks on the appearance of a splice.",
      },
    ],
  },
};
