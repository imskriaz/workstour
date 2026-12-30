# Buildings sized from their lines

**10–11 December 2026 trials, requests 186–189.** These measurements describe two superseded configurations. For current shared halls see [site findings](campus-comparison-gaps.md), especially D05/C1F5, and the [plan](../PLAN.md).

## Second stage: one open hall, no teaching bay (requests 187–189)

The trial replaced 44 bay-and-hall layouts on 14 campuses with open production halls. A line qualified when it left less than 1 m spare depth at 44 m width. Removing the teaching models eliminated duplicate machines and reduced roof area. F14 originally included a 6.5 m, 23-spindle model plus compact, rotor, air-jet and vortex frames alongside the full ring line.

| Measure | First stage (bay + hall behind) | Open hall |
| --- | --- | --- |
| Roof beyond the standard 44 × 26 m storey, 44 halls, strips beside the bay included | 72,893 m² | 21,946 m² |
| Ring spinning, 25 frames of 1,200 spindles | 76 × 78.8 m (5,987 m²), of which a 44 × 26 m bay held teaching models | 76 × 51.8 m, 3,935 m², 0.13 m² a spindle |
| Weaving shed, 126 looms and 8 service units | 48 × 86.5 m | 76 × 36.4 m, 2,766 m², 22 m² a loom |
| Spinning campus floor | 42,346 m² | 40,961 m² (5,497 m² in its two halls) |

The open-hall trial still used 2.9–3.4 times the main-shed area because 31 other spinning sections each occupied a full 44 × 26 m storey. Jute's flyer spinning (52 × 83 m) and weaving (48 × 45 m) were excluded. Its custom forms retained single bays. The 5.4 m rise and crew positions were design values.

The 38 registered F14 crew could answer questions. Visitors could select plaques and trace material from the floor board. Removing the teaching stations left the line without local operation or isolated inspection. Machine motion, sound, material flow and crew work cycles also remained open.

### Faults the review found in the open halls (11 December 2026)

Goldfish review found 13 defects. Corrections included separating 15 overlapping draw-texturing crew by at least 0.95 m, clearing benches, lighting and finishing the entire floor, removing a 4 cm float and 12 cm slab overlap, and using hall extents for visibility, recovery and routes. Crew and signs agreed on front feed and material-door output. The sweep learned to recognise a hall without template stations.

## Layout basis

- [Machine footprints](../../core/machine-footprints.js) initially classified 1,393 register entries into 51 classes. [Maker data](../../core/machine-kinds.js) supported the G 38 below and Rieter C 81 at 3.44 × 2.45 m. Other classes and all heights were design values. Attachments and ceiling detectors took no floor.
- For the G 38, length equals half the spindle count times 70 mm gauge plus endstock. Both 1,040 and 1,200 spindles are within the 1,248 limit without intermediate drive. The earlier 10.1 m for 288 spindles omitted the endstock.
- [Line layout](../../core/line-layout.js) tries widths from 44 to 160 m, scoring roof area and corridor length. Register rows clear a 3.2 m walk and 2 m front aisle. Long machines turn north–south. Shared headstocks, doffing, can and warp alleys still require plans. [Campus layout](../../core/campus-layout.js) widens columns and deepens rows northwards.
- [Hall](../../src/line-hall.js) and [machine](../../src/line-machines.js) views show machine-specific silhouettes and selectable plaques. The signed far-wall exit and material door were closed design positions.

## Comparison with real factories

These are first-stage comparisons, including the former teaching bay. The weaving comparison uses a different equipment mix from the open-hall trial above.

| Section | Model | Reference | Finding |
| --- | --- | --- | --- |
| Ring frame | 46.18 × 1.062 m for 1,200 spindles | Rieter G 38 brochure, p. 30: length rule, endstock 4,180 mm (linked to winder) to 5,828 mm (ROBOload and WILDload); width 1,062 mm with the doffer retracted, 1,380 mm extended | Maker's figure for that configuration; height is a design value |
| Ring spinning, 25 frames of 1,200 spindles | Line hall 76 × 52.8 m, 4,011 m² (0.13 m² a spindle); the whole section's shell with bay and strips about 76.8 × 79.2 m, 6,080 m² (0.20 m² a spindle) | One Bangladesh mill: about 10,900 m² for about 27,000 spindles, 0.4 m² a spindle for the whole mill (STATUS.md#campus-scope [2]) | The ring section is about half the whole-mill figure, which also covers preparation, winding and stores. Plausible, not verified: no ring-room plan was found |
| Weaving shed, 120 looms and 6 humidification units | 48 × 60.5 m, 2,904 m², 24 m² a loom | No Bangladesh shed plan found; UK study of weaving sheds (STATUS.md#campus-scope [40]) gives no area per loom | Design value |
| Stenter | 40 × 4.5 m with 3 m chambers | An eight-chamber stenter | Design value |
| Spinning campus floor area | 42,346 m² (37,752 in 33 bays and storeys, 4,594 in two line halls); before this change 37,752 m² | Main shed 12,000 to 14,300 m² for 30,000 spindles (STATUS.md#campus-scope); with godown about 3,600 m² and humidification about 1,700 m², 17,300 to 19,600 m² | **Grew from about 2.6–3.1 to 3.0–3.5 times the main shed** (2.2–2.4 times with godown and humidification). The line halls hold the lines consistently with the footprints; every small section still has a full 44 × 26 m bay. Campus land grew further, since a widened column or deepened row widens it whole |

## Earlier faults and checks

The first stage added 60,413 m² to 749,320 m² outside Jute. The fixed template minimum over-sized small sections. A trunk road near z = 170 m crossed Spinning and Jute in that revision. See the later [campus sweep](campus-layout-findings.md#public-campus-sweep).

Two 10 December Goldfish reviews and follow-up checks found the following regression cases.

- The drawing and audit both placed machines 13 m too far south. Check machine boxes in building coordinates via `lineHallOf`, walkway clearance, overlaps, routes, correct door lining, inaccessible side strips and visibility behind closed doors. Each hover and plaque must follow one machine.
- Southward growth crossed roads at woven and denim sites. Moving every neighbour stretched a 16 m accessories bridge to 19.9 m. Check road separation, bridge totals and centimetre-rounded gates.
- Control characters broke two patterns. Tests pinned 23 names after misclassifying hand calenders, vacuum cleaners, scales, detectors, motors, wool frames, needle looms, hydro-extractors, attachments and lab or teaching machines. The relax dryer moved from a 3 m garment class to a 16 × 3.6 m conveyor class.

`tests/line-hall.test.js` and `tests/building-forms.test.js` cover layout and shell checks. In Chromium, `line-hall` (mouse and keyboard) and `line-hall-touch` (adaptive touch) exercised the former F14 card entry, doorway, hold, frame selection, plaque and return. Frames used `test-results/line-hall-*.png`. Stenter and loom halls had only a probe. The old run cannot establish current routes or operation.
