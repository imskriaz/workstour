# One touch pad for everything

Request 314, 26 December 2026. A phone or tablet has one pad at the bottom left. The separate View button is gone.

| To | On the pad |
| --- | --- |
| Walk, or walk backwards | Slide up or down |
| Turn | Slide sideways. While another finger drags the view, sideways steps aside. |
| Run | Slide past the edge, or switch Run on among the choices |
| Stop a walk, a conversation or reading | Tap |
| Use what is straight ahead | Tap. The knob shows a hand, and the line above the pad names the thing. |
| Change the view, run, turn round, open the atlas | Hold the middle still, or tap with nothing ahead, then tap a choice |
| Drive the car by hand | Up drives, down reverses, sideways steers, further is a faster range, letting go brakes |
| Look around from a seat | Slide |

Mouse and keyboard are unchanged: the car's buttons stay beside the park for a mouse, and the keys do the same things.

Sizes, times and turning speeds are design values in `src/pad-gesture.js` and `src/touch-controls.css`. This is an interface, so there is no factory object to compare it with.

## Checks

26 December 2026, Chrome with touch emulation on the deployment PC. No physical phone was used.

| Check | Build | Result |
| --- | --- | --- |
| `touch`: walk, turn, run, stop, choices, atlas, at 390 × 844, 320 px and sideways | release | passed, 133 s |
| `car-map-touch`: board, choose, take the wheel, drive and brake with the pad | release | passed, 59 s |
| `visitor-post-touch`: the desk at a floor door | release | passed, 176 s |
| `together-touch`: two visitors, chat and a shared ride | release | passed, 208 s |
| `cutting-touch`: the cutting floor's machines, held for detail | release | passed, 479 s |
| `drive-touch`: a drive by hand, lifts and return | before the last three corrections | passed, 256 s |
| `office-touch`, `next-touch`, `landing-touch`, `go-door-touch` | before the last three corrections | passed |
| `car-map` and `unstuck` with the mouse | before the last three corrections | passed |

A second reader reviewed the code. Three faults were corrected: a tap right after closing the choices was ignored, the focus was lost after a choice, and running began just inside the edge.

Open: a physical phone and a tablet, and Safari.
