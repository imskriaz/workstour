# Ground movement and visitor bar

2 December 2026 · Tour Factory · Chrome 158.0.8127.89 on Windows.

## Ground destinations

The browser audits passed at 1152 × 720 CSS pixels by mouse and at 844 × 390 by emulated direct touch, both at DPR 1. From South gate, an off-center click or tap walked to the chosen surface at a measured peak of 1.55 m/s. On those same approaches, a double click or double tap ran at 3.65 m/s and stopped at the chosen spot. The audits then exercised arrow-key walking and selected the distant F01 entrance, approached and used its card reader, and crossed the door using the same input.

With the render tier forced to `high` and `ground-run` switched off, both the desktop mouse and emulated touch journeys passed. A double selection walked at 1.55 m/s on each. The desktop retry checked the icon centers, arrow-key movement, the F01 card reader and passage through the doorway. Its report is `test-results/release-high-off-pointer-walk.json`.

Road movement below the pedestrian bridge was checked northbound and southbound at about y = 0 m. The upper-deck browser retest is pending.

## Visitor bar

- [Desktop sequence](visitor-bar-desktop-motion.png) and [alignment](visitor-bar.png). High, 1152 × 720, DPR 1. Across 877 samples, rest, Arrow Up (z=96 to 93.1 m), drag (−0.216 rad) and stop left bar, label and shortcuts centred at y=33 px. Each 21 px glyph stayed centred in its 38 px target. Clicking switched view and opened Atlas.
- [Portrait pan](visitor-bar-portrait-motion.png). Automatic medium, 8 GB, four threads, 390 × 844, DPR 1. Over 494 samples at −0.403 rad the labels held y=154 px and the View glyph stayed centred in 49 px. Taps opened Atlas and switched view. The separate pass clipped at 106 px. See [later compact checks](landing-redesign-and-last-place.md#compact-layouts).
- These South gate frames exclude physical phones, automatic low and flicker elsewhere.

## Object menu

[Original menu checks](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/object-menu.md) · [Menu audit](../../tools/menu-audit.mjs) · [F01 door](object-menu.png) · [Menu](../../src/object-menu.js) · [Engine](../../src/engine.js)

Right-click stopped movement without acting. Selecting a person's first item started conversation. Dismissing a ground menu left the visitor still and choosing Walk moved them. Walk to the door approached without tapping. The menu key and Enter presented the card through the primary action. Escape, outside press and leaving the window dismiss the menu. Long press depends on browser context-menu events and was untested. Inert scenery has no menu. Generic controls may use action text. Full cards and machine lessons were outside this check.
