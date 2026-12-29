# One panel for all information (requests 320, 321, 323 and 324)

Owner, 26 December 2026: "remove such board, instead use chat panel to show more info and details as tabs so user get academic and professional details and animations flows on selection, as well where apply allow show controls like dismanatle , xray (operation animation) and all other which needed", "i mean this type panel" (the chat window) and "add rule, this panel we use for all type of info delivery so intergated one panel".

## Scope of the draft

The reusable modules and teaching notes are checked separately from their connection to the park. The following describes the intended experience in the working copy. The public park has not switched to this panel.

## What the visitor gets

1. The hanging name boards are gone from every hall. A press on an object opens the panel at the lower right and leaves the view on the object, turned a little so that the panel does not cover it. The visitor can go on walking.
2. The panel is one window with tabs. The selected object's tabs come first, then Nearby, the group, private conversations and the crew member being spoken to. A new message marks its tab and never replaces what is being read.
3. The tabs and what is in them follow the object (request 324: "It is then the tabs and contents as per relevancy. I just given some idea, but you make it from scratch", then "About be a summery tab", "At a glance"). Request 330 renames the first tab **About**. It retains the opening sentence, main figures and controls. The others depend on the kind:

   | Kind | Tabs after About |
   | --- | --- |
   | Machine | The work it does, under its own word (Stitch, Press, Cut, Plot), then Parts, Setup, Faults, Learn |
   | Instrument | Test (or Measure, Compare, Scan), Result, Setup, Parts |
   | Emergency equipment | Use, Checks, Learn |
   | Workplace | Tasks, Setup, Learn |
   | Rack, drawer, shelf | None. One page, and the object's name stands where the tabs would be |
   | Form, book | None. The page itself comes first |

   A tab with nothing to say is left out. Sources fold away at the foot of every tab, under the numbers used beside the values. Chat has a tab only while there is a conversation.
4. The controls stand beside the object's name, each in the tab it belongs to, and differ from object to object. They act on the object in the park. Leaving it or closing the panel puts it back as it was.
   - Any machine with something inside: **Run** at three speeds, **X-ray** (the covers become clear and the parts inside show), **Take apart** (after it has been stopped and isolated, the assemblies move apart, each with its name).
   - A test instrument: **Test a sample**, and the reading is worked out in the panel.
   - A light box: **D65**, **TL84** and **UV**, and the same two swatches seen under each.
   - A scanner or a reader: **Scan**, and the record that opens.
   - A fire extinguisher: **Practise**, one step at a time.
   - A rack, a drawer or a cupboard: **Open**, and what is kept where.
   - A register or a form: **Turn the page** and **Show an entry being made**.
   - A computer: **Show its screen**, with the work done on it.
   A kind of object names its controls in its note. One control is written once and serves every kind that names it.
5. Everything works by mouse, by one finger and by keyboard, and is read out in order by a screen reader. With reduced motion the flow steps on a press instead of by itself.

## Where it lives

| Part | File |
| --- | --- |
| The window, its tabs and what may show in it | `src/info-panel.js` |
| Which tabs, contents and controls each kind has | `core/object-tabs.js` |
| The selected object, and the blocks its tabs are drawn from | `src/info-subject.js`, `src/info-blocks.js`, `src/info-flow.js` |
| Machines with their moving parts | `core/machine-models/`, `src/machine-model.js` |
| Run, X-ray, take apart, follow, on the object itself | `src/object-inspection.js` |
| What is known about each kind of object | `core/object-notes.js` and `core/notes/` |

A note is one record for a kind of object, found by the object's register name, and reused on every floor where it stands. An object without a note shows its register facts and says that its notes are not written yet.

## Honesty

A setting, a formula or a fault without an opened source is not written. A size without a measured source says design value. X-ray and take apart show the parts that are drawn. Where the inside of a machine is a simplified model, the panel says so.

## What was made more compact (request 323)

Measured on the panel alone at 390 by 844, a phone upright, on the lockstitch sewing machine:

| | First version | Now |
| --- | --- | --- |
| Height of the window | 520 px | 310 px |
| Rows above the text | 3 (tabs, name, controls) | 2 (tabs, name with its controls) |
| Row of tabs | ran off the edge | all in sight |
| The six steps | a list of 6 rows, about 300 px | one rail and two lines, about 100 px |
| Sources | a tab | one folded line |

Touch targets stay 44 px high and the smallest text 12 px.

## Floor departure review · 27 December 2026

The pending local panel must release the old machine when the floor changes, even under an active chat tab. A delayed register or teaching note must not reopen the panel or turn the camera. A later selection may already belong to the next floor. Release the old inspection by identity even if the codes match. Reuse the existing tab fallback. This needs no additional control or screen space.

Four local tests passed for late register replies, pending departure, same-code replacement, a hidden object during chat, closure and disposal. Five teaching-note tests passed with door posts, records and the site standard included. The same run covered four machine-model checks and ten object-kind checks, 23 passes overall. These are software checks. Repeat the C23F6 walk with mouse, touch and keyboard, check camera movement and focus during chat and inspect the installed machines before acceptance.

## Startup and release boundary · 27 December 2026

The fresh review identified stale selections, inspections hidden behind chat and disposal during a pending reply. The tests above exercise those paths. The isolated copy passed all 12 tests for module imports, note matching and the inspection lifecycle. The library contains 69 notes. See the [guard post](object-notes-guard-post.md) and [Sample room](object-notes-sample-room.md) for limits on coverage.

Chrome 159 initially timed out before both C23F6 trials. A repeat captured a reference error in the crew tab callback during registration. The working copy initialises the conversation first. The panel defers rendering while hidden, which also avoids laying out unused tabs. This adds no controls or screen space. Engine wiring, the crew and visitor chat changes, scene changes and their audits remain together in the working copy.

Both desktop and emulated touch then reported door arrival, a card read, door opening and entry to floor 550 (C23F6). The original diagonal stopping point returned no walk through the park solids. A nine-position route check found a clear path from the entry to the aisle 1.9 m in front of C23F6E67. This is a test position in the design layout. It establishes no actual factory clearance. The audit keeps the ordinary door, movement, occlusion and camera checks.

The front aisle was walkable but the partition obscured the machine in both frames (1152 × 720 and 844 × 390). Neither press opened a panel. The next stand is 1.2 m behind the station, reached through the opening by the central aisle. Desktop uses High and touch uses the automatic quality setting.

## Camera layers · 27 December 2026

On the rear route the first High Chrome trial passed five sets of assertions including keyboard re-entry and return to the landing while running. Screenshots failed review. The machine vanished on Run and its labels were absent after Take apart. The panel occupied 16% of the viewport and a redundant prompt crossed the lower edge. The draft now suppresses that prompt while reading.

An indoor camera sees layer 1. The hall had already set the layers on its children when the new meshes were attached. The regression in tests/machine-models.test.js reproduced mask 1 instead of 3. The replacement parts and newly created labels now inherit their hall’s mask. The four machine tests passed after correction. The inspection library includes three simplified teaching models and the means to set aside only the selected machine in a batch. No production hall chooses those models in this isolated change. Machine construction, material motion and isolation still need source comparison and physical review.

## Live X-ray · Request 326

Opening X-ray on an assembled teaching model should immediately show the working cycle through its covers. Keep Stop and Run available. Selecting a step should pause at that moment. Opening the parts view must never start a dismantled machine. Verify movement over successive frames in Chrome and with the model tests. Reuse the existing controls.

## Adjustable inspection · Request 327

Use one compact range per applicable action in the existing panel. A tap on the labelled action still runs or stops, shows or restores covers, and separates or joins. The range adjusts playback speed, transparency or how far the parts move out, including intermediate distances. A nonzero separation stops motion. Returning to zero requires a deliberate restart. Check live drag, touch, keys, focus and the actual model, including part positions that must stay still while paused. These are visualisation settings.

The two fresh reviews identified early restart during Join, a step rail that could drift during Stop, interruptions during a slider drag and a crowded strip. The working model uses real separation and its target to interlock all movement. Moving a slider cancels automatic separation. The active range stays mounted while input changes. Stop holds the shaft and rail together. A direct press on X-ray starts a fully joined model. Adjusting the opacity while paused keeps it paused. Cycle speed is a multiplier of the slow teaching cycle.

All 15 focused tests passed across notes, panel lifecycle and the three models. Tests measure the cover offset at 1, 25, 50, 99, 100, 67 and 10 percent, actual opacity and shaft displacement, pause, release and restart. The first High walk timed out at the room opening after nine seconds on one leg. The repeat allows 30 seconds with the same path and arrival checks. Before adding sliders the adaptive 844 × 390 sequence showed motion through the covers but the separated labels crowded each other. The revised design labels only the selected part beside the model, and retains the full list in Parts. The three action buttons and ranges share one strip. No additional window or tab.

## Atlas and the touch pad · Request 328

Move the existing Atlas opener next to the pad, directly above it in portrait and to its right in landscape. Align the information panel to the right with a safe edge inset. Test both orientations while the inspection controls are visible and confirm the Atlas opener still responds. No new controls.

The 844 × 390 adaptive trial placed [Atlas beside the pad](inspection-landscape.jpg) with the panel 8 px from the right edge. The [50% separation](inspection-half.jpg) and [54% transparency at 1.5× teaching speed](inspection-xray.jpg) frames show the controls acting on the machine. The first 390 × 844 rotation put Atlas above the pad and left the machine at the old landscape angle. The new resize check keeps the selected head above the panel unless the visitor has taken control of the view. Repeat before accepting portrait.

## Short labels · Requests 330 and 331

About keeps the summary and controls. The lockstitch tabs are About, Stitch, Parts, Setup, Faults and Learn. Other subjects use the relevant task, for instance Scan, Plot, Rinse or Fit. Register opens the floor entry register. Nearby, Group and Chat are already short. A person keeps their name to distinguish conversations. The note tests check distinct one-word labels across the 69 notes and retain the original tab keys. Shorter labels leave more room in the existing strip without reducing text or target size.

The 844 × 390 touch run before the label change passed six stages, including keyboard control and departure. On the next run the walker stopped 31 cm from the last waypoint after six corrections. The audit now stops correcting on entering the same 30 cm arrival radius used by the final assertion. Neither the permitted clearance nor the visitor path changed.

The updated [desktop panel](inspection-desktop.jpg) at 1152 × 720 shows all six labels together on High in Chrome 159. Compare the [initial X-ray frame](inspection-motion-start.jpg) and [later frame](inspection-motion-end.jpg). The needle and take-up positions change while the housing stays transparent and the panel stays in place. These are slowed teaching models. The sequence does not establish a measured production speed, complete thread path or factory isolation procedure.

The six High desktop stages passed in 228 seconds on Chrome 159. An off-centre click selected C23F6E67. The mouse adjusted speed, transparency and separation. The keyboard moved the separation one step and returned the parts with Home. Stop held the motion, a stitch step stopped the hook, and returning to the landing cleared the inspection. No page errors were recorded.

The phone repeat passed all six stages with the new labels. Atlas and the pad have an 8 px gap in either orientation. The panel has an 8 px right inset. With the portrait panel open, the first revised camera kept the needle on screen but clipped the raised cover at the top. A further change aims at the upper mechanism and allows a wider lens above the panel. The control strip stays joined.

The wider [portrait frame](inspection-portrait.jpg) at 390 × 844 shows the raised casing, needle and work surface above the panel. The [matching landscape frame](inspection-half.jpg) at 844 × 390 uses the same 50% separation. All six tabs fit in each orientation. The exposure and position of small moving components still need comparison with real footage.

## Checked release scope · 27 December 2026

After the interruption, the final adaptive Chrome report showed six passes and zero page errors. The two interrupted files passed all 24 tests separately. A fresh npm run check on the isolated library and touch layout passed formatting, lint, 497 tests and the production build. Ten PostgreSQL checks skipped because the test database URL was unset. Vite warned about the size of the renderer chunk. The browser reports cover the integrated preview. The separate release copy includes the reusable modules, layout, tests and evidence. The engine, hall and conversation integration remain in the working copy. No factory comparison is closed by this check.

## Bottom panel and longer sliders (332–333)

The initial EGM Lite trial was limited to the panel stylesheet. The later camera adjustment and panel redesign each received a fresh review. Give each action and its range one 44 px row. Dock the portrait panel at the safe bottom edge and make the covered walking controls unavailable until it closes. Keep the landscape pad and Atlas alongside the panel where space permits. Check the three target sizes, rotation, input and restored controls in Chrome. These are interface dimensions.

The first touch pass measured 240 × 44 px ranges at 390 × 844 and 246 × 44 px at 844 × 390. On rotation the panel reached the bottom inset, but the head left the view. The panel top now sits 102 px below the midpoint and the old camera rule treats the midpoint as clear. A fresh review covers the proposed camera adjustment and the resize check.

## Compact panel layout (334)

Replace the side labels with small labels above full-width ranges. Keep actions directly available, the reading area scrollable, and each input at least 44 px high. Review tabs, heading, summaries, lists and chat together. Retain the single panel and its subject-specific controls. Check desktop and both phone orientations, including the rotated machine view.

The fresh layout review called out focus order, preserving native controls during updates, using host-relative measurements, and restoring the navigation controls on close. The rebuilt panel puts the action row first in both visual and keyboard order, then each label, value and native range. The labels sit in the upper part of the 44 px area and pass input through. One scroll area holds the controls and content beneath fixed tabs and Close. The project instructions now require this compact layout. The separate framing review asked for an object-only correction with checks after a manual turn. Six focused framing and lifecycle tests passed.

The first label-above-track run restored the head in portrait. Chrome drew each native rail about 8 px above the thumb because it centred the rail in the padded input. The repeat uses a 4 px rail and a centred 16 px thumb, keeping the 44 px input and native keyboard control.

All six stages of the first compact touch run passed. At 390 × 844 the ranges measured 352 × 44 px, the selected head projected to (228, 315) and the panel began at y=524. The untouched heading changed on rotation. A manual turn to 2.254 radians stayed there after rotation. Closing the panel [restored both controls](inspection-restored.jpg). The visual alignment repeat remains separate.

The new input regression test verifies button order, 0%, 52% and 100% values and input identity after an action. Together with camera and lifecycle tests all seven passed. The [High desktop view](inspection-desktop.jpg) shows centred tracks at rest, with the title, actions, ranges and lead sentence in view.

Chrome 159 High at 1152 × 720 passed six stages with no page errors. All three range inputs measured 358 × 44 px. The [About view](inspection-desktop.jpg) and [Parts at full separation](inspection-apart.jpg) show centred thumbs at 0%, 87% and 100%. The keyboard checks now wait for the reported selection and verify the visible tab as well. The earlier failure read About while the final screenshot and report both showed Stitch.

The aligned repeat shows a [352 px track in portrait](inspection-portrait.jpg) and [358 px in landscape](inspection-landscape.jpg). The three labels and values are 12 px above their tracks. The small action row replaces three side columns. The same phone run shows [live X-ray at 54% and 1.5×](inspection-xray.jpg).

The final Chrome 159 adaptive run at 844 × 390 and 390 × 844 passed all six stages with no page errors. The head projected to (230, 318) above the portrait panel at y=524. A manual turn stayed at −3.886 radians. The 10 px bottom inset kept the panel over the walking controls until closing. Direct touch, mouse and keyboard were checked on the Sample room lockstitch machine. Chat and the two knit machine routes remain separate checks. These frames establish software behavior in the integrated local preview only.

Release check on 27 December 2026. The isolated panel and camera modules passed the record check, formatting, lint, 500 tests and the production build. Ten PostgreSQL checks skipped because PARK_TEST_DATABASE_URL was unset. Vite warned that the renderer chunk exceeds 500 kB. The Sample room browser audits use the integrated preview, including the local engine and hall changes. Recheck chat and the two knit machines before releasing that integration.
