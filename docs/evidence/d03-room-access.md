# PT-001 Offices, C23F3 restricted rooms

## Scope and references

The [teaching register](../campus-register/22-teaching-block.json) specifies staff-card access at the chemistry lab and block store. Model a closed teaching session. No local source establishes this exact policy or installation.

- Bangladesh. [BUET environmental laboratory manual, section 2.1](https://ce.buet.ac.bd/storage/2019/09/Environmental%20Lab%20Safety%20Manual.pdf#page=7) permits supervised teaching and limits storage or preparation access. The model lacks supervised admission. [Green University store requisition](https://green.edu.bd/public/docs/Store%20Requisition.pdf) covers issuing stock. [UIU](https://cits.uiu.ac.bd/service/access-control) describes activated gate cards. Neither establishes a room layout.
- USA. [Kansas](https://lock.ku.edu/electronic-card-access) supports room permissions and red/green temporary release. [Western Connecticut](https://www.wcsu.edu/westconnect/accessandsecurity/) supports free exit. [St Olaf](https://wp.stolaf.edu/chemical-hygiene/stockrooms/rules/) allows some student workers. No such exception is implemented.

## Software checks, 22 December 2026

Run `npm run audits -- teaching-doors teaching-doors-touch`. Chrome 159 on Windows, High 1152 x 720 and adaptive Low 844 x 390 emulated touch, 29 frames each in the expanded route. Off-centre click and tap refused both stores. Keyboard travel stopped at closed panels. A simulated chemistry grant opened each selected lab door independently. After entry and relock, selecting Exit released the door. Both routes returned to the aisle and relocked. Held views, pan, approach and retreat sampled in `test-results/teaching-doors*.png`. Exit plates resolved the initial blank interior. The initial views exposed overlapping equipment labels and a touch control covering the wall reader at an angle.

[HTTP tests](../../tests/room-access.test.js) exercised private, shared and disabled cases on both routes. [Render tests](../../tests/teaching-hall-render.test.js) swept all four openings at 30, 60 and 120 steps per second including partial travel, occupied thresholds, relock and exit without a card.

The follow-up uses a selectable card cue on each moving panel at 1.65 m, with the same grant check as the wall reader. Equipment labels appear on selection and clear on dismissal. The test selected the west purifier (C23F3E175) and dismissed its label. A 0.94 x 0.24 m label with framing margin replaced a cropped desktop title. On both tiers the full name and code fit after the change. The wall reader can still sit behind an overlay from an angle. Both leaf targets provide the same action. The west store shelf left 0.2875 m to the former centreline, short of the simulated 0.29 m visitor radius. Both store openings moved 0.20 m toward the front. The geometry test reproduces the old collision and checks the centreline and 0.10 m lateral offsets through 1.20 m of travel in both directions. These are design values.

## Block-store door software check, 30 December 2026

The same `teaching-doors` desktop and adaptive-touch audit covers the C23F3 block-store pair separately from the chemistry-lab pair. Both store leaves refused access without the staff grant, remained closed at the collision boundary and returned to the locked state after the aisle route. The block-store installation is recorded as `C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader` in the status inventory.

This is software evidence only. The store-door dimensions, reader position, hold timing, escape route, shelf clearance, stock issue and supervised access procedure still need a measured local schedule or site observation.

## Open comparison

Two doors per room, 2.15 m opening, 2.35 m header, 1.32 m reader centre, sliding leaves, 0.8 s travel and 4 s hold are design values. Obtain a measured local schedule, observe access and stock issue, check staff supervision, entrance and escape routes, shelf clearance and both lab approaches on site. Training behavior establishes no physical safety or factory acceptance.

## 31 December 2026 - C23F3 analytical balance software review

The C23F3 chemistry-lab group Analytical balance, teaching was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The balance model, weighing capacity, calibration, bench clearance, utilities and Bangladesh laboratory comparison remain open until a measured laboratory schedule or site observation is recorded.

## 1 January 2027 - C23F3 hot plate stirrer software review

The C23F3 chemistry-lab group Hot plate stirrer was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The model, temperature and speed range, electrical supply, bench clearance, heat shielding and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 2 January 2027 - C23F3 pH meter software review

The C23F3 chemistry-lab group pH meter, teaching was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The model, measurement range, calibration buffers, probe storage, bench clearance and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 3 January 2027 - C23F3 fume hood software review

The C23F3 chemistry-lab group Fume hood was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The model, face velocity, sash travel, exhaust route, service clearance and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 4 January 2027 - C23F3 drying oven software review

The C23F3 chemistry-lab group Drying oven, teaching was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The model, temperature range, ventilation, electrical supply, service clearance and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 5 January 2027 - C23F3 titration glassware software review

The C23F3 chemistry-lab group Glassware set, titration was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The glassware capacities, graduated accuracy, storage, breakage controls and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 6 January 2027 - C23F3 burette software review

The C23F3 chemistry-lab group Burette and stand was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The capacity, graduation, stopcock, stand stability, clamp height, spill control and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 7 January 2027 - C23F3 reagent cabinet software review

The C23F3 chemistry-lab group Reagent store cabinet was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The cabinet construction, lock, shelf loading, segregation, ventilation, spill containment and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 8 January 2027 - C23F3 eye-wash station software review

The C23F3 chemistry-lab group Eye-wash station was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The flow rate, activation, basin, drainage, signage, unobstructed approach and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 9 January 2027 - C23F3 spill tray software review

The C23F3 chemistry-lab group Spill containment tray was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The tray material, capacity, lip height, chemical compatibility, drain or disposal handling, load, placement and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 10 January 2027 - C23F3 chemical apron software review

The C23F3 chemistry-lab group Chemical-resistant apron was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The apron material, chemical resistance, coverage, fastening, size range, cleaning or disposal route, storage placement and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 11 January 2027 - C23F3 safety shower software review

The C23F3 chemistry-lab group Safety shower was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The flow, pull activation, spray coverage, drainage, signage, unobstructed approach, emergency access and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 12 January 2027 - C23F3 chemistry instructor software review

The C23F3 chemistry-lab group Chemistry instructor was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The instructor role, practical supervision duties, staff-card scope, safe operating brief, student handoff, assigned position and Bangladesh staffing comparison remain open until measured evidence is recorded.

## 13 January 2027 - C23F3 chemistry technician software review

The C23F3 chemistry-lab group Chemistry lab technician was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The technician role, preparation and clean-down duties, staff-card scope, equipment handoff, incident response, assigned position and Bangladesh staffing comparison remain open until measured evidence is recorded.

## 14 January 2027 - C23F3 student practical log software review

The C23F3 chemistry-lab group Student practical log, titration was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. The log fields, student and instructor signatures, result traceability, retention, secure storage, privacy controls, titration handoff and Bangladesh laboratory records comparison remain open until measured evidence is recorded.

## 15 January 2027 - C23F3 safety data sheet software review

The C23F3 chemistry-lab group Safety data sheet file was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Document identity, revision control, hazard communication, authorised access, secure storage, issue handoff, retention and Bangladesh laboratory records comparison remain open until measured evidence is recorded.

## 16 January 2027 - C23F3 reagent register software review

The C23F3 chemistry-lab group Reagent register was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Receipt and issue fields, quantity reconciliation, authorised signatures, chemical segregation, secure storage, return or disposal handoff, retention, placement and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 17 January 2027 - C23F3 chemical incident record software review

The C23F3 chemistry-lab group Chemical incident record was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Incident fields, immediate isolation and escalation, eyewash or shower response, witness and supervisor signatures, corrective-action handoff, privacy, retention, placement and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 18 January 2027 - C23F3 fume hood check software review

The C23F3 chemistry-lab group Fume hood check record was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Face-velocity and sash readings, alarm status, inspection frequency, service sign-off, defect isolation, chemical-work traceability, placement and Bangladesh laboratory comparison remain open until measured evidence is recorded.

## 19 January 2027 - C23F3 gate CCTV software review

The C23F3 block-gate group CCTV camera was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Field of view, mounting height, coverage overlap, lighting, retention policy, privacy signage, access control, blind spots, placement and Bangladesh security-installation comparison remain open until measured evidence is recorded.

## 20 January 2027 - C23F3 gate card reader software review

The C23F3 block-gate group Access-card reader was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. Reader height, approach, card technology, permission scope, denial feedback, emergency release, weather protection, wiring, placement and Bangladesh access-control comparison remain open until measured evidence is recorded.

## 21 January 2027 - C23F3 gate turnstile software review

The C23F3 block-gate group Turnstile with pass reader was selected through its exact Object Library page. The all-object visitor-page audit confirmed its title, viewer shell and non-empty 3D render at desktop, portrait and landscape sizes.

This is software evidence only. One-person passage, anti-tailgating behavior, accessible bypass, emergency release, swing clearance, queue capacity, pass validation, guard sightline, placement and Bangladesh security-gate comparison remain open until measured evidence is recorded.
