# The car's screen is a map, request 308

## Specification, 26 December 2026

The owner asked for the screen in the car to be a map only. A visitor selects where to go, there or in the Atlas, and the car goes.

- The [screen](../../src/cart-screen.js) holds the map, the name of the place it is going to, and one key that changes between this campus and the whole park. It has no other controls.
- **A building.** One press sends the car there: to the lowest floor on the visitor's pass, or to the building's door when the pass opens none. A building with several floors opens them beside it on the map, and one more press changes the floor. Where the car already stands at the building, it waits for the floor. A floor off the pass is refused and the car keeps to its trip. A floor bought during the visit is served at once.
- **The gate.** One press takes the car to the campus gate.
- **Another campus.** One press on the map of the whole park starts the same trip, with the same check of the pass, as one chosen in the Atlas. The screen says while the pass is being checked, and a later choice calls the check off. Until the car is through the gate, another place can be chosen instead, and a press on this campus gives the trip up. The visitor then stays aboard. On the road the car finishes its trip first and says so.
- **The Atlas in the car.** A campus, building, floor or search result selected there sends the car at once. Zooming, dragging and the links from one floor to a related one only look. On foot the Atlas works as before.
- **The other controls** moved to the [bar over the park](../../src/ride-bar.js): the car's map, Drive and Automatic, Exit cart, Pause and Resume trip, the pace of a trip, and the pedals, steering and speed ranges while driving. They are ordinary buttons, so a screen reader and a keyboard reach them. A press on the steering wheel also takes the wheel and gives it back. A place chosen while driving sends the car back to its lane first, and the wheel can be taken again until it is there.

One function places everything that answers a press, and drawing, pressing and the tests all read it.

## Checks

[Unit tests](../../tests/cart-screen.test.js) press every building, floor and campus on the maps of all campuses. The browser checks are [`car-map` and `car-map-touch`](../../tools/car-map-audit.mjs). The older car checks `shuttle`, `drive`, `office-cart` and `together` use the same map.

[Command tests](../../tests/campus-shuttle.test.js) hold the order of choices: a floor off the pass, a floor bought during the visit, a campus followed by another choice, a trip given up, and the wheel taken back.

On 26 December 2026 `car-map` and `car-map-touch` passed on the released files. One run of `car-map` had failed because it read the Drive button before the bar's next refresh, a tenth of a second later. The check now waits for it. `shuttle`, `drive`, `office-cart`, `together` and `regional-journey` passed earlier the same day, before the last two map corrections.

## Fresh review, 26 December 2026

A reviewer who had not written the change found nine faults in the code. The main ones were that Automatic replaced the place just chosen, that a slow pass check could override a later choice, that a floor bought during the visit was refused, and that giving up a trip had lost its control. All were corrected before release. Three were chosen behaviour and are now written above.

## Real-world comparison

Car navigation screens commonly show a full map, take a pressed place as the destination and keep driving controls off the map. No screen of a named factory shuttle in Bangladesh has been compared, so the screen's size, colours and wording are design values.
