const bangladeshKnitting = {
  title:
    "Dhaka University of Engineering & Technology, Textile Engineering curriculum",
  url: "https://www.duet.ac.bd/storage/curriculum-rules/2022-11-13_1668327659_240.pdf#page=60",
  supports:
    "Circular and flat-bed knitting, knit and tuck notation, and guide-bar lapping and let-off in warp knitting.",
};
const oneComposite = {
  title: "One Composite Mills, Knitting, Bangladesh",
  url: "https://www.onecomposite.com/knitting.php",
  supports:
    "Local circular machines and flat collar machines, with single jersey, rib, interlock, fleece and jacquard capabilities.",
};
const fabricStructures = {
  title: "Cotton Incorporated, CottonWorks Single & Double Knits",
  url: "https://cottonworks.com/learning-hub/knitting/single-and-double-knits/",
  supports:
    "Construction of rib, interlock, circular jacquard and fleece, including needle arrangement and yarn roles.",
};
const knitBasics = {
  title: "Cotton Incorporated, CottonWorks Knit Basics",
  url: "https://cottonworks.com/learning-hub/knitting/knit-basics/",
  supports:
    "Needle loop formation, courses, wales, stitches and technical face and back.",
};
const flatKnitting = {
  title: "Shima Seiki, Computerized Flat Knitting Machine Features",
  url: "https://www.shimaseiki.com/product/knit/feature/",
  supports:
    "Electronic carriage, yarn feed and loop control, and examples of needle-bed transfer and racking.",
};
const midline = {
  title: "Midline Sweater & Knit, Bangladesh",
  url: "https://midlinegroup.com/midline-sweater-knit/",
  supports:
    "Local computerized flat knitting, yarn winding and linking on a sweater production route.",
};
const niceWarpKnitting = {
  title: "Nice Spinning Mills, At a Glance, Gazipur, Bangladesh",
  url: "https://nicespinnning.com/about/at_a_glance",
  supports:
    "Local production of warp-knitted mesh, mosquito net, tulle and tricot fabrics.",
};
const raschelNet = {
  title: "KARL MAYER, RS 2 Net technical data sheet",
  url: "https://www.karlmayer.com/ecomaXL/files/KM_FS_RS_2_Net_encn.pdf#page=1",
  supports:
    "Two-bar Raschel construction as a shade-net reference, including threading variation and controlled take-up.",
};
const comfortSocks = {
  title: "Comfort Socks, Factory & Technology, Gazipur, Bangladesh",
  url: "https://comfortsocksbd.com/",
  supports:
    "Computerized sock knitting, toe linking and rotary boarding on a named Bangladesh production route.",
};
const lonati = {
  title: "Lonati, GE625FEV and GE525FEV technical brochure",
  url: "https://lonati.com/wp-content/uploads/2025/05/GE625FEV-GE525FEV-ENG.pdf#page=4",
  supports:
    "Single-cylinder sock and pantyhose reference with heel and toe formation, multiple stitches and external true linking.",
};
const linking = {
  title: "Complett, 66-VD industrial linking machine",
  url: "https://www.complett.it/en/sewing-machines-for-knitwear/linking-machines/66-vd",
  supports:
    "Dial points, hook needle and a single-thread chainstitch on a named industrial linker.",
};

export const knittingGuides = {
  "Single jersey circular knitting machine": {
    principle:
      "Yarn from stationary packages enters feeders around the cylinder. As each latch needle follows its cam track, it clears the old loop, takes new yarn and draws the new loop through the old one. A single needle set forms a tube with distinct technical face and back. Courses run across the fabric and wales run along the columns of needles.",
    control:
      "The amount of yarn drawn into each loop and the way the fabric is taken down influence density. A lengthwise mark at the same wale on successive turns calls for comparing that needle position and the surrounding fabric. A bar spanning many wales points toward a shared course event, such as a yarn lot or feed change. Use both the defect direction and event timing to narrow the cause.",
    example:
      "In an illustrative loop-length test, 100 relaxed loops yield 28 centimetres of straightened yarn under the agreed test tension. The average is 2.8 millimetres per loop. A band measuring 31 centimetres per 100 loops yields 3.1 millimetres. If the yarn count and method match, check whether one feeder or a wider setting difference coincides with the band.",
    handoff:
      "Identify the greige roll with its yarn lot, article, knitting machine and inspection record. Record width and mass under the specified condition and retain a face-marked swatch for dyeing or finishing. One Composite documents Bangladesh circular knitting and a single-jersey machine inventory.",
    sources: [oneComposite, bangladeshKnitting, knitBasics],
  },
  "Rib circular knitting machine": {
    principle:
      "Cylinder and dial needles form loops that face opposite sides of the fabric. In 1 × 1 rib, a face wale alternates with a reverse wale. In 2 × 2 rib, each group contains two wales before the facing changes. Reverse wales can move behind face wales when the fabric relaxes, contributing to pronounced widthwise extension for bands and cuffs.",
    control:
      "Compare the relaxed and gently extended fabric so the reverse wales become visible. A missing rib at one position leads to the corresponding needle group or threading plan. A change across many ribs can follow yarn delivery or draw-off tension. Evaluate the specimen after the prescribed relaxation period because a tensioned strip can make the rib spacing look normal.",
    example:
      "An illustrative rib strip measures 10 centimetres relaxed and 15 centimetres under the specified load, giving 50 percent extension relative to its starting width. If it measures 10.5 centimetres after its specified recovery time, residual extension is 5 percent. Compare both results with the same test conditions on the approved trim.",
    handoff:
      "Send the roll or trim with its rib repeat, yarn and elastane lots where applicable, relaxed dimensions and extension results. Check match to the body fabric after the intended finish, using the approved shade and recovery criteria.",
    sources: [oneComposite, bangladeshKnitting, fabricStructures],
  },
  "Fleece circular knitting machine": {
    principle:
      "A three-yarn fleece construction has a ground yarn for the face, a tie yarn to hold the backing and a backing yarn that provides longer loops or floats. The backing may be raised by brushing after knitting to create a soft surface. The knitting stage establishes the yarn placement and security needed for that later treatment.",
    control:
      "Compare the face and back of greige fabric before brushing. A backing-yarn interruption can leave a bare or weak strip even when the face appears intact. An even greige back followed by raised streaks directs attention to the finishing batch and raising conditions. Trace the individual yarn roles because the same yarn count can arrive at separate feeders with different functions.",
    example:
      "An illustrative 100-square-centimetre conditioned specimen weighs 3.0 grams, which gives 300 grams per square metre. A second specimen from a bare-backed band weighs 2.7 grams, or 270 grams per square metre. With matching sampling conditions, the 10 percent reduction and visible loss of backing justify checking the pile-yarn feed record.",
    handoff:
      "Release the inspected roll with face designation and ground, tie and backing lots. Preserve a greige sample so finishing can compare its raised surface with the incoming structure. Jhon Stitch lists three-thread circular fleece machinery in Bangladesh, and CottonWorks identifies the yarn systems.",
    sources: [
      {
        title: "Jhon Stitch Textile, Knitting Division, Bangladesh",
        url: "https://jhonstitch.com.bd/knitting-division/",
        supports:
          "A locally reported adjustable three-thread fleece circular knitting machine.",
      },
      fabricStructures,
      {
        title: "Mayer & Cie, MBF-3.2 fleece configuration bulletin",
        url: "https://www.mayercie.com/wp-content/uploads/2023/06/UpgradeOffer_UBF3_2_1.pdf#page=1",
        supports:
          "A reference circular machine configuration for three-thread fleece and compatible single-jersey structures.",
      },
    ],
  },
  "Jacquard circular knitting machine": {
    principle:
      "A circular Jacquard machine forms a design by selecting which needles knit, tuck or miss at particular yarn feeds. With multiple colours, each feed contributes where its assigned needles form stitches. The unused yarn can float on the technical back or be caught into a backing structure depending on the design and machine configuration.",
    control:
      "An error appearing at the same place in each motif suggests comparing the needle selection and colour map with the design file. A lengthwise error that crosses different motifs consistently points toward one needle or selection position. Compare the technical back with the face because excessive floats and missing catches can be hidden from a face-only inspection.",
    example:
      "An illustrative programmed repeat is 16 wales wide and uses 960 active needle positions. The circumference holds 60 whole repeats. If one column fails in all 60 motifs, compare the corresponding selection command for that column. If only one repeat shows the error at all heights, trace its physical needle position.",
    handoff:
      "Provide greige inspection with a marked face swatch, repeat chart, programme revision and mapped yarn colours. Measure repeat size after the intended relaxation or finish before approving matching across cut pieces. One Composite documents circular Jacquard equipment in Bangladesh.",
    sources: [oneComposite, bangladeshKnitting, fabricStructures],
  },
  "Interlock circular knitting machine": {
    principle:
      "Interlock is formed on cylinder and dial needle sets arranged with opposing positions. The two opposing sets work on alternate selections so the needles can share the space without colliding. Two feeds complete one full interlock course, combining two intermeshed rib structures and producing knit faces with similar appearance on both sides.",
    control:
      "Compare both faces and identify whether odd and even feed groups contribute consistently. A missing interlock component can create a line or weak band even where one face looks acceptable. Repeated faults at one wale direct the investigation toward a needle or cam track. A fault repeated at a known feed period is useful evidence for checking yarn delivery at that group.",
    example:
      "In a simplified trial with 48 productive feeds, all of them paired for plain interlock, one cylinder revolution produces 24 complete fabric courses. At a measured 24 courses per centimetre, that corresponds to one centimetre of relaxed fabric per revolution before variation and stoppage. This calculation separates feed encounters from the courses observed in the finished structure.",
    handoff:
      "Pass paired face swatches, greige dimensions and feed assignments along with the roll. Keep the specification for mass, stretch and finished dimensions with the inspection record. Mayer & Cie shows a reference interlock machine with both cylinder and dial cam tracks.",
    sources: [
      oneComposite,
      fabricStructures,
      {
        title:
          "Mayer & Cie, D4-3.2 II circular knitting machine technical brochure",
        url: "https://www.mayercie.com/wp-content/uploads/2022/03/D4-3.2-II.pdf#page=1",
        supports:
          "Interlock and double-jersey capability and separate cylinder and dial cam tracks on the reference model.",
      },
    ],
  },
  "Flat knitting machine, collar and cuff": {
    principle:
      "A moving carriage lays yarn across selected needles in the bed. On a V-bed configuration, facing needle beds form rib and other structures in the same panel. The programme controls active width, courses and transitions, such as a ribbed field followed by a linking edge. Draw-off keeps the emerging panel under controlled tension.",
    control:
      "Measure collar or cuff length after relaxation and compare both the edge and the body. A short panel with the correct course count can point to loop length, take-down or yarn recovery. A missing contrast stripe or wrong number of courses points toward programme revision or yarn selection. Compare paired pieces from the same programmed batch.",
    example:
      "An illustrative collar edge calls for 90 loops to match 90 garment attachment positions. If the panel has all 90 loops but its relaxed edge is 28 centimetres against a 30-centimetre reference, the deficit is about 6.7 percent. Compare the measured loop density and approved yarn before changing the count that aligns to the garment.",
    handoff:
      "Bundle collars and cuffs by shade lot and programme revision with stitch count, relaxed measurements and the approved joining edge. Mamun Knitwear reports computerized flat machines making collars and cuffs in Bangladesh.",
    sources: [
      {
        title: "Mamun Knitwear, Knitting Section, Bangladesh",
        url: "https://www.mamunknitwear.com/knitting-section/",
        supports:
          "Locally reported computerized flat knitting for collars, cuffs and bottom bands.",
      },
      flatKnitting,
    ],
  },
  "Computerised flat-knitting machine (plain)": {
    principle:
      "A carriage traverses linear needle beds, and its knitting systems operate the needles selected for successive yarn-carrier passes. A plain panel can be formed on one bed. For a shaped panel, the programme changes its active width over successive courses, and equipped machines can transfer loops between beds as part of shaping.",
    control:
      "Check the first-off panel against the stitch chart, including start and end positions of shaping. A size error with matching needle and course counts points toward the conditioned density and yarn behaviour. A missing widening step or misplaced armhole points toward the active programme or selection at that course.",
    example:
      "In a relaxed trial swatch, 22 wales and 30 courses occupy 10 centimetres in their respective directions. A plain rectangle with 110 wales and 120 courses is therefore about 50 centimetres wide and 40 centimetres long at the same density. Assess the corresponding finished swatch before applying those estimates to a production panel.",
    handoff:
      "Bundle shaped panels by garment size, side, yarn lot and programme revision. Check corresponding linking edges and matching notches before assembly. Finish and measure the first complete garment to confirm the flat-panel allowances.",
    sources: [midline, bangladeshKnitting, flatKnitting],
  },
  "Computerised jacquard flat-knitting machine": {
    principle:
      "The control uses a stitch file to assign needles and yarn carriers to coloured or textured regions across the panel. In a two-colour Jacquard, the design stipulates where each colour shows and how the other yarn is carried or knitted on the back. The backing affects mass, extension and the length of exposed floats.",
    control:
      "Inspect both sides and compare recurring faults with the programme. A wrong colour across every example of a motif suggests checking its carrier map. A missing stitch at the same bed position across different pattern regions leads to a local needle or selection check. A correct face with loose floats still warrants comparison with the approved back construction.",
    example:
      "A panel includes a 96-wale pattern field and an independent border. A 12-wale motif fits eight times in the field. If the wrong colour appears on wale three of all eight repeats, review the repeating stitch map. If the colour error only occurs in one repeat and continues in unrelated motifs, check the corresponding bed position.",
    handoff:
      "Send the panel with yarn-colour map, file revision, approved face and back swatches, and any matching marks for linking. Marvelous Sweaters reports automatic Jacquard equipment in Bangladesh, and the STOLL guide illustrates flat-knit backing selections.",
    sources: [
      {
        title:
          "Marvelous Sweaters, manufacturing capabilities, Gazipur, Bangladesh",
        url: "https://www.marvelous-bd.net/",
        supports:
          "Local use of flat-bed and automatic Jacquard machines in sweater production.",
      },
      flatKnitting,
      {
        title: "STOLL, Flat Knitting Machine training guide, Jacquard backs",
        url: "https://nfc.stoll.com/faq/223788_01_train_learner_en.pdf#page=86",
        supports:
          "Examples of different Jacquard back structures and transfer-based design on flat-bed equipment.",
      },
    ],
  },
  "Collar and placket knitting machine": {
    principle:
      "A flat knitting machine makes a narrow panel with the length, shape and edge required for a collar or placket. Carriage passes form the courses, and the needle selection defines the body and edges. A trim may need to match the stretch direction as well as the colour and geometry of the garment opening.",
    control:
      "Inspect the attachment edge and finished width separately. A placket that twists after relaxation can be compared with stitch balance, yarn behaviour and the finish of the approved sample. If every piece is short by the same number of courses while its density remains normal, compare the current recipe and programme with the approved revision.",
    example:
      "A placket body is 18 centimetres long at a relaxed density of 3.5 courses per centimetre. A uniform trial thus needs 63 body courses before its edge allowances. If the measured body length is 16 centimetres with all 63 courses present, it is approximately 3.94 courses per centimetre. Investigate that density shift before changing the programmed length.",
    handoff:
      "Label the trim set by garment style, size, shade and programme. Compare it with the actual opening after the specified relaxation or wash, including the alignment of any joining, fold or button positions.",
    sources: [oneComposite, midline, flatKnitting],
  },
  "Two-bar warp knitting machine": {
    principle:
      "Parallel warp ends feed from beams through two guide bars. The guides move around and along the needle line so ends form loops and connect selected adjacent wales. Guide threading and the lapping sequence determine where the junctions and openings occur. Take-up removes the net with its mesh geometry established by the stitch sequence and delivery.",
    control:
      "Inspect the pattern both across and along the net under the specified test tension. An open streak running with the wales may be traced to a broken end or wrong guide threading. A band across much of the machine width suggests comparing common let-off and take-up records with the course position. Correct geometry at rest and under test tension should be assessed separately.",
    example:
      "An illustrative mesh specimen contains 20 openings over 5 centimetres along one axis, giving a mesh pitch of 2.5 millimetres. The clear opening is smaller by the occupied yarn path and is measured separately. If a narrow streak shows only 16 openings over the same length, compare its lapping junctions and the neighbouring intact repeats under the same test tension.",
    handoff:
      "Send the net roll and mesh sample to inspection with guide-threading revision, beam identities, width and opening results. Nice Spinning documents Bangladesh mosquito-net manufacture. The named KARL MAYER unit illustrates two-bar Raschel mechanics for shade nets, and its specifications apply to that reference product.",
    sources: [niceWarpKnitting, bangladeshKnitting, raschelNet],
  },
  "Lace machine (warp knitting)": {
    principle:
      "A multibar Raschel lace machine uses guide bars to form a ground and place pattern yarns. The ground maintains connected fabric across the width, while pattern bars can place motif yarns where the lapping plan requires them. A Jacquard-equipped model can change the selection in parts of the ground to form open and dense regions.",
    control:
      "Check ground continuity separately from pattern position. An absent floral element above a sound ground suggests tracing a pattern end or its assigned bar. A nearly invisible ground break can undermine the motif even where pattern yarn still spans it. A defect repeated at each motif boundary should be compared with the threading repeat and the relevant programme step.",
    example:
      "An illustrative lace design repeats every 60 courses and has 12 courses per centimetre after relaxation, giving a 5-centimetre longitudinal repeat. A recurring hole at 5-centimetre intervals invites comparison with the same lapping step in each repeat. A continuous open line through unrelated motifs invites a local yarn-path check.",
    handoff:
      "Record beam lots, threading and lapping revisions, motif orientation and the approved ground sample before sending the roll to finishing or slitting. Zhongxin documents multibar Raschel production in Bangladesh. The KARL MAYER lace machine provides one documented division between ground and pattern bars.",
    sources: [
      {
        title: "Zhongxin Textile BD, Warp Knitting, Bangladesh",
        url: "https://www.zhongxinbd.com/knits.php",
        supports:
          "Reported local tricot, Raschel and multibar Raschel knitting for mesh and apparel applications.",
      },
      bangladeshKnitting,
      {
        title:
          "KARL MAYER, MT 84/1/40 S multibar Jacquard Raschel lace machine",
        url: "https://www.showroom.karlmayer.com/en/products/warp-knitting/lace-machines/mt-84140-s/",
        supports:
          "Reference lace-machine guide-bar control, stitch-forming bars, let-off and take-up.",
      },
    ],
  },
  "Warp beam creel": {
    principle:
      "The beam creel supports the packages that feed warp ends into guide bars. Each set of yarns keeps its assigned order on the route to the needle line. The machine’s let-off system controls delivery as beam diameter decreases, and separate beam sets accommodate different yarn consumption between the guide bars.",
    control:
      "The scheduled run-in for each bar comes from its lapping plan and the approved fabric trial. Equal beam speeds or equal yarn delivery may be inappropriate for different bars. A tension shift affecting an entire bar suggests checking the supply and let-off record for its beam set. An isolated streak leads to a particular guide path or end.",
    example:
      "For an illustrative 500-metre net run, a trial uses 1.4 metres of yarn per metre of net for each end on one bar and 1.8 metres for each end on the other. They need 700 and 900 metres per end respectively before allowances. The second set needs 200 metres more per end for that same product length.",
    handoff:
      "Reconcile the beam positions with the guide-bar assignment, yarn lot, lease order and required length. Give incoming operators the beam-change and tension records so they can relate a later mesh fault to a particular group of ends.",
    sources: [niceWarpKnitting, bangladeshKnitting, raschelNet],
  },
  "Sock knitting machine, cylinder (96 to 168 needles)": {
    principle:
      "A small circular needle cylinder builds a tube suitable for a sock. Yarn selection can introduce a cuff, cushioning or reinforced zones. Some programmes shape heel and toe pockets with reciprocating movement and progressively changed needle selection. The knitted article proceeds to toe closing where that operation is separate from the knitting head.",
    control:
      "Check heel and toe geometry with the alignment of the leg pattern. A lengthwise ladder through several zones suggests tracing an individual needle path. A hole limited to the first heel transition points toward the reciprocating selection or feed at that stage. Compare a fault on successive articles before assigning it to the programme or the machine.",
    example:
      "An illustrative 144-needle tube carries a 12-wale logo repeat around a fully active circumference, allowing 12 repeats. If one repeat has a broken wale that persists in both plain and patterned zones, check the same physical position across the next specimen. If all repeats miss the same motif column, compare its design assignment.",
    handoff:
      "Bundle open-toe socks by size, yarn lot, cylinder assignment and programme revision. Keep first-off articles available for toe linking and sizing checks. Comfort Socks documents the separate local process steps, while Lonati provides a reference for cylinder and heel/toe mechanisms.",
    sources: [comfortSocks, lonati],
  },
  "Tights knitting machine, footed": {
    principle:
      "A circular hosiery head forms a shaped leg tube using selected needles and changes in yarn feed or stitch formation. Depending on the product, a programme can form a reciprocated heel or toe pocket. Footed tights require a matched leg assembly, with the toe and body construction determined by the article route.",
    control:
      "Compare matching leg tubes using the approved conditioning and measuring procedure. A tight band in one leg across many wales leads to a check of the yarn and loop conditions in that zone. A dropped stitch through several zones points to a local needle or yarn-capture issue. Compare left and right features before the tubes are assembled.",
    example:
      "Paired tubes from a trial measure 62 and 60 centimetres after the same relaxation period. The 2-centimetre difference is about 3.2 percent of the longer leg. If both show the same course count but different lengths, compare loop density and yarn recovery before altering the programme.",
    handoff:
      "Keep matched tubes together by size, yarn lot and revision, and record which leg or side is designated for any asymmetric pattern. The Bangladesh hosiery reference supports local computerized sock production, while Lonati documents the pantyhose capability of its reference cylinder.",
    sources: [comfortSocks, lonati],
  },
  "Dial linking machine": {
    principle:
      "A circular dial presents the edges of knitted panels to a linking head. In loop-to-loop work, the designated loops from each edge are seated on matching dial points. The needle and looper form the joining stitch as the dial indexes the matched edges through the head. The resulting seam needs enough extension for the garment opening or panel join.",
    control:
      "If two motifs meet out of position, check the edge-loop count and alignment marks before investigating stitch tension. If the points carry matched loops but the seam opens when tested, review skipped stitches, the linking yarn and the stitch setting. Inspect the linking position and the panel edge separately because either can create a dropped loop.",
    example:
      "A trial joins two edges of 72 loops each, with match marks after loop 18, 36 and 54. If the second mark is offset by one point while the first aligns, locate the mismatch within the second group of 18 loops. Checking that short segment narrows the search for a missed loop or double-loaded point.",
    handoff:
      "Release the joined panels with the seam and match marks checked. Preserve the style, size and yarn match through washing and final measurements. Midline documents the Bangladesh linking stage, and Complett identifies dial points and stitch formation on one industrial reference.",
    sources: [midline, linking],
  },
  "Toe-closing unit (linking)": {
    principle:
      "An open sock toe has knitted loops at each edge that can be joined by linking. The head presents corresponding loops for the joining stitch. A loop-to-loop join aims to retain a consistent seam profile across the toe so the closed article can proceed to inspection and boarding.",
    control:
      "Inspect seam ends and the transitions into the knitted body as well as the central seam. A visible gap at one edge may signal a missed end loop. Repeated breaks through otherwise correctly matched loops suggest checking stitch formation and linking yarn tension against the approved seam reference.",
    example:
      "For an illustrative toe with 60 matched loop pairs, the two edges contribute 120 loops. An observed join that captures 59 pairs and leaves one loop unsecured at each edge has the expected overall toe width but an incomplete seam. Compare the first and last pairs with the approved linked sample.",
    handoff:
      "Send closed socks for turning and seam inspection before boarding or size grading on the product route. Keep the sock batch and matching size group traceable. Comfort Socks documents toe linking in Bangladesh and Lonati describes true linking on a named hosiery reference.",
    sources: [comfortSocks, lonati],
  },
};
