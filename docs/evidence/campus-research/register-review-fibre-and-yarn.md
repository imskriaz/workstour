# Campus register review: fibre and yarn campuses

The seven linked programme registers passed structural checks. Source comparisons and unresolved issues follow.

## Outside sources opened

| # | Source | Country | What it was used for |
|---|---|---|---|
| S1 | Maksons Spinning Mills presentation, https://www.slideshare.net/slideshow/maksons-spinning-mills-ltd-238148801/238148801 | Bangladesh | Spinning sequence (plucker, pre-cleaner, mixer, condenser, card, breaker and finisher draw, simplex, ring, autoconer), UV light room and Uster tester, blow-room machine names. No headcounts. |
| S2 | Organogram and layout of a spinning mill (student slides), https://www.slideshare.net/slideshow/organogram-layout-of-a-spinning-mill/148370229 | Bangladesh-oriented | Mill job titles (production officer, floor in-charge, quality in-charge, store officer, maintenance foreman, fitter), departments (production, quality, store, maintenance, HR). No headcounts. |
| S3 | Jute yarn manufacturing flow chart (student slides), https://www.slideshare.net/slideshow/flow-chart-of-juteyarnmanufacturingprocess-140522095533phpapp01/69466408 | Bangladesh (author affiliation) | Jute sequence: emulsion, batching, softening, piling 24 to 48 h, breaker and finisher carding, three drawing passes, spool and cop winding. No staffing. Beaming, weaving, calendering and bale pressing are not covered by this source. |
| S4 | Banglapedia, "Silk", https://en.banglapedia.org/index.php/Silk | Bangladesh | Mulberry, rearing, reeling and weaving in Bangladesh; the state silk factory dates. No machine or staff counts. |
| S5 | TBS News, Tangail weavers and handlooms, https://www.tbsnews.net/economy/industry/tangail-weavers-trouble-handlooms-decline-406950 | Bangladesh | Handloom and power-loom decline, factory counts (about 50 factories and 200 handlooms per the traders' association; 35 per a researcher), unit-size profile, pay per piece. No yarn, sizing, dyeing or finishing stages. |
| S6 | Wikipedia, "Handloom industry in Tangail", https://en.wikipedia.org/wiki/Handloom_industry_in_Tangail | Bangladesh | Weaving and sale only. The page itself warns that its loom counts conflict; not used for counts. |
| S7 | Woolmark, woollen scouring and carbonising, https://www.woolmark.com/industry/product-development/wool-processing/woollen-scouring-carbonising/ | Australia (wool industry body) | Scour line of 6 to 8 bowls, continuous drier, beating, conditioning bin; carbonising used above about 2 to 3 per cent vegetable matter; acid soak, dryer, crusher, neutraliser, bleach. Says nothing on weaving. |
| S8 | A.W. Hainsworth, our weaving process, https://www.awhainsworth.co.uk/our-story/our-weaving-process/ | United Kingdom | Wool sequence: blending with lanolin, carding, spinning, warping with creel and balloon, weaving, picking and mending, milling, dyeing, tentering, finishing. No sizing step is listed. |
| S9 | Polyester staple plant slides, https://www.slideshare.net/slideshow/poly-sfl/24974754 | Pakistan | Melt-spinning detail only: spin beam, metering pumps, quench air, two-stage finish oiling, godets, sunflower wheels. Chip drying, drawing, crimping, cutting and baling are not in the document. |

Sources that were searched but **not opened** (snippet only, so they are not counted as evidence): the UNIDO 1984 Bangladesh spinning training report (the fetched PDF was unreadable binary); a Bangladesh conference paper on jute (not found at the fetched address); the Wikipedia article on the Rajshahi silk factory (not found); a Textile Manufacture text; a wool course PDF; a Salts Mill exhibition page; several US patents on garnetting, shoddy and viscose; a 2022 editorial that gives 100 reeling machines, 23 power looms and 10 hand looms for the Rajshahi factory.

Count of sources actually opened: 9 (Bangladesh: S1, S2, S3, S4, S5, S6; other: S7 Australia, S8 United Kingdom, S9 Pakistan).

## Note on the shared sections

Keep hazardous acids, carbon disulphide and solvent stock apart from central dyes and lab chemicals. The separate stores are `viscose-solvent-store` in 03 and `scour-carbonising-chemical-store` in 16.

## 01 Spinning (cotton and blends, with yarn dyeing)

[Register](../../campus-register/01-spinning.json)

Confirmed present: ginning bay (labelled demonstration), blending bay for viscose and polyester staple, comber route, rotor spinning, yarn conditioning and packing, and a yarn dye house. Doubts on each are listed below.

Added:
- Blow room: pre-cleaner (1), lap former with condenser (2). Source S1 lists both on the blow-room line.
- Ring spinning: compact spinning attachment on 8 of the 25 ring frames (a count of fitted units, not extra frames), ring frame oilers (2).
- Waste filter room: cotton waste baler (1) and waste baler operator (1). The section already sent bales "to the waste press", but no press was listed.
- Raw cotton godown: clamp truck drivers (2).
- New section `yarn-scouring-bleaching` (scour and bleach machines 2, hydro-extractor 1, supervisor, operators, peroxide tester, records). A complete yarn dye house needs this step before dyeing.
- New section `doubling-twisting` (doubling machines 2, TFO twisters 4, doubling jobber, TFO tenter, helper, twist checker, fitter, cleaner, records).
- Yarn dyeing: shade matching light cabinet. Laboratory: UV light booth (S1 lists a UV light room).
- Production planning office: shift in-charge (3), tally clerk (3).

Could not confirm: every count. No Bangladesh source gave a spinning headcount or a machine count per section. The ginning bay is a demonstration in a register for a spinning mill; no source opened showed a ginning bay in a spinning mill, so it stays a design value.

## 02 Jute mill

[Register](../../campus-register/02-jute-mill.json)

Added:
- Dressing and beaming: starch cooking kettle (2), starch cook (1). Warp starch needs cooking before it reaches the starch box.
- New section `jute-waste-dust-humidity` (jute waste baler 1, dust extraction fans 4, cyclone separators 2, room humidifiers 2; utilities operators, waste baler operator, waste helpers, cleaner; records).
- New section `twine-winding` (twine winding machines 2, twine jobber, operators, helper, checker, cleaner). Diversified goods now cover hessian, sacking, yarn, twine and cut cloth.
- Department maintenance: frame oilers (2).
- Production planning office: shift in-charge (3), tally clerk (3).

Could not confirm: S3 covers batching through spinning and winding, but no staffing and no weaving or finishing. Its piling time (24 h or more for hand-fed breaker cards, about 12 h for roll feed) is consistent with the register. Drawing: S3 describes first, second and third drawing frames; the register keeps one "screw-gill drawing frame" type in three passes. Left unchanged, flagged. Carpet backing is not in the register: no source opened gave it, so it is not added. Bale press and spinning headcounts are design values.

## 03 Man-made fibre (melt-spun and wet-spun)

[Register](../../campus-register/03-man-made-fibre.json)

Added:
- Melt spinning: spin finish applicators (kiss roll, 2) and spin finish tanks with dosing pumps (2). The section said filaments were "finish oil applied" with no machine for it. S9 describes finish oiling after the quench.
- Viscose wet-spinning: carbon disulphide scrubber (1) (the extraction fans sent vapour "into the scrubber" with no scrubber listed), tow washing and desulphurising baths (3), stuffer-box crimper (1), tow dryer (1), staple finish applicator (1), staple bale press (1). The viscose line had a cutter and no way to crimp, dry or bale the staple.
- Acrylic wet-spinning: staple finish applicator (1), staple bale press (1).
- New section `spin-pack-room` (spin pack cleaning furnace 1, spinneret inspection microscope 1, two technicians, helper, cleaner, records). Spinneret cleaning was logged but no room did it.
- Department maintenance: line oilers (2). Production planning office: shift in-charge (3), tally clerk (3).
- Renamed the own `chemical-store` to `viscose-solvent-store` (see the note above).

Could not confirm: S9 is a filament plant with chip polymerisation; this register starts at chip receipt, so no polymerisation is added. Its quench air figure (about 1,750 m3/h per position) is not used; the register's quench plant is still a design value. Chip drying at about 165 C is a register value without a source. The draw-texturing machine (288 positions) is a design value. No Bangladesh or Indian man-made fibre layout was found.

## 16 Wool (scouring, worsted and woollen routes)

[Register](../../campus-register/16-wool.json)

Added (weaving was missing entirely):
- New section `blending-oiling` (bale breaker 1, oil spray unit 1, blending hoppers 2; supervisor, operators, helpers, checker; records). S8 lists blending with lanolin before carding.
- New section `weaving-yarn-store` (store before weft winding and warping).
- New section `weaving-preparation` (weft winding machines 2, warping machine with creel 1, creel 2, warp beams 12, pirns 300; jobber, warper, weft winders, beam carrier, warp checker, fitter, cleaner, records). S8 describes the creel and balloon warping step.
- New section `weaving-shed` (12 woollen shuttle power looms, design; a weaving supervisor and jobber, six weavers, weft carriers, loom cloth checker, two loom fitters, cleaner, records).
- New section `burling-and-mending` (burling and picking frames 2, tables, mending sets; burling supervisor, burlers 6, menders 4, helper, mend checker, cleaner, records). S8 lists picking and mending; the definitions of burling and mending come from a search snippet of an encyclopaedia page for children (not opened).
- New section `piece-dyeing` (jet dyeing machine 1, winch vessel 1; shade approval). S8 lists dyeing before tentering.
- Department maintenance: machine oiler (1). Production planning office: shift in-charge (2), tally clerk (2).
- Renamed the own `chemical-store` to `scour-carbonising-chemical-store`.
- Corrected the carbonising threshold from "about 5 per cent" to "about 2 to 3 per cent", per S7.

Sizing: **not added**. S8 lists no sizing step, and a textbook snippet says warp preparation is much the same for worsted and woollen. Some worsted mills size warps, so this stays a question, not a machine.

Could not confirm: S8 is a UK heritage wool mill, and S7 is an Australian wool body. No Bangladesh wool mill was found. The order piece dyeing then milling in the register differs from S8, which lists milling before dyeing. The register keeps its order because no source gave the woollen piece-dyeing sequence; flagged. All counts are design values.

## 17 Silk (sericulture, reeling, throwing and weaving)

[Register](../../campus-register/17-silk.json)

Added:
- New section `floss-waste-silk` (floss opener 1, waste silk spinning frames 2; supervisor, floss spinners, helper, cleaner, records). Cocoon floss is a waste stream the register did not handle.
- New section `silk-cloth-finishing` (cloth washing machine 1, cloth tenter 1, silk calender 1; finishing supervisor, operators, roll handlers, checker, mechanic, cleaner, records). The weaving shed had no finishing step.
- Department maintenance: machine oiler (1). Production planning office: shift in-charge (2), tally clerk (2).

Could not confirm: S4 describes mulberry, rearing, cocoon boiling and reeling in Bangladesh, and weaving in small workshops and mechanised factories. It gives no machine or staff count and says nothing on throwing. S4 gives the state factory as operating by 1962; the search snippet gives 1961. The register states no date.

Power looms: the register's 19 power looms are cited to an internal evidence sheet (`other-factories-and-coverage.md`, section 2.4) that refers to a 2018 relaunch. That sheet was not opened in this review. A 2022 editorial snippet gives 23 power looms and 10 hand looms, and 100 reeling machines. The register's reeling (10 multi-end basins and one automatic set) does not match the 100 figure. Left unchanged; this needs a measured or official source before it is trusted. Hand looms are not added.

## 18 Fibre recycling (sorting, tearing and spinning reclaimed fibre)

[Register](../../campus-register/18-fibre-recycling.json)

Added:
- Waste inspection: metal detector on the waste feed (1). Garnetting needs needles and metal out before the cylinders.
- Sorting: trim removal benches (4), trim bins (6), trim removers (2). Garment buttons, zips and heavy seams come off before garnetting (patent snippets).
- Fibre blending: lubricant spray unit (1). The garnetting snippets say lubricant is added before carding.
- New section `winding` (automatic cone winders 2, cones, carts; jobber, tenters, doffers, checker, fitter, cleaner, records). Open-end packages had no winding to cones before despatch.
- New section `finished-yarn-store` (store before despatch).
- Dust and waste: water fire extinguishers (4) and fire blankets (2). Recycled fibre dust is a fire risk.
- Department maintenance: machine oiler (1). Production planning office: shift in-charge (2), tally clerk (2).

Could not confirm: no Bangladesh or Indian reclaimed-yarn mill was opened. The garnetting points come from US patent snippets, which were not opened. All counts are design values. The tearing line's six cylinders are unverified.

## 21 Loom cluster (power-loom sheds and household handlooms)

[Register](../../campus-register/21-loom-cluster.json)

Added:
- Charkha and warping lane: size cooking pots (2). A warp needs sizing before it is woven; the sizing brush already existed.
- Dye yard: water tanks (2). Dyeing needs water.
- Power-loom sheds: pirn winding machines, hand-turned (6), one for each shed. Pirn winders existed with no machine.
- Household handlooms: reeds (12); pattern card maker (1). Dobby and jacquard motifs need punched cards, and no one made them.
- Cloth checking: hand menders (2), mending needle and thread sets (4). No opened source describes hand mending in Tangail; the counts are design values.

Could not confirm: S5 and S6 give no yarn, sizing, dyeing or finishing stages in Tangail. Loom counts: the register's 60 power looms in six sheds and 12 handlooms are design values. S6 gives unit sizes (72 per cent of units with five looms, 11 per cent with 21 or more), and S6 itself marks these as unsourced. A 60-loom cluster is larger than the typical unit in S6; flagged as a design choice. Market and finishing steps are design values.

## Open doubts across the set

1. Almost every count is a design value. No Bangladesh source gave a section headcount or a machine count per section. This is stated in each file's `basis` fields.
2. The silk 19-loom and reeling counts conflict with a 2022 editorial snippet; not resolved.
3. Sizing in wool is not added; it may be needed for worsted warps.
4. Drawing passes in jute and piece-dyeing order in wool differ between the register and the sources.
5. The shared standard expanded from 35 to 65 sections during the review. The structural check used 65.
