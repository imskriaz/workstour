# Regional shuttle journey

The 7–8 December 2026 Spinning to Jute mill trial measured 1,306.91 m in the park model. [Square junctions and left-hand driving](road-clearance.md) made the road 1,384.91 m on 26 December. The
alignment, gate offsets, roadside plots and scenery are design values. The ride
used the campus shuttle's top range, 6.2 m/s, and slows on the gate approaches.
The route followed connected centre lines from the departure berth to the
arrival berth. The same rendered shuttle carried the visitor along the route.

## Browser observations

On 7 December 2026, Chromium 158.0.8127.108 passed the isolated journey audit at
1152 × 720 with high render quality and at 844 × 390 with Pixel 7 touch emulation
and adaptive quality. Each run reopened the source site with its existing
signed-in session, requested the shuttle through the visitor atlas, walked to
the curb by keyboard, and boarded using the physical sign by mouse or direct
touch. At 66, 523, 981 and 1,268 m the visitor was still seated and the source
page remained active. The destination opened with the shuttle at the Jute mill
gate berth and the visitor aboard. Each run stepped onto the curb with the
same session. Both reports logged zero page errors.

Frames show marked pavement, fields, water, trees and the gate. Release audits delayed the arrival session request until the exact destination berth. The occupied cart braked, waited and resumed from the atlas. These runs used a page handoff. Current [journey audits](../STATUS.md#browser-audit-catalog) start at Offices.

| Evidence | Desktop | Emulated touch |
| --- | --- | --- |
| Browser report | `test-results/regional-journey.json` | `test-results/regional-journey-touch.json` |
| Road sequence | `test-results/regional-journey-road-{5,40,75,97}.jpg` | `test-results/regional-journey-touch-road-{5,40,75,97}.jpg` |
| Destination berth | `test-results/regional-journey-physical-arrival.jpg`, `test-results/regional-journey-arrived.jpg` | `test-results/regional-journey-touch-physical-arrival.jpg`, `test-results/regional-journey-touch-arrived.jpg` |

The original 22-site geometry test checked 462 ordered public campus pairs for connected
routes, exact berth endpoints and headings, increasing travelled distances,
and clearance from directory boards on the gate approaches.

On 8 December, the production high-quality desktop and adaptive direct-touch
audits passed Cotton spinning to Jute mill and back, 1,306.91 m each way. The visitor signed in at
the public entrance, rode and paused the same shuttle on both legs, and
called the return while aboard at the Jute gate. The audit sampled the
positions along both model routes, held each scene at the exact arrival berth,
then checked the occupied shuttle and the original login after handoff. The
URL returned to the park entrance path after both transfers. The visitor
stepped onto the Cotton spinning curb at the end. The reports are
`test-results/regional-round-trip.json` and `test-results/regional-round-trip-touch.json`.
The high-quality image at 75% of the return shows a generated roadside
building close to the pavement. Clearance of generated roadside buildings,
manual driving, factory realism and traffic at other gates remain open.

```powershell
node --test tests/region-road.test.js
npm run audits regional-journey regional-journey-touch
npm run audits regional-round-trip regional-round-trip-touch
```
