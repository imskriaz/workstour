# Campus layout and building access findings

## C21 crossing, 25 December 2026

Chrome 159 on Windows. A diagnostic run of the [building audit](../../tools/campus-buildings-audit.mjs) at the D02 dye yard intercepted the side of a delivery vehicle (z = -47.52 m) with the nearest truck 13.06 m away. After it passed, the same view picked ground at z = -41.20 m. The 18.4 m approach is a simulation distance. The separate landing-page checks do not exercise this walk.

The High desktop click and adaptive touch tap both left the visitor stationary while the truck covered the target. One selection at the same pixel after it cleared ended at z = -41.40 m, 0.20 m from the requested point. Compared approach, hold, pan, distant and return frames on both routes. The entrance and crossing stayed in place in the sampled frames. The first touch run timed out on a later campus transfer. No input handling changed. Factory dimensions, traffic schedules and continuous shadow stability remain unverified.

## Original findings

17 December 2026 · Owner request 235 · Historical design review

The [20 December Offices review](offices-campus.md) supersedes the C13, C22 and C23 layouts below. Those programmes now share C23. The [archived census](https://github.com/imskriaz/workstour/blob/4e79b20/docs/evidence/building-setup-census.md) records the later addresses.

## C23 Visitor centre

- A shared ground floor combined security, reception, amenities and dispatch. Verify outdoor checkpoint, indoor counter and return to the car. [Visitor route](real-world/campus-visitor-centre-route.md)
- The eight parked vehicles share the building. The actual passenger car still boards at the gate. The indoor pool is a display, with no vehicle transfer or key issue. The five generic factory service plots have been removed from this visitor site.
- Both yard patrols now run beside the transport pool within the site bounds. The installed paths are design positions. [Patrol tests](../../tests/yard-crew.test.js)
- The ghat is outside the campus walk limits. New visitors start at the gate approach. The installed model shows a riverfront arrival context; the route from a boat or the ghat through reception remains unimplemented as a walk. [Riverfront drawing](../../src/riverside.js) · [Playable site bounds](../../shared/traversal.js) · [Visitor centre evidence](river-visitor-centre.md)

## Shared layout gaps

| Finding | Installed evidence and affected sites |
| --- | --- |
| Empty service yards | At the time, every public campus except C13 and C23 received the same five fenced plots, 105 plots across 21 campuses. Each is a 12 × 8 m concrete pad with a full perimeter fence and an explanatory sign. The public renderer adds no operating equipment or opening in the individual plot fences. This also installs factory-style effluent and loading plots at the testing laboratory, open loom cluster and teaching block, where the service programme differs. These plots do not establish the presence or readiness of electrical, water, firefighting, health or loading facilities. [Campus layout](../../core/campus-layout.js) · [Yard renderer](../../src/site-facilities.js) |
| Last building assigned as utility service | The planner is positional and points the service reference to the last building on the site. None of the 21 associated buildings includes a floor section of kind `utilities`. Three are effluent plant and lab buildings, while the rest include workshops, stores, sample rooms, merchandising and welfare. In the public renderer this reference enables the generic yard pads. It does not move or equip the last building as a utility plant. [Campus layout](../../core/campus-layout.js) · [Service reference](../../shared/site.js) |
| Yard crew placement | Fixed compact-park coordinates formerly put patrols beyond nine campus fences. The planner now reserves clear space per site, with tests for the swept path, doors, service plots, traffic and conversation holds. Actual assignments and observed routes remain unverified. [Planner](../../shared/yard-crew.js) |
| One site-wide layout pattern | Section addresses fill a common row-and-road grid. The final building, standard south-apron plots and south gate are chosen by the same layout rule across uses. This establishes a model arrangement in register order. It leaves campus-specific receiving, wet-service placement, freight staging, worker entry and setbacks for named layout comparisons. The campus and building dimensions are design values. [Campus layout generator](../../core/campus-layout.js) · [Grouping criteria](#grouping-criteria) |
| Secondary escape routing | The shared traversal graph models one floor-door connection per floor, a front landing and, for multi-storey blocks, one stair flight stack and the lift bank. It has no second protected stair or independent escape route from a floor. Occasional inter-building bridges connect first upper storeys and do not verify two independent protected exits. This falls short of the two-exit and two-protected-stair campus design in STATUS.md#campus-scope. Actual clear widths, travel distances, occupant loads, fire separation and exits remain to be checked against site-specific references. [Campus fire provision](../STATUS.md#campus-scope#3-what-every-campus-has) · [Installed traversal](../../shared/traversal.js) |

## Public campus sweep

Before consolidation, a Node sweep covered 352 buildings and 512 floors on 23 campuses. All granted gate-to-floor routes and both cart directions existed. Default cart samples fit road and campus bounds. Shells did not overlap, halls cleared rendered road bands, and regional centre lines sampled at 1 m entered sites only at their own gate links. Doors, obstructions, traffic, elevations, sightlines and factory fidelity require separate checks. [World and shell data](../../core/world.js) · [Rendered road bands](../../src/campus-world.js) · [Walking routes](../../shared/traversal.js) · [Cart geometry](../../shared/shuttle.js) · [Regional roads](../../shared/region-road.js)

Every row below shares the template-placement and egress gaps above. The notes identify local layout findings or the specific comparison still open.

| Campus | Buildings | Floors | Site-specific gap or layout comparison |
| --- | ---: | ---: | --- |
| C23 Visitor centre | 1 | 1 | Gate-to-reception handoff, detached boarding and ghat-to-gate walk gap. |
| C01 Cotton spinning | 13 | 15 | Check receiving and dispatch godowns and the linked spinning shed configuration. D13 is maintenance, yet enables all five generic yards. |
| C02 Jute mill | 25 | 25 | Every section has a separate shed in the model. Compare the connected ground-level jute flow, grading and godown transfer, and utility positions as a mill. |
| C03 Man-made fibre | 15 | 16 | Check site-level melt- and wet-spinning separation, chemical zoning and utility interfaces. D15 is the spin pack and maintenance workshop. |
| C04 Accessories estate | 32 | 58 | Verify independent unit entrances, shared utilities and movement between the named trades. The service reference points to an estate workshop. |
| C05 Woven fabric | 23 | 25 | Compare the loom shed, sizing and wet finishing connection, and incoming yarn and outgoing cloth staging. Effluent and lab share D23. |
| C06 Denim | 20 | 22 | Compare the rope and slasher routes, indigo-to-weaving handling, and loading placement. Effluent and lab share D20. |
| C07 Home textile and terry | 22 | 27 | Check the yarn dyeing, terry weaving and towel finishing arrangement and dispatch distances. Effluent and lab share D22. |
| C08 Knit composite | 24 | 46 | Verify vertical freight transfer among C8F20, C8F21 and C8F22 and garment floor grouping. The service reference points to merchandising. |
| C09 Woven garments and washing | 16 | 38 | Verify wet annex isolation and garments-to-wash and wash-to-finishing movement. The service reference points to finished goods and dispatch. |
| C10 Sweater | 12 | 22 |  Check the knitting-to-linking-to-wash route and floor placement. |
| C11 Intimates and socks | 10 | 25 |  The plan calls for two main production buildings, while the installed model has ten buildings overall. Confirm the two independent production layouts and identify separate support buildings from a reference. |
| C12 Testing laboratory | 12 | 33 |  Physical checkpoint and reception are duplicated at C12F1 and C12F2. Check the sample path and whether separate testing buildings match the intended laboratory configuration. |
| C13 Buying office | 1 | 1 | One ground-floor office is installed; outdoor patrols now remain inside the fence. Check the street arrival, security checkpoint, indoor reception and external visitor approach with a named office reference. |
| C14 Container depot | 17 | 19 | Physical checkpoint and reception are duplicated at C14F1 and C14F2. The campus plan calls for one shed and a container yard, while the installed model has 17 separate buildings and a blank generic loading plot. Compare yard lanes, staging, loading and the structure count. |
| C15 Nonwovens and technical textiles | 19 | 20 | Verify heavy production, coating and utilities siting and forklift material routes. A maintenance building enables the generic plots. |
| C16 Wool | 18 | 20 | Verify dirty-to-clean segregation, scouring drainage and shared mill services against the named overseas references. The generic pads are independent of the process buildings. |
| C17 Silk | 17 | 18 | Compare mulberry field, rearing house, reeling and weaving locations as an agricultural-to-factory sequence. In-process quality is the assigned service building. |
| C18 Fibre recycling | 8 | 9 |  Verify waste receiving, sorting, dust control and forklift movement around the tearing line and finished fibre stores. |
| C19 Commission dye house | 12 | 14 | Verify customer-lot receiving, the wet bays and shared effluent routing. The maintenance building enables the generic yards. |
| C20 Embroidery and printing | 10 | 19 |  Check the separation between printing chemicals, curing and sewing work, and movement to finishing and packing. |
| C21 Loom cluster | 12 | 12 | The register explicitly specifies an open lane of small sheds and homes without a boundary or gate. The installed site has a gate, booth, perimeter fence and the standard five fenced yards.  |
| C22 Teaching block | 10 | 24 |  Physical checkpoint and reception are duplicated at C22F1 and C22F2. The plan envisages one teaching building at the entry; the installed site is separate and has ten buildings. |

The site notes use the campus plans and registers as the comparison baseline. They do not establish a measured Bangladesh or overseas factory match. [Campus specification](../STATUS.md#campus-scope) · [Loom cluster open-site requirement](../campus-register/21-loom-cluster.json) · [Factory evidence procedure](real-world-checks.md)

## C0 compact regression site

The separate compact site has 12 buildings and 64 floors. The same geometric sweep found zero shell overlaps, hall-to-road overlaps or absent gate routes; all 12 buildings had both local cart directions and both yard patrols fit within the fence. Nine model bridges link the first upper storeys. The 64 floor templates remain grouped into six to nine floors in some buildings, including the eight-storey wet-processing block and nine-storey finishing block. These are regression configurations. Actual work placement, redundant egress and the site layout still need factory comparisons. For logistics, F64 is a fourth-storey department address; the loading docks and vehicle bay are separately drawn at grade. Their through-route remains to be verified. [Compact world definitions](../../core/park.js) · [Dock geometry](../../src/campus-world.js) · [Campus building types](../STATUS.md#campus-scope#2-buildings-do-not-stack)

## Grouping criteria

The [12 December study](https://github.com/imskriaz/workstour/blob/4e79b20/docs/evidence/campus-sizes-plan.md) proposed these rules. They are design criteria pending individual comparisons. Use [campus sources](../STATUS.md#campus-scope#8-sources) and the [C8 trial](c8-upper-cutting.md) before regrouping. Verify installed counts, handling space and exits. Preserve floor IDs or migrate saved grants and payments.

| # | Sections | Where they stand | Reference |
| --- | --- | --- | --- |
| R1 | `gate` (security gate, gate reception) | At the campus gate, where the reception and security gate are already built. Not a floor | Owner's rule; every campus gate |
| R2 | `safety` "floor security post, one on every floor" | The guard post at the door of every floor. Not a floor | Owner's rule; every floor |
| R3 | Single-storey production, preparation and finishing of one process | One shed. Consecutive sections of one process family share one open hall, laid end to end in process order, each section's machines at the register count | Spinning runs bale to cone as one flow (Maksons Spinning Mills, attachment reports); one mill reports about 10,900 m² for about 27,000 spindles [CAMPUSES 2]; weaving is a single-storey shed [CAMPUSES 40] |
| R4 | Stacked work: garment making, office, planning, laboratory, quality, sample, design, teaching | A multi-storey block. One floor holds consecutive sections until its floor plate is used, then the next floor starts | Shin Shin Apparels: cutting and finishing on the first floor, sewing on the second; Dalas Fashion: cutting about 12,500 sq ft and finishing about 17,500 sq ft; Esquire Knit Composite: 45 sewing lines on about 95,000 sq ft. Export-zone standard buildings are six storeys [CAMPUSES 36] |
| R5 | `receiving`, incoming `inspection` and `store` next to them | One godown: the receiving bay is the godown's door. Finished-goods store and `despatch` share the despatch godown | Design value from the receiving and despatch flow; to be checked against an attachment report's store chapter |
| R6 | `utilities` | One utility building with a zone per plant room (generator, boiler, compressor, humidification) | CAMPUSES §3: one utility block apart from production |
| R7 | `effluent` | Its own plant at the lowest corner, as now | Environment rules 2023, rule 33 [CAMPUSES 36] |
| R8 | `welfare` (canteen, medical room, prayer, child care) | The ground floor of the office block, or the amenities building where the campus has one | Labour Act s.92 to s.94 [CAMPUSES 36] |
| R9 | `maintenance`, `workshop` | One workshop building beside the utility block | Design value |

Proposed site order runs from roadside gate, reception and offices through receiving godown, production and dispatch. Place utilities, workshop and treatment behind, checking the lowest corner. Size from machine footprints and aisles, allowing a dedicated floor or hall for longer lines. Compare heights with CAMPUSES §2 and garment storeys with the June 2026 Accord disclosure. Record named Bangladesh satellite or published site-plan comparisons before accepting any arrangement.
