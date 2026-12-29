# Visitor figure

2 December 2026 · [Desktop preview](figure-dialog.png) · [Landscape phone](figure-dialog-phone.png) · [Compact checks](landing-redesign-and-last-place.md#compact-layouts)

The [preview](../../src/figure-preview.js) uses the park's `makeBody()` and `bodyOf(avatar)` with the issued card. Stage distance, angle, turn and pace are design settings. The [identity tests](../../tests/identity.test.js) check names, colours and the visitor card.

- `node tools/figure-audit.mjs` opened the sign-in dialog, changed body, headwear and clothing, turned by button, drag and arrow keys, walked the figure and cancelled without saving. Confirmation brought the chosen figure into the park. The ID card reopened the dialog, W left the visitor still, Escape discarded edits and confirmation rebuilt the figure in place.
- `--finger` repeated the journey by tap without drag or keys. The ID card cleared the Atlas hit area. The chosen chips, preview and closing controls remained visible while choices scrolled.
- The choice stays in the browser. Swatches show tint and the final colour varies by body. Face, hair, height, footwear and personalised card details were outside this test. The fallback without 3D was untested.
