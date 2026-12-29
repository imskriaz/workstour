# Sign-in, saved places and responsive layouts

Requests 219–220 · 13 December 2026 · `work/landing`, port 4221, `dist-landing`, memory store. The company site links to [app sign-in](https://app.workstour.com/#signin). The app offers registration, log-in and the signed-in profile menu. Only audit fixtures read `?campus=` or `?floor=`.

## Checked

- The desktop browser pane at 1280 × 800 loaded signed out without requesting `/api/session`. Tab and Enter logged in. The [signed-in page](redesign-landing-desktop-signed-in.jpg) opened the park. [Visitor menu](redesign-park-visitor-menu.jpg) sign-out cleared the hint. Compare [desktop log-in](redesign-landing-desktop-login.jpg), [375 × 812 landing](redesign-landing-phone.jpg) and [phone log-in](redesign-landing-phone-login.jpg).
- A new account walked by click from C23 gate (−69.8, 62.6) to (−70.59, 58.19) m. `/api/place` returned campus 23 and the destination. Re-entry restored the spot at `/`. `tests/place.test.js` covered campus bounds, rounding, refusal, round trip and unauthenticated 401. `tests/marketing.test.js` guards unique IDs.
- Returning to a saved position is a design convenience outside factory admission practice. Only open ground on foot qualifies. Floor doors still require access checks. `shared/place.js` and `src/last-place.js` use design thresholds of 4 m and 20 s, with saves on logout and page close.

## Fresh review (Goldfish), 13 December

Review fixes covered duplicate menus and starts, logout resetting the map and campus, passengers retaining the last position on foot and fallback to the visitor centre for blocked positions, unavailable travel or a 5 s lookup timeout. The login tabs support arrows. The name menu supports arrows, Home, End, Escape and focus exit. Logout returns to Log in even on request failure. The landing audit caught a 20 px rail mismatch and 1.4 px header overlap. `return` and `return-touch` cover re-entry.

**Open.** Cross-campus recovery after logout has unit coverage only. Collision checks allow up to 60 m beyond campus bounds and do not establish walkable ground. Writes reload the places table in every process. Older sessions without a hint require sign-in. Phone checks used emulation.

## Compact layouts

3–4 December 2026 · Chrome 158.0.8127.89 and .91 on Windows, isolated demo data, automatic quality and a landing still. These captures predate the redesign. [Original measurements](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/landing-and-interface.md) · [Responsive checks](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/responsive-visitor-and-admin.md)

- At widths 320, 360, 390, 768, 844, 1280, 1897 and 1920 px, ten content containers aligned within 1 px without overflow. The owner's [1897 px view](landing-desktop.png) spanned x=328.5–1568.5. [390 px](landing-phone.png) spanned x=16–374. Checks covered carousel drag and arrows, menu links and Escape, FAQ, password errors, sign-in and image fallback. A three-month pass and BDT 25 Atlas replaced the one-month and free defaults in the test.
- 320 × 720, 390 × 844 and landscape 844 × 390 touch and keyboard checks reached password reveal and focus, [figure](ui-phone-figure.png), checkout, [pass](ui-phone-pass.png), account, Help, Atlas search, pan and [Add user](admin-phone-dialog.png). A 40-character pass label fit 104 px. Table scrolling kept the admin page at 320 px and the form at (18,12). At 768 × 1024 admin navigation and Settings fit. After an earlier timeout, `figure-touch` confirmed by tap and reload. No payment was submitted.
- At 1440 × 900 mouse and keyboard covered the same controls and Arrow Up moved from z=96 to 88.93 m. The [4173 board](status-board.png) showed 297 records matching the API. See [board checks](status-tabs.md) and [movement](ground-and-visitor-bar.md).
