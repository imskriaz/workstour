# Road clearance, request 302

## Specification, 26 December 2026

Nothing solid may stand on a regional road: a tree, house, pole, fence or raised field bund. Roadside scenery has no collision box, so a car cannot stop for it. It is kept off the road where it is placed.

- [One module](../../shared/road-clearance.js) answers for every road: the trunk roads, every campus's gate road and the route driven. The [campus landscape](../../src/perimeter.js), the [ride](../../src/regional-scene.js), the [live 3D map](../../src/map-terrain.js) and the [flat map](../../src/map-art.js) all ask it.
- An object keeps its whole spread beyond the 2.4 m verge. Bunds and crop rows stop at each verge and go on beyond it.
- The car keeps to the left, as traffic does in Bangladesh, 1.75 m from the centre line. It crosses to the open boom only at the two gates.
- Roads meet square. A gate road turns to cross the trunk road at a right angle, and the ground within 10 m of a junction stays open. Bends are circular arcs, none tighter than 4 m.
- A campus's roads are drawn from its fence outwards. Nothing of them shows inside a fence.
- Direction signs stand on the verge with their posts clear of the carriageway. They are the one object placed by the edge of a road on purpose, so they are measured by their posts and board and not by the verge rule.
- Nothing round a campus stands inside a neighbouring campus.
- The road beyond the fence is drawn at every campus on the network, also those far from the river.

## Findings before the change

Measured on the drawn geometry between 0.35 m and 3.2 m high.

| Where | Before | After |
| --- | --- | --- |
| Landscape round the 21 campuses, objects on a carriageway | 7 to 72 at every campus | 0 |
| 90 sampled journeys driving through an object | 22 journeys, 35 objects | 0 |
| The same journeys, objects on another road | 679 | 0 |

Causes: the campus landscape never read the road network. The ride compared trees with the bends of its own route only, and ignored other roads. The pole line stood where the gate roads turn. A fence fixed at x = -97 to -81 m, drawn for the compact park, closed the gate opening of each campus whose gate stands at x = -96 m.

The fresh review then found houses beside a frontage road that no campus but the compact park has, a gate road visible inside two fences, road surfaces within 1 cm of each other, fields drawn inside a neighbour and wires running to a pole that was not drawn. All are corrected and each has a test. The browser check also found that the Pause trip button could not resume a paused trip. It now changes to Resume trip and works.

Building a campus's surroundings takes about 40 to 48 ms on this computer, from about 22 ms before. It happens once, while the campus loads.

Fixed objects inside the fences were compared with the truck circuit, every cart lane and the gate drive at all 21 campuses. Only the gate boom crosses a lane, and it rises before a car passes.

## Roadside art

Trees have three forms: a spreading broadleaf crown, a narrow crown and a palm. A homestead is a tin-roofed house on a raised plinth with a veranda, a cook shed behind it and a clump of bananas, turned towards the road. Sizes, spacing and mixture are design values until a photographed road is compared.

## Checks

[Unit tests](../../tests/road-clearance.test.js) build the landscape of all 21 campuses, place the roadside of all 462 journeys and draw one ride and the live map. The browser checks are [`road-scenery` and `road-scenery-touch`](../../tools/road-scenery-audit.mjs).

## Open comparison

Road width 7 m, verge 2.4 m, pole line 4 m from the fence and homesteads 49 m out are design values. A search on 26 December found the LGED Road Design Standards 2021, the January 2026 Green Roads for Water guidelines for Bangladesh and the RHD Geometric Design Standards. The first two were too large to open and the third returned a missing page, so none has been compared. Read their carriageway, shoulder, tree and structure distances and compare a photographed upazila or zila road.
