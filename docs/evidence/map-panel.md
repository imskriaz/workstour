# The map's panel, made compact (request 310)

Owner, 26 December 2026: "make map panel better, it not compact and better , polish, and it shows many ooptions, make comapct so easy and understanding".

The panel is the card on the Atlas that names a campus, a building or a floor and offers what can be done there. It is an interface, so it has no factory to be compared with; its order (name, one main action, then the list) follows the place cards of ordinary street maps. Sizes below are design values, measured in the running park.

## What it must do

1. One main action for the place shown, beside its name: Go there, Call car, or Go to the next floor.
2. Nothing that says there is nothing. An empty "Comes from" or "Goes next to" and a choice with one entry are left out.
3. What is seldom wanted waits behind one line: calling the cart, the nearest landing and following a product are under **More**.
4. The sections of a floor are one line each, with the number of machines and people, and open one by one. A floor of one section shows it opened.
5. A building with a single floor opens that floor at once. Going back from it returns to its campus.
6. A chosen place is brought to the middle of what is still in view. On a phone the panel used to cover it.
7. The panel hangs from the search box as one card with it, on every size of screen. On a phone it used to be a sheet at the bottom, far from the search that filled it, and the owner asked "why search panel below". The zoom buttons take the bottom edge, in reach of a thumb.
8. Every target stays 44 px on a touch screen, no text is smaller than 11.5 px, and the panel keeps the same left and right edges as the search box (request 301).
9. The front page's map keeps its rules: no way into a campus, no floor inside.
10. The zoom buttons and keys hold one point of the screen for a run of presses: the place last brought into view, or the middle of the clear part. A panel that opens or closes on the way cannot slide the place under it.
11. A chosen campus stays chosen at any zoom, so its card does not vanish on the first press and return later. "Show all campuses" still puts it away.

## Before and after

At 1280 × 800 on the Offices campus. A control is anything on the map screen that can be pressed or filled in.

| Panel            | Before                                   | After                                                     |
| ---------------- | ---------------------------------------- | --------------------------------------------------------- |
| Width            | 340 px                                   | 300 px                                                    |
| Campus | 492 px high | 338 px high, 436 px with More open |
| Visitor centre   | a list of one floor, then the floor      | the floor at once                                         |
| Visitor reception | 686 px high, five sections all written out | 317 px high, five lines that open |
| A campus of 20 buildings | 686 px high | 400 px high, the list scrolls |
| Place on a phone | under the panel or the map's buttons     | in the clear part below the panel                              |

Also corrected: "1 floors", names cut short after one line, a large green disc over the middle of an open floor, and a lone full stop under "Outdoors on this campus" in the map's key where a campus has no yards.

## Fresh review, 26 December 2026

A reviewer who had not written the change read it against the list above and found eleven faults. All were corrected:

- On a phone a chosen place came to rest beside the clear part of the map when zoomed in, and on a phone held sideways it could be under the panel.
- A floor with one section scrolled its own top out of sight when it opened.
- A one-floor building still listed its one floor when it was found by search or by zooming.
- A locked floor still wrote every section out.
- After zooming to another campus the search box kept the old campus's name.
- The panel's head and section lines were too narrow at 320 px, and "Go" was too narrow a target on touch.
- "More" named the cart for visitors who have none, and section names were no longer headings for a screen reader.
- Five browser checks still expected the old panel.

## Second fresh review, 26 December 2026

The changes made after the first review (the panel on the search box and the zoom rules) went to a second reviewer, who found five faults. All were corrected:

- After a press on a campus the zoom buttons slid it off screen on a desktop and a phone held sideways.
- On a small map wider than it is tall, a chosen place could sit under the panel.
- Turning the phone or switching between 3D and Layout could move the chosen place under the panel.
- On an upright phone the card could cover the point the zoom buttons hold. It now ends above the middle of the screen.
- Moving off a campus with a one-floor building open cleared the card and the search box.

## Found by the long campus check, 26 December 2026

- **On a phone a campus slid under its panel.** Zoomed far out, the edge of the park holds a chosen campus short of its place below the panel. The zoom buttons then worked about the empty place and pushed the campus up under the panel. They now work about where the campus stands.
- **The 3D map did not come back.** In the long run with a mouse the 3D drawing stopped and the map stayed flat with its 3D button switched off. The map now asks for the drawing again after a second, and gives up at the third loss. What stopped the drawing in that run was not recorded; the computer was short of memory.

## Checks

[Unit tests](../../tests/map-projection.test.js) hold where a chosen place comes to rest on a desktop, an upright phone and a phone held sideways, and [when a section's name is shortened](../../tests/section-register.test.js). [Camera tests](../../tests/map-camera.test.js) hold the zoom point through a run of presses, a turned phone, a changed view and a place held back by the edge of the park. The browser check [`campuses`](../../tools/campus-audit.mjs) takes the 3D drawing away and waits for it to return. The browser check [`next`](../../tools/next-audit.mjs) holds the panel's height and that More starts closed, with mouse and touch.

On 26 December 2026 `campuses` and `campuses-touch` passed all 21 campuses, 27 steps each. `map-entry`, `map-layout`, `next`, `landing` and their touch versions passed on the same files.
