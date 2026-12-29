# Compact status board

## App Status first tab and compact layout, 26 December 2026

Request 309 added `Status` as the first and default tab (`Status`, `Tasks`, `Campuses`) in `status.html`, backed by `src/status-overview.js` and `src/status-overview.css` reading `/api/status` and `/api/health`. The tab fits the live operational hero strip, four aligned KPI tiles (project tasks, campuses/floors, object review, runtime health), all ten milestones with fixed-width state pills and segmented bars, five handover queue rows, six recent checks, owner-request summary counts and all 22 title-cased feature pills in a single 1440×900 desktop view without vertical clutter. On narrow screens (320 px), all three tabs, `Filters` and the live progress indicator stay on a single sticky row while `.latest-text` stays visually hidden so the accessible button name keeps the full check headline.

Verified locally in Windows Chrome via `npm run audits -- status status-touch` (both passed after fixing the narrow-screen accessible label and adding `min-width: 44px` on touch link buttons), `node --test tests/status.test.js` (17/17 passed), Prettier, ESLint and `vite build`. Screenshots inspected at 320, 768, 1280 and 1440 px (`test-results/status-overview*.png`, `test-results/status-320.png`). `http://127.0.0.1:4173/status` serves the updated build (`sourceState: "current"`, `revision: "1e5f6a7a39b5dd8d"`). Physical phone testing remains open.

Before release on 26 December the overview was split into its [figures](../../src/status-figures.js), [lists](../../src/status-cards.js) and [page](../../src/status-overview.js), because one file had passed the project's length limit. On the split files `status` (47 s) and `status-touch` (51 s) passed in Chrome, and the full repository check passed with 454 tests and 10 PostgreSQL skips.

## Live status board

27 December 2026 · v1.2.1 · requests 350–355

Chrome 159 at 1704 × 720 measured Browser checks 13.5 px below adjacent labels on v1.2.0. In v1.2.1 all five centres aligned at 125.375 px. The shared row keeps its 44 px button without extra vertical padding. A [390 × 844 partial response](status-unavailable-toast-390.png) showed one fixed warning. After six seconds the message cleared, the incomplete state remained and the board stayed at y = 53 px. The first desktop run crossed a record edit during the inventory sweep. Layout now uses the initial verified response. Separate refresh tests change the response during the session.

The production build and 517 tests passed. The remaining ten database checks passed separately on an isolated PostgreSQL 18 cluster. The desktop and emulated-touch audits covered 21 campuses, 489 floors, keyboard focus, partial responses, offline recovery and repeated refreshes. The dialog audit passed at 1152 × 720, 390 × 844 and 844 × 390. Public Status CSS and JavaScript matched the release byte for byte. Chrome verified the same v1.2.1 footer and aligned figures on port 4173 and workstour.com. All three public HTML responses matched their installed builds.

The release check compares each first-parent update with its predecessor, checks the staged files and matches both lockfile versions. The status record tests share one read-only snapshot and retain independent fixtures for changes and failures.

27 December 2026 · PT-157 · request 322

The live strip tracks each runner independently and keeps its start time. A local process check allows runs over 20 minutes without disclosing process IDs. Legacy runs without IDs still expire after 20 minutes. A missing final job name once became “undefined” and caused HTTP 400 on an idle queue. Separate files now track active runs and completed audits. The reader validates names, accepts an idle queue and merges old feeds by latest result, keeping failures visible until superseded.

- Windows, Chrome 159.0.8154.110, desktop and emulated touch. Both routes passed through `node tools/run-audits.mjs status status-touch` in the isolated board copy. The tests checked opening the results with an off-centre click or a tap, closing with Escape and returning focus. The strip fit at 1152 × 720, 390 × 844, 844 × 390 and 620 × 390. The audit also covered 320 px, reconnection and record changes. Reports are in `test-results/status.json` and `test-results/status-touch.json`. No physical phone was used.
- All 23 focused status tests passed. The repository check passed with 480 passes, 10 database skips, zero failures and the existing bundle size warning.
- Compactness. The results share one 44 px minimum button with details on demand. The board adds no controls to the 3D park.

After pushing `bff55bb`, both local and public tabs matched their API, the source headline and revision `f3f66c4efaa16fe4`. The live results dialog showed the failed visitor-room run alongside the passing checks. Only status assets changed in the served build.

## Request 299 and publication, 24 December 2026

Windows Chrome 159 compared `http://127.0.0.1:4173/status` and `https://workstour.com/status` after commit `f6fda7f`. The tasks and campuses tabs on both hosts rendered the same first row, `PT-001 arrival and dispatch gate`, with 158 plan tasks, 178 current requests and 92 archived requests. The board also listed 76 results and 101 audits. Both feeds returned the same source revision `712a443078a75f87` and inventory revision `0220d308c7b1dac1`. The room-reader, restricted-room, status-focus, teaching-door, office-cart and desktop/touch manual driving routes had passed before publication. Physical phones, `www.workstour.com` and the remaining campus evidence gates remain open.

## Compact controls and release 1.2.0, 23 December 2026

Windows Chrome 159, desktop and emulated Pixel 7. Both `touch` runs checked 320 and 390 px portrait and 844 px landscape. The pad and Atlas stayed at opposite bottom corners. Targets measured at least 44 px. In the first full run, equal-duration inputs covered 2.80 m walking and 6.11 m running. Tap cancelled the route, release and interruption stopped movement, and two fingers steered and turned. Off-centre door selection, camera switching, Atlas reopening and desktop arrow keys passed. Screenshots and observations are in `test-results/touch/`. The tolerances are interaction design choices. Physical phones remain untested.

Both website and landing audits passed. The admin fixture expected an older payment description. The repeat required the campus name as well as the amount, coupon, wallet and reference and passed. These tests use isolated sample accounts. The public www hostname did not resolve during preflight.

## Record consolidation, 23 December 2026

Windows Chrome 159 passed both status audits after consolidation. Desktop and emulated touch covered 178 current requests, 92 archived requests, 158 tasks, 21 campuses and 489 floors. The owner transcript and archived register matched their previous text. Across both passes, Markdown fell from 66 files to 56, including one new D03 record. Prior reports and retired screenshots remain in Git at 4e79b20 and 099f351.

## Searchable records, 22 December 2026

Chrome 159 on Windows, mouse, keyboard and emulated touch. Run `npm run audits -- status status-touch`. Both tabs opened the same result. At 320 px the dialog rendered all result, audit, milestone, queue and plan entries from the public feed. A catalog-only refresh changed an empty search into one result while retaining focus and query. Searching for TEACHING-DOORS found both audit variants. Close and Escape restored focus. Tests also cover 760, 768 and 1440 px, offline recovery, partial data and timeouts.

The board reads versioned public records directly. Raw owner messages and private notes stay outside the response. There is no secondary tracking database. Physical phones and other browsers remain open.

The 4 December checks at 320, 768 and 1440 px also covered first-load failure, HTTP 503 and automatic refresh. [Earlier responsive evidence](landing-redesign-and-last-place.md#compact-layouts)

## Live progress, 20 December 2026

Both tabs and an already open dialog matched the public and local feed. The project check rejected missing, repeated and date-only changes. [Original checks and earlier layouts](https://github.com/imskriaz/workstour/blob/4e79b20/docs/evidence/status-tabs.md)

## Release footer, 20 December 2026

The park build and company website read the release from `package.json`. The release label is separate from the status data revision, which still changes when the source records change. The visitor landing page and company site reuse the brand in their existing footers. The visitor footer disappears with the landing page when the 3D visit starts.

Chrome 159.0.8154.110 on Windows displayed Works Tour v1.1.0 on the landing page, status board, administration sign-in and company website. At 1280 by 800 the status label occupied y=777 to 792, inside the viewport. At 360 pixels wide, scrolling to the labels on all three park pages left them unobstructed. The website kept the version when the park was unavailable. At 320 and 1280 pixels, the website's missing-page response showed the same version and the home link worked by touch and keyboard. The admin audit also checked the authenticated dashboard and the 320-pixel user view. Phone checks used emulation.
