# Campus register review: fabric and nonwoven campuses

The five linked registers passed structural checks. All added counts are design values. Reference totals describe whole mills without scaling.

## Sources opened

Opened with usable content (11):

| # | Source | Country | What it gave |
|---|---|---|---|
| 1 | https://www.slideshare.net/slideshow/noman-weaving-mills-ltd/238148074 | Bangladesh | Departments (spinning bought in, winding, warping, sizing, drawing-in, weaving, finishing, QC, grey inspection, packing, power plant). Looms 128 Toyota air-jet, 64 Picanol air-jet, 40 Picanol rapier. Two Benninger warpers. Manpower about 1,200 (one total, no department split). |
| 2 | https://www.slideshare.net/slideshow/noman-weaving-mills-ltd-industrial-report-by-mdmehedi-hassan-rifat/206423276 | Bangladesh | Process order: winding, warping, sizing, drawing-in and denting, looming, weaving, inspection, storing. One cone winder, Hocoba direct warper, Benninger sectional warper, Karl Mayer sizing. Manpower about 1,200. No department split. |
| 3 | https://www.slideshare.net/slideshow/paramount-textile-ltd/34537355 | Bangladesh | 16 departments: administration, HR, weaving preparatory, weaving, R&D, woven finishing, yarn dyeing, store, planning, utility, procurement, marketing, QA, inspection, mechanical, electrical. Winding 16 machines, warping 5 (4 sectional, 1 direct), knotting 2, sizing 2, looms 218. Staff and worker counts by section (weaving 65 and 772, dye house 35 and 124, yarn dyeing 78 and 589, utility 16 and 48, security 86, administration 117, compliance 3). Stated total 2,287; the listed sections add to 1,933. |
| 4 | https://www.slideshare.net/slideshow/noman-terry-towel-mills-ltd/158108784 | Bangladesh | Direct warpers 13, sectional 1, sizing 9, jacquard 22, dobby 324 looms, continuous dyeing 28 (5 sample), loop dryer 4, yarn dyeing 42, cutting 6, stitching 651, ETP 250 m3/h. Workforce 6,000. This mill is larger than the terry campus. |
| 5 | https://www.slideshare.net/slideshow/terry-towel-production/50392385 | not stated | Terry process: direct warping, sizing, weaving on a terry loom with ground and pile let-off, greige inspection, wet processing, inspection, stitching, final inspection, packing and cartoning, shipment. |
| 6 | https://textilelearner.net/?p=1941 | not stated | Same ten-step terry flow chart as source 5. |
| 7 | https://www.slideshare.net/slideshow/internship-report-of-turag-garments-hosiery-mills-ltd/250870889 | Bangladesh | Knit dye house: dyeing lab instruments (Gyro-wash, Wascator, Crockmaster, pH meter), finishing machines (dewatering, dryers, compactors, slitting, stenter 3, hydro extractor 2), ETP staff 10, inventory staff 10, dyeing and finishing, lab and QC 320. Knit, not woven, so used only for dye house and ETP staffing. |
| 8 | https://www.slideshare.net/slideshow/industrial-attachment-of-cotton-club-bd-ltd/42723870 | Bangladesh | Knit and garment mill; names fabric store, accessories room, inspection, finishing and cutting. No counts used. |
| 9 | https://www.slideshare.net/slideshow/denim-manufacturing-operations-process/181501959 | not stated | Denim operations in order: ball warping, dyeing, re-beaming, sizing, weaving, finishing, inspection and dispatch. No machine counts. |
| 10 | https://www.edana.org/nw-related-industry/how-are-nonwovens-made | Belgium (EDANA) | Nonwoven routes: carded, airlaid, spunbond, meltblown, needle-punch, spunlace; stages of web forming, bonding, finishing (mechanical or chemical) and converting. |
| 11 | https://www.groz-beckert.com/en/news/newsletter/felting/2017/m1_felting_svl.html | Germany (vendor) | Staple needle-punch line in order: two bale openers, blending conveyor, dosing opener, nonwoven card, crosslapper, web drafter, pre-needling, main needling. Test points: density, thickness, fabric weight, air permeability, tensile, web profile, puncture force. |

Opened, no usable content (1): https://www.scribd.com/document/682764017/Industrial-Report-Final (knit mill summary only).

Failed to open or read (not used): Cotton Incorporated denim bulletin (PDF, binary); UNIDO Sri Lanka waste audit (PDF, binary); pdfcoffee Arvind denim report (403); Scribd terry overview (truncated, no steps); the denim Scribd sheet (Arvind-type report on pdfcoffee) returned 403; inflibnet ETP chapter (connection refused); Scribd indigo-or-slasher deck (404). Search snippets for Oerlikon, Truetzschler, STFI and the Thapar ETP thesis were not opened and are not cited for any figure.

## 05 woven fabric mill

[Register](../../campus-register/05-woven-fabric-mill.json)

Size text changed to 120 air-jet looms, 2 rapier looms and 4 shuttle looms (126 looms in all). Sourced mills show rapier looms (source 1: 40 of 232; source 3: Tsudakoma ZAX type, about 106 of 218). No opened source lists shuttle looms. The rapier and shuttle counts stay design values.

Added:
- Winding: Pirn winder 2 (for the shuttle looms); Rewinding machine 2. Sources 2 and 3 list winding machinery but not rewinders; design.
- New section `warp-beam-store` (store), after warping: Beam rack 20, Beam truck 6; roles Beam store keeper, Beam carrier (2), Beam store cleaner; records Beam stock register by order, Beam tag, Beam issue slip to sizing. Source 3 lists a store department; beam storage itself is design.
- Sizing: role Back sizer (operator, 1).
- Weaving shed: role Weaving master (supervisor, 1). Source 3 lists a weaving department; the role is design.
- Loom workshop: role Fitter (technician, 1).
- New section `sample-weaving` (sample), after lab-dip: Sample loom 2; Sample beam 6; roles Sample weaving in-charge, Sample weaver, Sample helper; records Sample construction record, Sample approval note. Design; no source opened lists a sample room.
- Dyeing: Heat recovery exchanger for hot dye liquor 1.
- Colour kitchen: Dye liquor filter 2.
- Finished inspection: Mending table 4; role Finished mender (operator, 4).
- Despatch: role Loader (helper, 2).

Checked and left: fabric inspection machines at grey (4) and finished (4) stages are present; the chemical store already has a safety shower and eye-wash.

Open comparison for yarn dyeing. Source 3 lists a yarn dyeing department (78 staff, 589 workers). The woven campus buys in dyed or undyed yarn, so no dyeing section was added.

## 06 denim mill

[Register](../../campus-register/06-denim-mill.json)

Added:
- New section `warp-beam-store` (store), after re-beaming: Beam rack 16, Beam truck 4; roles Beam store keeper, Beam carrier (2), Beam store cleaner; records as in 05.
- Sizing: role Back sizer (operator, 1).
- Denim weaving shed: role Weaving master (supervisor, 1).
- New section `sample-weaving` (sample), after shade-lab: Sample loom 1; roles Sample weaving in-charge, Sample weaver, Sample helper; records Sample construction record, Sample approval note.
- Finished inspection: Mending table 3; role Finished mender (operator, 2). Grey inspection already had mending; finished inspection did not.
- Despatch: role Loader (helper, 2).

Not confirmed: denim loom count (100), rope range and slasher route. No opened source gives a denim department list with counts (source 9 is the process order only). The Cotton Incorporated bulletin would have been the best reference but did not open. Every denim count is a design value.

## 07 home textile and terry mill

[Register](../../campus-register/07-home-textile-terry.json)

Added:
- New section `warp-beam-store` (store), after warping-ground-pile: Beam rack 12, Beam truck 4; roles and records as in 05.
- New section `design-studio` (design), after lab-dip: Design workstation with CAD software 1; Pattern card library 1; Light table 1; roles Designer (officer, 1), Design assistant (helper, 1); records Design approval sheet, Pattern card file, Weave file register. Supported by source 4 (jacquard 22 looms, dobby 324), but the studio is design.
- New section `sample-weaving` (sample), after design-studio: Sample loom 1; roles and records as in 06.
- Terry weaving shed: role Weaving master (supervisor, 1).
- Finished inspection: Mending table 2; role Finished mender (operator, 1).
- Despatch: role Loader (helper, 2).

Not confirmed: direct warping. Source 4 shows direct warpers and a sectional warper; the terry campus keeps one ground warper and one pile warper. Left as is; please confirm the terry warping method. The terry flow in sources 5 and 6 names direct warping.

## 15 nonwovens and technical textiles

[Register](../../campus-register/15-nonwovens-technical.json)

Added (design unless stated):
- Fibre opening and blending: Chute feeder 1 (source 10 names chute feed).
- Carding and crosslapping: Web drafter 1 (source 11 names a web drafter).
- Needle-punch: the existing Needle loom (2) renamed to "Needle loom, pre-needling and main needling" (source 11 gives pre-needling and main needling as separate stages; the count of 2 is kept).
- Spunbond: Chemical finishing applicator 1 (source 10 says finishing can be chemical); Web dryer 1.
- Meltblown: Meltblown winder 1. Source 10 names no winder for meltblown.
- Rope and net making: Twine winder 2 (netting needs twine on cones).
- Conversion and sewing: Folding machine 1.
- Technical textile laboratory: Puncture force tester 1 (source 11 names puncture force).
- Department maintenance: role Fitter (technician, 1).
- Despatch: role Loader (helper, 2).

Size text unchanged. The stated 3.2 m working width is a design value. Source 11 gives 1,500 mm card, 2,000 mm crosslapper and needle width. Not confirmed against a mill layout.

## 19 commission dyeing, printing and finishing house

[Register](../../campus-register/19-commission-dye-house.json)

Added:
- New section `pretreatment` (preparation), before dyeing: Singeing machine 1; Scouring and bleaching jet 2; Desizing range 1; Absorbency tester 1; equipment A-frame 6, Chemical dosing drum 6, Eye-wash station 1, Fire extinguisher dry powder 2; roles Pretreatment in-charge, Range operator (2), Chemical dosing operator, Pretreatment helper (2), Pretreatment quality checker, Pretreatment mechanic, Pretreatment cleaner; records Pretreatment batch card per customer lot, Range recipe sheet, Absorbency test record. Source 1 lists scouring and bleaching machines; the commission house has to prepare customer grey lots before dyeing. Design.
- New section `finished-inspection` (inspection), after stenter-finishing: Fabric inspection machine 2; Shade matching cabinet (light box) 1; roles in-charge, Fabric inspector (2), Shade checker, Finished mender (2), Inspection helper (2), mechanic, cleaner; records Finished inspection report (four-point), Shade match report, Lot grade record, Mending record. Source 3 has an inspection department after finishing; design.
- Stenter finishing: Hydro-extractor 1 (source 7 lists hydro extractors after dyeing; design count).
- Department maintenance: role Fitter (technician, 1).
- Despatch: role Loader (helper, 2).

Shared ETP, chemist and effluent lab are covered by the shared effluent section and the campus effluent collection; no chemist added.

## Remaining doubts

1. Denim: no Bangladesh denim count was opened. All denim counts and roles are design values.
2. Woven: shuttle loom and the rapier count are design values; sourced mills run more rapier looms than the campus design. Yarn dyeing is not included (see above).
3. Terry: direct versus ground/pile warping method to confirm.
4. Nonwovens: the 3.2 m working width and the counts for rewinders and winders are design values.
5. Commission: the pretreatment and finished inspection sections are design. The Turag figures are for a knit mill and are not used as counts.
6. Manpower: source 3 implies far more weaving staff per loom across all shifts than the per-shift counts in the register. The register counts are per shift, and the sources do not give shift splits. Not changed.
7. Records, roles and counts were added from a small number of opened sources; the owner should check them against a measured plan before any count is called sourced.
