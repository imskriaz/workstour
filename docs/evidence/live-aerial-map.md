# Home and Atlas maps, search and entry

7–9 December 2026 · Chromium 158.0.8127.108 · requests 132–135, 146–151, 154, 156–159. These tests used a 22-campus build starting at Cotton spinning. Current totals are on the [board](../STATUS.md#checked-today). [Original map audit](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/live-aerial-map.md) · [Layout and marker measurements](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/front-page-and-map-markers.md)

The earlier Tour Factory preview informed the aerial view. Three.js projection tests cover park, campus and raised-floor alignment. The exterior and delivery routes reuse park geometry. Scenery, stage colours and regional grouping are design choices. See [building comparisons](campus-building-forms.md).

## Browser captures

- On 7 December at 1920 × 960 adaptive medium and 1440 × 900 high, mouse and keyboard selected campuses, buildings and exterior floor references and returned to the overview. Layout survived unavailable and lost WebGL. [Home](aerial-map-home-high.jpg) · stationary and pan frames in `test-results/landing-high-map-*`.
- Pixel 7 emulation, 390 × 844, automatic low (2 GB). Tap selected Jute. Keyboard selected a building and floor without exposing interiors in either mode. Fixed-camera frames held geometry steady with rougher stair and façade lines.

## Entitled atlas cutaway

Desktop high and touch adaptive medium visited every campus in that build and checked the compact 64-floor park. [Jute receiving](aerial-map-jute-floor-high.jpg) moved between stationary frames. Layout preserved the camera and showed two bench positions and the door. Weaver saw only the F02 exterior. A stalled register response left the newer selection intact. See `test-results/campuses*-floor-*`.

## Search and markers

- The interaction follows [Google Maps search](https://support.google.com/maps/answer/3092445?hl=en). On 8 December, `map-entry` covered arrows, Enter, code lookup, tap, Find, clear, empty and missing results, Escape and outside dismissal. Home animated to the chosen campus. Atlas Site restored the local view. At 320 px search, the panel and Call car fit. A stale campus/floor URL with a cookie led to the gate after browsing Jute and choosing a different floor at checkout.
- Searching “dye” on Home and Atlas returned labelled results up to 56 px high. Tab reached All, Enter selected and Floors filtered. Escape restored the committed campus. [Phone filters](map-search-kinds-phone.jpg) · [desktop panel](map-place-panel-desktop.jpg). The panel stayed within 280 px and 31% of the map. Equipment opened its station on a granted floor. Undrawn records carried “Campus register”.
- On 9 December, `landing`, `map-entry`, `campuses`, their available touch variants and `campus-process-links` passed. Home and Atlas opened in 3D with 22 coded pins, no legend, [one-line campus titles](map-campus-title-3d.png) and a disabled toggle without WebGL. Layout retained camera position. Headless Chromium checked overview, zoom and Layout at 320, 360, 390, 768, 1024, 1315 and 1920 px. “Woven fabric” moved from −3 to 15 px clearance at 390 px and yielded to other labels at 320. [1315 px names](map-names-edge-desktop.png)

## Layout and motion

[Early desktop](front-page-desktop.png) · [phone](front-page-phone.png) · [section reveal](front-page-reveal.png) · [3D desktop](home-hero-desktop.jpg) · [3D phone](home-hero-phone.jpg)

At 1280 × 800 the sequence from 80 ms to 1.6 s and six scroll steps included two identical rest frames. Reduced motion showed all content immediately. At [661](home-hero-661.jpg), 768, 900, 1024 and [1100 px](home-hero-1100.jpg) by 820, margins equalled gaps (26, 31, 36, 41, 44 px) with no page overflow. The 620 px map left empty bands and clipped search hints at the two narrowest widths. Pin fades during pan and weak physical phones remain unchecked.

### Pedestrian approach

The Cotton spinning gate datum is at `(-78, 0, 118)` in campus metres. The
pedestrian posts stand at `z = 123.6`. On this build sign-in started at
`(-75.8, 0, 124.6)`, one metre south of the posts and inside the existing
paved apron. The opening faces north toward reception. Two painted lines
mark the walking lane, including in a narrow phone view. These are park
design dimensions. Explicit campus fixtures use their gate datum in the
audit build. An occupied shuttle arrival uses its existing destination berth.

The production `map-entry` audit passed on 8 December in Chromium
158.0.8127.108. An off-center mouse click and a direct phone tap crossed the
lane. Desktop arrow keys also crossed in both directions. Both devices
physically selected the receptionist. The audit captured stationary, crossing
and turning frames at desktop high and adaptive low quality. The regional
audit uses the visible walking surface to reach the curb and operate the
car's boarding target. An additional desktop and direct-touch check crossed
the lane, reached the gate curb by selecting the ground and boarded the same
car before it began its regional trip. The local reports are
`test-results/public-gate-pickup.json` and
`test-results/public-gate-pickup-touch.json`.
