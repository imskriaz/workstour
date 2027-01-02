# AGENTS.md

Strict operating rules for all coding, review, verification, and release work on this repository. Do not invent or recreate deleted documentation, register, or handover files.

## 1. Delivery, Versioning & Delegation

Follow this order for every change:

1. **Implement** cleanly within the architecture rules below.
2. **Verify locally:** Run `npm run check` and real-browser verification (never rely on unit tests alone for visitor-facing work). Sweep timings and inputs where behavior depends on them.
3. **Bump version:** Before every commit (including tests and small fixes), run `npm version patch --no-git-tag-version` (or `minor`/`major`). Commit `package.json` and ensure both root version fields in `package-lock.json` match.
4. **Ship small slices:** Commit small, complete units and push directly to `main`.
5. **Verify live & production:** Confirm the live `/status` view reflects the update, then verify production at `https://workstour.com/status` (including the built footer version). If production is stale or unavailable, investigate, report the exact blocker, and keep the task open until verified.

**Status is the one record of progress, for agents and people alike:**

- Save it (`status_task_save`, or `npm run status -- save <id> status=… detail="…"`) whenever a piece is started, changed or finished, before the next one. The open page shows it within seconds, without a restart.
- Keep no plan, progress, handover or report file of your own. A helper returns its report as its answer, and the lead saves what matters.
- Spend few tokens: start from the list of open tasks (`status_tasks`, or `npm run status`), open one in full only when working on it, and send only the fields that change.
- Write two or three short, plain sentences: what is done, what remains, and whether it is released.

**Delegation (when used):**

- The lead agent owns planning, running tests, inspecting evidence, and final sign-off.
- **Who does what:** A subagent does every piece it can do perfectly. The lead does the pieces that need the lead: design decisions, performance, the shared code other parts depend on, putting the pieces together, and checking every result.
- **Choosing the model:** The lead picks the best model and reasoning level for each piece from the results it has seen, and changes the choice when a result falls short. No model is fixed to a kind of work. Run helpers through Codex Manager by default, which saves the owner's Claude usage; quality comes first, so redo or take back a piece that is not good enough.
- On interruption or usage limits, check running commands and prior output before retrying, preserve progress on Status, continue independent work, and resume the same worker when capacity returns.
- Use parallel subagents by default whenever work can be separated safely. Use as many concurrent workers as the available quota can support, while keeping each task bounded to one clear deliverable and avoiding conflicting edits.
- When the owner asks for parallel work, the lead must inspect the available quota at the start of the slice, launch the maximum safe set of bounded workers, and record each worker's scope, model, reasoning level, tests and unresolved gaps before integrating the result.
- Delegated work must cover completion, correction, quality, content accuracy, source references, edge cases, optimisation, accessibility, responsive layout, interaction, and release readiness within its assigned scope. A worker must report tests and unresolved gaps, and the lead must integrate, re-check, and sign off the complete end-to-end result.
- Do not declare a slice complete from a partial implementation or a passing narrow test. Resolve discovered defects, verify the affected paths and dependent pages, and keep the work open when required evidence or a real-world check is missing.
- Coordinate delegated work through the lead's shared plan. Reconcile overlapping edits, dependencies, evidence, test results, and release state before each commit so the combined result is one coherent end-to-end change.
- Choose the model and reasoning level deliberately for each task. Use the strongest available specialist for architecture, real-world evidence, safety, content correctness, interaction, visual quality, and release verification. Use a lighter suitable worker only for bounded mechanical work, and have the lead review every result at the same quality bar.
- When a task crosses several kinds of work, split it into coordinated slices and keep final integration with the lead.

## 2. Visitor Interaction

Make every visitor action discoverable and operable via **primary mouse click** or **single-finger tap** across all floors, machines, doors, lifts, signs, and transport.

- **Pointer & touch behavior:** Click/tap selects the visible physical object at that screen point; open walkable surfaces accept movement destinations; dragging turns the view, and releasing a drag must never activate a control. Never require hover to discover or trigger an action.
- **Cursor & controls:** Keep the native cursor visible with no center reticle, middle-click, or keyboard required. Keep arrow keys, WASD, `R` (run toggle—never `Shift`, which triggers Sticky Keys), and the touch stick as alternatives.
- **Navigation & occlusion:** Route only through traversable space, respecting closed doors, floor assignments, moving traffic, occupied lift shafts, and equipment interlocks. People and occluding scenery must intercept clicks/taps in front of equipment.
- **Consistency & cues:** Trigger the exact same action, permission check, and machine state transition across all input methods, showing feedback on the physical control, door, or sign. Use plain names, readable physical cues, and floor plans showing material order plus alternative, service, and sample flows.
- **Browser verification:** Exercise every interaction change in a real browser with an off-center click, direct touch, and keyboard movement. On stacked surfaces, test both elevations and both travel directions.

## 3. One Information Panel

All visitor information—objects, machines, records, floors, people, crew, chat, lessons, and process flows—lives inside **one bottom-right tabbed panel**.

- **Selection & chat:** Selecting a subject opens the panel on that subject. Chat appears as a tab only while a conversation is active, and incoming messages never replace the tab currently being read.
- **Subject-driven tabs:**
  - The first tab is always **About**: one sentence explaining what it is, key figures in small tiles, and all available actions.
  - Follow **About** only with workplace-relevant tabs for that subject type (e.g., sewing machine: _Stitch, Care, Learn_; instrument: _Test, Reading_; extinguisher: _Use it, Check it_; simple rack: single page, no tab bar).
  - Four tabs at most, **About** included: what is read together shares one tab (parts follow the steps that move them).
  - Fold source citations at the foot of each tab.
- **Data-driven UI:** Register each subject kind's tabs, content, and controls as data. Never build a separate window, and never force a new subject kind into an ill-fitting tab set—define a new set for it.
- **Live scene controls:** Place each control in the tab it belongs to (e.g., _Run_ beside steps, _Take apart_ beside parts). _Run_, _X-ray_, and _Take apart_ are for objects with internals; other kinds use domain actions (test sample, open rack, practice extinguisher). Controls act directly on the real object in the scene—never a duplicate preview—and the panel must remain non-blocking so the visitor can watch the scene.
- **Scene signage & chrome:** Keep only realistic factory signage in the 3D scene (door/floor numbers, safety signs, line boards, record boards)—no floating explanatory boards or name plates. Bars, atlas, and vehicle screens only locate and steer. Dialogs are strictly for sign-in, payment, and confirmation.

## 4. Factory Fidelity & Real-World Verification

No campus, building, floor, machine, person, vehicle, layout, process, or visitor experience is done until it passes a real-world check. Software tests alone never close a review.

- **Online evidence for every software review:** Recheck earlier reviews as well as new ones. Link the named source and state what it supports. Inspect the matching model in Status and Library. Clearly label reference models and missing views. Keep partial or unconfirmed results at software level until the installation passes every acceptance check.
- **Real-world benchmark:** Verify presence, count, metric size, form, arrangement, spacing, movement, behavior, staffing, and process order against a named real reference: **Bangladesh first**, then named international best practice.
- **Dimensions & completeness:** Source equipment dimensions from installation drawings and model manuals, and row layouts/flows from real factory plans, footage, and photos. Label unmeasured values as **design dimensions**—a design dimension can never pass as verified. Nothing a real factory requires may be omitted (sections, machines, handling carts, enclosed workrooms, records, and roles with working headcounts in process order).
- **Mandatory security & reception:** Every campus gate must have a **reception** (visitor intake, pass issuance, safety briefing) and a **security gate** (people and vehicle check-in/out). Every floor must have a **security guard** (pass checks at the door, clear exits).
- **Spatial & human fidelity:** Preserve operator reach, service clearance, material handling lanes, and escape paths. Clicking or tapping a visible person starts a conversation; they acknowledge the visitor and resume their assignment afterward. Conversations never operate machines or alter floor access.
- **Machine interactivity sign-off:** Visitors must be able to watch material pass through each production machine, operate its controls, isolate and open it to inspect parts, and trace inputs and outputs to the next operation.
- **Re-verification & no waivers:** Enforce measurable invariants with automated tests. Re-check affected subjects (and every affected site for shared changes) whenever implementation, placement, sequence, configuration, or reference changes. A matching model number alone does not prove count, placement, or workflow. Fix mismatches and retest; missing, partial, stale, or conflicting evidence keeps work open.

## 5. Visual Quality, Pixel-Perfect Gate & Compactness

- **Visual stability:** Match materials, scale, lighting, shadows, and movement to named factory references at maximum quality while keeping the full factory usable across all adaptive tiers. Treat any flicker, shimmering markings/shadows, abrupt detail pop, or UI frame jump as a defect—verify in a real browser (camera still, slow pan, approach/retreat, loading/detail transitions) on both highest and adaptive tiers using frames or recordings.
- **Pixel-perfect gate:** Never accept placeholders or uncalibrated models for visitor-facing subjects. Calibrate metric dimensions, materials, lighting, and measured 3D/glTF assets against named references, comparing screenshots at `1152×720`, `390×844`, and `844×390`.
- **Compactness:** Always trim, merge, or omit UI so the factory stays primary:
  - Put a small label and live value above each full-width slider.
  - Join related actions into one row or one joined control; tuck non-immediate choices behind a single button.
  - Say everything once—no title repeating the sentence below it, and no button duplicating a direct click on the object.
  - Never shrink text below `12px` or touch targets below `44px` high; save space only by joining or omitting.
  - Test at `844×390`, `390×844`, and `1152×720` with all concurrent UI open—nothing may overlap.
  - State what was made more compact (or why nothing could be) in every UI review/completion report.

## 6. Code Architecture

Enforce strict layer boundaries:

| Layer            | Responsibility                                                      | Allowed Imports  |
| ---------------- | ------------------------------------------------------------------- | ---------------- |
| `core`           | Framework, kernel, world model, machine definitions, math, geometry | `core` only      |
| `shared`         | Park logic shared across browser, server, and tests                 | `core`           |
| `src`            | Browser scene, machines, people, audio, UI                          | `core`, `shared` |
| `server`         | Config, routes, accounts, floor catalog, crew conversation          | `core`, `shared` |
| `tests`, `tools` | Unit tests, browser audits, generators, shared harnesses            | Anything         |

- **Shared parts, variants only:** Before writing anything new, find the part that already does it and use that. Where two places need the same thing (a viewer, map, control, card, scene, style, text or helper), keep one shared source and give each place a variant through data or options. Never copy a source to change it, and merge duplicates when they are found.
- **Generic by sector:** Works Tour will hold many industries. Keep every page, panel, certificate, viewer and text free of one industry; what belongs to a sector (name, wording, motif, campuses, processes) comes from its entry in the `SECTORS` list in `core/visit-clusters.js`, so a new sector needs data and not code.
- **Single source of truth:** Put shared helpers in `core`. Define each machine kind (type, sound, sourced model facts), each server route (one route-table entry using shared session, size-limit, and error handling), and every campus, building, storey, and road grid as data—never edit engine code to add content. Look up floor contents and behavior by `template` or `group`; use floor `id` only for access, loading, and saving.
- **Decoupled & per-site:** Announce engine events on the hub and subscribe from features instead of hard-wiring them. Build all campus-dependent systems via factory functions taking the campus (never compute site state at module import) in campus-local coordinates. Run subsystems as kernel-managed services declaring dependencies—no globals.
- **Constants & fail-fast validation:** Give every number one home (server config with default, range, and env var; world model for site dimensions; one named constant object beside its owner)—no duplicated literals. Validate definitions on registration and settings at startup, throwing errors that name the exact campus, service, or variable.
- **Tests & readability:** Pair shared logic changes with unit tests and visible changes with browser audits built from the shared audit harness. Format with Prettier, use descriptive names, comment _why_ (not _what_).

## 7. Resources & Feature Flags

- **Adapt, never cut:** Never cut or hold back a feature for memory, CPU, or bandwidth—make heavy features switchable and adaptive instead.
- **Server-configured modules:** Every feature must be toggleable from server configuration without code changes. Disabled routes return a clean switched-off response via the shared router, and the browser hides their controls without errors.
- **Hardware adaptation:** All resource limits and visual quality settings must expose a default, a valid range, and an automatic mode that adapts to actual server and device capabilities.

## 8. Corrective collaboration

- When an owner request contains an incorrect assumption, identify the specific mismatch and explain the evidence before implementing it. Ask for confirmation when the correction changes the requested outcome. If the owner confirms the original direction, proceed with that direction while recording the remaining limitation and verification gap.

## 9. Installed 3D skill workflow

- Use the installed Three.js and open-3D skills when a task concerns a 3D model, scene, interaction, rendering, camera framing, animation, performance, or visual comparison.
- Use `threejs-model-inspect` before changing code that loads a GLB or glTF. Use `threejs-model-fix` or `threejs-model-customize` when inspection identifies a model defect, and `threejs-model-optimize` only after the visual result is correct.
- Use `threejs-interaction` for picking, touch, drag, orbit, zoom and camera limits. Use `threejs-scene-doctor` for runtime renderer, scene, animation and GPU diagnostics.
- Use `site-check` and `frame-capture` for responsive browser evidence at desktop, portrait and landscape sizes. Inspect the resulting screenshots or contact sheets before reporting visual quality.
- Use `exploded-view`, `motion-assets`, `render-reel`, `web3d-model-viewer`, and related installed skills when their specific workflow matches the requested object or evidence. Skills supplement the repository audits and never replace Bangladesh-first real-world verification.

## 10. Object pass criteria

- Complete one object in one go, never one aspect across many objects. Its shape and materials, real sizes, movement, sound, separate, X-ray, interaction, rendering, people and safety, phone view, writing (what it is, how it works, settings, faults, lesson) and named sources are done and checked together before the next object starts.
- A browser audit pass covers only the tested interaction or layout. It never passes model fidelity, source matching or factory acceptance by itself.
- A reference-model pass requires a named source image or manual, a visible source link, a stated closest-match choice, and a comparison of silhouette, major components, materials, flow path, controls and proportions.
- A render pass requires the selected model to load in both Status and Library, remain inside camera bounds, and show every supported control with working run, isolate, X-ray and separate/join behavior. Unsupported controls must be absent.
- A motion pass requires the real mechanism or material path to move in the documented process order, with stop, reset and safety interlock behavior verified by mouse, touch and keyboard.
- A responsive pass requires screenshots at 1152x720, 390x844 and 844x390 with no overlap, readable source/model labels and touch targets at least 44px high.
- A factory pass requires Bangladesh-first evidence for presence, count, dimensions, placement, clearances, staffing, handoff and process order. Missing evidence keeps the object unverified even when every software and render check passes.
- Record every known model or configuration variant in the Library. Mark one as closest match, mark the rest as alternatives, and expose a render option only when a corresponding model exists. Never label an unmeasured alternative as installed.
- When the fidelity standard changes, reset prior object review states before rerunning them. Preserve source material for comparison, but show every reset object as Unverified until the new gates pass.
