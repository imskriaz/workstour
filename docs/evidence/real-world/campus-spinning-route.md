# Spinning campus route
| Subject | Check | Configuration | Country | Reference | Expected | Observed | Date | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| campus-route | route | Gate to C1F5 ring-spinning hall | Bangladesh | Maksons Spinning Mills presentation, fibre and yarn review S1 | Visitor route follows the registered production sequence and reaches the first production hall | `line-hall` and `line-hall-touch` passed in Chrome 159 on Windows. Both entered C1F5 by card, walked the open hall, selected a ring frame and plaque, opened the crew conversation and returned to the door | 2026-12-22 | open |
| C1F1 | receiving | Bale receiving and weighing | Bangladesh | Maksons Spinning Mills presentation, fibre and yarn review S1 | Receiving records, weighing and security precede godown transfer | `spinning-flow` and `spinning-flow-touch` signed in, opened C1F1, passed floor security and entered the selected floor. Register reports 1 machine, 2 equipment, 4 roles and 3 records | 2026-12-22 | open |
| C1F3 | storage | Raw cotton and staple bale godown | Bangladesh | Maksons Spinning Mills presentation, fibre and yarn review S1 | Bale storage has traceable stacks, clear handling aisles and controlled transfer | Both flow audits opened C1F3 and passed floor security. Register reports 0 machines, 3 equipment, 4 roles and 2 records. Truck path, pallet arrangement and stack spacing remain unmeasured | 2026-12-22 | open |
| C1F5 | process | Laydown to twisting production sequence | Bangladesh | Maksons Spinning Mills presentation, fibre and yarn review S1 | Plucker, pre-cleaner, mixer, condenser, card, drawing, simplex, ring spinning and autoconer stages are ordered and accessible | The register contains the named stages. The ring hall exposes 25 ring-frame items in a 76 m by 117.1 m park hall. These are software configuration values, not a measured plant match | 2026-12-22 | open |
| C1F5 | staffing | Production, quality, store and maintenance roles | Bangladesh | Spinning-mill organogram and layout source S2 in the fibre and yarn review | Staff posts and counts match an observed shift plan | Register roles are present and floor security is exercised. Installed headcount and post locations remain design values until a shift sheet or measured plant layout is obtained | 2026-12-22 | open |
| C1F5 | placement | Ring frames and service aisles | Bangladesh | Maksons Spinning Mills presentation, fibre and yarn review S1 | Ring-frame model, pitch, service aisle, doffing path, fire egress and humidification match the reference plant | Twenty-five ring-frame items are installed in the park hall. Model, pitch, egress and humidification placement are not established by the source | 2026-12-22 | open |

The [flow audit](../../../tools/spinning-flow-audit.mjs) samples the first register on each floor. Counts above describe catalogue entries, not installed units. See the [register](../../campus-register/01-spinning.json), [sources S1 and S2](../campus-research/register-review-fibre-and-yarn.md) and [ring hall audit](../../../tools/line-hall-audit.mjs). The register check passed the 01-spinning register with 100 sections, 828 listed machines, 621 people and 345 records. The browser reports establish software access and selection only. They do not establish installed dimensions, truck turning radius, bale-stack layout, duct flow, staffing, machine models or fire arrangements.

The Bangladesh-oriented Maksons source supports the expected cotton preparation sequence through plucker, pre-cleaner, mixer, condenser, card, drawing, simplex, ring spinning and autoconer. The organogram names production, quality, store and maintenance roles. Neither source provides a measured installed floor plan, ring-frame spacing, aisle widths, machine model, shift headcount or building dimensions.

Next check is a measured Bangladesh ring-spinning layout or plant asset sheet, followed by a measured receiving and blow-room route comparison. Every other spinning floor remains open until its software route and real-world comparison are recorded.
## 31 December 2026 - C1F1 bale receiving weighing platform software review

The exact Status object group `C1F1-bale-receiving-machine-bale-weighing-platform` is recorded for the two registered Bale weighing platforms. Status and Library use the C1F1 floor scene sourced from the shared hall layout, retain the receiving section and bale-ticket purpose, and resolve both registered placements from the same floor data used by the walkable route.

This is software evidence only. Platform deck and indicator dimensions, capacity, calibration, ticket handoff, operator reach, bale traffic clearance, receiving supervision and Bangladesh mill placement remain open until a measured bale-receiving schedule or site observation is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving clamp truck software review

The exact Status object group `C1F1-bale-receiving-equipment-clamp-truck` is recorded for the two registered Clamp trucks. Status and Library preserve the C1F1 receiving section, register basis and bale-handling purpose. No unmeasured truck mesh is presented as a verified installation because this standard floor has no registered truck geometry.

This is software evidence only. Truck model, clamp capacity, mast and attachment dimensions, turning clearance, bale handling, operator sightline, charging or refuelling, traffic segregation, receiving supervision and Bangladesh mill placement remain open until a measured bale-receiving schedule or site observation is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving godown supervisor software review

The exact Status object group `C1F1-bale-receiving-role-godown-supervisor` is recorded for the one registered Godown supervisor role. Status and Library preserve the receiving section, assign bale lots to the godown and describe the supervisor's bale-ticket sign-off responsibility.

This is software evidence only. The assigned person, shift headcount, receiving-to-godown handoff, sign-off, communications, sightline, access, relief coverage and Bangladesh mill staffing remain open until a measured receiving schedule or observed shift is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving bale checker software review

The exact Status object group `C1F1-bale-receiving-role-bale-checker` is recorded for the two registered Bale checker roles. Status and Library preserve the receiving section, inspect bale marks, weight and the supplier fibre label, and link the role to the C1F1 receiving floor and process references.

This is software evidence only. The assigned checkers, shift headcount, inspection sequence, weight-record handoff, exception handling, sightline, access, relief coverage and Bangladesh mill staffing remain open until a measured receiving schedule or observed shift is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving weighing helper software review

The exact Status object group `C1F1-bale-receiving-role-weighing-helper` is recorded for the two registered Weighing helper roles. Status and Library preserve the receiving section, place bales on the platform, stack them after weighing and link the role to the C1F1 receiving floor and process references.

This is software evidence only. The assigned helpers, shift headcount, safe placement and removal sequence, platform exclusion zone, stacking handoff, manual-handling controls, aisle clearance and Bangladesh mill staffing remain open until a measured receiving schedule or observed shift is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving bale tag and ticket book software review

The exact Status object group `C1F1-bale-receiving-equipment-bale-tag-and-ticket-book` is recorded for the forty registered Bale tag and ticket books. Status and Library preserve the C1F1 receiving section, register basis and bale-ticket workflow. The viewer reports measured 3D pending because no individual book installation is registered, avoiding an invented model.

This is software evidence only. Page and cover dimensions, bale identifier and weight fields, issue sequence, duplicate control, retention, receiving-clerk handoff, storage location, supervision and Bangladesh mill placement remain open until a measured bale-receiving schedule or site observation is recorded. No factory acceptance is claimed.

## 31 December 2026 - C1F1 bale receiving cleaner software review

Status and Library resolve `C1F1-bale-receiving-role-cleaner` to the Cleaner role in Bale receiving and weighing. The register lists one post that sweeps the scale pit and receiving apron. Atlas exposes the role in the section register, and the Library entry links to C1F1 and the register-order process to C1F2 Incoming fibre inspection and quarantine. [Spinning register](../../campus-register/01-spinning.json) · [Cleaner in Library](/library/object/C1F1-bale-receiving-role-cleaner) · [Register section order](/library/process/P0492)

A selectable cleaner and cleaning activity remain unverified in the scene. An observed Bangladesh mill shift or housekeeping plan is needed to establish staffing and relief, access to the scale pit, apron cleaning timing, tools, waste handling and separation from bale and truck traffic.

## 31 December 2026 - C1F1 bale receiving bale ticket software review

Status and Library resolve `C1F1-bale-receiving-record-bale-ticket-bale-number-origin-weight` as its own record. Its register title lists bale number, origin and weight. The receiving register links the ticket to weighed bales sent to the godown or quarantine bay and assigns sign-off to the Godown supervisor. The Library entry links to C1F1 and the register-order process to C1F2. [Spinning register](../../campus-register/01-spinning.json) · [Bale ticket in Library](/library/object/C1F1-bale-receiving-record-bale-ticket-bale-number-origin-weight) · [Register section order](/library/process/P0492)

Ticket issuance, sign-off and a readable in-scene ticket remain unverified. An anonymized Bangladesh mill ticket and an observed shift are needed to verify how staff enter weight, approve the ticket, and reconcile it at the godown or quarantine handoff.

## 31 December 2026 - C1F1 bale receiving weighment slip software review

Status and Library resolve `C1F1-bale-receiving-record-weighment-slip` to the distinct Weighment slip record in Bale receiving and weighing. The Library entry links to C1F1 and the register-order process to C1F2 Incoming fibre inspection and quarantine. [Spinning register](../../campus-register/01-spinning.json) · [Weighment slip in Library](/library/object/C1F1-bale-receiving-record-weighment-slip) · [Register section order](/library/process/P0492)

An in-scene slip, its creation and reconciliation remain unverified. An anonymized Bangladesh mill example and an observed shift are needed to verify weight fields, scale identification, issue timing, staff checks, reconciliation with bale tickets and retention.

## 31 December 2026 - C1F1 bale receiving truck challan software review

Status and Library resolve `C1F1-bale-receiving-record-truck-challan-received` to the distinct Truck challan received record in Bale receiving and weighing. The register lists cotton and staple bales arriving by truck. The Library entry links to C1F1 and the register-order process to C1F2 Incoming fibre inspection and quarantine. [Spinning register](../../campus-register/01-spinning.json) · [Truck challan in Library](/library/object/C1F1-bale-receiving-record-truck-challan-received) · [Register section order](/library/process/P0492)

An in-scene challan and its receipt workflow remain unverified. An anonymized Bangladesh mill challan and an observed delivery are needed to verify who receives it, the supplier, vehicle and consignment fields, discrepancy handling and record retention.

## C1F1 floor-security fixtures and reader targets, 31 December 2026

The C1F1 floor-security inventory resolves all twelve registered groups to the shared receiving-door scene. The reader exercises refused and granted card taps, the guard target stays at the door post, and the remaining fixtures resolve to their exact C1F1E901 through C1F1E912 pieces. This is software evidence only. Measured installation, staffing and factory acceptance remain open until a named Bangladesh reference and measured record are attached.
