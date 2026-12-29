# Repository cleanup

- Date: 29 December 2026.
- Source of truth: `C:\Projects\tour`.
- Commit: one root commit titled `Initial project state` on `main`.
- Local branches: `main` only.
- Remote branches: `origin/main` only.
- Worktrees: the root checkout only.
- Agent launch scaffolding: `.claude/launch.json` removed. `AGENTS.md` remains because the source, docs and code-rule tests link to it.
- Duplicate `tour-*` project directories: removed.
- Generated directories removed: `data`, `dist`, `dist-audit`, `logs`, `node_modules`, `test-results`, `tmp` and `website-dist`. They are ignored and can be recreated.
- Git object store after pruning: 55.07 MiB, zero loose objects, zero garbage objects.
- Owner register: 110 completed or recorded rows moved verbatim to `docs/REQUEST-HISTORY.md`; active, partial and queued rows remain in `docs/OWNER-REQUESTS.md`.
- Check result: formatting and lint passed. The full test run reached the suite but was not clean. Parallel tests hit out-of-memory failures and existing evidence/status assertions failed. Reinstall dependencies before the next check with `npm install`.
- Next check: reinstall dependencies, run `npm run check` with reduced test parallelism, then verify the published footer and `/status`.
