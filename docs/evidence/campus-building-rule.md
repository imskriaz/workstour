# Buildings and machines follow the work inside (requests 182–185)

**10 December 2026 baseline.** Use the [current site findings](campus-comparison-gaps.md) for installed layouts and the [grouping criteria](campus-layout-findings.md#grouping-criteria) for proposed changes to [STATUS.md#campus-scope](../STATUS.md#campus-scope). This trial replaced four-section stacks and corrected mismatched equipment templates in 583 of 655 sections. The figures below predate [open halls](building-dimensions.md), shared floors and [Offices](offices-campus.md).

## Trial rules

[Section fitting](../../core/section-fit.js) and [rules](../../core/section-rules.js) selected the nearest of 64 templates, a ground or stacked location and a building form. Heavy, wet, storage and plant sections each received a ground bay. Garment blocks took up to six storeys (export-zone reference 36), others up to four. [Layout](../../core/campus-layout.js) kept process order, grouped similar work and split each row with a cross road for one-way cart access. The 44 × 30 m shells, 3 m joints, 62 m pitch, four-storey limit and positions were design values.

## Result by campus

| Campus | Sections | Buildings before → after | Single-storey | Tallest block | Sections whose machines changed | Site, m |
| --- | --- | --- | --- | --- | --- | --- |
| Spinning, cotton and blends, with yarn dyeing | 33 | 9 → 31 | 28 | 3 | 0 | 365 × 330 |
| Jute mill | 25 | 7 → 25 | 22 | 1 | 0 | 317 × 330 |
| Man-made fibre: melt-spun and wet-spun | 20 | 5 → 19 | 16 | 2 | 18 | 269 × 330 |
| Accessories and packaging estate | 61 | 16 → 35 | 13 | 4 | 60 | 365 × 330 |
| Woven fabric mill | 41 | 11 → 39 | 35 | 3 | 40 | 413 × 330 |
| Denim mill | 34 | 9 → 32 | 29 | 3 | 33 | 365 × 392 |
| Home textile and terry mill | 37 | 10 → 32 | 27 | 3 | 37 | 365 × 392 |
| Knit composite | 55 | 14 → 33 | 23 | 6 | 55 | 365 × 330 |
| Woven garment composite with washing plant | 48 | 12 → 26 | 19 | 6 | 48 | 317 × 392 |
| Sweater factory | 24 | 6 → 14 | 10 | 5 | 24 | 269 × 206 |
| Intimates and socks | 27 | 7 → 12 | 5 | 6 | 27 | 221 × 206 |
| Testing laboratory | 34 | 9 → 12 | 4 | 4 | 34 | 221 × 206 |
| Buying office | 23 | 6 → 6 | 0 | 4 | 23 | 173 × 144 |
| Container depot | 20 | 5 → 18 | 15 | 2 | 20 | 269 × 330 |
| Nonwovens and technical textiles | 27 | 7 → 26 | 22 | 2 | 26 | 317 × 330 |
| Wool: scouring, worsted and woollen routes | 28 | 7 → 26 | 24 | 2 | 27 | 317 × 330 |
| Silk: sericulture, reeling, throwing and weaving | 24 | 6 → 23 | 21 | 2 | 22 | 317 × 268 |
| Fibre recycling | 16 | 4 → 15 | 12 | 2 | 13 | 269 × 206 |
| Commission dyeing, printing and finishing house | 21 | 6 → 19 | 15 | 3 | 21 | 269 × 330 |
| Embroidery and garment printing unit | 20 | 5 → 11 | 4 | 4 | 20 | 221 × 206 |
| Loom cluster | 12 | 3 → 12 | 12 | 1 | 12 | 221 × 268 |
| Teaching block | 25 | 7 → 10 | 3 | 4 | 23 | 221 × 206 |

C9 separated washing from stacked cutting and sewing. Its ground bays covered dry process, spray and laser, resin, ozone, sampling, stone handling, washers, extraction and drying, dosing and chemical storage, recipes and wash quality, followed by treatment and maintenance.

## Red team: what was found and why

| Finding | Root cause | Fix |
| --- | --- | --- |
| Buying office carts could not reach half its doors | Removing the inner north-south roads left a plain ring; one-way lanes need a cross road | A cross road splits every row |
| "Pad-steam" dyeing and a print-line steamer installed the boiler house; "Pressing and steam forming" would too | The utilities rule matched the bare word *steam* | Utilities match *water heating and steam*, *boiler* and named plant only |
| Size cooking kitchen installed silk-cocoon cooking | The bare word *cooking* | Matches only a section named *Cooking* |
| Knit finished fabric store installed the yarn store | *fabric store* inside the yarn rule | Finished fabric stores go to finished-fabric QC and store |
| Knitting maintenance installed the sewing mechanics room | *machine maintenance* in the sewing rule | Its own rule, workshop template, in the knitting block |
| Elastic needle looms stacked in an accessory block | Looms vibrate; the unit rule treated them as light | Needle and narrow-fabric looms stand in their own bay |
| Washing plant spread over three rows | Rows filled one building at a time and split runs | Runs start a fresh row when that takes fewer rows |
| Effluent laboratory stacked in an office block | Treated as a laboratory, not the plant it samples | Stands beside the effluent plant |
| Depot weighbridge, customs examination and fuel store installed fibre and textile-lab floors | Rules written for fibre mills | Depot sections go to the logistics floor |
| Nonwoven fibre receiving and fibre store installed a lab and the yarn store | Same | Fibre bales go to the raw fibre store |
| Curing and fastness test installed the AQL table | Listed under final inspection | Fastness testing floor |
| Depot "Warehouse and bonded store" installed the trims store | *bonded store* unanchored | Anchored to the estate's own bonded store |
| A 200 m jute walk failed at a fence near the goal | Fixed 9,000-node budget | Scale the search to the box in `shared/pointer-walk.js`. A 300 m test took about 0.1 s on PC. Phone cost unknown. |
| Road markers, closed floor list, jute walk and clean-lab checks failed | Stale frame, locator, 60 m pitch and form assumptions | Wait for the ≥900 m road frame, fix the details selector, use 40 m verge legs and check the clean-lab form |
| Sign-out logged HTTP 401 | Presence left after session end | Leave once before ending the session |
| Touch run slower than walking on 4dfa574 | Closed D01 door on run path | Reverse the walked route |
| Status audit required consecutive numbers | Retired go-aheads left gaps | Check increasing numbers |

[Regression tests](../../tests/section-fit.test.js) cover ground work, the wash row, storey limits, equipment selection and register order. Reviewing 292 section/template pairs without shared words exposed naming faults alongside harmless spelling differences.

## Limits and checks

Template selection did not install exact models or quantities. Mulberry and rearing used the raw fibre store. Separate bays inflated spinning area. New D-numbers invalidated old building bookmarks such as `jute-mill/D03/4`. That revision preserved floor grants and found no production account with a qualified address.

The 10 December run passed 156 unit tests including six section-fit cases and the register check. Of 56 browser audits, 47 passed immediately. Six presence and driving checks failed under load during a restart and passed separately. Status, status-touch and touch passed after corrections. Together passed by mouse and touch after the sign-out fix.
