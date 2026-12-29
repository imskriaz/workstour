# Register review: site standard and the four services campuses

## Result

The register check covered the shared site standard, four service programmes and the woven mill after shared changes. It checked structure only. See the linked registers below for the full inventories. Staffing, equipment counts and placement remain design values. A secondary source for a welfare requirement cannot establish how many items a site installs.

[Review snapshot](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/campus-research/register-review-site-and-services.md) preserves the item-by-item changes and historical totals.

## Sources

Sources were opened in a browser-less fetch tool. A source counts as **opened** only where the page text was read. Snippets from search results are listed separately and are not relied on for any count.

### Opened and read (usable)

| # | Source | Country | Used for |
| --- | --- | --- | --- |
| 1 | [Bangladesh Labour Act 2006, Chapter VIII, reproduced by a Bangladesh law site](https://www.lawyersnjurists.com/article/the-bangladesh-labour-act-2006-chapter-viii) | Bangladesh | First-aid ratio, canteen, rest room, children's room, sick room, welfare officer, washing facilities, group insurance thresholds |
| 2 | [Garment factory safety layout article](https://textilelearner.net/?p=1569) | Not stated on the page | Stair and escape widths, extinguisher and first-aid counts for a garment floor, call point spacing, hose reel and extinguisher density (general guidance) |
| 3 | [Delhi inland container terminal facility page](https://www.jmbaxi.com/delhi-inland-container-terminal.html) | India | Depot equipment and facility list: reach stackers, forklifts, reefer plug points, weighbridges, examination area, warehouse, offices |
| 4 | [Gulftainer inland container depot page](https://www.gulftainer.com/services/inland-container-depot/) | UAE and Iraq | Depot services: CFS, bonded warehouse, workshop and container repair, customs and agency offices |
| 5 | [Waymart Apparels merchandising slides (student internship survey)](https://www.slideshare.net/slideshow/merchandising-activities-on-waymart-apparels-limited/78607250) | Bangladesh | Buying house roles: merchandiser, quality assurance, sourcing; 500 employees |
| 6 | A Bangladesh textile department lab page (university name withheld) listing 11 instruments in its textile testing and quality control lab | Bangladesh | Yarn and fabric instrument names for the teaching block, and the yarn and fabric instruments in the testing laboratory (counts are design) |
| 7 | A Bangladesh textile department lab index (university name withheld) listing 10 labs by name and in-charge | Bangladesh | Lab names and groupings for the teaching block (no instruments) |

### Opened, but only a summary or unreadable (not relied on)

- [Beximco Textile industrial training report on a document site](https://www.scribd.com/document/483444615/Beximco-Textile-Limited), Bangladesh: the fetch returned only a truncated summary. It names utilities, boiler, compressor and effluent chapters, which is why those are in the list; no counts were taken from it.
- Accord factory electrical audit PDF (Bangladesh): the fetch returned binary. Its search snippet mentions generator room, substation, fire pump room, compressor, four generators, eight boilers and 23 distribution boards. Not read, so the floor-board count (12) is a design value and not taken from it.
- Bangladesh Department of Inspection for Factories and Establishments safety booklet: the host did not resolve. The 50-worker safety committee threshold is from a search summary of that booklet and is not verified.
- Bangladesh Boiler Act (2022 version, replacing the 1923 Act per a search summary): not opened. The boiler operator certificate requirement is a design assumption.
- Bangladesh boiler and electrical rules, the building code, the Environment Conservation Rules 2023: not opened.
- Test-instrument catalogues and accreditation schedules (HOKLAS SC-22, a Cross catalogue, a UKAS schedule, a TÜV SÜD India page, Shirley and James Heal catalogues): fetches returned binary, 403 or no content. Only search snippets were seen; no test list was taken from them.
- JN Port inland container depot page: certificate rejected. Maersk inland container depot page: parse error.
- Textile lab lists from other departments (spinning, weaving, wet processing, apparel): search snippets only.
- Buying house organisation: a search for buying house structure returned student reports only; no organisation chart was read.

Usable sources fell short of three for all five files. The site standard and depot each had two, the buying office one. Both education and testing relied on the same two pages from one textile department.

## Labour Act thresholds used (site standard)

| Item | Threshold in the opened text | Section per that page | Note |
| --- | --- | --- | --- |
| First-aid box or cupboard | one per 150 workers | s.86(1)-(2) | CAMPUSES and a search summary cite s.89 |
| Sick room with dispensary | 300 or more workers | s.86(4) | CAMPUSES says 300; agrees |
| Welfare officer | 500 or more | s.86 | Shared register lists a labour welfare officer. Verify applicability. |
| Permanent medical centre | 5,000 or more | s.86 | Not added |
| Washing facilities | every establishment, separate for men and women | s.88 | Already in washrooms section |
| Canteen | more than 100 workers | s.89(1) | CAMPUSES cites s.92 |
| Rest and lunch room, with drinking water | more than 50 workers | s.93(1) | CAMPUSES cites s.93; agrees |
| Separate rest room for women | more than 25 women | s.93(2) | Included in the rest room section as a screened space |
| Children's room | 40 or more female workers | s.94(1) | Another summary says over 40. Check the official threshold. |
| Seat for each mother | one per mother | s.94(6) | Added to child-care room as sourced |
| Shaded, fenced play area | for older children | s.94(7) | Added to child-care room as sourced |
| Group insurance | 100 or more permanent workers | s.99 | Record added to human resources |
| Safety committee | 50 or more workers | s.90A (2013 amendment) per a search summary of the booklet | Section added; not verified in the official text |

The section numbers are not consistent across the sources. The official text needs to be read before any number is marked sourced beyond this table.

## Site standard (shared by every factory campus): `site-standard.json`

[Shared register](../../campus-register/site-standard.json) for about 2,000 workers. The 30 added sections cover entry and search, surveillance, transport, welfare, safety, stores, utilities and maintenance. Check worker and visitor routes separately.

Compare the 20 seats and one fenced, shaded play area with actual child-care demand. Check the 40 call points, ten hose reels, handrails, fire drills and tags against a site plan. Confirm high-voltage switching permits, isolation logs, boiler inspection, hourly logs and staff certification.

### Not confirmed for this file

- Every machine and person count (design). The Labour Act thresholds were read in one secondary text; section numbers conflict.
- Fire: stair widths, travel distance and extinguisher density are from garment guidance on a web article, not the Bangladesh building code, which was not read. Emergency lighting at 10 lux is from an Accord report summary.
- Boiler operator certificate and the 2022 Boiler Act; the electrical rules; the safety committee text (DIFE booklet not reachable).
- Drinking water and sewage plant standards; ETP in-charge is not in the shared standard (see Doubts).
- Gardener, fair-price shop and grievance room are present in some Bangladesh factories but not confirmed for any named one; design.

## Testing laboratory (fictional, independent): `12-testing-laboratory.json`

[Testing register](../../campus-register/12-testing-laboratory.json) for about 65 day staff. Check sample collection, retention, disposal and report delivery alongside competence records, method validation, internal audits, proficiency testing and measurement uncertainty.

### Not confirmed for this file

- Every instrument count (design). The accreditation scopes (ISO/IEC 17025 schedules) were not read, so the test list may miss methods a real lab accredits.
- Antimicrobial test equipment and methods (microbiology room): not read from any source.
- Thermal, moisture and garment seam test instruments: named from general knowledge; not read from a catalogue.
- Air and power for the lab (fume duct sizes, UPS capacity): design.

## Buying office (fictional, independent): `13-buying-office.json`

[Buying register](../../campus-register/13-buying-office.json) for about 90 staff per working day across [both D02 levels](../offices-campus.md). Check factory liaison, sample requests, supplier follow-up, inspection, corrective action and courier handoff.

### Not confirmed for this file

- Every role count and size (design). The buying house source is one student survey of 500 staff; no org chart was read.
- Sample room machines and quality sampling plan: from CAMPUSES, not from a source here.
- Compliance and audit roles and records: from general practice; not confirmed.

## Container depot (fictional, independent): `14-container-depot.json`

[Depot register](../../campus-register/14-container-depot.json) for about 60 containers a day, four docks, stuffing, warehouse, cold store and open yard. Compare one in-motion weighbridge, one scanner and twelve 380 V reefer points with Delhi's two in-motion bridges, one scanner and 96 points. Check the examination order, stuffing record, stack locations and temperature log.

### Not confirmed for this file

- Every yard and gate count (design). Reference counts come from one Indian depot page; the Gulftainer page gave no counts. Container, reefer and stack sizes are design.
- Rail siding, customs procedure and fee rules: not read; not in the register.
- Bonded warehouse rules: not read.

## Teaching block (fictional, independent): `22-teaching-block.json`

[Teaching register](../../campus-register/22-teaching-block.json) for fourteen rooms and about 60 students per session at [D03](../offices-campus.md). Source 6 supports the names of the trash analyser, lea strength tester, digital twist tester, moisture regain tester, Beesley's balance and wet and dry bulb hygrometer in the physics and colour lab.

### Not confirmed for this file

- Every instrument count (design). The instrument names come from one department's lab page, not from a syllabus.
- Machine names for the spinning, weaving, knitting and garment rooms come from a search summary and lab index, not from the lab lists themselves (the lists were not opened).
- Teaching staff counts per subject: design.

## Doubts for the owner

- Verify the official welfare thresholds, safety committee rule and boiler attendant certificate. Obtain equipment schedules, shift rosters and measured plans.
- The site standard has no ETP section, because not every factory is wet. Wet campuses carry their own ETP in-charge and operators. A dry factory may still need one for the boiler blowdown; to be decided.
- The depot's in-motion weighbridge and reefer plug points are referenced to a single Indian depot. The Delhi source (jmbaxi) gives 96 reefer plug points and 3 static plus 2 in-motion weighbridges, but the same site's search snippet gave different reach stacker and hydra crane counts (7 hydra cranes in one snippet, 2 in the page). The page figure was used.
- Obtain the lab's accreditation schedule and a teaching syllabus with instrument lists.
- Not covered and still open: rail siding (depot), bonded warehouse rules, fire pump test certificates, the drinking water test standard, the lab's proficiency scheme, and staff counts by shift (all design).
