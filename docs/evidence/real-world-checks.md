# Real-world acceptance

The lead checks every change against the [project rule](../../AGENTS.md#real-world-check-rule). This applies to the compact park, every campus and the connections between them.

1. List the affected places, objects, roles, activities and visitor journeys. Include shared changes at each installation. Match the list to the campus register, installed codes and actual scene. Look for extra items as well as omissions.
2. Start with Bangladesh. If the needed evidence is unavailable there, name the country and explain the choice of another reference. Cite a specific factory plan, drawing, manual page, photograph or footage timestamp. Record the exact configuration and what would count as a match before measuring.
3. Compare the reference with the running park. Check presence, count, size, form, layout, placement, spacing, movement, behaviour, staffing and process order wherever they apply. Explain exclusions. Follow the visitor and worker through each step, including handoffs, refusals and recovery. For machines also check watch, operate, open after isolation and trace.
4. Save measurements, browser observations and regression checks beside the comparison. Group identical instances only when the evidence covers them all. A sourced machine size cannot establish an entire room's layout or staffing.
5. Keep an unresolved task open. Record missing sources, differences, design values and the next check in the handover. Repeat affected comparisons after changes, including changes to shared code, configuration or references.

## Recording a decision

Use the roadmap task ID as the filename under `docs/evidence/real-world/`. Start from [the entrance comparison](real-world/single-park-entrance.md). Copy the current roadmap title into the heading. Use one row per subject and comparison. Identify the installation or step in Subject. Include units and any justified tolerance in Expected. Give the actual observation in Observed. Use the date of the check in YYYY-MM-DD form. Cite supporting material in the file.

Use `open` for an assumption, missing comparison or unconfirmed design value, `fail` for a difference and `pass` only for a demonstrated match. Explain any unresolved row below the table. A missing sheet leaves a task unverified. Update superseded results and keep their history in Git.

`npm run check` reads the public roadmap. The real-world review, Phases 3 through 5 and the physical tasks listed in [the checker](../../tools/real-world.mjs) require passing sheets before task completion. For physical work elsewhere add its ID to `physicalTasks`. Every registered campus and the compact park need a route task. The four milestones must keep unfinished work open.

For a campus route, include Subject rows for `layout`, `visitor journey`, each building code, each floor code and each section ID. Include the shared sections where applicable. For each register item use `section-id/machines/Name x count`, `section-id/equipment/Name x count`, `section-id/people/Role x count` or `section-id/records/Name`. Repeat the subject with distinct expectations for each comparison. Resolve design counts in the register with sources first. Add rows for objects and activities outside the inventory too.

Give each comparison a stable lower-case Check ID. Use the IDs in `campusSubjects` and `checkSheet` in the checker. For example, each floor requires `layout` and `guard`. The public entrance requires `gate`, `reception`, `briefing`, `kit` and `boarding`. Use one row per Subject and Check pair.

Before marking a task built, record every relevant implementation input and dated source note below the table. Use one line per file in the form `Input path sha256`. Use project-relative paths with forward slashes and UTF-8 text with LF line endings. Pin at least one implementation file and one separate reference note under `docs/evidence/`. Include the source edition, page or timestamp in that note. Campus routes also require the world model, campus plan, section placement logic and applicable register files. The compact park uses its own plan. See `inputProblems` for the paths. To obtain a digest, put `pending` in its place and run `node --test tests/real-world.test.js`. The failure prints the current digest. Recheck the affected work before recording it.

For the D01 groups with software evidence, the Campuses board counts full acceptance separately. After lead review, use the installed group ID from the object dialog as the configuration for all required comparisons of the register subject. Add a separate row with that ID as both Subject and Configuration, `whole-group` as Check and the lead’s decision in Observed. Only a pass with current input pins, all required comparisons passing and a resolved count can appear as fully accepted. An open or failed comparison for the subject keeps it open. A software result alone never qualifies.

The test checks the records offline. The lead still has to inspect the sources, confirm coverage and recheck the scene. It cannot detect unlisted dependencies, changes to an external source before its local note is updated, or omissions from free text. Passing the test or publishing a software feature does not certify a factory.
