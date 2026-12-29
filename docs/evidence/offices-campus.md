# Offices campus review, 20 December 2026

The preview combines three programmes at C23. The visitor-centre link remains the entry point. Its 674 inventory groups come from three original registers. The board counts groups by section, so a group of six cameras contributes one row. The presence of a row does not establish that every item has been modelled.

| Building | Floor | Use | Inventory groups |
| --- | --- | --- | --- |
| D01 Visitor centre | C23F1, ground | Reception, security, amenities and transport | 70 |
| D02 Buying office | C23F2, ground | Merchandising, buyer review, meetings and dispatch | 216 |
| D02 Buying office | C23F6, first | Swatches, lab dips, pattern making, sample production and fit | 72 |
| D03 Teaching block | C23F3, ground | Reception, workshops and wet processing | 190 |
| D03 Teaching block | C23F4, first | Testing and design laboratories | 84 |
| D03 Teaching block | C23F5, second | Seminars, library and student services | 42 |

## Two-floor buying office and shared entrances, 21 December 2026

[Intertek Bangladesh’s ACS Textiles audit, 20 February 2024, page 11](https://acstextiles.com/wp-content/uploads/2025/03/SMETA-4P-Audit-Report-20-February-2024-ACS-Textiles-Bangladesh-Ltd.pdf#page=11) records administration and export on the ground floor of building 15, a showroom and marketing on the first floor, and the sample room and IT on the second. This three-storey home textile office supports separation by level. D02 combines administration and buyer review on the lower of two floors.

[The Dhaka sample operation at Karl Rieker](https://www.karl-rieker.com/design-sourcing-development) describes CAD pattern work, a sample floor with three sewing lines and testing facilities. The [BESTSELLER office in Gulshan](https://concordinterior.com/blog/bestseller-office-case-study/) shows reception and garment review areas. D02 keeps merchandising, presentation and buyer meetings at ground level. Staff take the specification and material references upstairs for shade approval, pattern work, sample production and fit review. Tagged samples and comments return to the office. These are separate references in Bangladesh. The floor order, equipment counts, circulation and joint arrangement are design choices. The model does not establish three complete sewing lines or a measured field match.

C23F6 identifies the first upper storey of D02. Step 8 preserves earlier ground-office floor passes on both successors. The teaching floors keep separate grants and newly purchased floors keep their individual scope. The preview database was backed up before the upgrade and confirms step 8.

[Entrance definitions](../../core/entrance-kit.js) supply reception equipment in programmes 12, 13, 14, 22 and 23. Four share the complete standard reception. D01 retains its sofas, larger locker allocation and briefing equipment. The depot retains its vehicle lanes. [Guard posts](../../core/door-post.js) use a common base with separate furniture and accessories by configuration. The [installation tests](../../tests/entrance-kit.test.js) compare counts, object order and independent rows. A common definition cannot establish an installation’s model, placement, training behaviour or staffing.

### Software checks for the split

Chrome 159.0.8154.110 on Windows captured 33 frames per office route at high desktop quality (1152 × 720) and adaptive low quality (844 × 390, emulated touch). Both runs selected the ground office and upper sample room through the Atlas. Each arrival stayed outside until a separate physical scan. Keyboard movement crossed each threshold. The floor catalogue isolated merchandising downstairs and sampling upstairs. Pan and held frames showed stable partitions and shelving. Corridor signs overlap in perspective and need a closer readability review. The first Atlas sample view opened with an empty register-order filter. The repeat passed on desktop and emulated touch. The [Atlas sample view](c23-sample-atlas.png) now selects Samples and tests and shows both approved swatches coming in and tagged samples going back to the office. The [desktop entry](c23-sample-desktop.png) and [touch entry](c23-sample-touch.png) show the same upper corridor.

The [updated census](https://github.com/imskriaz/workstour/blob/4e79b20/docs/evidence/building-setup-census.md#c23-visitor-centre) assigns every work section. Upstairs it matches 20 of 20 machine labels, 60 of 919 handling units, 19 of 19 crew contacts and 0 of 19 record targets. The 859 unmatched handling units include 500 lab-dip cards, 300 tags and four steam irons. Ground-floor counts are 74 of 78 machines, 131 of 1,057 handling units, 72 of 72 crew contacts and 0 of 79 record targets. Label counts cannot verify a physical installation or its operation.

The Go there audits exercised building and floor selection, keyboard operation, rejected drags, failed network requests, removed grants and expired sessions. The deliberate network failure and HTTP 401 responses appeared in the console. The office routes had zero page or console errors. The second set of 33-frame office runs also checked both transfer directions in the selected Atlas layer. The initial database run timed out during concurrent browser runs. The separate run passed the PostgreSQL cases, including the new step 8 test of earlier buying and teaching passes.

## Reference comparison

- Bangladesh. The [DUET room listing, page 8](https://duet.ac.bd/public/storage/notice/2025/Aug/2025-08-09_1754710197_109.pdf#page=8) groups yarn, wet and fabric laboratories on the ground floor of the Textile Workshop Building in Gazipur. C23F3 follows that arrangement. The two upper floors, room sizes, separation of wet work, ventilation, egress, staffing and capacities are design decisions pending plans and site observation.
- The BESTSELLER reference above supports shared office use. Desk counts, footprint and sightlines need measurement.
- Bangladesh. The operator describes [Pangaon River Terminal near Dhaka](https://www.medlog.com/en/news/2026/may/medlog-pangaon-river-terminal-at-dhaka-bangladesh-is-now-open) as a river terminal. C14 keeps an independent visitor destination and freight route. PT-067 still needs a berth, vessel, transfer sequence and clearance checks.

The three-building site plan is a design choice. No reference establishes the combined site as a measured installation. Check the D01 guard's reach, physical equipment use and actual arrival sequence first. Reconcile the teaching layout with the register, including safety accessories and consumables, before accepting D03. The [restricted-room review](d03-room-access.md) covers the chemistry and store readers, blocked passage and remaining supervised access checks.

## Software checks

The census initially compared the badge name “Visitor guide 1” directly with the role “Visitor guide”. Checking both the assignment and registered role now accounts for all 22 crew contacts at D01. The boom is outside the hall inventory. The 561 unmatched handling labels and 74 record targets on D03 remain open. The three floors have 216 matched machine labels and 46 crew contacts. These counts do not prove operation or headcount at a real facility.

The original campus numbers 13 and 22 are reserved. Schema step 7 moves visits, saved positions and permissions while retaining the original scope of paid access. The preview database did not allow temporary table creation. The migration used transaction-local query inputs and succeeded under the existing account. Check explicit free-floor settings against current IDs before deploying elsewhere.

Both board tabs and their detail dialogs matched the current API on loopback and the public preview. Desktop and emulated touch audits exercised the compact board and linked lists. [Board checks](status-tabs.md) cover the source and inventory revisions. Factory acceptance remains open.

The Goldfish review found two software errors. The directory linked different programmes as one process, and the teaching floor drew ceiling fixtures at ground level. Links now stop at programme boundaries. Geometry and ray tests check four cameras and 20 detectors beneath the slab, and the cutaway hides higher halls before restoring the full building. These tests use design positions. Repeat the restricted-room walkthrough after mobile control changes.

Chrome on Windows exercised the visitor post and buying office at high desktop quality and adaptive low quality with emulated touch. The first touch attempt timed out reopening the atlas after inspecting the visitor post. The repeat reached the door and completed both crossings. This does not establish the cause of the first timeout. The extended office and office-touch runs opened C23F3, C23F4 and C23F5 from the atlas, checked each floor address and design layout, then completed the C23F2 supplier route. Desktop and emulated touch frames show equipment concentrated at the front of the two upper floors. Their usable area and actual room boundaries need measured plans. The browser runs did not operate teaching machinery or verify access controls.
