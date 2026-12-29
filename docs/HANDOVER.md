# Handover

Open [/status](http://127.0.0.1:4173/status) and read the [latest check](STATUS.md#checked-today). It is the single progress log. Follow [project rules](../AGENTS.md), [EGM](EGM.md) and the [release gates](PLAN.md#1a-entire-app-completion-goal). Add new instructions to the [owner register](OWNER-REQUESTS.md) using the next unused number.

## Where it stands

Use [Status](STATUS.md#checked-today) for release results. The single checkout is C:/Projects/tour on main. The public page and local build match. The existing Works Tour local status task serves dist with in-memory demo storage on loopback port 4173 while signed in. Keep the separate preview on 4175 stopped. The Offices sweep remains open at C23F2, then C23F4 and C23F6.

Follow the [object work order](evidence/object-completion.md) before closing floors. Check each shared model and each installation separately against the [acceptance procedure](evidence/real-world-checks.md). Physical measurements and phone checks remain open.

Chrome 159 passed the Status viewer, role fallback, camera picker, search by installation code, zoom and live lockstitch controls at all three sizes. The v1.2.9 release snapshot passed 532 tests with 10 skipped. C23F2 passed the route calculation for all 174 objects. The visitor register book group is software-checked. Status now resolves installed crew and floor guards to the same character asset used by the park, including C23F1-GUARD for the floor security guard, instead of the missing-model message. Object cards have compact category IDs and zero-padded short E codes. Single-floor expansion behavior remains unchanged. Status shows its security, reception and seminar variants. The dedicated three-viewport audit and the E231 mouse and touch walks pass. Physical measurements, Bangladesh reception references, sample hangers, range record and order file folders remain open before floor acceptance. The visitor-book evidence now names a Bangladesh SCAN visitor-log reference and local hardbound register listings without treating them as measurements. The latest Status sweep opened all 70 C23F1 object cards, rendered 43 installed models and gave 27 register-only cards an explicit pending viewer state. The shared floor-security post is the first completed software object group in v1.2.2. In v1.2.3, line-hall objects on the six Offices floors return the shared information-panel subject and machine inspection hook. Every public floor now has its desk or existing post pieces, access reader, seat, register, radio and safety pieces where the site standard requires them. Mouse and touch audits passed at C2F1, C1F1 and C23F2. The real factory comparison, staffing and measured installation remain open. Continue object-by-object with the six Offices floors.

PT-001 Offices (visitor-centre) is the only active campus. Resume [D03 restricted entrances](evidence/d03-room-access.md) at C23F3. Both D03 routes passed after mobile changes. Follow with store card crossings and the D01 touch screening repeat. Obtain a Bangladesh room schedule and supervised procedure. Keep [D01 reception and screening](evidence/real-world/campus-visitor-centre-route.md), [D02 sample room](evidence/real-world/campus-buying-office-route.md) and [site comparisons](evidence/campus-comparison-gaps.md) open until the recorded gaps close.

## In progress

- [Regional roads](evidence/road-clearance.md) are clear of trees, houses, poles and fences at every campus and on every journey, and the car keeps left. Compare the road, verge and planting distances with the LGED or RHD road standards, whose files need the owner's permission to download.
- **For the owner.** `www.workstour.com` and `app.workstour.com` have no DNS record, so the company website and its Open the app link cannot be reached. `workstour.com` works. Add both records at the domain's DNS host.
- Recheck the [hosted journeys](https://github.com/imskriaz/workstour/actions/runs/49971274633) and campus evidence. The [C21 single-selection crossing](evidence/campus-layout-findings.md#c21-crossing-25-december-2026) passed on both inputs. Repeat the later touch transfer. PT-019 still needs [tier and shadow comparisons](evidence/real-world/campus-visitor-centre-route.md#renderer-baseline-review--22-december-2026).
- Test manual regional driving and clearance, spinning dispatch to woven receiving, repeated Watch at [Jute grading](evidence/jute-receiving.md), and the [C8 trial](evidence/c8-upper-cutting.md). Verify chat tab focus across updates and compare compact People and admin layouts.

## Queue, in order

1. **Visitor centre arrival and dispatch.** Trace the gate, reception, pass, briefing and transport pool before the first production visit.
2. **Office checkpoint and upper garment floors.** Compare the office post and supplier route, finish the C8 cutting trial, then regroup eligible garment stores and upper floors.
3. **Gate and floor security.** Compare site searches, pass return and exit records at each campus. [Gate and floor security](evidence/gate-and-floor-security.md)
4. **Interface and accessibility.** Complete pending tab and compact phone checks, touch discovery, person outlines, pause settings and target sizing. Give the cart display a screen-reader equivalent and add pickup cancellation from the cart interface. Check cross-campus saved-place recovery and walkable ground. [Landing and saved-place review](evidence/landing-redesign-and-last-place.md#fresh-review-goldfish-13-december)
5. **Feature switches and adaptive quality.** Finish browser coverage, including the disabled crew controls and the low tier on a weak device. [Phase 2](PLAN.md#phase-2--game-quality-interface-and-visitor-essentials)
6. **Production floors and machine lessons.** Restore the four ways to learn on open line halls, including live material flow, controls and isolation. Start with Jute and use the campus registers and real-world comparisons for each subsequent floor. [Building evidence](evidence/building-dimensions.md)
7. **Accounts, identity and visitor feedback.** Keep personal figures and learning progress with the account, test progress after expiry, finish pass and staff cards, and add feedback with attachments at the right posts. [Roadmap](PLAN.md)
8. **Shared factory visits.** Add shared doors, lifts and machine state, then guided classes. [Visiting together](PLAN.md#visiting-together--multi-player)
9. **Campus certificates and share flyers.** Complete the individual campus materials for requests 200 and 201. [Promotion kit](../marketing/README.md)
10. **Public release checks.** Finish release-host verification and physical-device testing. Confirm the website’s narrower API access, apex domain, contact details and live test accounts with the owner. [Public release plan](PLAN.md#phase-6--public-release)

## Run it and check it

- Keep 4173 online. The Windows task `Works Tour local status` serves `dist/` with local PostgreSQL via ignored `.env.local`. Check the task, listener and `logs/local-status.log` on failure. For dev use 4174 with `PARK_DATABASE_URL=memory` and empty `PARK_ENV_FILE`. Website uses 4175.
- Run `npm run check` in an isolated worktree before each commit. It rewrites `dist/`. Use only a disposable database server for `PARK_TEST_DATABASE_URL`. Run `npm run register`, `npm run sweep` and [browser checks](STATUS.md#reproduce). Use fixture accounts only.

## Things that will trip you

- **On the deployment host.** The park is served at [app.workstour.com](https://app.workstour.com) and [tour.madebydevs.com](https://tour.madebydevs.com). The company site at [www.workstour.com](https://www.workstour.com) opens the app for log-in and sign-up. Before configuring the host’s park task on this PC, disable the local preview task to release port 4173. [Website setup](../website/README.md)
- **Database and migration.** Before deploying a new schema step, dump the deployment database `tour_factory` to `C:/Projects/tour-db-backups`. Leave the other projects’ databases untouched. Add steps at the end of `server/schema.js`. Step 5 remaps saved floors. Any hand-set `PARK_FREE_FLOORS` in the scheduled process must use current floor numbering. [Database evidence](evidence/database-and-visitor-log.md)
- **Deploy server changes through the scheduled tasks.** On the deployment host, build the committed revision, then use `powershell -NoProfile -ExecutionPolicy RemoteSigned -File tools/keep-running.ps1 -Restart` from Git Bash. The two tasks are `Works Tour park` and `Works Tour website`. Check `logs/park.log` and `logs/website.log`. Starting both before sign-in requires the administrator’s separate `-BeforeSignIn` setup.
- **Browser entry points.** Use the audit build for `?campus=` or `?floor=` fixtures. The public park loads campuses in one canvas. For floor entry use `present()` and the physical reader. After a crew conversation, wait for `telemetry.hover` before clicking a world target.
