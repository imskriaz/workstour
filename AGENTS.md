# Start here

Read [HANDOVER](docs/HANDOVER.md) first. Follow [EGM](docs/EGM.md) for every change, including fresh review at its gate. Before starting a new instruction, add it verbatim to [OWNER-REQUESTS](docs/OWNER-REQUESTS.md) with a public title, milestone and state. Skip bare approvals, pauses, resumes and progress questions. Preserve the [archive](docs/REQUEST-HISTORY.md).

## Live status rule

- The lead keeps [/status](http://127.0.0.1:4173/status) open and current for all work, including reviews, tests, documentation and delegated results. On start or resumption, update the task and put a dated, timed entry first in [Checked today](docs/STATUS.md#checked-today). Include the PT number when assigned, change, actual result, evidence and next check or blocker. Update it as each result lands, before a 20-minute gap and before stopping. Keep distinct results and correct superseded next steps. Changing a date alone fails.
- Keep [PLAN](docs/PLAN.md) IDs, gates and states, the handover queue and owner register consistent. Keep only the active campus Running. Write for visitors. Preserve table headings or update their readers and tests together. Run browser checks through `tools/run-audits.mjs` and keep their names, commands and coverage in the testing catalog. The server supplies the live strip automatically.
- **Bump the version for every update**, including tests and records. Before each commit use `npm version patch --no-git-tag-version` or a higher minor or major version. Commit package.json and both root version fields in package-lock.json together. Record the version on /status. The progress check rejects stale versions and inconsistent locks, including intermediate main commits.
- After each record change refresh all tabs and compare the latest result and revision with the intended entry and `/api/status`. Verify code and real browser behavior, run `npm run check` before each commit, record the outcome and update the handover. Commit small finished pieces with their records and push straight to main before stopping. Repeat verification on [production](https://workstour.com/status), including the built footer. Investigate and record stale or unavailable publication with the next check. Keep it pending until verified.

## Resuming delegated work

The lead owns the plan, runs the tests, checks the evidence and makes the final quality decision. Delegated work goes only to Astra 6.3 or GPT-6.2 Sol, with high reasoning (owner, 27 December). When their limit is reached, wait for it to reset and resume the same session.

After interruption or a usage limit, preserve the checkpoint, read the last report and check any running command before retrying unfinished work. Retry unfinished work when the main session resumes and when capacity returns. Resume the same worker where possible. If capacity is still limited, keep the checkpoint in the handover and continue independent work.

# Visitor interaction rule

Make every visitor action discoverable and usable with a primary mouse click or a single-finger tap. Apply this rule to new floors, machinery, doors, lifts, signs and transport.

- A click or tap selects the visible physical object at that screen position. Open walking surfaces accept a destination. A drag turns the view. Releasing a drag must never operate a control.
- Keep the native cursor visible. A visitor can use the park without a center reticle, a middle mouse button or a keyboard. Preserve arrow keys, WASD, the R run toggle and the touch stick as alternatives (run is not on Shift, which turns on Sticky Keys).
- Approach through traversable space. Respect closed doors, floor assignments, moving traffic, occupied lift shafts and equipment interlocks. People and occluding scenery must intercept a selection.
- Use the same action, permission check and machine state transition for every input method. Show feedback on the physical control, door or sign.
- Use plain names and readable physical cues. Floor plans must show the order of material movement and distinguish alternative processes, services and sample flows.
- Exercise changes in a real browser with an off-center mouse click, a direct touch and keyboard movement. For paths with stacked surfaces, check both elevations and both directions.

# One information panel rule

Everything the park tells a visitor is shown in one panel: the window at the bottom right with tabs along its top (owner, 26 December). This covers objects, machines, records, floors, people, crew, conversation, lessons and process flows.

- Selecting something opens the panel on that subject. Conversation stays as a tab beside it, and a new message never replaces what is being read.
- **Tabs and contents follow the subject** (owner, 26 December). The first tab is always **About** (owner, 27 December): one sentence of what it is, its main figures in small tiles and everything that can be done with it. After it come only the tabs that matter for that kind of subject, under the word used for it at work: a sewing machine has Stitch, Parts, Set up, Faults and Learn; an instrument has Test and Reading; an extinguisher has Use it and Check it; a rack has one page and no row of tabs. Sources fold away at the foot of each tab. Chat has a tab only while there is a conversation.
- A kind of subject registers its tabs, their contents and their controls as data (`core/object-tabs.js`). It never builds a window of its own. A new kind that fits none of the sets gets its own set and is not forced into another.
- A control stands in the tab it belongs to: run beside the steps, take apart beside the parts. Run, X-ray and take apart are for an object with something inside to show; other kinds have their own, such as testing a sample, opening a rack or practising with an extinguisher. They act on the object in the park, so the visitor watches the real place and not a second picture of it.
- Do not hang explanatory boards or name plates in the scene. Signs a real factory has stay: door and floor numbers, safety signs, line boards and record boards.
- The bars, the atlas and the car's screen only find and steer. Dialogs are only for signing in, paying and confirming.

# Factory fidelity rule

- Set dimensions in metres. Use installation drawings and model-specific manuals for equipment dimensions, and factory floor plans, footage and photographs for row arrangement and movement. Record the source and configuration. Identify an assumed distance as a design dimension until a measured plan establishes it.
- **Nothing a real factory has may be missing.** Every campus has a register in `docs/campus-register/` listing every section in process order and, in each, every machine, every piece of handling equipment, every role with its headcount and every record. `node tools/check-register.mjs` and the unit tests fail when a required section, machine or role is absent. A section, machine or role is added to the register before it is built, and built before the campus is called complete.
- **Every campus gate has a reception and a security gate, and every floor has a security guard.** The reception receives the visitor, issues the pass and gives the safety briefing; the security gate checks people and vehicles in and out; the floor guard checks passes at the floor's door and keeps its exits clear. The register check fails without them.
- Place production machines in their working quantities and process order. Locate the appropriate handling carts, operators, helpers, supervisors and enclosed workrooms where their work takes place. Preserve operator reach, service space, material handling and escape paths.
- A primary click or tap on a visible person starts a conversation with that person. They acknowledge the visitor and resume their assignment when the exchange ends. A person between the visitor and equipment always intercepts the selection. A conversation cannot operate a machine or change floor access.

# Real-world check rule

Every campus, building, floor, piece of equipment, person, vehicle and other object, and every experience, piece of work, process, layout and placement, is checked against the real world before it is called done, and the check must pass (owner, 12 December).

- **What is checked.** Its presence, count, size, form, arrangement, spacing, movement, behaviour, staffing and the order of work, against a named real reference: Bangladesh first, then the best practice elsewhere, naming the country.
- **How it passes.** The comparison is written in `docs/evidence/` with the reference, the configuration and the result. Where a test can hold it, a unit test or the register check (`node tools/check-register.mjs`) fails when it no longer matches. Anything not measured is labelled a design value, and a design value is never reported as a pass.
- **When to repeat it.** Check each affected subject before acceptance and again when its implementation, placement, sequence, configuration or reference changes. Include shared changes at every affected site. A pass covers only the recorded comparison. A matching model number cannot establish its count, placement or operator's work.
- **When it fails.** Correct the mismatch and retest. Until then, record the reason and next check in the handover. Missing, partial, stale or conflicting evidence keeps the affected work open. A known difference never waives the check.
- **Before marking work built.** Follow the [evidence procedure](docs/evidence/real-world-checks.md) for every affected object and activity, including changes outside the factory phases. The lead checks coverage against the register and running park. Register structure and software tests alone cannot establish a real-world match.
- **Experiences too.** What a visitor does (arriving, being received, the pass and safety briefing, travelling between campuses, entering a floor, operating a machine, talking to a person) follows how it happens at a real factory, and is checked the same way.

# Acceptance rule

## Visual quality

Every visitor-facing view must look stable and realistic at the highest render quality. Match materials, scale, lighting, shadows and movement to named factory references. Align interface icons, labels and hit targets at desktop and phone sizes. Keep the existing adaptive tiers usable and preserve the full factory on each tier.

Treat visible flicker as a defect. In a real browser, hold the camera still, pan slowly, approach and retreat, and cross any loading or detail transition touched by the change. Check for flashing surfaces, shimmering markings and shadows, abrupt changes of detail, and interface elements that jump between frames. Inspect changed scenes at the highest tier and on the adaptive path. Record the tier, device or browser and evidence in `docs/evidence/`. Use a short recording or a sequence of frames to check motion.

## Pixel-perfect asset rule

Pixel-perfect is an acceptance gate for visitor-facing objects, floors and campuses. A subject stays open while it uses a placeholder or an uncalibrated model. Before acceptance, compare it with a named reference, record dimensions in metres, calibrate materials and lighting, use a measured glTF or equivalent asset where a model is required, and compare screenshots at 1152 by 720, 390 by 844 and 844 by 390. Record the comparison and the next check on `/status`. A render pass does not establish installation, quantity, placement or factory fidelity.

## Compactness

Whatever is reviewed or changed, always ask what can be smaller, joined or left out (owner, 26 December). The factory is what the visitor came to see; the interface takes the least room that still reads and presses well.

- Keep every interface compact in layout (owner, 27 December). In the information panel, put a small label and live value above each full-width slider. Join related actions in one row. Give the remaining space to the subject and check the result with the controls open in both phone orientations and on desktop.
- One line where one line will do. A group of choices is one joined control, not a row of separate boxes. A choice nobody needs at that moment waits behind one button.
- A thing is said once: no title that repeats the sentence below it, and no button for what a press on the object already does.
- Text stays at least 12 px and a touch target at least 44 px high. Save room by leaving out and joining, never by going below these.
- Look at it at 844 by 390 (a phone held sideways), 390 by 844 and 1152 by 720, with everything open that can be open together. Nothing may cover something else.
- Every review report and every entry in `docs/evidence/` for an interface says what was made more compact, or why nothing could be.

## Factory acceptance

Apply the real-world, visual and interaction rules together. Passing software checks alone cannot close a review. Each machine must let visitors watch material pass through, operate its controls, isolate and open it to identify parts, and trace inputs and outputs to the next operation. Check the proposed divisions, units, floors and campuses against real factories. Record any additions or changes and why.

# Code rule

The project is built on a small framework so that it can keep growing without the core being rewritten. New work follows it.

| Folder             | Holds                                                                                           | May import from    |
| ------------------ | ----------------------------------------------------------------------------------------------- | ------------------ |
| `core/`            | The framework and what everything shares: kernel, world model, machine kinds, maths, boxes      | Nothing but itself |
| `shared/`          | Park logic that runs in the browser, on the server and in tests                                 | `core/`            |
| `src/`             | The browser: scene, machines, people, sound, interface                                          | `core/`, `shared/` |
| `server/`          | Settings, routes, accounts, floor catalogue, crew conversation                                  | `core/`, `shared/` |
| `tests/`, `tools/` | Unit tests, browser audits, generators; `tests/kit.js` and `tools/kit.mjs` hold what they share | Anything           |

- **Shared code goes in core.** If two modules need the same helper, it is written once in `core/` and imported. Before writing a helper, look there.
- **A machine kind is one record.** What sort of thing it is, how it sounds and what is known about the real one live in `core/machine-kinds.js`. A fact about a real machine names its model and its source.
- **An endpoint is one line in the route table** in `server/http.js`, stating who may call it and what it accepts. Sessions, size limits and error shapes come from `server/router.js`.
- **The engine announces; features listen.** Something worth reacting to is announced on the engine's hub (`floor:entered`, `door:refused`, `stuck:offered`). A feature subscribes with `park.on(...)` instead of being wired into the engine.
- **A browser audit starts from the kit.** `audit(name, checks)` in `tools/kit.mjs` opens the browser, signs in on request, writes the report and sets the exit code.

- **Content is data.** A campus, a building, a storey and a road grid are definitions in `core/world.js`, registered and checked there. Adding a campus means defining it, never editing engine code.
- **A floor is its template.** What a floor contains and how it behaves is looked up by `template`, or by `group` for the kind of work. A floor's `id` identifies one installed floor and is used only for access, loading and saving.
- **Build per site, not at load.** Anything that depends on a campus's layout is a function that takes the campus and returns the thing — `createTraversal`, `createRoads`, `createDeliveryLoop`. `siteOf(slug)` in `shared/site.js` gathers them into one site, and the engine, scene, atlas and cart are handed that site. A module must not compute site state when it is imported; a test fails if one does. Positions are always in the campus's own coordinates.
- **Parts are services.** A part declares what it needs and is started and stopped by the kernel in `core/kernel.js`. It asks for its dependencies; it does not import a global.
- **Every number has one home.** Settings live in `server/config.js` with a default, a range and an environment variable. Site dimensions live in the world model. Vehicle and machine constants live in one named object beside the code that owns them. No literal is repeated across files.
- **Fail early and by name.** Check a definition when it is registered and a setting at start-up. Say which campus, service or variable is wrong.
- **Nothing lands without a check.** A change to shared logic comes with a unit test. A change a visitor can see is exercised by a browser audit. `npm run check` passes before a push, and one green run is not proof: sweep timings and inputs where behaviour depends on them.
- **Write for the next reader.** Code is formatted by Prettier. Names say what a thing is. A comment says why, not what. A file that passes about 400 lines is a sign it holds more than one part.

# Resources rule

- **No feature is cut or held back for lack of memory, processor or bandwidth.** Resources can be increased. If something is heavy, make it switchable and adaptive instead.
- **Every feature is a module that the server can enable or disable from configuration**, without a code change. A disabled feature's routes answer that it is switched off, and the browser hides its controls.
- **Server and browser adapt to what they have.** Limits and picture quality are settings with a default, a range and an automatic mode that reads the machine; nothing assumes one size of server or one kind of device.
