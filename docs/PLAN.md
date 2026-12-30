# Plan

Use [the board](https://workstour.com/status) for progress, [dated checks](STATUS.md#checked-today) for results and [task order](#10-project-task-order) for priorities.

## 1. What "done" means

Use the [acceptance rule](../AGENTS.md#acceptance-rule) and [evidence procedure](evidence/real-world-checks.md). Review each proposed structure against working factories before building it. Change the brief wherever the evidence warrants it.

## 1A. Entire app completion goal

Continue through every open gate for every public capability and registered subject. A release requires all six checks.

1. **The visitor journey works.** Arrival, reception, identity and bag screening, security, pass and briefing, transport, campus entry, floor travel, machine interaction, conversations, records, exit and return work by primary mouse click, single-finger tap and keyboard in a real browser.
2. **The factory matches.** Every campus, building, floor, section, machine, handling item, person, vehicle, record, process and placement has a named Bangladesh reference first, or the best-practice country reference where no Bangladesh source exists. Presence, count, dimensions, form, spacing, movement, behaviour, staffing and work sequence are compared in `docs/evidence/`.
3. **The lesson is complete.** Each production subject lets a visitor watch material move, operate the subject from its own controls, isolate it safely and open it to identify its inside, then trace inputs, outputs and the next destination.
4. **The app is complete.** Accounts, passes, payments, progress, feedback, administration, feature switches, map and transport, chat and shared visits work with their documented permissions, failure states and recovery paths.
5. **The interface is usable.** Responsive desktop and phone layouts, focus and keyboard behavior, touch discovery, readable targets, captions, reduced-motion behavior and screen-reader names pass their audits. Changed scenes pass high-quality and adaptive visual checks without flicker.
6. **The release is honest and synchronized.** Unit, register, browser, accessibility, traffic, production-build and release-host checks pass. Design values remain labeled as design values. `docs/STATUS.md`, `docs/HANDOVER.md`, `docs/PLAN.md` and `docs/OWNER-REQUESTS.md` agree, and both rendered tabs match the latest result and revision on `/api/status` locally after each update and publicly after every push.

Report by campus and capability. Missing, stale, unverified or blocked work stays open. Record the blocker, owner, reason, evidence and next check, continue independent work and retry. Only the last passing gate completes the app.

## 2. What the audit changed

Keep F01–F64 as regression templates. Size each public installation from its actual line. Check performance, close-up accuracy and operating behaviour on the full layout.

### Gaps in the current build

Match each object, including Commons, by floor, section, category, name and quantity. Distinguish Atlas entries, practice records and installed controls. Check the ten outstanding security groups at every standard door (request 280).

Verify physical details that can be missed on the visitor route. The cart needs a straight lift approach. Trucks need steering, dock stops, tail-lift and handover. Each machine needs a procedure card for pre-start checks, start, run, changeover, stop, cleaning, lock-out and faults. Keep inspection, test and audit records with the lot.

Use the [audit catalog](STATUS.md#browser-audit-catalog) for software checks. The tasks below hold the remaining acceptance requirements.

## 3. Phases

Pass each gate before advancing. Keep task IDs stable. The four states are built, partly, in-progress and queued.

### Phase 0 — Green baseline <!-- milestone: phase-0 built -->

Make what exists pass before adding anything.

- **Cart and traffic simulation.** Sweep approaches, deliveries, clearances and truck conflicts across timings. <!-- task: cart-and-traffic built -->
- **Walk and cart console.** Check walk recovery and console input while the cart moves. <!-- task: walk-and-cart-audit built -->
- **Unstuck.** Offer the nearest landing after three stalled seconds or an impossible route, and always in Atlas. <!-- task: unstuck built -->
- **Sector sweep.** Load, render and unload all 64 compact floors and their stations. <!-- task: sector-sweep built -->
- **Published audit evidence.** Link public results to durable evidence. Keep local walkthrough reports out of public links. <!-- task: publish-audit-evidence partly -->
- **CI.** Run checks, traffic sweeps and circulation on pushes to main. Run all browser audits locally. <!-- task: continuous-integration built -->

**Gate:** `npm test`, `npm run build`, `audit:browser`, `audit:circulation` and `audit:touch` all exit 0. The circulation report shows 64 deliveries for `visitor`, 10 deliveries and 54 denials for `weaver`, every upper-floor pickup, 13 curbs, a return to the gate and a four-step lift cycle.

### Phase 1 — A world that can hold more than one campus <!-- milestone: phase-1 in-progress -->

Replace one component at a time under regression checks. Preserve the compact park while adapting the core for full-scale campuses.

- **Floor identity.** Keep campus, building, storey and template distinct. Expose place codes such as C1F1E1. Use internal IDs for grants and logs. <!-- task: floor-identity built -->
- **Floor instances.** Use templates for common content. Resolve links, product traces and counts per installation. <!-- task: floor-template-instances partly -->
- **Site layout.** Build routes, collision and scenes per site. Reject inaccessible entrances. Verify planting, yards and shells against site evidence. <!-- task: site-layout partly -->
- **Settings.** Validate defaults, ranges and environment overrides. Send picture settings without rebuilding. <!-- task: settings-layer built -->
- **Framework.** Move browser input, camera, interaction, streaming and telemetry into kernel services that support campus changes. <!-- task: kernel-and-browser-services partly -->
- **API and health.** Verify the [route catalog](../README.md#api) and health response. Track feedback and uploads in Phase 2. <!-- task: api-and-health built -->
- **Storeys and machines follow the work.** Group sections that share a roof. Give wet, heavy or vibrating work its own ground-floor hall. Check stacked garment, office and laboratory floors, counts and saved access. [Sizing](evidence/campus-layout-findings.md#grouping-criteria) <!-- task: storeys-follow-work partly -->
- **Buildings sized from their lines.** Replace teaching substitutes with full working lines and crew cycles. Derive footprints and heights from registered machines, work order and service aisles. Walk multiple halls, including Jute flyer spinning and weaving. Check the Jute and Spinning trunk-road crossings. [Dimensions](evidence/building-dimensions.md) <!-- task: building-dimensions partly -->
- **Local coordinates.** Convert to world coordinates only for regional roads and Atlas. <!-- task: local-coordinates built -->
- **Grants.** Resolve campus-slug/Dnn/storey and numeric IDs identically for grants and both detail routes. Keep free-floor settings numeric. <!-- task: campus-qualified-grants built -->
- **PostgreSQL.** Verify deployment, scheduled backups and account recovery. [Storage](evidence/database-and-visitor-log.md) <!-- task: postgresql-store partly -->
- **Visitors' log and profile.** Show visitors their own activity and administrators aggregate and individual engagement. <!-- task: visitor-log built -->
- **Streaming by campus.** Load one campus at a time and stream the road in chunks. <!-- task: campus-streaming queued -->
- **Spatial index.** Narrow collision and selection checks to nearby boxes and objects as scene density increases. <!-- task: spatial-index queued -->
- **Campus process links.** Trace goods within and across campuses. Check freight and passenger journeys separately from spinning despatch to woven yarn receiving. [Transfer](evidence/campus-material-transfer.md) <!-- task: campus-process-links partly -->
- **Switchable and adaptive features.** Compare signs, shadows and timing at one doorway on Medium (1.6 pixel ratio ceiling, 1024 px shadows), High and adaptive Low. Test every disabled feature, hidden crew controls and weak devices. <!-- task: adaptive-features partly -->
- **Frame budget.** Target 60 FPS on an ordinary PC. Instance rows and switch from full detail to simple models to state-only updates by distance. <!-- task: frame-budget partly -->

**Gate:** all Phase 0 checks still pass unchanged, with the park loaded as "campus 0" through the new model. A second, empty test campus 1,100 m away can be entered and left without a hitch or a jitter at close range. The four measured views hold 16.7 ms on the reference PC.

### Phase 2 — Game-quality interface and visitor essentials <!-- milestone: phase-2 in-progress -->

Visitors should know what they can touch, what it does and how to return. Machine controls stay on the machine.

**Interface standard**

- **See what is interactive.** A soft outline on the object under the cursor or nearest the centre of a touch screen, and the cursor changes over it. <!-- task: selection-highlight partly -->
- **Know the action before taking it.** A short prompt names it in plain words — "Open door", "Start machine", "Talk to supervisor", "Locked: not on your pass". <!-- task: action-prompt partly -->
- **Feel the response.** Every press gives a sound and a visible change on the object. A phone gives a tick. <!-- task: physical-feedback partly -->
- **A proper menu.** Pause opens one clean screen: resume, map, settings, feedback, sign out. <!-- task: pause-menu queued -->
- **Settings.** Remember quality, sensitivity, field of view, volume, language and reduced motion across visits. <!-- task: visitor-settings queued -->
- **An objective, when you want one.** Show the next stop and distance only while tracing a product. <!-- task: product-trace-navigation queued -->
- **Smooth everywhere.** Ease transitions without blank frames. Show when a reader is preparing a floor. <!-- task: smooth-transitions queued -->
- **One live 3D park map.** Share the live aerial camera and layout across Home, minimap and Atlas. Restrict interiors to admitted visitors. <!-- task: live-aerial-map built -->
- **Compact map search and side panel.** Align both panel edges with search on Home and Atlas. Keep keyboard suggestions, car calls and the map usable down to 320 px. <!-- task: compact-map-search built -->
- **Layout-first park search.** Search the park from campus to equipment. Keep layout, zoom and 3D controls compact. <!-- task: park-wide-search built -->
- **Search by kind and a compact place panel.** Filter results by kind. Show short names with their code and campus. <!-- task: map-search-kinds built -->
- **Compact front page and coded map markers.** Show counts, minimum price and stage-coloured campus pins. Avoid overlapping labels. <!-- task: front-page-redesign built -->
- **Purposeful motion on Home and the map.** Animate reading and material order, with an immediate reduced-motion view. <!-- task: home-motion built -->
- **A professional way in.** Keep sign-in, account creation, profile and passes in the app. The company site links to it. <!-- task: landing-redesign built -->
- **One visual language.** Check shared icons, spacing, 14 px minimum text, Latin and Bangla fonts and phone tap targets across all interfaces. <!-- task: responsive-interface in-progress -->
- **Controller support.** Add controller movement and interaction alongside mouse, touch and keyboard. <!-- task: controller-support queued -->
- **First visit.** The guide covers walking, reception, the pass and kit, and the atlas. The briefing and issue procedure still need a named factory comparison. [Evidence](evidence/first-visit.md) <!-- task: first-visit partly -->

**Essentials**

- **Gate reception and floor security.** Check reception, briefing, card and kit issue, searches and return. Verify guards, boom checks, pedestrian crossing logs, floor decisions and clear exits at every site. [Security](evidence/gate-and-floor-security.md) <!-- task: reception-and-security partly -->
- **C23F1 hand-held detector.** Compare the named Super Scanner V envelope, control parts, sweep procedure and guard-post placement against Bangladesh evidence before accepting the shared detector fixture. [Detector evidence](evidence/real-world/c23f1-detector.md) <!-- task: c23f1-detector in-progress -->
- **Spatial interface sound.** Mix nearby machines over hall ambience by family and count. Synchronize controls, alarms, stack lights, footsteps, vehicles, lifts, conveyors, voices and outdoor sounds. Match room size, surfaces and wall attenuation. Caption speech by default. <!-- task: interface-sound queued -->
- **Double-click or double-tap to run.** Select nearby ground twice to run. Dragging cancels. A physical target acts once. <!-- task: ground-run built -->
- **Your own figure, an ID card and a colour code.** Save body, headwear and clothing with the account. Show name, role, pass floors and distinct pass, department, security and manager colours. <!-- task: figure-and-id-card partly -->
- **Tell anyone whose job it is.** Accept equipment requests, improvements, bugs and other feedback at security, reception, managers and facility heads. Record location and recipient. <!-- task: feedback-at-posts queued -->
- **Tell the floor manager.** At every floor office, accept speech, text, photos and video. Ask a follow-up via AI or form. Confirm the record with campus, floor and selected machine. Keep control and entry permissions unchanged. <!-- task: manager-feedback queued -->
- **Two quicker ways in to the same record.** Use the same record from a floating icon with object context and an optional exit form. Keep exit one tap away. <!-- task: quick-feedback queued -->
- **Storage for it.** Limit upload type and size. Store records and show location and attachments to administrators. <!-- task: feedback-storage queued -->

**Gate:** each item exercised by off-centre mouse click, direct touch, keyboard and controller. A first-time user, unprompted, reaches F01, opens its door and starts a machine. A requirement given to a floor manager, with a photo, appears on the admin page with the right floor. Uploads over the limit are refused with a clear message.

### Visiting together — multi-player <!-- milestone: multiplayer in-progress -->

Check presence, communication, shared rides and then joint operation. [Social evidence](evidence/visiting-together.md)

| Part | What a visitor gets | What it needs | With |
| --- | --- | --- | --- |
| 1. Presence | Smooth labelled figures on the same campus and floor | Relay nearby positions at configurable frequency and range (4 Hz, 60 m) | Phase 2 <!-- task: visitor-presence partly --> |
| 2. Talking | Select a visitor to chat, wave or invite them to follow | Relay, mute, report, word filter and admin log | Phase 2 <!-- task: visitor-chat partly --> |
| 2a. One car for two | Offer a seat, share the road and arrival, then exit beside the car | Report driver, car and trip together. Keep the guest seated | Phase 2 <!-- task: shared-car partly --> |
| 3. One factory for everyone | Share machines, doors, lifts and carts. Teachers can gather, mute and release a class | Server resolves competing actions and holds each floor state. Assign a class leader | Phase 3 <!-- task: shared-factory-and-classes queued --> |

A visible visitor intercepts selection while others can still walk past. Chat never opens a door or runs equipment. Preserve all permission checks, including follow and travel. Measure capacity before making a public claim.

Complete proximity voice with push-to-talk and relay, persistent friends and an admin view for messages and reports. Verify privacy, blocking, group membership, reconnection, moderation, accessible tabs and the disabled service.

**Gate:** two browsers signed in as different visitors see each other walk, on a floor and in the yard, by mouse, touch and keyboard. Private chat reaches only the recipient. In part 3, a machine started in one browser is running in the other within a second.

**Object library acceptance across all campuses**

Accept the registered objects before calling a floor complete. Three shared post styles passed browser checks. Reconcile the remaining gaps and cover every registered object kind and installation across all campuses. For each object record its real reference, dimensions, placement, interaction, state changes, staffing or handling context and browser evidence. A floor remains open while any registered object lacks a measured comparison or an object-level check.

The status board shows one selected building’s floors at a time. Keep installation notes and the next check in compact tabs for each subject (338–339, 343, 346).

**Pixel-perfect asset gate**

The visitor runtime stays in Three.js. Replace low-detail procedural placeholders through a measured asset pipeline. Each asset needs a source reference, dimensions in metres, material and lighting notes, a calibrated glTF or equivalent model, and screenshot comparisons at 1152 × 720, 390 × 844 and 844 × 390. The status dialog is the visible progress record. Use Notes to locate the next open group, then compare its model, actions and actual location. Keep only the selected building expanded. Group repeated entries by category and exact name for review. Count each floor once, track Commons separately and confirm each installed variant before reusing a model. A model-render pass does not establish installation, count, placement or factory acceptance.

### Phase 3 — One campus to the full standard, and one road <!-- milestone: phase-3 in-progress -->

Build the **Jute campus** completely, then **Spinning and yarn dye**, and the road between them. The current model places their gates 1,384.91 m apart by road. The Jute register sets the operating sequence from weighbridge to finished bales.

On Jute, prove every capability once:

- **Structure review first.** Compare departments, order, storeys, scale and staffing with Bangladesh mills and one overseas peer. Record what to keep, merge, split, remove or add before modelling each campus. <!-- task: site-structure-review partly -->
- **Production floor sections.** Provide sections on every floor: receiving, inspection, store, work, despatch [075, 080] — and the manager's office, where requirements are taken. <!-- task: production-floor-sections queued -->
- **Open and learn.** Show named parts beneath covers after isolation. Enforce interlocks for opening, closing and restart. <!-- task: machine-interiors queued -->
- **A product-led line.** Machine counts from an order and a daily output (§6), in real rows at real pitch, with the building sized to fit. <!-- task: product-led-quantities queued -->
- **Material that moves.** Move recognisable material on its actual carrier to the next machine or store. Retain lot identity and state throughout. <!-- task: material-carriers queued -->
- **Holds that block.** A quality hold physically stops the next cart until it is released. <!-- task: physical-quality-holds queued -->
- **Lock-out you can perform.** Use a padlock, tag and sequence placard on each machine. Verify isolation before opening. <!-- task: lockout-controls queued -->
- **Readings on the machine.** Speed, tension, temperature, counts and faults shown on the machine's own display and gauges, changing with what the visitor does. <!-- task: live-machine-readings queued -->
- **Wayfinding on the building.** Painted walking lanes, material-flow arrows and overhead signs, so the route is readable without the map. <!-- task: physical-wayfinding queued -->
- **Crew that fits.** Match roles, headcounts, headwear and gender mix to Bangladesh jute mill footage. Show each job clearly. Keep planted feet stable on turns and steps. <!-- task: jute-crew queued -->
- **Records.** One order followed from booking through receiving, issue, production lots and despatch, read on physical registers and boards (Phase 5 completes this). <!-- task: jute-order-record queued -->
- **Real-world review.** Every machine and motion on the campus compared with footage and recorded. <!-- task: jute-real-world-review queued -->

Then the road:

- **Inter-campus car journey.** Keep passengers aboard one vehicle at rated speed through streamed scenery to the gate. Verify access, repeated calls, stops, recovery and manual driving. <!-- task: road-car partly -->
- **Ride and drive vehicles.** Board every vehicle, including trucks, forklifts and trolleys. Drive eligible vehicles from their own controls. Match real responses on other touchable objects, including switches, valves and bins. <!-- task: ride-and-drive-vehicles queued -->
- **Scenery worth the drive.** Fields, ponds, verges and roadside buildings load by distance on the shuttle route. Markets, canals, poles, local traffic and the full reference comparison remain open. <!-- task: regional-scenery partly -->
- **Arrive at the destination gate.** The campus car finishes its visible road journey at the destination pickup. A campus choice while walking requests the car. A first visit from the public desk begins at reception. <!-- task: arrive-at-gate partly -->
- **One public entrance.** Start at the visitor centre gate or resume a saved place. Compare reception and boarding with an observed visit. <!-- task: single-park-entrance partly -->

**Gate:** a visitor can sign in, follow a jute order from weighbridge to despatch on foot and by cart, drive to the spinning campus and back, by mouse, touch and keyboard, with all audits green on both campuses. Every jute machine has a completed review record and passes all four ways: watch, operate, open, trace.

### Phase 4 — The other campuses <!-- milestone: phase-4 in-progress -->

Apply Phase 3 to all registered routes. The examples below identify starting points within each register. Review every section.

Run one campus at a time. A one-floor campus can show its sole floor as Running with the route. Track other floors individually and require a separate acceptance record for each.

- **Register-derived campus visits.** Check gates, roads, directories, buildings, floors, people, equipment, routes and work against registers and references. Test shared definitions independently at each installation. <!-- task: all-campus-visitor-route queued -->
- **Offices · Teaching block.** Reconcile the [handling labels and record targets](evidence/offices-campus.md#software-checks). Check restricted doors, staff and practical lessons across C23F3–F5 against real teaching facilities. <!-- task: campus-teaching-block-route queued -->
- **Offices campus.** Test both sides of each D03 C23F3 [lab and store entrance](evidence/d03-room-access.md) for refusal, independent entry, collision, free exit and relocking. Compare the D01 desk, chair, uniform, reach, shadows and clearance with Ekram p. 15 and Vertex p. 90. The local [panel trial](evidence/information-panel.md) passed the lockstitch route with About, short labels, live X-ray and three sliders (326–331). Phone rotation and restored controls passed for the compact panel (332–334). The aligned desktop and phone runs each passed all six stages. The release copy passed 500 tests and built with ten PostgreSQL checks skipped. Check chat and the two knit machines before release. The [detector crossbar](evidence/driving-view-and-atlas.md#checks) passed after arrival with the mouse. Repeat by touch. Verify screening, escort, reader, book, radio, badge sequence, host approval, boom, ghat sightline and dispatch. Check dimensions, staffing, saved access and separate freight approaches. [Comparison](evidence/campus-comparison-gaps.md) <!-- task: campus-visitor-centre-route in-progress -->
- **Spinning campus route.** Trace bale intake, ring and open-end lines, yarn dyeing and despatch. <!-- task: campus-spinning-route queued -->
- **Jute mill campus route.** Follow raw grading through flyer spinning, weaving, sack sewing and baling. <!-- task: campus-jute-mill-route queued -->
- **Man-made fibre campus route.** Distinguish melt spinning from viscose and acrylic wet spinning. <!-- task: campus-man-made-fibre-route queued -->
- **Accessories estate route.** Check individual units, bonded stores and shared despatch. <!-- task: campus-accessories-estate-route queued -->
- **Woven fabric mill route.** Track warp beams, weaving, grey inspection and finishing. <!-- task: campus-woven-fabric-mill-route queued -->
- **Denim mill route.** Compare rope and slasher dye routes through weaving and shade checks. <!-- task: campus-denim-mill-route queued -->
- **Home textile and terry route.** Check terry ground and pile warps, bed linen and carpet lines. <!-- task: campus-home-textile-terry-route queued -->
- **Knit composite route.** Verify C8F20 fit-out, cutting and fusing, portable tools, inspection views, handling and freight. Measure installed clearances. [Cutting](evidence/c8-upper-cutting.md) <!-- task: campus-knit-composite-route queued -->
- **Woven garments and washing route.** Trace cutting, garment lines, alternative finishing routes and wash quality. <!-- task: campus-woven-garments-washing-route queued -->
- **Sweater factory route.** Check panel inspection, linking, mending, washing and measurement. <!-- task: campus-sweater-factory-route queued -->
- **Intimates and socks route.** Distinguish moulding and lingerie assembly from sock knitting and boarding. <!-- task: campus-intimates-socks-route queued -->
- **Testing laboratory route.** Trace samples through testing, retention, report review and release. <!-- task: campus-testing-laboratory-route queued -->
- **Offices · Buying office.** Check the C23F2 office and C23F6 sample room, guard equipment, records, supplier route, cart access, pass migration and measured placement. [Office](evidence/real-world/campus-buying-office-route.md) <!-- task: campus-buying-office-route queued -->
- **Riverside container depot.** Keep C14 independent. Place shed and yard at a river berth and compare ship transfer, clearances, access and equipment with Bangladesh terminals. <!-- task: campus-container-depot-route queued -->
- **Nonwovens and technical route.** Distinguish needle punching, spunbond, meltblown and spunlace. <!-- task: campus-nonwovens-technical-route queued -->
- **Wool campus route.** Follow grading, scouring, woollen and worsted routes and cloth finishing. <!-- task: campus-wool-route queued -->
- **Silk campus route.** Check rearing, cocoon sorting, reeling and weaving. <!-- task: campus-silk-route queued -->
- **Fibre recycling route.** Trace sorted waste through tearing, blending and yarn production. <!-- task: campus-fibre-recycling-route queued -->
- **Commission dye house route.** Track customer lots through inspection, dyeing or printing and return. <!-- task: campus-commission-dye-house-route queued -->
- **Embroidery and printing route.** Check panel intake, embroidery, print alternatives, curing and returns. <!-- task: campus-embroidery-printing-route queued -->
- **Loom cluster route.** Trace yarn market, warping lane, power looms, household weaving and cloth sales. <!-- task: campus-loom-cluster-route queued -->

**Gate:** every registered campus, including the teaching block and visitor centre, passes the applicable Phase 3 standard before factory release. Exercise its visit, order path, vehicle connections and machine learning by mouse, touch and keyboard wherever the target includes them. Record the approved structure review, evidence and green audits. Keep the compact park available as the regression fixture.

### Phase 5 — Orders and documents <!-- milestone: phase-5 queued -->

One order traceable across campuses, on physical registers and boards, as a controlled example:

`buyer PO and approved BOM → supplier booking → supplier PI → master export LC or back-to-back import LC → receiving and GRN → inspection, quarantine → released bonded or duty-paid stock → issue, WIP, return → inline and final inspection → packing and forwarder booking → despatch documents`

**The documents**, each at the desk that raises it. A proposed list from Bangladesh export practice, to be checked against the [customs and bank references](REFERENCES.md#5-planned-campuses) before it is built:

| Stage | Documents |
| --- | --- |
| Order | Buyer enquiry, tech pack, cost sheet, purchase order, sales contract, approved BOM, time-and-action calendar <!-- task: order-documents queued --> |
| Finance | Master export LC or contract, back-to-back LC, utilisation declaration (UD) <!-- task: finance-documents queued --> |
| Sourcing | Supplier booking, pro forma invoice, supplier commercial invoice, packing list, bill of lading, bill of entry <!-- task: sourcing-documents queued --> |
| Receiving and stores | Gate pass, weighbridge slip, goods received note, bin card, bond register entry, store requisition, issue slip, return note <!-- task: receiving-and-stores-documents queued --> |
| Quality in | Fabric inspection report (four-point), lab dip and shade approval, laboratory test report, hold and release tags <!-- task: incoming-quality-documents queued --> |
| Production | Marker and lay report, cutting report, bundle ticket, line input and hourly output board, dye or wash recipe and batch card, machine log <!-- task: production-documents queued --> |
| Quality out | Inline and end-line reports, final inspection (AQL) report, metal-detection log <!-- task: outgoing-quality-documents queued --> |
| Despatch | Packing list, carton labels, delivery challan, forwarder booking, EXP form, commercial invoice, bill of export, certificate of origin, bill of lading <!-- task: despatch-documents queued --> |
| Settlement | Bank document submission, proceeds realisation certificate <!-- task: settlement-documents queued --> |

- **Order reconciliation.** Keep documented quantities in their own units: pieces and dozens, metres and yards, kilograms, cartons. Never converted into one vague quantity. <!-- task: order-reconciliation queued -->
- **Example release permission.** A register can acknowledge a release in the example. It never grants a real floor permission. <!-- task: example-order-permissions queued -->
- **Despatch interlock.** The despatch door stays shut until the register shows the required status. <!-- task: despatch-interlock queued -->

**Gate:** one order followed end to end through at least four campuses (yarn → fabric → garment → buying office), with quantities that reconcile at every hand-over.

### Phase 6 — Public release <!-- milestone: phase-6 partly -->

Verify public access on the release host. Keep local demo passes confined to testing. See [owner decisions](OWNER-REQUESTS.md#decisions-the-owner-has-settled) for monthly prices, access and hosting.

- **Visitor accounts.** Self-service sign-up exists. Verify sign-up and account access on the release host. <!-- task: visitor-accounts partly -->
- **Free public access.** Verify that the grounds, roads, atlas and one sample floor are free on each campus. The compact test park defaults to F01 and the other campuses use their first register-derived floor. <!-- task: free-campus-access partly -->
- **Learning progress retention.** Store progress with the account and verify it survives a pass expiry. <!-- task: progress-after-expiry queued -->

- **Expiring floor access.** Ensure doors, lifts and floor services enforce the same account permissions and end dates. <!-- task: expiring-floor-access partly -->
- **Transaction ID payment.** Keep wallet payments pending until an administrator verifies the transaction ID. Check refusal, notice, expiration and receipt. <!-- task: transaction-id-payment partly -->
- **AI crew add-on.** Retain floor-note answers for everyone. Enforce daily limits per account for the paid service. <!-- task: ai-crew-add-on partly -->
- **Donations.** Accept donations through the same form without granting access. <!-- task: donations queued -->

**Admin panel**, for all management in one place:

| Area | What the admin does |
| --- | --- |
| Payments | See pending transaction IDs, confirm or reject, start or extend a pass <!-- task: admin-payments partly --> |
| Accounts and passes | Create, suspend, see what each account holds and when it ends <!-- task: admin-accounts partly --> |
| Requirements and feedback | Read what visitors told floor managers, with attachments and location, then set a status <!-- task: admin-feedback queued --> |
| Prices | Change the four prices without a release <!-- task: admin-prices built --> |
| AI crew | Configure the AI service and daily limits and see usage <!-- task: admin-ai-crew partly --> |
| Health | Visitors online, errors, storage used, last backup <!-- task: admin-health queued --> |

- **Public hosting.** Verify the separate website and app on the owner’s host. Check HTTPS, API scope, environment secrets, rate limits, compressed and cached files, database storage, upload caps and daily off-site backups. <!-- task: public-hosting queued -->

- **Physical device testing.** Measure on real Android and iOS phones and at least three desktop GPUs. <!-- task: physical-device-testing queued -->

**Gate:** a stranger on a mid-range phone can sign up, visit what is free, pay for a floor, be confirmed by an admin and walk through that floor's door. The admin panel shows the payment, the pass and a requirement the visitor left with a photo.

### Running alongside every phase — the real-world review <!-- milestone: review in-progress -->

Apply the [evidence procedure](evidence/real-world-checks.md) across all phases. Check each installation and activity, including shared facilities, the compact park and journeys between campuses. Review floors in product order, starting with cotton jersey.

- **Compact park and traffic.** Compare the regression site's buildings, floors, cart routes, vehicle movement and driver behaviour against real installations. The Phase 0 simulation checks establish software behaviour only. <!-- task: campus-park-route queued -->
- **Objects and work in context.** Check the inventory, placement and duties at each location, then follow the people and materials through each handoff. Keep every unsupported comparison open. <!-- task: objects-and-work in-progress -->

For each machine, keep the six comparisons and four ways.

| Compare | Against |
| --- | --- |
| Size and form factor | Manufacturer drawing or brochure for a named model <!-- task: model-dimensions partly --> |
| Layout and spacing | Factory floor photographs and footage: row direction, pitch, aisle, service side <!-- task: layout-and-spacing partly --> |
| Movement | Footage of the machine running: what turns, what travels, how fast, in what order <!-- task: machine-motion partly --> |
| Behaviour | The operating manual: start, stop, fault, interlock and restart sequences <!-- task: machine-behaviour partly --> |
| Crew | Footage of the job: where the operator stands, what the hands do, who helps <!-- task: crew-motion partly --> |
| Material | What goes in, what comes out, in what form and on what carrier <!-- task: material-evidence queued --> |

- **Four ways and evidence.** Record watch, operate, open and trace in [evidence](evidence/real-world-checks.md). Link results and missing references from [status](STATUS.md). <!-- task: factory-review-evidence partly -->

- **Review sound at the real speed.** Match the start-up, running and run-down sound of each machine family to reference footage and time each beat to its working motion. <!-- task: machine-sound-review partly -->

**Gate:** each affected object, layout, placement, job, process and experience passes comparison with a named real reference. Each machine also passes the six comparisons and four visitor actions. Record the evidence and browser results, keep unresolved design values open and update STATUS.md.

### Project continuity and delivery <!-- milestone: delivery built -->

Keep project records usable across handovers and use them to verify what visitors see.

- **Handover and work records.** Record the owner's instructions, current queue, evidence and next steps so another person can continue from the checkout. <!-- task: handover-and-work-records built -->
- **Live status board.** Keep [long and concurrent browser checks](evidence/status-tabs.md#live-status-board) visible and check the deployed record and build. Update the first dated result for each work item and check. Both tabs open the same searchable results, audits, milestones, queue and task order from the versioned records. Check that missing progress, a stale version or a mismatched lockfile fails verification and the public board and API agree after publication. <!-- task: live-status-board built -->
- **Release checks and source revision.** Run focused and full project checks and record the results and browser evidence in the source records before pushing the release. <!-- task: release-checks built -->

**Gate:** the handover identifies current work, its evidence and next steps. The live board and API agree on the source revision and reflect updates without a rebuild. Record the results of the required regression checks before publishing.

## 4. Campuses

The [campus catalog](CAMPUSES.md) uses the original register numbers. Follow the order in §10 for execution. Offices combines registers 13, 22 and 23.

| Catalog # | Campus | Against the brief |
| --- | --- | --- |
| 2 | Jute mill | Scope expanded through weaving, finishing and bag making <!-- task: jute-mill queued @phase-3 --> |
| 1 | Spinning, cotton and blends, with yarn dyeing | Kept, widened to blended staple <!-- task: spinning-and-yarn-dyeing queued @phase-3 --> |
| 8 | Knit composite | Kept <!-- task: knit-composite queued @phase-4 --> |
| 9 | Woven garment composite with washing plant | Kept; jackets and workwear join it <!-- task: woven-garments-and-washing queued @phase-4 --> |
| 5 | Woven fabric mill | Kept, reshaped into sheds with the missing steps <!-- task: woven-fabric-mill queued @phase-4 --> |
| 6 | Denim mill | **New** <!-- task: denim-mill queued @phase-4 --> |
| 10 | Sweater factory | **New** <!-- task: sweater-factory queued @phase-4 --> |
| 4 | Accessories and packaging | Kept, as an estate of small units <!-- task: accessories-and-packaging queued @phase-4 --> |
| 20 | Embroidery and garment printing unit | **New** <!-- task: embroidery-and-printing queued @phase-4 --> |
| 11 | Intimates and socks | Kept, as two buildings <!-- task: intimates-and-socks queued @phase-4 --> |
| 12 | Testing laboratory | Kept; conditioning corrected to 20 °C <!-- task: testing-laboratory queued @phase-4 --> |
| 13 | Buying office | Office and sample room in C23 D02 <!-- task: buying-office partly @phase-4 --> |
| 7 | Home textile and terry mill | **New** <!-- task: home-textile-and-terry queued @phase-4 --> |
| 18 | Fibre recycling | **New** <!-- task: fibre-recycling queued @phase-4 --> |
| 15 | Nonwovens and technical textiles | **New** <!-- task: nonwovens-and-technical-textiles queued @phase-4 --> |
| 19 | Commission dyeing, printing and finishing house | **New**, from references elsewhere <!-- task: commission-dye-house queued @phase-4 --> |
| 3 | Man-made fibre, melt-spun and wet-spun | Kept, widened with viscose and acrylic from references elsewhere <!-- task: man-made-fibre queued @phase-4 --> |
| 21 | Loom cluster: small power-loom sheds and household handlooms | **New**, found by the coverage check <!-- task: loom-cluster queued @phase-4 --> |
| 17 | Silk | **New** <!-- task: silk queued @phase-4 --> |
| 16 | Wool | **New**, from references elsewhere <!-- task: wool queued @phase-4 --> |
| 14 | Container depot | **New**, small: where an export order ends <!-- task: container-depot queued @phase-4 --> |

Use the [site standard and registered exceptions](campus-register/README.md). Check floor plans, dimensions, operating speeds, staffing and records against [research evidence](evidence/campus-research/).

The laboratory is fictional and independent: it may show a range of services like a real laboratory's, never its name, accreditation or approval.

**Handling units**, by stage: bale clamps and carts; sliver cans; roving bobbin trolleys; cop and package carts; warp beam trucks; fabric-roll cradles; dye trolleys; cut-bundle carts; panel racks; garment trolleys; trim and carton carts; sample trays; document trays.

**Lot states**, shown with coloured placards or cages: received, sampling, quarantine, released, issued, in process, rework, rejected, returned, despatched.

**Every composite campus shows at least one branch and one hold**: grey roll to dye, print or bypass; denim to wash, laser, ozone or dry bypass; approved label issued while an unapproved revision sits in a red rack; lab sample to physical, colour or chemical bench.

## 5. Learning to a syllabus

- **A study board at every department.** One click or tap opens the topics taught there. Each is a lesson on the equipment in front of the visitor: watch, operate, open, trace — the four ways of the acceptance rule — then calculate with the machine's live numbers, test a sample at the bench, and answer the questions of a viva. <!-- task: learning-board queued @phase-2 -->
- **A teaching block** for what no floor teaches: fibre and microscopy, physics and colour, statistics, drawing and workshop, design studio, seminar room. <!-- task: teaching-block queued @phase-4 -->
- **A guided visit** in the order of a real one: gate and pass, induction, departments in process order, questions, a logbook that fills as the visitor goes, a report and a viva. <!-- task: guided-learning queued @phase-2 -->
- **Generic by design.** The coverage follows the usual shape of a textile engineering degree and no single university; it carries no university's name or course codes. General subjects — mathematics, languages, humanities — are left out, and the product says so. <!-- task: syllabus-coverage partly @phase-4 -->

Phase 2 plans the board, lesson steps and logbook for the compact park. Phases 3–4 then add the lessons campus by campus.

[Regional freight routes](CAMPUSES.md#5-how-goods-move-between-campuses) use the installed campus positions.

## 6. How machine counts are decided

Start from the product, not the catalogue.

1. **Order book.** Give each campus a small stated product mix and daily output.
2. **Capacity per machine.**
   - Batch: `daily output = batch size × batches per day × availability × first-pass yield`
   - Continuous: `daily output = line rate × operating hours × availability × first-pass yield`
3. **Count.** `machines = ceiling(required daily output ÷ output per machine)`. Record installed, planned-active and reserve separately.
4. **Space.** Row pitch, operator reach, service side, cart path and escape path. Then the building.
5. **Source.** Every count carries a reference or is marked as a design value.

Use the rated speed as a ceiling only; changeovers, cleaning and stops reduce hours. Keep a buffer between a continuous machine and a batch or inspection step, and staging for one full batch plus one held batch.

For factory release, record each installed type's campus address, section, station ID, template reference or `new`, quantity, model or `design`, footprint and clearance, shift and throughput assumptions, source, operator and helper positions, feed, handling unit, next station, and hold or rework path.

## 7. Risks

Obtain measurements before accepting designs. Measure Phase 3 production performance and cost before scaling. Limit and moderate uploads. Require manual payment approval.

## 8. Coverage

The [status board](https://workstour.com/status) combines [owner requests](OWNER-REQUESTS.md), [earlier requests](REQUEST-HISTORY.md), these tasks and the [audit catalog](STATUS.md#browser-audit-catalog). Check each affected register against the running park.

Select objects directly without a reticle. Overlays may guide, converse, collect feedback or handle payment. Operate machines on their own controls. Keep real company names out of the world.

## 9. Decisions

Use the [owner register](OWNER-REQUESTS.md#decisions-the-owner-has-settled) for settled terms and revisions. Cover all Bangladesh textile factory types, supplementing them with named international references where needed.

## 10. Project task order

The board follows table order. Move rows to reprioritise. Keep completed rows and stable ID/key pairs. Use unused IDs for new tasks.

| Project task ID | Roadmap key |
| --- | --- |
| PT-001 | campus-visitor-centre-route |
| PT-002 | first-visit |
| PT-003 | single-park-entrance |
| PT-004 | road-car |
| PT-005 | regional-scenery |
| PT-006 | arrive-at-gate |
| PT-007 | campus-jute-mill-route |
| PT-008 | site-structure-review |
| PT-009 | publish-audit-evidence |
| PT-010 | floor-template-instances |
| PT-011 | site-layout |
| PT-012 | kernel-and-browser-services |
| PT-013 | storeys-follow-work |
| PT-014 | building-dimensions |
| PT-015 | postgresql-store |
| PT-016 | campus-streaming |
| PT-017 | spatial-index |
| PT-018 | campus-process-links |
| PT-019 | adaptive-features |
| PT-020 | frame-budget |
| PT-021 | selection-highlight |
| PT-022 | action-prompt |
| PT-023 | physical-feedback |
| PT-024 | pause-menu |
| PT-025 | visitor-settings |
| PT-026 | product-trace-navigation |
| PT-027 | smooth-transitions |
| PT-028 | responsive-interface |
| PT-029 | controller-support |
| PT-030 | reception-and-security |
| PT-031 | interface-sound |
| PT-032 | figure-and-id-card |
| PT-033 | feedback-at-posts |
| PT-034 | manager-feedback |
| PT-035 | quick-feedback |
| PT-036 | feedback-storage |
| PT-037 | visitor-presence |
| PT-038 | visitor-chat |
| PT-039 | shared-car |
| PT-040 | shared-factory-and-classes |
| PT-041 | production-floor-sections |
| PT-042 | machine-interiors |
| PT-043 | product-led-quantities |
| PT-044 | material-carriers |
| PT-045 | physical-quality-holds |
| PT-046 | lockout-controls |
| PT-047 | live-machine-readings |
| PT-048 | physical-wayfinding |
| PT-049 | jute-crew |
| PT-050 | jute-order-record |
| PT-051 | jute-real-world-review |
| PT-052 | ride-and-drive-vehicles |
| PT-053 | all-campus-visitor-route |
| PT-054 | campus-teaching-block-route |
| PT-055 | campus-spinning-route |
| PT-056 | campus-man-made-fibre-route |
| PT-057 | campus-accessories-estate-route |
| PT-058 | campus-woven-fabric-mill-route |
| PT-059 | campus-denim-mill-route |
| PT-060 | campus-home-textile-terry-route |
| PT-061 | campus-knit-composite-route |
| PT-062 | campus-woven-garments-washing-route |
| PT-063 | campus-sweater-factory-route |
| PT-064 | campus-intimates-socks-route |
| PT-065 | campus-testing-laboratory-route |
| PT-066 | campus-buying-office-route |
| PT-067 | campus-container-depot-route |
| PT-068 | campus-nonwovens-technical-route |
| PT-069 | campus-wool-route |
| PT-070 | campus-silk-route |
| PT-071 | campus-fibre-recycling-route |
| PT-072 | campus-commission-dye-house-route |
| PT-073 | campus-embroidery-printing-route |
| PT-074 | campus-loom-cluster-route |
| PT-075 | order-documents |
| PT-076 | finance-documents |
| PT-077 | sourcing-documents |
| PT-078 | receiving-and-stores-documents |
| PT-079 | incoming-quality-documents |
| PT-080 | production-documents |
| PT-081 | outgoing-quality-documents |
| PT-082 | despatch-documents |
| PT-083 | settlement-documents |
| PT-084 | order-reconciliation |
| PT-085 | example-order-permissions |
| PT-086 | despatch-interlock |
| PT-087 | visitor-accounts |
| PT-088 | free-campus-access |
| PT-089 | progress-after-expiry |
| PT-090 | expiring-floor-access |
| PT-091 | transaction-id-payment |
| PT-092 | ai-crew-add-on |
| PT-093 | donations |
| PT-094 | admin-payments |
| PT-095 | admin-accounts |
| PT-096 | admin-feedback |
| PT-097 | admin-ai-crew |
| PT-098 | admin-health |
| PT-099 | public-hosting |
| PT-100 | physical-device-testing |
| PT-101 | campus-park-route |
| PT-102 | objects-and-work |
| PT-103 | model-dimensions |
| PT-104 | layout-and-spacing |
| PT-105 | machine-motion |
| PT-106 | machine-behaviour |
| PT-107 | crew-motion |
| PT-108 | material-evidence |
| PT-109 | factory-review-evidence |
| PT-110 | machine-sound-review |
| PT-111 | jute-mill |
| PT-112 | spinning-and-yarn-dyeing |
| PT-113 | knit-composite |
| PT-114 | woven-garments-and-washing |
| PT-115 | woven-fabric-mill |
| PT-116 | denim-mill |
| PT-117 | sweater-factory |
| PT-118 | accessories-and-packaging |
| PT-119 | embroidery-and-printing |
| PT-120 | intimates-and-socks |
| PT-121 | testing-laboratory |
| PT-122 | buying-office |
| PT-123 | home-textile-and-terry |
| PT-124 | fibre-recycling |
| PT-125 | nonwovens-and-technical-textiles |
| PT-126 | commission-dye-house |
| PT-127 | man-made-fibre |
| PT-128 | loom-cluster |
| PT-129 | silk |
| PT-130 | wool |
| PT-131 | container-depot |
| PT-132 | learning-board |
| PT-133 | teaching-block |
| PT-134 | guided-learning |
| PT-135 | syllabus-coverage |
| PT-136 | cart-and-traffic |
| PT-137 | walk-and-cart-audit |
| PT-138 | unstuck |
| PT-139 | sector-sweep |
| PT-140 | continuous-integration |
| PT-141 | floor-identity |
| PT-142 | settings-layer |
| PT-143 | api-and-health |
| PT-144 | local-coordinates |
| PT-145 | campus-qualified-grants |
| PT-146 | visitor-log |
| PT-147 | live-aerial-map |
| PT-148 | compact-map-search |
| PT-149 | park-wide-search |
| PT-150 | map-search-kinds |
| PT-151 | front-page-redesign |
| PT-152 | home-motion |
| PT-153 | landing-redesign |
| PT-154 | ground-run |
| PT-155 | admin-prices |
| PT-156 | handover-and-work-records |
| PT-157 | live-status-board |
| PT-158 | release-checks |
| PT-159 | c23f1-detector |
