const matuoka = {
  title: "Matsuoka Corporation, machinery at its Bangladesh plants",
  url: "https://www.matuoka.co.jp/en/about/global/",
};

const coats = {
  title: "Coats Group, basic stitch types and formation diagrams",
  url: "https://www.coats.com/en/info-hub/basic-stitch-types/",
};

const jukiOverlock = {
  title:
    "JUKI industrial apparel machine catalogue, overlock and safety stitch",
  url: "https://www.juki.co.jp/industrial_e/products_e/pdf/2022_general_apparel_e.pdf#page=9",
};

const emon = {
  title: "Emon Fashion Limited, sewing capabilities in Bangladesh",
  url: "https://www.efl.com.bd/capabilities.html",
};

const lockstitch = {
  principle:
    "In a single-needle 301 lockstitch, the needle carries the top thread through the fabric. As it rises, the hook catches a loop and carries it around the bobbin thread. The take-up lever draws the interlock into the fabric stack, and the feed advances the work before the next penetration. A balanced seam has the thread junction inside the material.",
  control:
    "Examine both faces of the first-off seam. Visible bobbin thread on top and needle-thread loops beneath indicate different tension or threading conditions. If skipped stitches occur only when a seam crosses a thickness step, compare that sample with a flat seam in the same material. Check needle suitability, fabric feeding and the position of the skips before attributing the defect to overall tension.",
  example:
    "A trial topstitch specification calls for 12 stitch intervals in 30 mm, which gives a nominal pitch of 2.5 mm. A sample has 12 intervals on a flat section and 15 over the same length at a folded step, giving 2.0 mm at the step. The difference directs inspection to local feeding and handling across that transition. The sample still needs a seam-strength check if the product specification requires one.",
  handoff:
    "Send the first-off sample and operation record for approval before releasing the bundle. Record seam allowance, pitch, thread, needle and the appearance on both faces. For sample-room work, retain the same details with the approved garment so the bulk line can reproduce the seam and evaluate fabric or thread substitutions.",
  sources: [
    {
      ...matuoka,
      supports:
        "Lists lockstitch machinery at the Ashulia, Mymensingh and Ishwardi Bangladesh plants.",
    },
    {
      ...coats,
      supports:
        "Defines the 301 lockstitch, thread interlacing and its applications.",
    },
  ],
};

const overlock = {
  principle:
    "An overlock head runs needle thread through the fabric and carries looper threads around its edge. Industrial overlock configurations commonly trim the raw edge immediately before the seam forms. Needle count and thread paths determine whether the machine is set up for edge finishing, joining or a combined safety stitch. The cut edge, needle penetrations and looper coverage each have a position to inspect.",
  control:
    "Inspect edge coverage, seam opening under extension and fabric damage independently. Looper threads hanging past a narrow trimmed edge can indicate a mismatch between overedge width and the delivered edge. A wavy seam on knit fabric warrants comparison with the unsewn fabric and with feed balance as well as thread settings. Identify the stitch type before interpreting the visible thread paths.",
  example:
    "In a first-off comparison, an unsewn specimen measures 100 mm between reference marks. The same span is 105 mm after sewing and relaxation on one sample and 101 mm on another. The residual elongations are 5% and 1%. Compare both samples for edge coverage and seam security before choosing the more stable appearance.",
  handoff:
    "Pass the released bundle with the stitch code, edge width and seam allowance required by the operation sheet. In the sample room, keep the sewn cross-section or an annotated photograph with the approval so the bulk sewing line can reproduce the actual configuration.",
  sources: [
    {
      ...emon,
      supports:
        "Lists overlock for seam finishing at a named Bangladesh manufacturer.",
    },
    {
      ...coats,
      supports:
        "Distinguishes overedge stitch formations by needle and looper arrangement.",
    },
    {
      ...jukiOverlock,
      supports:
        "Documents industrial overlock heads, including models with differential feeding and different needle counts.",
    },
  ],
};

const buttonhole = {
  principle:
    "A buttonhole machine works a dense stitching pattern around an opening while a clamp controls the garment. A straight lockstitch buttonholer typically builds two stitched sides and the end reinforcement, then cuts the slit when configured for that sequence. Eyelet systems use different shapes and equipment. The operation is defined by the opening shape, stitch pattern and cut sequence specified for the garment.",
  control:
    "Inspect the opening length, placement, edge coverage and end reinforcement on the actual fabric stack, including interfacing where specified. A button that binds can indicate an opening that is short for its thickness or bulky stitching around the slit. Loose fabric fibres after cutting warrant comparison of the cutting position and the stitched rows. Compare facing and top fabric for movement within the clamp.",
  example:
    "An illustrative placket specifies a 16 mm finished opening with a tolerance of ±0.5 mm. A first-off measures 15.2 mm and lies 0.8 mm below nominal, or 0.3 mm below the lower acceptance limit. Keep the sample with the intended button and compare slit length and clearance through the opening before deciding whether the divergence arose in cutting or in the pattern that surrounds it.",
  handoff:
    "Release the placket or cuff only after comparing the opening with its intended button and checking its location against the approved marks. Send the accepted sample and pattern reference to button attachment. Keep distinct opening shapes and product sizes visible on the record where they require different patterns.",
  sources: [
    {
      ...matuoka,
      supports: "Lists buttonhole equipment at named facilities in Bangladesh.",
    },
    {
      title: "JUKI LBH-1790AN computer-controlled buttonholer brochure",
      url: "https://www.juki.co.jp/industrial_e/admin/pdata/filedata/278/lh1790an.pdf#page=1",
      supports:
        "Documents electronically selected buttonhole size, stitch pitch, tension and knife functions in a lockstitch reference series.",
    },
  ],
};

const flatlock = {
  principle:
    "A flat seam connects fabric with little ridge against the body. Dedicated flatseam machines join prepared edges with a multi-thread formation that spreads thread across the join. An overlocker can also make a pulled-open flatlock seam, which has a different thread layout. Identify the required construction from its stitch diagram and the approved sample before treating either machine name as a specification.",
  control:
    "Compare seam profile, coverage on both sides and extension recovery in the intended load direction. If the seam looks flat but opens to expose a gap under load, compare edge capture and thread layout with the approved sample. A ridge that appears at a thickness transition warrants checking ply alignment as well as whether the seam is formed with overlapping or butted edges.",
  example:
    "Mark 100 mm across an illustrative sportswear seam. The sample reaches 125 mm without thread failure but relaxes to 104 mm after the specified recovery period, leaving 4% residual extension. A second specimen recovers to 101 mm. Assess the two against the actual recovery limit and inspect thread coverage rather than judging suitability from extension alone.",
  handoff:
    "Pass samples to fitting and performance checks with explicit records of stitch code, edge overlap and the garment face that contacts skin. The same description must accompany the bundle to the next sewing operation or the approved reference for bulk production.",
  sources: [
    {
      ...emon,
      supports:
        "Identifies flatlock equipment for activewear and swimwear and separately lists coverstitch equipment.",
    },
    {
      ...coats,
      supports:
        "Illustrates flatseam and overedge constructions and distinguishes the stitch classes.",
    },
  ],
};

export const sewingGuides = {
  "Single-needle lockstitch machine": lockstitch,
  "Lockstitch sewing machine": lockstitch,
  "Sample lockstitch machine": lockstitch,
  "Single-needle lockstitch sewing head": lockstitch,
  "Single-needle lockstitch machine, teaching": lockstitch,
  "Overlock machine": overlock,
  "Sample overlock machine": overlock,
  "Overlock machine, teaching": overlock,
  "Overlock, 3-thread": {
    principle:
      "A common three-thread overlock formation is stitch 504. One needle thread forms the line of penetrations, and upper and lower looper threads wrap the edge. The trimmed edge sits within the looper coverage. This arrangement often finishes a raw edge, and any use as a joining seam depends on the selected style, material and seam requirement.",
    control:
      "Review whether both looper threads meet at the edge and whether every needle penetration is caught. If both looper paths extend beyond the fabric, compare trim position and overedge width. If only one looper thread is pulled significantly to the opposite face, inspect thread balance and the approved thread path. Examine a retained specimen under the prescribed load if the stitch also joins panels.",
    example:
      "An illustrative edge finish specifies a 4 mm distance from the needle line to the cut edge. Readings of 4.0, 3.9 and 3.0 mm show a local reduction at a curved section. The 1.0 mm loss from nominal represents a quarter of the intended edge capture. Compare curvature and fabric handling at that section before changing settings that were producing the intended width on the straight.",
    handoff:
      "Record stitch 504 where the actual specimen matches that formation. Deliver the finished edge to the joining or finishing station according to the operation sheet, retaining a first-off sample that shows the needle line and thread distribution on both faces.",
    sources: [
      {
        ...matuoka,
        supports:
          "Records overlock machines in Bangladesh garment factories at machine-family level.",
      },
      {
        ...coats,
        supports:
          "Shows the 504 formation and identifies one needle and two looper threads.",
      },
      {
        ...jukiOverlock,
        supports:
          "Identifies commercial one-needle overlock machine configurations.",
      },
    ],
  },
  "Overlock, 4-thread": {
    principle:
      "A common four-thread joining overedge is stitch 514. Two needles establish parallel stitch lines, and two looper threads link them to the fabric edge. Another four-thread construction, 512, has a different thread interlacing. Inspect the thread formation and the operation specification before assigning a stitch code from a count of the threads alone.",
    control:
      "On a knit joining seam, inspect needle capture, edge wrapping and stretch recovery. If a seam opens between the two plies under extension, examine needle thread capture and seam allowance before changing the looper balance. A defect near a seam intersection could arise from local thickness or unequal ply feeding, so compare it with a plain section of the same panels.",
    example:
      "An illustrative seam must extend from 100 to 120 mm without thread rupture. One specimen breaks at 114 mm, or 14% extension, leaving a six-point shortfall against the 20% target. A separated needle stitch line suggests loss of capture. If both thread lines stay intact and the fabric tears, examine needle damage and material strength as separate causes.",
    handoff:
      "Transfer the joined panels with the identified four-thread formation and retain the approved seam sample for that fabric and thread. Check alignment marks before routing the assembly to the next join. The same stitch designation and extension requirement belong in the sample and line records.",
    sources: [
      {
        title:
          "ZS Style BD Limited, sewing inventory in Narayanganj, Bangladesh",
        url: "https://zsgroupbd.com/profile",
        supports:
          "Lists four-thread overlock as a distinct production machine group.",
      },
      {
        ...coats,
        supports:
          "Distinguishes the structures of four-thread 512 and 514 overedge stitches.",
      },
    ],
  },
  "Overlock, 5-thread": {
    principle:
      "Five-thread safety stitch 516 combines an inner two-thread 401 chainstitch with an outer three-thread 504 overedge in one pass. The chain line takes the primary seam load. The overedge covers the cut edge and supplements seam security. Their separation leaves a recognizable gap between the chain row and the overedge needle line.",
    control:
      "Test the load-bearing chain line and inspect raw-edge coverage separately. A missed chain stitch can compromise the join even when the edge wrapping looks continuous. Inconsistent coverage with intact chain formation directs inspection to the edge path, trimming and overedge system. Compare stitch and seam performance on the specified fabric before releasing a substitute configuration.",
    example:
      "In an illustrative operation, the chain line should sit 8 mm from the cut edge and the overedge needle line 4 mm from it. A specimen measures 6 mm and 4 mm respectively. Edge coverage can appear correct while the main seam is 2 mm closer to the edge than specified. Check the machine’s configured needle spacing and the approved seam cross-section before accepting the sample.",
    handoff:
      "Mark the sewn assembly with its operation and seam specification for the next station. Provide the approved sample showing both rows and the measured seam allowance, especially where an in-seam label or a subsequent topstitch depends on the location of the load-bearing row.",
    sources: [
      {
        title: "Lusaka Fashion Limited, machinery in Dhaka, Bangladesh",
        url: "https://lusakagroupbd.com/",
        supports:
          "Lists five-thread overlock as a distinct machine group in its woven garment operation.",
      },
      {
        ...coats,
        supports:
          "Defines stitch 516 as the combination of 401 chainstitch and 504 overedge and identifies the role of each element.",
      },
    ],
  },
  "Chain stitch machine (401 type)": {
    principle:
      "The 401 stitch uses one needle thread and one looper thread. The looper passes through successive needle loops beneath the fabric so the underside shows the characteristic chain and the face shows a line of needle penetrations. The construction supplies thread reserve for extension. An unsecured terminal loop can allow the seam to unravel, so the end treatment is part of the seam specification.",
    control:
      "Inspect the underside for continuity and compare seam behaviour in the working load direction. Missing loops at thick joins suggest checking the location of the defect and the match between needle, fabric and thread. Unravelling from the end of a specimen with an otherwise continuous chain directs attention to the end treatment and whether a later operation captures the seam.",
    example:
      "On a test seam with a nominal 3 mm pitch, 20 intervals should span 60 mm. The needle row measures 60 mm, but an unsecured end opens by three intervals during handling, exposing about 9 mm. A pitch check would miss that loss. Record the end condition and whether the next operation encloses it before accepting the seam.",
    handoff:
      "Deliver completed panels according to the seam specification and flag any ends that must be secured or captured in a subsequent operation. Keep an underside sample with the approval so production and inspection can distinguish a true 401 chain from other rows that resemble it on the face.",
    sources: [
      {
        ...matuoka,
        supports:
          "Lists dedicated chainstitch equipment in named Bangladesh apparel factories.",
      },
      {
        ...coats,
        supports:
          "Explains the 401 formation and its elongation and seam applications relative to 301.",
      },
    ],
  },
  "Chain stitch (coverstitch) machine": {
    principle:
      "A two-needle 406 coverstitch forms parallel needle rows on the face and connects them with looper thread across the underside. The thread coverage can secure the folded edge of a knit hem while allowing extension. Other coverstitch types may use more needles or add a top covering thread, so the face and underside layout should both match the seam diagram.",
    control:
      "Inspect the underside to confirm that the looper coverage catches the folded edge over the full hem. A straight face can hide sections where the fold escaped the covering width. Check extension and recovery on a representative fabric strip, especially across thick joins. For a wavy hem, compare feed behaviour and the relaxed fabric dimensions alongside the thread balance.",
    example:
      "An illustrative hem uses rows 5 mm apart with the raw fold edge meant to fall between them. If the distance from the inner needle row to the fold edge measures 6 mm at a side seam, the edge is 1 mm outside the nominal coverage band. Inspect the underside at that point and compare adjacent sections to locate any fold drift.",
    handoff:
      "Record the approved stitch code, row spacing, hem depth and recovery requirement on the operation record. Send the hemmed garment onward with the reference sample showing its face and underside. Keep any lateral fold drift traceable to the affected bundle until it is checked.",
    sources: [
      {
        ...emon,
        supports:
          "Identifies coverstitch machinery for garment hems and decoration in Bangladesh.",
      },
      {
        ...coats,
        supports:
          "Defines the 406 and related coverseam thread formations and applications.",
      },
      {
        title: "JUKI MF-7900 series coverstitch instruction manual",
        url: "https://www.juki.co.jp/industrial_j/download_j/manual_j/mf7900/menu/mf_7900/pdf/instruction_eg.pdf#page=3",
        supports:
          "Documents differential feeding and variants with or without top covering on a reference machine.",
      },
    ],
  },
  "Flatlock machine, 3-thread": {
    principle:
      "In one three-thread flatlock configuration, a needle thread and two looper threads form an intentionally unbalanced stitch near the edges. When the sewn edges are spread flat, one face shows the needle thread as a ladder and the opposite face shows looper coverage. Check the actual stitch diagram, since dedicated industrial flatseam machines can form a different construction.",
    control:
      "Inspect the flattened sample for exposed raw edges and gaps that persist across the seam. A local gap next to sound stitches calls for comparison of edge alignment and thread capture at that point. A ridge along the entire seam suggests the construction has not opened evenly or the specified overlap differs from the specimen. Test the seam on the fabric and under the loads specified for the garment.",
    example:
      "In a first-off comparison, an illustrative approved seam lies within a 5.0 mm total band after flattening. The first 60 mm of a sample has the same width, but a thickness transition widens it to 7.0 mm. The 2.0 mm local change should be compared with edge capture and recovery after extension, since an average across the two regions obscures the local failure.",
    handoff:
      "Record the sewn stitch diagram, the intended ladder face and the side that will touch the wearer. Hand off the approved sample with the style’s extension requirements, and retain fabric and thread details for any comparison with a dedicated flatseam machine.",
    sources: [
      {
        ...emon,
        supports:
          "Provides Bangladesh production context for low-profile flatlock seams in activewear.",
      },
      {
        title: "Janome 1200D instruction manual, Flatlock 3 diagram",
        url: "https://www.janome.com/wp-content/uploads/2024/09/inst-book-1200d-enspfr.pdf#page=45",
        supports:
          "Illustrates a reference three-thread flatlock that opens into a flat seam and shows the thread layout.",
      },
    ],
  },
  "Flatlock machine": flatlock,
  "Flatlock machine, teaching": flatlock,
  "Buttonhole machine": buttonhole,
  "Sample buttonhole machine": buttonhole,
  "Buttonhole machine, teaching": buttonhole,
  "Bartack machine": {
    principle:
      "A bartack machine sews a short reinforced stitch pattern over a specified stress point such as a pocket opening or belt loop. A clamp holds the assembly as the programmed pattern stitches across the area. The load spreads through several closely spaced penetrations, and the tack must engage the material layers that transfer that load.",
    control:
      "Check position, layer capture and the specified strength or appearance. A tack that holds the top layer but misses the underlying fold can look complete from above. If a tested sample tears through fabric at the penetration line, compare the approved stitch pattern, thread and reinforcement before attributing the result to low thread strength.",
    example:
      "An illustrative pocket-corner tack is specified to overlap the reinforced zone by 3 mm. A first-off shows 1 mm of overlap on the correct layer. The 2 mm shortfall is a positioning error even if the total count of stitches matches the programme. Compare the mark and the sample from both faces to distinguish a location error from a shorter actual pattern.",
    handoff:
      "Release the garment with an approved placement reference and check that each required stress point was tacked before finishing. Keep variations for pockets, loops and other reinforcements tied to their own operation references so a correct tack pattern is also placed on the correct part.",
    sources: [
      {
        ...matuoka,
        supports:
          "Lists bartack equipment at multiple named Bangladeshi garment plants.",
      },
      {
        title: "JUKI LK-1900BN bartacking machine brochure",
        url: "https://www.juki.co.jp/industrial_e/admin/pdata/filedata/277/lk1900bn.pdf#page=3",
        supports:
          "Documents controlled bartack patterns, variants and work-clamp functions.",
      },
    ],
  },
  "Button sewing machine": {
    principle:
      "A button sewing machine holds the button and garment in a work clamp while the needle follows a pattern matched to the button holes. A two-hole and a four-hole button require different needle trajectories. The stitch conclusion secures the attachment. The construction and spacing between button and garment also depend on the button type and approved use.",
    control:
      "Inspect hole capture, the alignment between button and buttonhole and the specified attachment strength. A sound stitch between two holes can still be unacceptable when the design requires four. When a button binds through the opening, evaluate button thickness and clearance as well as buttonhole size, and check the approved sample for the intended stand-off.",
    example:
      "An illustrative specification requires buttons to withstand 70 N under its stated test method. Two samples release at 75 N and 60 N. The second is 10 N below the requirement. Record whether the stitch broke, the cloth tore or the button fractured, since each failure points to a different part of the assembly.",
    handoff:
      "Check the finished closure with the corresponding buttonhole and send garments to final inspection with their button lot and first-off approval traceable. Retain pull-test results with the style and component combination used in the sample.",
    sources: [
      {
        ...matuoka,
        supports:
          "Lists button attach equipment at several named apparel factories in Bangladesh.",
      },
      {
        title: "JUKI LK-1903BN lockstitch button sewing system",
        url: "https://www.juki.co.jp/en/news/detail_001012.html",
        supports:
          "Documents distinct button sewing patterns for different hole counts, button sizes and stitch shapes.",
      },
    ],
  },
};
