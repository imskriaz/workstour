const bangladeshWeaving = {
  title:
    "Bangladesh Skills for Employment Investment Programme, Weaving Technology competency standard",
  url: "https://seip-fd.gov.bd/wp-content/uploads/2019/07/Competency-Standard-%E2%80%93-Weaving-Technology.pdf#page=9",
  supports:
    "Conventional, air-jet and rapier picking as distinct methods, along with shedding, beat-up and fabric fault assessment.",
};
const bangladeshPreparation = {
  title:
    "Dhaka University of Engineering & Technology, Textile Engineering curriculum",
  url: "https://www.duet.ac.bd/storage/curriculum-rules/2022-11-13_1668327659_240.pdf#page=47",
  supports:
    "Bangladesh teaching scope for warping equipment and calculations, sizing, weaving motions and fault analysis.",
};
const cottonWorksWeaving = {
  title: "Cotton Incorporated, CottonWorks Weaving Basics",
  url: "https://cottonworks.com/learning-hub/weaving/weaving-basics/",
  supports:
    "Weaving cycle, preparation and distinctions between shuttle, rapier and fluid-jet weft insertion.",
};
const cottonWorksPreparation = {
  title: "Cotton Incorporated, CottonWorks Preparation for Weaving",
  url: "https://cottonworks.com/learning-hub/weaving/preparation-for-weaving/",
  supports:
    "Warping, sizing, drawing-in and tying-in, including when a prepared warp can reuse the existing draft.",
};
const squareDenims = {
  title: "Square Denims, Denim Fabric Manufacturing, Habiganj, Bangladesh",
  url: "https://www.squaredenims.com/division/denim",
  supports:
    "The manufacturer describes both air-jet and rapier weaving and a route with rope dyeing and slashing.",
};
const cottonWorksDenim = {
  title: "Cotton Incorporated, CottonWorks Denim Basics",
  url: "https://cottonworks.com/learning-hub/denim/denim-basics/",
  supports:
    "Indigo warp preparation routes and interpretation of warp-faced 3 × 1 twill.",
};
const jabbarJute = {
  title: "Jabbar Jute Mills, Manufacturing, Bhairab, Bangladesh",
  url: "https://www.jabbarjutemill.com/manufacturing",
  supports:
    "Distinct hessian and sacking loom groups and the local production route from spinning through weaving to finishing.",
};
const juteStudy = {
  title:
    "Institute of Developing Economies, An Analysis of Technological Change in Jute Weaving in Bangladesh",
  url: "https://www.ide.go.jp/library/English/Publish/Periodicals/De/pdf/83_02_03.pdf#page=1",
  supports:
    "Historical distinction between lighter hessian and heavy plain or twill sacking and their applications.",
};
const nomanTerry = {
  title: "Noman Terry Towel Mills, Bangladesh",
  url: "https://www.nttml.com/index.html",
  supports:
    "Integrated terry production in Bangladesh and a published view of jacquard terry weaving.",
};
const tsudakomaTerry = {
  title: "Tsudakoma, ZAX001neo Terry air-jet loom technical brochure",
  url: "https://ftp.tsudakoma.co.jp/english/download/data/textile/zax001neo_terry/ZAX001neo-Terry.pdf",
  supports:
    "Double-beam let-off, separate ground and pile tension controls, and electronic pile ratio control on the reference model.",
};
const directWarping = {
  title: "KARL MAYER, WARPDIRECT technical data sheet",
  url: "https://www.karlmayer.com/ecomaXL/files/KM_FS_WARPDIRECT_encn.pdf#page=2",
  supports:
    "Electronic length measurement, contact pressure control and matching beam diameters within a batch on the reference model.",
};

export const weavingGuides = {
  "Air-jet loom": {
    principle:
      "The loom interlaces a sheet of lengthwise warp ends with crosswise weft picks. A feeder measures a pick, a main nozzle launches it into the shed between raised and lowered warp ends, and relay nozzles carried along the profiled reed sustain its flight. After insertion, the reed pushes the pick to the cloth edge and the take-up advances the growing fabric.",
    control:
      "A readable arrival window links the pneumatic process to machine timing. If stops cluster on one weft colour, yarn feed and that channel become stronger candidates than a pressure fault shared by every colour. If several channels show late arrival together, trend the common pressure and valve performance against the approved baseline. A far-side sensor result confirms arrival at its position, while cloth inspection can reveal faults that an arrival signal alone misses.",
    example:
      "In an illustrative log, two weft channels each run for 12,000 picks. One records 18 missed arrivals and the other records 2, giving 1.5 and 0.17 per 1,000 respectively. The ninefold difference makes the affected channel a useful starting point. Comparing its package change times with the event log can distinguish a recurring feed problem from a single poor package.",
    handoff:
      "Send the greige roll to inspection with its beam, yarn lots and machine record. Record the position and side of repeated short picks so the inspection findings can be compared with weft arrival and stop data. Square Denims documents air-jet capacity at a Bangladesh mill, while the Toyota catalogue illustrates one reference insertion system.",
    sources: [
      squareDenims,
      bangladeshWeaving,
      {
        title: "Toyota Industries, JAT910 air-jet loom catalogue",
        url: "https://textile-machinery.toyota-industries.com/en/catalog2022/catalog/jat910_e.pdf#page=3",
        supports:
          "Reference insertion diagram, main and sub-nozzle arrangements, valve timing, air pressure and mispick sensing.",
      },
    ],
  },
  "Rapier loom": {
    principle:
      "A rapier picks up a measured length of weft from a stationary supply. On a double-rapier loom the giver carries the yarn into the shed, transfers it to the receiver near the centre, and the receiver draws it to the far side. The reed then beats the completed pick into the cloth. The mechanical transfer can accommodate a range of yarns when the grippers, feed and shed suit the article.",
    control:
      "The transfer depends on the overlap between grip and release, as well as a clear shed. A recurring short pick ending near the centre supports a transfer hypothesis. A failure before the yarn reaches the centre points upstream toward initial pickup or supply. Compare the location of the weft end and which yarn selection was active before assigning a fault to a gripper.",
    example:
      "A sample calls for 24 picks per centimetre and an eight-pick repeat. A 10-centimetre specimen contains 240 picks and should show 30 complete repeats. If six short picks all occur on the same coloured pick near the centre, compare that channel’s package and gripper presentation with the other colours under the approved diagnostic procedure.",
    handoff:
      "Retain a face-marked swatch and its colour sequence. Send the inspected roll onward with its construction and positions of recurring defects. Square Denims identifies rapier capacity in Habiganj, and Itema documents both guided and free-flight transfer configurations for its R9500 EVO series.",
    sources: [
      squareDenims,
      cottonWorksWeaving,
      {
        title: "Itema, R9500 EVO technical brochure",
        url: "https://www.itemagroup.com/wp-content/uploads/2024/09/itema_brochure_R9500evo_51_01_09_Cbd_20240904_EN.pdf#page=6",
        supports:
          "Guided rapier weft transfer and separate receiving and inserting gripper assemblies on the reference model.",
      },
    ],
  },
  "Shuttle loom": {
    principle:
      "The shuttle carries its own weft package, a pirn, and travels through the open warp shed from one shuttle box to the other. Weft draws off the pirn as the shuttle crosses. The reed seats the pick and the shuttle returns on a later shed. The filling can turn around the outer warp ends between passes, making a continuous edge alongside the woven body.",
    control:
      "The shed must provide clearance during the shuttle flight, and the receiving box must accept the shuttle at the end of the crossing. Defects that repeat on alternating picks can have a directional cause because successive picks travel in opposite directions. An intermittent package defect can instead follow a particular pirn or part of its unwinding cycle. Compare defect position and the change log before choosing a cause.",
    example:
      "At an illustrative 18 picks per centimetre, one metre requires 1,800 crossings. If a pirn yields 90 sound picks, it provides about 5 centimetres of fabric at that density. A fault repeating at roughly that interval is a reason to compare pirn changes with the cloth marks. A fault on every second pick suggests a different test of direction and edge behaviour.",
    handoff:
      "Record the loom, warp beam and pirn lot with the roll. Preserve the edge in a defect sample and label the corresponding direction of travel if known. Findings about unwinding go back to winding, while cloth construction and visible faults go to inspection.",
    sources: [bangladeshWeaving, cottonWorksWeaving],
  },
  "Terry loom": {
    principle:
      "A terry loom feeds a structural ground warp and a separate pile warp. In a three-pick construction, the first two picks sit short of the cloth edge. At full beat-up the group travels to the edge and draws extra length from the pile warp, forming loops where the design binds it around the picks. The tauter ground warp holds the fabric structure.",
    control:
      "Pile supply, ground tension and the beat-up sequence have distinct effects. A shallow band across the width can be compared with the pile let-off record and the position of a programmed border. A narrow strip of low loops in the same warp position directs attention to the local pile ends. Comparing the two faces also helps distinguish a change in pile height from a design that shifts loops between faces.",
    example:
      "At an illustrative 24 picks per centimetre, a 15-centimetre three-pick pile zone has 360 picks and 120 beat-up groups. If shallow loops cover precisely 2 centimetres at the border, compare its 48 picks with the programmed transition before treating it as a fault. If the band falls outside the motif and spans all pile ends, compare beam and motion records for that interval.",
    handoff:
      "Send the greige towel roll and a marked sample to inspection and finishing with the ground and pile beam identities, pile pattern and intended border positions. Judge finished loop appearance and absorbency on the finished fabric because treatment can influence both. Noman provides the Bangladesh production context, and Tsudakoma documents controls on one reference machine.",
    sources: [
      nomanTerry,
      tsudakomaTerry,
      {
        title: "University of Arizona weaving archive, Pile Weaves",
        url: "https://www2.cs.arizona.edu/patterns/weaving/monographs/ics513.pdf#page=26",
        supports:
          "Illustration of a three-pick terry construction with paired warps and grouped beat-up.",
      },
    ],
  },
  "Denim loom (3/1 twill)": {
    principle:
      "In a warp-faced 3/1 denim twill, each warp end passes over three weft picks and under one in a four-pick repeat. Successive ends shift the binding point so the pattern forms a diagonal. A dyed warp and lighter weft therefore give different appearances on the face and back. The term 3/1 describes the interlacement and can be produced on more than one type of weft insertion system.",
    control:
      "The draft and shedding plan set the direction and continuity of the diagonal. Let-off and take-up influence the spacing near the cloth edge, especially after a stop. A break in the diagonal throughout the width suggests a pick-sequence or shedding issue, while a single persistent lengthwise line warrants checking the corresponding warp end, drawing and yarn lot.",
    example:
      "An illustrative specimen woven at 20 picks per centimetre contains 100 picks in 5 centimetres and 25 repeats along one warp end. On a magnified face sample, 75 of those positions should show that warp above the corresponding pick. If the count holds but the diagonal steps in the opposite direction from the approved cut, verify face orientation and the draw plan before rejecting the specimen.",
    handoff:
      "Retain the warp dye lot and beam identities, weft lot, weave direction and roll inspection record for finishing. Skew correction and compressive shrinkage can be part of the denim route, with release based on the article specification. Square Denims documents local rope dyeing, slashing and both air-jet and rapier weaving.",
    sources: [squareDenims, cottonWorksDenim],
  },
  "Hessian loom": {
    principle:
      "A hessian loom interlaces jute warp and filling to make a relatively light, open woven cloth suitable for wrapping, converting or industrial use. On a shuttle version, the pirn travels through the open shed and the reed seats each pick. In plain hessian, alternating interlacement makes each end bind on every other pick. The intended openness is set jointly by yarn size and thread spacing.",
    control:
      "Count ends and picks as separate checks because a width error and a filling-density error can produce similar mass changes. A lengthwise gap can be traced to missing or displaced warp. A band crossing the width calls for comparing the local pick count and stop history. Jute yarn variation can also produce an apparent bar while the thread count remains correct.",
    example:
      "An illustrative roll has an agreed 200 grams per square metre. A conditioned 20 by 25 centimetre specimen covers 0.05 square metres and should weigh 10 grams at the target. A mass of 9 grams gives 180 grams per square metre. Check yarn size and both thread counts before deciding whether the discrepancy comes from low pick density.",
    handoff:
      "Send the cloth with its width, mass, construction and defect record to the specified finishing or converting step. Jabbar Jute Mills documents hessian weaving at Bhairab and identifies calendering, cutting, sewing and baling among its downstream operations, with routing determined by the product.",
    sources: [jabbarJute, juteStudy, cottonWorksWeaving],
  },
  "Sacking loom": {
    principle:
      "A sacking loom weaves a heavy jute cloth for bag conversion. An order may use a plain or twill construction, with yarn size and spacing selected for its required weight and performance. The shedding plan controls the interlacement and the reed sets each incoming pick at the cloth edge. Cloth from the loom becomes bag panels or blanks at a later operation.",
    control:
      "A heavy-looking strip can result from larger yarn or extra picks. Compare pick count along the same distance, then compare yarn lot and visual yarn bulk. On an order with grouped warp ends, a missing member of a group may create a narrow weak line without changing overall mass enough to flag it. Thread-count inspection and testing to the order specification address different risks.",
    example:
      "An illustrative sack panel requires 480 grams per square metre. A 0.10-square-metre cloth specimen should weigh 48 grams. A sample at 48 grams with a repeating missing warp end still requires review because overall mass averages away that local defect. Record its position and retain a specimen for the applicable strength check.",
    handoff:
      "Pass the roll, construction and inspected usable width to cutting and sewing. Finished bag release also needs the specified weight, seam, marking and packing checks. The Jabbar mill catalogue gives examples of distinct sacking constructions and buyer-defined bag requirements.",
    sources: [
      jabbarJute,
      {
        title: "Jabbar Jute Mills, Products, Bhairab, Bangladesh",
        url: "https://www.jabbarjutemill.com/products",
        supports:
          "Examples of B-twill and other sacking orders specified by construction, weight, dimensions and seam requirements.",
      },
      juteStudy,
    ],
  },
  "Plain shuttle power loom": {
    principle:
      "In plain weave, a powered shedding motion raises alternate warp ends for one pick and reverses the selection for the next. A shuttle supplies the crosswise yarn, the reed beats the pick into place and take-up moves the cloth forward. Let-off supplies warp as the fabric grows. The alternating lifts give plain weave its one-over, one-under structure.",
    control:
      "Check a suspected float against the alternating interlacement in adjacent ends and picks. A float confined to one warp position makes a misplaced, broken or trapped end a plausible candidate. A wrong interlacement across the full width suggests checking the shedding and picking sequence. Faults at the selvedge need a separate review of the filling turn and edge tension.",
    example:
      "At 18 picks per centimetre, a 5-centimetre specimen should show 90 picks and 45 two-pick repeats. If it has the intended count but every tenth warp end shows a repeated float, check the draft and ends at those regular positions. A take-up change would alter spacing while leaving the one-over, one-under sequence intact.",
    handoff:
      "Send roll identity, beam and pirn lot, width and count results with the cloth. A retained sample should include both an unaffected part and the visible fault with the warp direction marked. The Bangladesh competency standard supplies the conventional loom training context.",
    sources: [bangladeshWeaving, cottonWorksWeaving],
  },
  "Power loom, woollen (shuttle)": {
    principle:
      "This loom passes a shuttle carrying woollen filling between two layers of warp. Shedding sets the interlacement and the reed moves each pick to the cloth edge. The cloth leaves the loom at its greige dimensions. Where the article calls for wet finishing or fulling, the final dimensions and handle are determined after that treatment.",
    control:
      "A woollen yarn may display changes in bulk even where pick spacing stays steady. Compare a visible band with a hand count of the picks and the weft lot record. If the pick count dropped around a known stop, examine the start-up section separately. If spacing stays even and the same band follows one lot, compare yarn size and appearance with the approved sample.",
    example:
      "On an illustrative trial the greige width is 150 centimetres and the finished width is 138 centimetres. The 12-centimetre loss represents 8 percent of the original width. If the cloth meets the greige target and falls short only after fulling, compare the finishing trial with the specified dimensional change before adjusting the weaving width.",
    handoff:
      "Send the cloth with greige width and weight, yarn batch, construction and a reference swatch to the approved finishing route. The Bangladesh standard supports conventional picking and beat-up as taught skills, while the wool reference covers how finishing changes woven wool cloth.",
    sources: [
      bangladeshWeaving,
      cottonWorksWeaving,
      {
        title: "The Woolmark Company, Wool fabric finishing",
        url: "https://www.woolmark.com/industry/product-development/wool-processing/woollen-finishing/",
        supports:
          "The contribution of wool finishing to fabric dimensions, appearance and handle.",
      },
    ],
  },
  "Power loom with jacquard": {
    principle:
      "A Jacquard head selects warp positions through hooks and harness cords, allowing a motif to extend beyond the small groups available on a shaft loom. On a card-controlled head the card sequence encodes successive lifts, while electronic heads store the selection digitally. The loom still performs weft insertion and beat-up in time with those selections.",
    control:
      "A motif error at the same pick number across each repeat invites a check of the design sequence. A single warp position that fails wherever the pattern calls for it suggests checking that hook, cord or end against its neighbours. One missed weft pick can also shift the visible design relationship, so the woven sample should be compared with both the lift plan and the pick record.",
    example:
      "A trial motif repeats every 48 picks and the cloth is set to 24 picks per centimetre, so its expected length is 2 centimetres. Five complete motifs should span 10 centimetres. A visible error at pick 17 of each motif points toward repeat data or selection at that step. A vertical streak surviving every repeat supports investigation of the corresponding warp position.",
    handoff:
      "Retain the approved motif, draft, card chain or file revision, yarn identities and face-marked swatch with the inspected cloth. Bangladesh reporting establishes powered silk weaving at Rajshahi Silk Factory. Stäubli provides an international electronic Jacquard reference, with card-controlled equipment requiring its own model evidence.",
    sources: [
      {
        title: "Bangladesh Sangbad Sangstha, Rajshahi Silk Factory power looms",
        url: "https://www.bssnews.net/news/435555",
        supports:
          "Powered silk weaving investment at the named Bangladesh facility.",
      },
      {
        title: "Science Museum Group, Jacquard hand loom",
        url: "https://collection.sciencemuseumgroup.org.uk/objects/co8405056/jacquard-hand-loom",
        supports: "Card and pin selection on a historical Jacquard reference.",
      },
      {
        title: "Stäubli, SX PRO electronic Jacquard machine",
        url: "https://www.staubli.com/global/en/textile/products/jacquard-machine/flat-terry-technical-fabric-sx-pro.html",
        supports:
          "Synchronized hook selection and silk applications on a named electronic reference head.",
      },
    ],
  },
  "Direct warper": {
    principle:
      "A direct warper withdraws individual ends from a creel and winds their parallel sheet across a section beam. Each thread follows a controlled path through guides and a comb or reed, so position and spacing remain traceable. For a high end count, several matched section beams can be brought together at the slasher to form the loom warp.",
    control:
      "The essential batch checks are end count, length and uniform build. A shorter member of the beam set can run out first on the slasher, even when its diameter looks similar. A ridge or soft edge on one package suggests looking at end distribution, contact pressure and tension history. Use the meter record and package profile together to distinguish length from build.",
    example:
      "A job needs 4,800 warp ends wound to the same planned length. A creel set up for 800 working ends gives six section beams. If one beam measures 1,990 metres and the others measure 2,000, an idealized full combined sheet stops at 1,990 metres and leaves 10 metres on each of the five longer beams before any further process losses.",
    handoff:
      "Release the beams as one traceable set to sizing with matched lengths, end counts, yarn lots and winding direction. Record any beam that has been held and reconcile the set before combining it. The KARL MAYER data sheet documents length and package control on a reference direct warper.",
    sources: [bangladeshPreparation, cottonWorksPreparation, directWarping],
  },
  "Sectional warper": {
    principle:
      "A sectional warper lays successive full-length bands side by side on a drum, preserving the end order across their widths. When the planned warp has been built, all bands unwind together onto the beam. This approach can reproduce warp stripes because the creel sequence sets the colour order and the placement of each band determines where the sequence repeats.",
    control:
      "Compare each band’s length, width, start position and build. A gap or overlap at a band boundary can show in the final sheet as an abrupt shift in spacing. A misplaced colour inside every band points toward creel order. A boundary fault recurring only at band joins leads first to checking traverse and band placement.",
    example:
      "An illustrative 2,400-end warp is built as eight 300-end sections. A 60-end stripe repeat fits five times in each section, giving 40 repeats across the width. If one repeat at every band boundary appears to have only 59 ends, examine the last and first positions on either side of each joint and compare them with the count within each band.",
    handoff:
      "Send the beam to the next preparation stage with its full-width end plan, band count, winding direction and lease positions. Check the first and last colours and each boundary against the article plan before drawing-in or the specified further treatment.",
    sources: [
      bangladeshPreparation,
      cottonWorksPreparation,
      {
        title: "KARL MAYER, PROWARP sectional warper",
        url: "https://www.karlmayer.com/en/products/warp-preparation/sectional-warpers/prowarp/",
        supports:
          "Sectional warp preparation with layer build-up, measuring and camera-based process monitoring on the reference equipment.",
      },
    ],
  },
  "Ball warper": {
    principle:
      "A ball warper collects many parallel warp ends into a rope and winds it on a traversing package for rope dyeing. It keeps yarn ends individually recoverable by maintaining their order and using leases where the process calls for them. After dyeing, long-chain beaming opens the ropes back into sheets before sizing where the article requires it.",
    control:
      "End count and package build matter because a rope must unwind consistently through the dye range and later separate cleanly. An end missing before dyeing can reappear as a count discrepancy at rebeaming. A downstream tangle near a recorded lease should be compared with the lease and winding histories to see whether it originated in warping, dyeing or the rope opening stage.",
    example:
      "An illustrative 3,600-end order made from twelve 300-end ropes expects 3,600 ends after rebeaming. If eleven ropes reconcile and one has 298, the combined sheet contains 3,598. Trace the affected rope’s warping and dye records before combining it with the others, since the two-end shortage may turn into missing warp positions in cloth.",
    handoff:
      "Pass each ball to rope dyeing with its rope number, yarn lot, end count and recorded length. Carry those identifiers through rebeaming so the dye lot and warp order can be reconciled before sizing. Saad Group identifies ball warping, rope dyeing, long-chain beaming and sizing on its Bangladesh denim route.",
    sources: [
      {
        title: "Saad Group, integrated denim manufacturing route, Bangladesh",
        url: "https://saadgroup.com.bd/at-a-glance/",
        supports:
          "Local process order from ball warping through rope dyeing, long-chain beaming, sizing and weaving.",
      },
      cottonWorksDenim,
      {
        title: "Morrison Textile Machinery, ball warping and rebeaming",
        url: "https://www.morrisontexmach.com/",
        supports:
          "Reference ball warper traverse and lease functions and downstream rope opening and tension control.",
      },
    ],
  },
  "Ground warper": {
    principle:
      "The ground warper prepares the beam whose ends form the structural base of a terry fabric. It winds the ground yarn as a controlled sheet with the end count and order called for by the draft. Separate ground and pile beams allow the loom to manage the two yarn systems independently as their consumption differs.",
    control:
      "Uniform end tension and accurate beam length help the loom establish a steady ground sheet. A longitudinal strip of disturbed ground interlacement can be compared with position on the warper beam and the loom draft. A defect shared by ground and pile and spread across the width also warrants a check of events common to both systems, such as take-up or a machine stop.",
    example:
      "A trial needs 1,600 metres of ground warp and specifies two ground ends in each of 600 positions. The count check calls for 1,200 ground ends. If the inspection counts 1,200 yet finds one single-end position adjacent to a three-end position, the total length and count pass while the positional check identifies a local threading discrepancy.",
    handoff:
      "Mark the beam as ground and identify the matching pile beam set, warp lot, measured length and threading plan. The next step may include sizing where specified before the paired beams are drawn in or tied to the existing approved draft.",
    sources: [nomanTerry, bangladeshPreparation, tsudakomaTerry],
  },
  "Pile warper": {
    principle:
      "The pile warper prepares the independent sheet of yarn that will form loops above or below a terry ground. End order and winding uniformity matter across the beam because pile yarn must pay off evenly to make loops of consistent appearance. Pile length depends on the article’s consumption, including its looped zones and any flat borders.",
    control:
      "Separate warper package tension from the pile let-off tension controlled later at the loom. An uneven build can affect payout from one zone of the beam. A band that follows the programmed pattern across the full width points first to the programmed pile consumption. A persistent stripe at the same end position gives the technician a location to compare in the beam and the draft.",
    example:
      "An illustrative towel trial uses 2.4 metres of pile yarn per metre of fabric for each active pile end when borders are included. An order for 500 metres then requires 1,200 metres per end before start-up and other allowances. Using the ground beam length as the supply target can produce a planned-run shortage if its consumption is lower.",
    handoff:
      "Send the beam with its pile designation, planned paired ground beam, yarn lot, length, end count and lease positions. Confirm the order’s pile ratio from the approved trial before releasing the beam to the loom preparation route.",
    sources: [nomanTerry, bangladeshPreparation, tsudakomaTerry],
  },
  "Warping machine (beam warper with creel)": {
    principle:
      "The creel holds yarn supply packages, and the beam warper draws one end from each occupied and threaded position. Guides keep the paths separate and a comb distributes the sheet across the beam width. The length measuring system records how much yarn has passed, while tension and package pressure influence the uniformity of the build.",
    control:
      "Compare package behaviour across the creel and use stop positions to trace a break back through guides and packages. A recurring fault at one position across several beams suggests a position-specific issue. Similar events across many positions after a package lot change suggest comparing the yarn with its approved specification before changing the machine setup.",
    example:
      "With 400 active creel positions and a planned length of 1,250 metres, one beam contains 500,000 end-metres before process allowances. If a missing end goes undetected for 50 metres, aggregate yarn consumption changes by only 50 end-metres. Counting ends and logging breaks therefore detect deviations that a material total can conceal.",
    handoff:
      "Identify the beam, warp order, yarn lots, length and count. Send it to sizing or the next preparation stage listed for the article and provide any location-specific break or package-build observations to the team receiving it.",
    sources: [bangladeshPreparation, cottonWorksPreparation, directWarping],
  },
  "Warping machine": {
    principle:
      "A warping machine converts multiple bobbins of yarn into an ordered sheet on a beam. Yarn paths and the comb keep the ends in sequence, while the beam accumulates the length needed for a planned cloth run. Warp yarns run lengthwise in the resulting fabric, so the order established here remains important when a pattern uses several warp colours.",
    control:
      "Check the beam against both total count and sequence. A colour repeated in the wrong position can leave total count unchanged. A loose end may also lie in the correct position while paying out unevenly. A retained end plan, beam profile and log of interruptions help distinguish these basic preparation faults when they are later visible in the cloth.",
    example:
      "A design uses 36 repeats of a 24-end stripe and 12 extra selvedge ends on each side. The warping plan therefore needs 888 ends. If the measured count is 888 but the stripe starts shifted by one position, check the order at the first repeat and its alignment with the selvedge before transfer to the loom.",
    handoff:
      "Label the beam with the article, end count, yarn lot, colour order and measured length. Keep the lease marking accessible for drawing-in. Where the route includes a separate beaming step, reconcile the ordered sheet before transfer.",
    sources: [bangladeshPreparation, cottonWorksPreparation],
  },
  "Slasher sizing machine": {
    principle:
      "The slasher brings warp sheets together as required by the article, applies a protective size film, squeezes out excess liquor and dries the yarn. The coated ends are separated and wound on the loom beam. Sizing can reduce abrasion and hairiness as the warp passes through heddles, the reed and neighbouring yarns during weaving.",
    control:
      "Size add-on and dry condition must be evaluated together. A sheet with insufficient add-on can have poor abrasion protection. An uneven or poorly dried sheet may leave groups of ends sticking together. Compare size solids, squeeze and drying records with the location across the sheet before attributing a later warp stop solely to the loom.",
    example:
      "An illustrative conditioned comparison uses 100 grams of dry input yarn and 108 grams of dry sized yarn of equivalent length and end count. The 8-gram gain gives an 8 percent add-on on the initial yarn mass. An immediate wet mass would overstate retained size, because water absorbed during application contributes to that reading.",
    handoff:
      "Send the completed beam with its yarn lots, approved size recipe identifier, process observations and length to drawing-in or tying-in. Retain the coating and moisture checks against the article specification so repeated weaving stops can be traced back to preparation.",
    sources: [bangladeshPreparation, squareDenims, cottonWorksPreparation],
  },
  "Knotting machine": {
    principle:
      "A warp knotter joins the ends from a new loom beam to the corresponding ends remaining from a previous beam. After the two sheets are aligned and tied end by end, the joined yarns retain the existing routes through the drop wires, heddles and reed. The method suits a beam change where the required warp arrangement is equivalent.",
    control:
      "Count and sequence must be verified before and after tying. Two sheets with the same count can still have colour order or edge positions shifted. A repeated cross in the tied sheet signals that adjacent pairs should be compared with the lease order. Any planned change of draft or reed plan must be reconciled with the drawing-in instructions before using the old threading.",
    example:
      "An illustrative beam change has 2,400 ends, including 24 selvedge ends. If the tied sheet reconciles at 2,400 but only 23 ends join in the specified edge groups, check the first body repeat for a displaced edge end. The total knot count can pass while the warp positions fail the construction check.",
    handoff:
      "Transfer the tied beam, yarn lot and continuity record to the loom team. Retain a first-off sample and compare body and edge weave against the approved article after the beam change so a mismatch is caught before the full run.",
    sources: [bangladeshPreparation, cottonWorksPreparation],
  },
};
