# Offices campus
| Subject | Check | Configuration | Country | Reference | Expected | Observed | Date | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D01 | form | Visitor services at the entrance | Bangladesh | BEPZA, Chattogram EPZ customs office | Entrance service building, with no measured visitor plan available | One ground-level shell, 45 × 83.6 m in the model, replaces four halls. The count, footprint, finishes and partition positions are design choices. | 2026-12-17 | open |
| C23F1 | layout | Reception and waiting | Bangladesh | Riverside Garments, visitor policy and checklist | Security logs visitor details and contacts a host before authorised entry. | The intercom requests the configured practice response. The sofa starts a wait. Reception relays approval or refusal. The simulation does not contact a real host or control physical entry. | 2026-12-20 | fail |
| C23F1E107–E112 | cameras | Six overhead cameras | Bangladesh | C23 security register, measured installation drawing still needed | Check the gate, ghat, reception and transport views against the installation. | All six are indoors. The count and mount positions are design choices. Selecting a plaque does not confirm recording or coverage outside. | 2026-12-20 | open |
| C23F1 | boarding | First passenger trip | Bangladesh | BEPZA, Chattogram EPZ entrance comparison | A boarding point and driver handoff need operator evidence. | Four sedans and four microbuses stand behind dispatch. Cars still pick up at the gate. | 2026-12-17 | open |
| visitor-gate-and-security | gate | Pedestrian arrival | Bangladesh | Riverside, procedure items 1–2. Apex, §20.1–20.2. | Security checks identity, purpose and entry entitlement at the main entrance and records the visit. Apex checks bags and screens people when needed. | The outdoor gate and indoor checkpoint are separate. The indoor desk or register records the signed-in username and arrival time with an example organisation, purpose and host. The walkthrough detector is a registered fixture. Identity, bag and entitlement checks are absent from the practice sequence. | 2026-12-20 | fail |
| visitor-reception | reception | Host contact and waiting | Bangladesh | Riverside, procedure items 1–4 | Security uses the intercom to contact Administration or the responsible officer. The response determines whether the visitor waits, proceeds or leaves. | The practice counter relays a server choice only after the waiting step. Failed and pending calls do not issue a badge. A refused visitor returns to Security. One fixed reply per server cannot represent an officer evaluating each visit or explicitly deferring it. | 2026-12-20 | fail |
| visitor-reception | pass | Pass issue and scope | Bangladesh | Riverside, checklist and procedure item 5. Apex, §20.3. J.M. Fabrics audit, questions 108 and 110. | Each approved visitor receives a visible badge and the register links the individual badge to the visit. | The printer issues a numbered practice badge with the signed-in username, date, C2F1 and Visitor guide 1. The practice badge can be reopened until it is returned. The account card still determines access. There is no badge worn on the model or check against a real booking. | 2026-12-20 | fail |
| visitor-reception | briefing | Safety advice and acknowledgement | Bangladesh | Apex, §20.4. BPDB, procedure §5, pp. 2–3. | Apex specifies staff advice on permitted areas, precautions, exits and muster. BPDB separately documents gate or reception induction, emergency signals and first-visit sign-off. | Screen and board record the briefing and acknowledgement separately. The lesson limits the visit to C2F1 with the assigned guide, covers marked routes and clear exits, and asks visitors to identify the site signal and muster point before entering. The site-specific alarm and assembly location are unverified. The board and sign-off record format remain design choices. | 2026-12-20 | fail |
| visitor-reception | kit | PPE issue and return | Bangladesh | Riverside, visitor checklist. Crayd Apparel, Visitor & Partner Safety. | Protective equipment follows the hazards and visit area. Crayd describes temporary helmets, vests or safety shoes when required. | The rack issues and returns the same vest, cap, ear plugs and mask in every practice visit. Kit contents and the rack-based return are design choices. | 2026-12-20 | fail |
| floor-security | escort | Handoff to a production floor | Bangladesh | Apex, §20.4–20.6. Riverside, procedure items 2–3. | Security guides the visitor to the host or destination. An authorised officer accompanies an approved production-floor visit under the Apex procedure. | The pass, briefing and dispatch refer to the first installed guide at the waiting area. The guide does not meet the visitor or accompany them across campuses. Simulated approval remains independent of floor access. | 2026-12-20 | fail |
| transport-pool | boarding | First production trip | Bangladesh | Sabah Designers, in-person visit offer. Apex, §20.1(c), for incoming visitor vehicles only. | Sabah offers pre-arranged buyer and auditor pickup from the airport or a Dhaka hotel. Apex documents vehicle parking and registration. Actual internal boarding and dispatch still need operator evidence. | The desk records a practice requisition. The parked four sedans and four microbuses are separate from the working shuttle. The visitor calls the regional ride separately and boards at the gate berth. Regional travel checks the account's access before simulating timed checks at the source and destination gates. | 2026-12-20 | open |
| visitor-gate-and-security | departure | Pass return and register closure | Bangladesh | Riverside, visitor checklist. Apex, §20.7. | Notify the representative, return the badge to Security and log the departure time. Apex also checks bags on exit. | The practice sequence returns kit, records an Administration notification, and closes the visit at the same desk or register with the same pass ID and a departure time. A refused visitor signs out without an issued or returned pass. Exit screening and the actual return from a production campus are outside that sequence. | 2026-12-20 | fail |
| C23F1 | guard | D01 floor entrance | Bangladesh | Vertex SMETA A5055622 p. 90 and Ekram Sweaters profile p. 15 | A staffed desk beside the entrance with work space for the guard to write. | The guard checks the practice presentation at the post and sits to review the register after crossing. The radio is used standing. The guard now sits and marks the training book with a red pen. The flat timber chair follows the visible form at Ekram. The desk combines pale ends with a timber-coloured front. The guard wears khaki. Collar, tailoring and façade still differ. The installed post and actual duties remain unconfirmed. | 2026-12-22 | fail |
| floor-security/equipment/Guard desk and wooden chair at the floor entrance x 1 | placement | C23F1E113 and E114 | Bangladesh | Vertex SMETA p. 90, OTOBI Beverley R004 and Ekram Sweaters p. 15 | Compare the staffed desk, seat and clear passage at a garment facility. | One 1.20 × 0.70 × 0.75 m desk and a 0.40 × 0.38 × 0.87 m wooden chair stand west of the opening. The chair faces the open register. The seat is 0.47 m above the floor. Placement and seat dimensions remain design values. | 2026-12-21 | open |
| floor-security/equipment/Floor entry register x 1 | placement | C23F1E115 | Bangladesh | Babylon Garments SCAN p. 42 and Ekram Sweaters p. 15 | A ruled log on a work surface within writing reach. | One 0.40 × 0.30 m training book rests on the desk. The seated guard reaches both pages and rises to return to the doorway. A red pen leaves separate practice marks for entry and exit. Actual document handling, reach distances and location remain unconfirmed. | 2026-12-21 | fail |
| floor-security/machines/Two-way radio handset x 1 | behaviour | C23F1E116 | Bangladesh | Aegis industrial security and G4S Bangladesh manned service | The guard uses a handset to contact security control. | The guard lifts E116, holds the switch to speak, releases it for a simulated reply and replaces it. Local procedure, actual radio traffic, sound, indicator, model and installation remain unconfirmed. See the D01 training call. | 2026-12-20 | fail |
| floor-security/records/Floor entry and exit log | process | D01 reader and E115 | Bangladesh | J.M. Fabrics SCAN pp. 37–39 | Compare the ID, visit purpose, individual badge, entry and departure record with the guard's working register. | A walked entry and exit share a dated row with a username, a practice reference and a fixed purpose. The guard checks the practice presentation and marks the book after walked crossings. The row is automatic. No actual identity check or site-approved handwritten procedure has been observed. The reference is separate from the later E3 badge. | 2026-12-21 | fail |
## Design and review
[Full trials and superseded layouts](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/real-world/campus-visitor-centre-route.md). Unless specified, December 20–22 browser samples used Windows Chrome 159.0.8154.110 at High (1152 × 720, mouse) and adaptive Low (844 × 390, emulated Pixel 7), with keyboard walking. Frame samples cannot exclude flicker between captures or establish physical phone performance.
One public floor serves four services with one guarded door, outdoor boom and separate fleet. Schema step 6 maps legacy IDs 574–576 to 573. PostgreSQL upgrades from steps 2, 4 and 5 and repeat startup passed. Check deployment overrides and saved-place recovery.
The [Bangladesh visitor procedure](https://riversidegarments.com/visitor-policy/) and [building comparison](../river-visitor-centre.md) do not establish dimensions, equipment quantities or dispatch. Obtain a measured layout, gate and vehicle logs, a staffing schedule and an observed escorted visit. Compare the six cameras and external boom separately from the interior census. Verify the screening decision, host contact, kit issue, toilet access and privacy, pass return, departure entry and actual transfer from dispatch to a vehicle. The ghat walk is still missing.
## D01 guard post, 20 December 2026
The [Vertex Group SMETA site photographs](https://www.vertexgroup.com.bd/Report/Sedex-Dress%20World%20Limited%2C%20Vertex%20Wear%20Ltd.%2C%20Neo%20Fashion%20Limited-SMETA%204P-Annual-27%20%26%2028%20February%202023-Audit%20Report.pdf#page=90) show a staffed desk beside a covered entrance in Savar, Bangladesh. See the security check post on page 90 of the 27–28 February 2023 audit of Dress World, Vertex Wear and Neo Fashion. The [Ekram Sweaters profile](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) shows a uniformed guard seated on a wooden chair writing at a desk in Bangladesh. Neither source locates an identical post at every floor or establishes its dimensions. The [office post comparison](../office-guard-post.md) lists the Bangladesh desk catalogue, log photographs and radio service references, plus the supplementary Motorola body specification.
The two installations share the same design dimensions. The buying office, formerly C13F1, now has C23F2E286–E289. C23F1 follows its last overhead camera E112 with desk, stool, sample book and radio E113–E116. The desk's nearest edge lies 1.80 m west of the 3.40 m entrance opening. The guard's modelled refusal path clears the desk by 0.69 m. The radio centre is 2.03 m from the standing post. Verify weather protection, seating and reach, the actual door swing or slide and the occupied route against a measured layout. The hand-held detector, torch and whistle, emergency exit key box, active communications and written floor records remain open.
High desktop selected the exposed E114 seat and backrest. The desk intercepted hidden seat clicks and the guard intercepted radio clicks. See later chair trials for both inputs.
## D01 guard equipment, 20 December 2026

The C23 register already calls for a floor detector, one torch and whistle set and an emergency key box. The [Bangladesh security tender, page 18](https://www.tenderbazar.com/TenderData/236483/d34ca7a9-21d7-494c-83d7-1a1e837307e5.pdf#page=18) lists a torch and whistle among the provider's supplies as needed. The [Biman Flight Catering Centre manual, Dhaka, section 3.6](https://www.bfcc-bd.com/downloads/docs/isago_manual/BFCC_Catering_Service_Manual_2022.pdf#page=56) was unavailable on recheck. No installation or count is accepted on that basis. The following comparisons cover the outer dimensions of selected products only.

- **C23F1E117** [Garrett Super Scanner V 1165190, United States, specification sheet](https://garrett.com/sites/default/files/2020-04/Super-Scanner-V-spec-sheet-1555400_rev_F.pdf#page=2). Length 420 mm, width 83 mm and thickness 41.3 mm. Flat on the desk at local x −4.16 m and z 14.29 m. The envelope is sourced, while Bangladesh installation and physical placement remain open.
- **C23F1E118** [Streamlight ProTac 1L-1AA, United States, sheet 279](https://www.streamlight.com/docs/default-source/fact-sheet/279.pdf#page=1). Length 108 mm, head diameter 24.1 mm and barrel diameter 21.6 mm. Desk position x −4.55 m and z 14.68 m.
- **C23F1E119** [Due Emme LJW2, Italy, catalogue page 47](https://www.2m-italia.it/uploads/CATALOGO-2M-alta-risol-2023.pdf#page=49). Length 73.1 mm, width 22.5 mm and height 18.8 mm. Desk position x −4.26 m and z 14.77 m. This and the torch make one registered set.
- **C23F1E120** [Securikey EK1SFA, United Kingdom](https://www.securikey.co.uk/product/solid-fronted-emergency-key-box-with-cylinder-lock/). Solid front, height 153 mm, width 120 mm and depth 40 mm. Fixed to the lower wall west of the door at x −5.58 m, bottom 0.84 m above the floor.

The cabinet holds staff spares in the lesson. The visitor leaves without fetching a key. Compare the [Bangladesh RSC technical guidelines](https://rsc-bd.org/wp-content/uploads/2025/02/RSCTechnicalGuidelinesStandardV1.0.pdf#page=31) and [fire safety manual](https://rsc-bd.org/wp-content/uploads/2025/02/RSC-Fire-Safety-Manual-for-RMG-Buildings.pdf#page=9). The independent exit exercise cannot certify the sliding door, fire protection or escape route.

Both routes (29 frames each) identified eight fixtures, checked guard interception and desk collision, ignored drag release and crossed both ways. The inside sign reopened the door without rescanning. Desk and cabinet stayed stable during approach, hold, pan and retreat. No browser errors.

Both audits passed after classifying the detector and set as desktop equipment and the cabinet as wall-mounted. Tests cover all five equipment rows and the floor count.

The geometry checks compare the visible bounds within 1 mm and sample nine selection positions per added item. Desk locations, quantity, mounting, materials and detailed shapes are design choices. The labels describe intended uses. Screening, handling the radio, torch and whistle, key custody, guard reach, writing the floor register and observed factory practice still need work.

## D01 floor register, 20 December 2026

The C23 floor-security register assigns one entry book to the floor guard. At D01 the reader checks the visitor's account card. E115 sits outside the door. E3, the indoor reception exercise, starts later and cannot establish whether the visitor crossed D01.

The [J.M. Fabrics audit in Gazipur, Bangladesh, question 108 on pages 37–38](https://newasiabd.com/wp-content/uploads/2025/01/6.-SCAN-Audit-Report-2024.pdf#page=37) records missing individual entries and the accepted corrective procedure. It identifies the date, visitor, reason for visiting, badge number and arrival and departure times. The [Babylon Garments audit, Dhaka, page 42](https://babylongroup.com/wp-content/uploads/2023/02/4.-SCAN-BGL.pdf#page=42) shows a ruled book on a work surface. Both references concern a facility entrance. Neither establishes this floor's dimensions or an automatic recording procedure.

Only a walk across the open threshold on the correct storey creates an entry. Refusal, abandoned scans and map travel cannot create one. Exit closes it without rescanning. Relocation interrupts it without inventing an exit time. Reading preserves permissions, door, guard history and reception state.

E115 now draws the six latest rows on the ruled book. Selecting the book opens all visits for this sign-in. The reference FP-001 identifies one practice visit. It cannot open a door. Neither the account card nor the indoor practice pass serves as evidence of a verified identity. A visit interrupted by relocation stays marked Interrupted with its departure blank. Signing out clears the history. The C13 book remains a sample. These are design choices. The 1.57 m reach, staffing, observed floor procedure and link to a real pass remain unresolved.

Both routes (31 frames each) showed stable desk and book. A 0.25 m shortfall required 0.32 m approach tolerance with exact E115 selection. Scan alone left the book empty. Walking in wrote Inside, opening the exit preserved it and walking out wrote Left on FP-001. Both times matched walking intervals, with one guard check and unchanged account and reception state. All columns and Close remained reachable with 18 visits and a long name at 320, 390, 844 and 1280 px. Legacy C13 routes (25 frames each) kept C23 records private and logged no errors. See [browser audit](../../../tools/office-audit.mjs), [movement tests](../../../tests/door-crossing.test.js), [session tests](../../../tests/floor-entry-register.test.js).

## D01 pass review, 21 December 2026

The floor guard has an account card reader and an entry book. Riverside items 1–2 and J.M. Fabrics SCAN Q108 describe facility entrance checks and visit records. Neither establishes the installed floor procedure. The simulated reader checks the grant for the current floor. E115 creates FP-001 on the first walked entry. That reference cannot identify a visitor in advance. The username and fixed purpose can support a training presentation. They cannot prove a person's identity or intent.

The [crossing tracker](../../../core/door-crossing.js) now binds the practice presentation to one approach. The card carries the current account name, the selected floor and the exercise's fixed purpose. The [guard](../../../src/floor-door-guard.js) compares those fields to the sign-in held by the [floor register](../../../core/floor-entry-register.js) when the reader grants access. The floor code and purpose are on the entrance sign. The guard looks at the reader for 0.4 simulation seconds and nods for 0.7 seconds. These are design timings. The reader light and the visitor's private access note show the result. The guard is to the left, outside the first-person close-up of the reader. This is a simulated account check. The guard does not collect an ID number, match a photograph or confirm the purpose independently.

The original reader permission and server floor checks remain in force. A busy guard cannot acknowledge a presentation. The visitor can still leave independently. The book records a physical crossing with or without a guard acknowledgement. The extra column states whether a check was recorded. An accepted read alone creates no visit. The local crossing event carries the matched fields to the private register. The guard log records a Boolean alongside its floor, time and access result.

The [guard tests](../../../tests/floor-pass-check.test.js) compare the actual character rig to idle animation at 30, 60 and 120 Hz. The guard stays at the post and clears the furniture throughout. The [crossing](../../../tests/door-crossing.test.js) and [register](../../../tests/floor-entry-register.test.js) tests exercise mismatched records, failed loading, refusal, a second read, withdrawal, interruption, sign-out and an independent exit. A sign-out discards the private history.

Initial 41-frame routes verified physical reader selection, drag cancellation, account and purpose feedback, one FP-001 entry and automatic exit. No identity or purpose in the guard log or practice data in outgoing requests. After a desktop interruption and phone wrapping fix, both 42-frame reruns passed without errors (six desktop and eight phone guard samples). C23F1 stayed on one line during approach, turn, crossing and retreat. Abandoning a scan preserved FP-001. Re-entry created FP-002. See [entrance](../c23-pass-entrance.png), [reader feedback](../c23-pass-reader.png), [closed row](../c23-pass-register.png).

With `PARK_FREE_FLOORS=none` on an in-memory server, restricted weaver mouse and touch attempts each returned 403. No acknowledgement, practice reference or success note. Forward movement stayed outside with door closed, guard back at post and unchanged account. All 391 PostgreSQL-backed tests passed. Build warned on chunk size.

### Writing position review, 21 December 2026

The [Ekram Sweaters factory profile, Bangladesh, page 15](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) was reopened and inspected. The security guard sits on a wooden chair, leans forward and uses a red pen on a book in front of him. The photograph does not establish the furniture measurements, the precise record being written or a floor-specific procedure.

The previous D01 design put the E114 stool centre at (−4.90, 13.85) m and E115 book centre at (−3.90, 14.55) m relative to the building. Their plan distance is 1.22 m. The nearest corner of the 0.40 × 0.30 m book is about 0.97 m from the stool centre. The current standing pose cannot be reused as seated writing. Simply moving the stool to the standing review position would obstruct the radio approach. Check a book position within reach against the other desk objects, the seated character's knees and feet, and the E116 route. Preserve independent exit and the original timing of the crossing record. This placement fails the seated task comparison.

### D01 guard chair, 21 December 2026

22 December. Both views showed zero RGB changes during a 600 ms hold in the central chair area (40–59% across, 35–85% down). Contact stayed under the legs during sampled pan and retreat. Two furniture patches and eight foot patches sit 2 mm above the 15 mm apron. Height and opacity are design values. Tests cover alignment, pointer pass-through, disposal, contrast, columns and six-row redraw. Enlarging the book showed both marks. Small print on phones and stepped shadows remain open. See [earlier chair](../d01-high-finish.png), [new contact shading and Walk here target](../d01-high-contact.png), [adaptive Low view](../d01-touch-contact.png), [contact batch](../../../src/post-contact.js), [geometry test](../../../tests/door-post.test.js), [print test](../../../tests/door-post-print.test.js).

Before contact shading, both 11-step routes passed after a desktop Atlas timeout. Wood grain and steel were distinct but leg contact was weak. A 50 m shadow camera gives about 49 mm per sample on High and 195 mm on Low. See [844 × 390 touch view](../d01-touch-finish.png), [generated grain and coated steel](../../../src/post-finish.js), [1152 × 720 High view](../d01-high-finish.png), [shadow camera](../../../src/engine.js), [tier settings](../../../core/quality.js).

The [Ekram Sweaters factory profile, Bangladesh, p. 15](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) shows a wooden chair with a flat seat, straight legs, low bracing and a partially visible back. Its dimensions, full slat count and construction are unmeasured. The design keeps E114’s seat surface at 0.47 m and its existing centre. The review found 30 mm nominal front clearance to the walking path. Check actual body movement against each part, including newly occupied corners, during both crossings. Preserve ordinary stools elsewhere.

The [shared chair definition](../../../core/door-post.js) selects the timber option at the entrance to D01. The [mesh](../../../src/door-post-fixtures.js) has a rectangular seat, two front legs, rear posts, low braces and two horizontal slats. The previous stool’s 0.42 m depth left 30 mm between its front and the walking envelope. The 0.40 m trial chair overlapped a trouser vertex by 0.059 mm at its front edge. Shortening the depth to 0.38 m while retaining the centre increases the nominal gap to 50 mm. Neither value establishes clearance to the moving character. The photograph shows part of the back. The two slats and 0.87 m total height are design choices. The photograph also shows a pale solid desk side and a light uniform. These differences remain open.

### Writing at E115, 21 December 2026

The [Ekram Sweaters factory profile, Bangladesh, p. 15](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) shows the security guard seated on a wooden chair, leaning over a desk, writing with a red-bodied pen. The image establishes neither the writing instrument model nor the colour of the ink. The D01 pen, holder, hand angles, short strokes and timing are design choices. The practice mark illustrates a review. The visitor’s account, permissions, crossing timestamps and the identity of the person writing cannot be established by a pen stroke.

The [campus register](../../campus-register/23-visitor-centre.json) places one pen and holder under E115. E113–E120 keep their identities. The [controller](../../../src/guard-pen-duty.js) and [pen mesh](../../../src/register-pen.js) share a path. The tip must meet the page for the active visit before a mark appears. The [fixture checks](../../../tests/register-pen.test.js) and [duty checks](../../../tests/guard-pen-duty.test.js) cover selection, stale visits, contact, interrupted reviews, pause, conversations and return to the holder. The first rig trial placed part of the hand about 13 mm into the page and found contact during the return turn. The first return turn also moved a fingertip 72 mm in one frame at 60 Hz. Blending the arm and finger pose during the narrow turn cleared the desk and passed the standing movement checks at 30, 60 and 120 Hz. A separate sweep found a 6.8 mm grip gap on the exit stroke. Moving the torso farther forward kept the wrist within reach.

Both initial routes (44 frames) selected E115 from the pen and page. The [register dialog](../../../src/floor-register-dialog.js) showed two similar FP-001 marks. Revised design strokes differ in downstrokes and tails.

The revised [hand and furniture test](../../../tests/guard-seat-pose.test.js) sampled 317, 624 and 1,243 poses in each direction at 30, 60 and 120 Hz respectively. The closest writing hand stayed 7.3 mm above the page. The greatest of the three finger pad gaps was 1.71 mm or less. A hand vertex overlapped the shaft by up to 1.09 mm within the 1.5 mm design tolerance. These results describe the model only. A point flagged at 120 Hz was 29.25 mm from the holder axis, outside the 25 mm outer radius. The test now excludes the empty corners of the holder's bounding box and keeps the entire outer cylinder.

After reframing a too-central radio tap, both routes retained the off-centre and visibility requirements. Blank, partial, completed and new-pass ink, Escape, keyboard and touch Close passed at 375 × 812, 844 × 390 and 1152 × 720. See [audit camera](../../../tools/guard-radio-check.mjs), [Portrait register](../c23-register-portrait.png).

Chrome 159.0.8154.110 passed both revised routes with 45 captured frames each, keyboard walking, zero page errors and zero console errors. The [desktop view](../c23-writing-desktop.png) used high quality at 1152 × 720. The [Pixel 7 emulation](../c23-writing-phone.png) used automatic low quality at 844 × 390 with two reported threads. Mouse and touch selected E116 about 55 and 30 CSS pixels from centre respectively. On each route the [pen check](../../../tools/guard-pen-check.mjs) sampled five entry and four exit contacts, checked the nib against the page and confirmed return to the holder. The [register close-up](../c23-register-marks.png) showed two distinct completed practice marks for FP-001.

Approach, contact and withdrawal samples showed stable furniture. The pen remains small on phones. Check the chair, desk clearance and recording procedure on site.

### Seated register review, 21 December 2026

The first seated trial of the [arrival post](../../../core/door-post.js) keeps the same eight objects and their codes. The desk centre moved 0.13 m away from the façade. At that stage the book and stool shared x = −4.39 m on the west side of the desk. The radio is on the approach side. The detector, torch and whistle sit along the visitor edge beyond the open book. The wall cabinet stays where it was. Other posts kept their coordinates during this trial. All positions and timing are design values.

The first seated trial put the hand 6.6 mm into the book. During a turn in the approach the animated body entered the desk envelope by nearly 30 mm. Slower walking left the interference. The second arrangement moved the stance, stool and book 50 mm closer to the wall, leaving 20 mm between the book and the staff edge of the desktop. The guard now settles the stride before turning. A further 10 mm adjustment to the stool cleared the return turn. The resulting design centres are (−4.39, 13.51) m for E114 and (−4.39, 14.47) m for E115. The standing approach ends at (−4.39, 13.95) m. The [fixture tests](../../../tests/door-post.test.js) also check selection of the stool from the west side and occlusion by the desk from farther back.

The [guard controller](../../../src/floor-door-guard.js) starts the visit review after the register changes, independently of the card presentation. It waits for a clear route and moves along the staff side. The [seated pose](../../../src/guard-seat-pose.js) lowers the pelvis over the stool while supporting the feet, moves the hands over the book and reverses the reach before rising. A pause holds the pose. A conversation or refusal causes the guard to withdraw before walking or turning. A refused card still denies access immediately. The [duty checks](../../../tests/guard-duty.test.js) distinguish these cases from queued visits and leaving the floor.

The first [full character sweep](../../../tests/guard-seat-pose.test.js) at 30, 60 and 120 Hz found the seated soles 0.19–0.50 mm above ground, the trousers 0.56–2.71 mm above the seat and the hands about 2.36 mm above the open pages. The smallest sampled wall gap was 143 mm. These measurements compare the animation with the virtual furniture. They cannot establish real-world dimensions or guard behaviour.

Both 41-frame routes checked the reader, handle on return, refusal and keyboard crossings. Seated entry and exit reviews used a 0.568 m pelvis height. No browser errors. Speckling at the plinth and an exposed seam prompted an inset track and two jamb covers. See [visitor post audit](../../../tools/office-audit.mjs).

The final [desktop frame](../c23-seat-desktop.png) and [phone frame](../c23-seat-phone.png) show a continuous jamb beside the seated guard. Both 41-frame routes passed again with the covers in place. Neither route establishes the real door type or the arrangement of this guard post.

The [track tests](../../../tests/entrance-track.test.js) check 51 positions of the panel, handle and both labels against the post and both façade detail levels. The closed panel obstructs approach from either side and the open route clears the reserved parking space. The track centre at 12.66 m, the 3.50 m travel, the 32 mm jambs and the clearances are design dimensions. Confirmation requires an installed door schedule and a survey of both approaches.

Six groups have linked software checks (desk and chair, book, handset, guard, reader and log). Both board audits checked all six dialogs. Changed counts, missing sources and ambiguous records withdraw results. All 26 focused tests passed after separating object totals from navigation. See [status inventory](../../../server/status-inventory.js), [Status tests](../../../tests/status-object-review.test.js).

At that checkpoint 402 tests passed with PostgreSQL, both board audits passed and both tabs matched the API. The six groups covered 6 of 70 C23F1 and 6 of 662 Offices groups. None had a whole-group decision. The four sheets then had 20 open and 12 failed comparisons, including a failed badge check.

The Ekram photograph supports seated work at an open book. The initial stool differed from the photographed chair. See the later E114 chair review above. The guard reviews an automatically updated practice record. This first seated review preceded the pen trial described above. Observed local procedure and measured layout remain outstanding.

## D01 guard reach, 20 December 2026

The [Ekram Sweaters photograph, Bangladesh, p. 15](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) in the earlier comparison shows seated writing. The [Babylon Garments audit, Dhaka, p. 42](https://babylongroup.com/wp-content/uploads/2023/02/4.-SCAN-BGL.pdf#page=42) shows the desk book. Neither establishes the D01 stance, movement timing, arm reach or floor procedure. The current design has a standing review of an automatically updated practice record. The measured-site and writing checks remain open. The first attempt to reopen the Ekram PDF failed. The 21 December review below used a fresh copy.

The guard walks about 1.35 m along the staff side, turns to E115, reviews it for 3.2 simulation seconds and returns. The approach stays west of the 3.40 m doorway. The body envelope stays at least 0.59 m from the opening during the book route. The radio is 2.03 m from the normal post and 0.87 m from the book stance in plan. The [D01 training call](../office-guard-post.md#d01-training-call-20-december-2026) uses a separate stance and follows the guard’s mouth. Confirm the local radio procedure. See the [handset measurement and configuration](../office-guard-post.md#shared-post-review-20-december-2026). All distances and timings here describe the model.

Goldfish review identified limited arm extension, the near-edge detector and the need to release the pose during conversations. The upright pose left the middle fingertips about 19 cm above the page. The first lean crossed the detector during the transition. Moving the stance from 0.25 to 0.38 m behind the desk edge and lifting the hands during the transition cleared that equipment. The [animated mesh test](../../../tests/guard-duty.test.js) samples both crossings at 30, 60 and 120 Hz. Across the sampled motions, the nearest skin vertices came within 4 mm of each leaf and remained at least 28 mm above the detector where they passed over it. These are model measurements at sample times. Tests also cover a visitor in the path, conversation, a reserved approach, a paused atlas, interruption, refusal, queued crossings, disposal and switching floors.

Earlier standing pose. Both 34-frame routes showed one review per crossing, none for scan alone. Finger joints were 48–54 mm above separate leaves. The guard intercepted the radio, exit needed no scan and selections preserved book and account. Stable desk and page samples through approach, pan, retreat and hold. See [visitor-post and visitor-post-touch runs](../../../tools/office-audit.mjs).

## Check-in design, 20 December 2026
Only the practice service chooses the host response. E13 requests it and the counter relays it after waiting. Keep two records while waiting and eleven after approved sign-out. Reject premature actions and late replies from previous visits. Staff conversation grants nothing. Compare both host outcomes on site.
The server setting `PARK_VISITOR_HOST_REPLY` chooses the approved or refused exercise. A failed request can be retried at the counter. The ten-second network limit, required stop at the sofa, and four-record refusal path are simulation design choices. Riverside describes the possible instructions after consultation. Its policy does not specify an all-visitors outcome, a network deadline or a refusal record layout. The exercise leaves actual account entitlements unchanged.
## Practice badge and briefing, 20 December 2026
The approved exercise uses the first planned production stop, C2F1, and the first installed reception guide at the waiting area. Both are design assignments. The numbered badge carries the account username, issue date, destination and guide. The briefing display names the same floor and guide. It instructs the visitor to identify the site's alarm signal and muster point before entry and to report there on alarm. The sign-off board remains a separate step. No particular sound or assembly location has been verified. The guide's conversation remains shared by role. The exercise neither books a car nor adds a floor grant.
After finishing the pointer gesture before dispatch, both 42-frame approved routes opened the briefing, preserved badge on reprint, reopened it at dispatch and logged return at Security. No page errors. A reception-only account still received 403 for C2F1 before and after issue.

An isolated Chrome layout check used the built styles, a long sample username and viewports 320, 390, 430, 670 and 844 pixels wide. The control and map remained separate. The dialog opened by tap and closed by button and Escape without horizontal scrolling. Narrow screens wrap the badge number and username. These checks do not establish a physical badge, a site-approved induction or a working escort.
## Software observations on Windows, 20 December 2026
Both 24-frame refusal routes passed. Drag release over the counter and receptionist conversation preserved the journey. No page errors.
An unavailable first call retried at E14. Holding the response left two requests and two records. Refusal sent the visitor to Security. E8 denied printing, E3 closed four records with a timestamp, no badge and unchanged grants. Repeated sign-out preserved the record. Sampled feedback remained visible but steeply angled near the counter.
Both 38-frame visitor-rooms routes refused E14 and E8 immediately after E13. E15 preserved two records. E8 directed visitors to E14 for approval before printing. E3 closed the same ID after briefing, kit, practice dispatch, return and notification.
The waiting, refusal and approval plaques were legible at the sampled positions on both paths. The counter view looks up toward the ceiling and the phone header truncates the floor name. These snapshots do not establish physical-device performance, room fidelity or the behaviour of an independent host. The practice does not book a vehicle.
## Software observations on Windows, 17 December 2026
- The updated [census](https://github.com/imskriaz/workstour/blob/4e79b20/docs/evidence/building-setup-census.md) found 106 indoor objects and 22 crew contacts plus a separate floor guard. The indoor models cover 97 registered equipment items. Plaques do not operate the fixtures or complete the 16 work records.
- Chromium 158.0.8127.108 passed mouse, touch and keyboard arrival, one reader, arch, reception and tea counters, dispatch, receptionist conversation and return. Use visible targets within 9 m. A distant click stopped 0.78 m short.
- Across 22 frames per route, four sampled stops, approaches and pans showed stable views. Side plaques crowded and the phone header truncated. Fittings, lighting and motion remain open.
- Legacy geometry tests sampled patrol clearance against service plots, door and gate approaches, shuttles and deliveries at 23 sites and the compact site. C23 has no generic service plots. Recheck the two design posts, roles, movement and sightlines at current sites.
## References and limits
- Riverside Garments Ltd., South Keraniganj, Dhaka. The company's visitor checklist and procedure specify a hosted visit. They establish the published policy for this factory. [Visitor management and access control policy](https://riversidegarments.com/visitor-policy/)
- Apex Holdings Ltd., Bangladesh. Policy AHL/Admin/HSP/001/0176, revision 09, effective 30 October 2022, §20.1–20.11. Its procedure specifies which staff perform each step and distinguishes office access from production-floor access. [Health & Safety Policy](https://sustainability.apexknitting.com/files/2023/Policy/07.%20Health%20%26%20Safety%20Policy.pdf#page=50)
- J.M. Fabrics Ltd., Gazipur. The May 2024 on-site audit found missing register details and instances of several visitors sharing one badge. The report records corrective actions and their acceptance. This evidence covers that site and audit period. [SCAN security audit, pp. 37–39](https://newasiabd.com/wp-content/uploads/2025/01/6.-SCAN-Audit-Report-2024.pdf#page=37)
- Crayd Apparel Ltd., Demra, Dhaka, describes temporary PPE according to need. BPDB's 1 November 2021 visitor-control procedure documents induction, sign-off and hearing protection in designated high-noise areas. BPDB is a Bangladesh power-plant reference for those specific steps. [Crayd visitor safety](https://craydglobal.com/emergency-safety/) · [BPDB-IMS-PR-037, revision 00, pp. 2–4](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-bpdb/2024/12/9536759307e34cf981f5da8f3f271765.pdf#page=2)
- Sabah Designers Ltd., Gazipur, advertises visits and arranged transport for buyers and auditors. The public offer names the pickup origin. The boarding point inside a factory and the dispatch, driver and campus arrival procedure remain open. [In-person audit and factory visit](https://sabahdesigners.com/factory.html)
The source comparison leaves the 200-visitors-per-day estimate, groups of up to 30, fixture counts and locations, staffing, shift coverage, room sizes and waiting and walking distances as design values. The lesson keeps records in the browser for the session. The code comparison used the [journey state](../../../core/visitor-centre-journey.js), [C23 register](../../campus-register/23-visitor-centre.json), [session and travel checks](../../../src/main.js) and [gate ride](../../../src/regional-ride.js).
## Next checks
Observe one approved and one deferred or refused visit at a named Bangladesh textile site. Obtain an operator-approved entrance and waiting plan, blank register and badge, induction and route-specific PPE records, escort and shift roster, and arrival and departure procedure. For transport, observe where reception releases the group, where the guide meets the driver, when driver and passengers are logged, and which berth is used on each leg. Measure placement and clearance at the checkpoint, waiting area and berth. Then compare the same states and both directions in C23 with primary mouse clicks, direct touch and keyboard movement. Keep the layout, staffing and any unobserved branches open.

## Renderer baseline review · 22 December 2026

The [server settings](../../../server/config.js) raise the Medium shadow map from 512 to 1024 pixels per side and the pixel-ratio ceiling from 1.4 to 1.6. The [tier rules](../../../core/quality.js) keep High at 2 and 1024 and Low at 1 and 256 with these defaults. At device scale 1 the ceiling has no effect. All three tiers can reduce the drawing ratio to 0.7 under load. The Low phone capture therefore cannot demonstrate a benefit from these changes.

Chrome 159.0.8154.110 on Windows, 22 December. A focused run of the first loom-cluster D02 case from the [building audit](../../../tools/campus-buildings-audit.mjs) used the same workshop for all three views. The [automatic desktop](../workshop-medium.png) and [High desktop](../workshop-high.png) at 1152 × 720 and [emulated Pixel 7 Low](../workshop-low.png) at 844 × 390 each reported 0.86 at the hold. The desktop reported eight threads and the touch run two. All three crossed the detail boundary in both directions, selected the reader off centre and entered by keyboard. The initial 18.4 m touch approach stalled on the landing. Splitting the ground taps into segments of at most 9 m in depth passed. The [25 December recheck](../campus-layout-findings.md#c21-crossing-25-december-2026) reached the far side with one tap after traffic cleared.

Small lettering stays soft and glazing has little depth in the three holds. These views establish neither a visible improvement over the old defaults nor stable performance on physical phones. The full building sweep stopped after the second exterior. Review the D01 entrance materials, window reveals and guard desk against the referenced photographs before extending the design to other sites.

## D01 entrance desk comparison, 22 December 2026

The [Vertex SMETA report, p. 90](https://www.vertexgroup.com.bd/Report/Sedex-Dress%20World%20Limited%2C%20Vertex%20Wear%20Ltd.%2C%20Neo%20Fashion%20Limited-SMETA%204P-Annual-27%20%26%2028%20February%202023-Audit%20Report.pdf#page=90) shows the Savar security desk under a covered opening beside exposed brick and posted notices. The desk has end supports and a timber-coloured front panel with space below it. The [Ekram Sweaters profile, p. 15](https://osmangroupbd.com/wp-content/uploads/2014/05/Factory-Profile-of-Ekram-Sweater...pdf#page=15) shows a pale solid desk end with small dark fixings, a seated guard in khaki and stacked red books. The photographs show different Bangladesh workplaces.

The previous E113 had four thin steel legs and open sides. D01 combines the visible end treatment at Ekram with the partial-height front at Vertex. The far end, finish, fixing pattern and support construction are design choices. The existing OTOBI envelope remains 1.20 × 0.70 × 0.75 m. The simulated dark façade, clothing, single working register and placement differ from the examples. Neither photo verifies this site layout or its screening procedure.

Compare the [earlier desk](../e113-before.png), [High desktop](../e113-high.png) and [adaptive Low phone](../e113-touch.png). Chrome 159 on Windows passed visitor-post and visitor-post-touch at 1152 × 720 and 844 × 390 respectively. The emulated phone and mouse each selected E113 three times, opened E115 separately and completed both crossings and the next visit. Keyboard walking stopped at the desk. The six 30, 60 and 120 Hz entry and exit sweeps found no penetration of the rendered furniture. All 433 tests passed with PostgreSQL.

The phone approach, hold, pan and retreat show coarse diagonal shadow steps on the apron and paving. The desktop also shows a stepped floor shadow. These samples cannot establish continuous motion stability or performance on a physical phone. Keep the entrance review open.

## D01 guard uniform, 22 December 2026

The seated guard at Ekram Sweaters, Bangladesh (factory profile p. 15), wears long khaki sleeves and trousers with dark shoulder trim and a belt. Compare the [High desktop view](../d01-uniform-high.png) and [touch writing view](../d01-uniform-touch.png). Only the D01 guard changes. The new fabric shades, shaded belt band, cuff shaping and fit are design choices. No measurements establish the weave, tailoring, collar, belt hardware or badge. The photographed entrance and staffing remain different.

The first desktop attempt stopped before reporting. Its close view exposed openings between the sleeves and hands. The fitted mesh now closes both boundaries in idle and flexed poses at three detail levels. All 22 focused guard tests passed, including seated and radio movement at 30, 60 and 120 Hz. Chrome 159 frames at the post, held view, pan, retreat, call and writing showed consistent khaki clothing. Stepped shadows remain on the desk and paving. These samples do not establish continuous motion stability, a physical phone test or a site match.

## Object interactions, 22 December 2026

Chrome 159 on Windows opened all 70 D01 object dialogs by mouse or keyboard and in a separate touch run. The [board audit](../../../tools/status-audit.mjs) distinguishes vehicle logbook plaques from record names in Atlas. The [scene test](../../../tests/teaching-hall-render.test.js) invoked the selection handlers on all 112 room fixtures across 32 groups with practice mode off. This checks target identity and plaque assignment. It does not establish a clear physical approach to each instance.

The [visitor walkthrough](../../../tools/visitor-rooms-audit.mjs) completed the eleven practice steps by off-centre mouse and direct touch, including an early printer refusal and return of the original badge. The five indirect practice records describe the controls that update them. Fourteen other records expose their names in Atlas. E115 shows the separate floor crossing log. The pass and departure comparisons with Riverside and Apex in Bangladesh above remain open. Neither the practice steps nor the board establish physical screening, an actual host decision, escort or vehicle dispatch.

## D01 covered entrance and river landing, 22 December 2026

Vertex SMETA p. 90 shows a covered Bangladesh security checkpoint with exposed brick. Ekram Sweaters p. 15 shows pale wall construction and green and white posted notices beside a seated guard. D01 now keeps the visitor door, reader and two independently selectable notices visible at the entrance while the interior detail tier changes. The outer entrance uses a continuous pale bay with a brick pier, and the reader is on the exterior face so the opaque pier cannot hide its control.

The desktop and emulated-touch arrival audits passed after the visitor-centre site was updated to its three buildings and six floors. Both audits opened D01, named the visitor reception and transport pool, and placed the river in view from the gate. The renderer regression passed the approach and retreat detail transition, and the river landing tangent now uses normalized direction values. These checks establish software behavior only. The façade construction, dimensions, notice wording, launch placement, screening procedure and berth remain design values or open real-world comparisons because the photographs do not provide measured plans.

## Practice screening route check, 22 December 2026

The visitor practice route now exposes the installed walk-through detector after arrival and records identity, visit purpose, bag-screening outcome and belongings handling before reception. The desktop and direct-touch audit asserts each of those fields after the detector action. This is software evidence only. The Bangladesh procedure comparison remains open until a measured gate/reception layout, staffing record, observed escorted visit and exit-screening procedure are recorded.

## 21 January 2027 - main gate under-vehicle inspection mirror software review

The main-gate Under-vehicle inspection mirror was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Mirror dimensions, two-unit count, handle reach, vehicle-lane clearance, inspection lighting, guard sightline, safe handling and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate security post cabin software review

The main-gate Security post cabin was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Cabin footprint, glazing, door, ventilation, guard sightline, equipment clearance, emergency egress, weather protection and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate visitor register book software review

The main-gate Visitor register book was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Book count, page and cover dimensions, counter placement, writing access, privacy and retention controls, visitor and vehicle record fields, handoff procedure and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate gate pass book software review

The main-gate Gate pass book was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Book count, page and cover dimensions, issue desk placement, pass-number fields, writing access, retention and handoff procedure, privacy controls and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate hand-held metal detector software review

The main-gate Hand-held metal detector was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Detector count, model and scan envelope, battery and alarm controls, guard reach, bag and person screening procedure, safe handling and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate boom barrier software review

The main-gate Boom barrier was selected through its exact Object Library page. The software review now records the Bangladesh ZKTeco PB4130 reference from [Tech Land BD](https://www.techlandbd.com/zkteco-pb4130-parking-barrier), with a 6 m lane, 6 s opening or closing, 328 x 286 x 934 mm housing and 120 W supply. The Library also lists the Bangladesh ZKTeco BG1045 and international FAAC B680H alternatives with their source links. These are reference models only. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Barrier dimensions, two-lane placement, vehicle clearance, guard sightline, loop or photocell safety, emergency release, stop-safe behavior, vehicle-search handoff, staffing and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate walk-through metal detector software review

The main-gate Walk-through metal detector was selected through its exact Object Library page. The software review records the Bangladesh ZKTeco ZK-D1065S reference from [ZKTeco Bangladesh](https://www.zkteco-bd.com/product/zk-d1065s/57), including six zones, 100 sensitivity levels, a 2200 x 835 x 578 mm exterior and a 1990 x 700 x 578 mm passage. The Library lists Garrett PD6500i Bangladesh and manufacturer alternatives with their source links. These are reference models only. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Detector lane count, aperture dimensions, queue and bag-screening route, alarm response, accessible bypass, guard sightline, staffing and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate visitor pass printer software review

The main-gate Visitor pass printer was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. Printer model, pass stock, photo and time fields, issue and reprint controls, counter reach, queue handling, record linkage and Bangladesh gate comparison remain open until measured evidence is recorded.

## 21 January 2027 - main gate CCTV camera software review

The main-gate CCTV camera was selected through its exact Object Library page. Only the inventory page match is credited here. Earlier viewer checks do not establish a working installation model.

This is software evidence only. The twelve-camera count, model and lens, mounting height, field of view, overlap, lighting, retention, privacy signage, access control, blind spots and Bangladesh gate comparison remain open until measured evidence is recorded.

## Main gate register entries and scene targets, 31 December 2026

Status and Library preserve the exact fourteen Commons gate groups with their names, counts, roles, records and comparison notes. These are software and inventory checks only. Commons does not yet have measured installation geometry or a verified person model for these entries, so the viewer must keep the measured 3D and factory acceptance gates open.

## Gate reception visitor pass printer software check, 31 December 2026

The exact Gate reception Visitor pass printer group is present in the shared Commons inventory with count one, design basis and its own visitor-intake detail. Its Object Library route is distinct from the similarly named main-gate printer. This is software evidence only. Printer model, pass fields, operator reach, queue handling and Bangladesh reception placement remain open until measured evidence is recorded.

## Gate reception intercom and telephone software check, 31 December 2026

The exact Gate reception Intercom and telephone set group is present in the shared Commons inventory with count one, design basis and its own visitor-intake detail. Its Object Library route remains distinct from other reception equipment. This is software evidence only. Models, call routing, reach, privacy, power resilience and Bangladesh reception placement remain open until measured evidence is recorded.

## Gate reception reception counter software check, 31 December 2026

The Commons register lists one reception counter for visitor intake. The host-response practice at the visitor centre does not establish a working counter here. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor waiting bench software check, 31 December 2026

The register lists two waiting benches. The visitor centre has a separate sofa interaction. Seating on these benches remains unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor register book software check, 31 December 2026

One reception book is listed separately from the main gate books and the visitor register record. No writing or identity check was demonstrated on this book. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor safety kit rack software check, 31 December 2026

The register lists one rack for vests, caps, ear plugs and masks. Kit issue and return at this rack remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception phone and bag locker software check, 31 December 2026

The site standard lists 12 lockers. The visitor centre separately lists 40. No locker assignment, locking or return action was demonstrated here. Compare the installation and operating procedure on site before acceptance.

## Gate reception safety induction board software check, 31 December 2026

The register lists one briefing board. The induction sign-off is a separate record. Reading and acknowledgement at this board remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception drinking water dispenser software check, 31 December 2026

The register lists one water dispenser at reception. No dispensing or maintenance action was demonstrated here. Compare the installation and operating procedure on site before acceptance.

## Gate reception receptionist role software check, 31 December 2026

One receptionist post covers appointment checks, passes, safety kits and briefings in the register. Shift coverage and these actions remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor escort role software check, 31 December 2026

One escort post covers the walk to the host and back to the gate. The escort route and host handoff remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor register record software check, 31 December 2026

The reception visitor register has a separate Library entry from its physical book and the main gate record. No live entries were verified. Compare the installation and operating procedure on site before acceptance.

## Gate reception visitor pass record software check, 31 December 2026

The reception pass record is distinct from the printer. The register calls for the visitor, host, date and allowed areas. Issue and return remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception safety kit issue and return log software check, 31 December 2026

The issue and return log is listed separately from the rack. No reconciliation of kit issues with returns was demonstrated here. Compare the installation and operating procedure on site before acceptance.

## Gate reception courier and parcel register software check, 31 December 2026

The register provides a separate record for parcels signed for at reception. Custody and release to the recipient remain unverified. Compare the installation and operating procedure on site before acceptance.

## Gate reception induction sign-off software check, 31 December 2026

The register lists an induction sign-off separately from the briefing board. It does not establish when staff obtain a signature or release a pass. Compare the installation and operating procedure on site before acceptance.
