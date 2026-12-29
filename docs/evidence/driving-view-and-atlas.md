# The bars, the car's navigation and the atlas, redesigned (requests 317 to 319)

Owner, 26 December 2026: "Buttons not compact, as well unnecessary buttons, redesign wnd to end top right abd left" (with a picture of the driving view), "Same redesign car navigation scratch" and "Same atlas panel from scratch, redesign, not good at all".

All three are interfaces, so they have no factory to be compared with. Their order follows the car navigation screens and street maps people already use. Sizes and colours are design values.

## The bars

1. **Top left: who and where.** One button holds the pass's colour and the name of the place, and opens the account menu. Beside it stand only what matters now: the next floor of a tour, a way out when stuck, the practice pass.
2. **Top right: what is being done.** In a car, a steering wheel (take or give back the wheel, lit while the visitor drives) and Exit. Then the people here and the chat. On foot, only those last two.
3. **Gone:** the "i" button and the view button, now lines in the account menu (the V key and the touch pad still change the view), and "Car map", because the car's own screen is the map.
4. **A trip to another campus** is one strip in the row of the bars: where the car is going, one button for its pace (1×, 2×, 4×) and Quick. It is as high as the bars, so the road and the car's own map stay clear. On an upright phone it stands under the bars.
5. **Driving with the mouse** uses a small block of nine keys in the lower right corner. On a phone the pad drives, so the block is not shown.
6. Every target is at least 44 px on a touch screen. Every icon has a name for a screen reader and a tooltip.

## The car's navigation

1. A daylight map in the manner of car navigation: pale ground, white roads, blue river, one colour for a building that opens, a pale one with a padlock for one that does not, amber for the place the car is going to.
2. The route is one thick blue line, grey where the car has been. The car is a white disc with a blue arrow. A red pin marks the goal.
3. Two plates only: what is asked or where the car is going at the top left, and the key between this campus and the whole park at the top right. On a trip the distance left stands at the lower left.
4. The floors of a building open on a card beside it, code and name, with a padlock on a floor off the pass. The card keeps clear of the car where it can.
5. No code is ever cut short, no two names touch, and no text is smaller than 2.4% of the screen's width. Contrast is at least 4.5 to 1.

## The atlas

1. One card at the top left. Its dark head holds back, the name of the place, where the visitor is, and search. Search opens over the head and closes back to it.
2. A list line is a code plate, a name and a count. Nothing else.
3. One amber action at the foot of the card for the place shown, always in view while the list scrolls.
4. One column of buttons at the right: close, 3D, more; and at the bottom here, closer, further. Calling the cart, the nearest landing, following a product and the key to the lines are under "more".
5. A building's code on the map is never smaller than 12 px. It is left out only where the roof is narrower than the code.
6. The front page's map uses the same card.

## Checks

27 December 2026. The isolated navigation copy passed map layout and entry, shared visits, travel to a door, manual driving, both regional journeys, desktop and touch status, all 21 campuses by mouse, the car map, next step, road scenery and office. The campus run took 3,116 seconds. The two test groups passed 483 tests and skipped ten database checks. The full release check stopped on formatting in the car map. Its formatting is now corrected.

The high-tier mouse route through the visitor centre recorded arrival at C23F1E3. The next selection saw walking ground instead of the walk-through detector. The failure frame shows the aisle through the open arch. On retry the audit approached from the shared aisle, selected the solid crossbar and observed screening. It then incorrectly required a host-call entry at the detector. The [journey](../../core/visitor-centre-journey.js) keeps screening separate until reception calls. The [audit](../../tools/visitor-checkin.mjs) now checks the screening visitor, purpose and time against arrival, confirms the record list is unchanged and still requires the telephone to log the call. This is a test correction only. No added control or panel takes space. The aisle approach and crossbar target are test positions, not factory measurements.

Compactness review found that search filters lost 8 px of their touch height, two labels used 11 px, and the trip strip could clip its controls from 601 to 640 px. The working copy now uses 44 px filters, 12 px labels and the second row through 640 px. Repeat both map routes and the trip at 620, 844, 390 and 1152 px before releasing those changes. No physical phone was used.

### Screening retry · 27 December 2026

The corrected `visitor-rooms` audit passed in 432 seconds on Windows in Chrome 159.0.8154.110 at High, 1152 × 720. The local navigation build in `C:/Projects/tour-release` saved 43 frames and reported no browser errors in `test-results/visitor-rooms.json`. The keyboard crossed the entrance. Off-centre mouse selections reached all six cameras, arrival at C23F1E3, screening at C23F1E1 and the reception conversation. The telephone then logged the host call. The printer refused early issue. Approval, the briefing, safety kit, amenities, dispatch, kit return, notification and return of the original badge all passed. Account grants were unchanged.

The screening confirmation and emergency instructions were readable in the saved desktop frames. The test changes add no UI. The separate touch route, narrow layouts and comparison with a measured Bangladesh site remain open. These results do not establish the real screening procedure or release the navigation or panel drafts.

The isolated repository check passed after the audit and unit-test corrections. Formatting, lint, 480 tests and the build passed. Ten database checks were skipped. The existing bundle-size warning remains.
