# Elephant–Goldfish workflow

Works Tour uses the [Google Elephant–Goldfish Model](https://github.com/google/elephant-goldfish-model) for every project change. The [upstream revision consulted on 2 December 2026](https://github.com/google/elephant-goldfish-model/tree/a05c9c7c53e92188ba2c10f8f63a59eab19a2572) records the method used here.

## Standing workflow

1. Read [HANDOVER.md](HANDOVER.md), [STATUS.md](STATUS.md), [PLAN.md](PLAN.md) and the relevant campus register before starting.
2. In the Elephant role, inspect the owning code and record the intended behavior and acceptance checks. Use EGM Lite for a bounded fix. For a new campus, subsystem or cross-cutting design, use the brainstorm, draft and review stages and keep the reviewed design with the plan.
3. Use a fresh Goldfish review for every feature that changes more than one production file, introduces an external contract, changes a public API, or carries an unverified real-world assumption.
4. Resolve material findings before implementation. Record accepted assumptions and deferred browser or factory checks beside the work.
5. Implement only the approved scope. Add unit coverage for shared logic and a real-browser audit for visitor-visible behavior.
6. Run the repository checks, update [HANDOVER.md](HANDOVER.md), [STATUS.md](STATUS.md) and [OWNER-REQUESTS.md](OWNER-REQUESTS.md), then commit and push to `main`.

## Review standards

- A Goldfish reviewer receives the specification, its referenced source files and the proposed change without the earlier conversation.
- Reviews look for missing requirements, state and concurrency failures, boundary conditions, untested paths, scope drift and documentation drift.
- A design value, an inaccessible external fact or a deferred empirical check is labelled in the relevant document. It is not reported as verified.
- Follow the [acceptance rule](../AGENTS.md#acceptance-rule) for inputs, imagery and evidence. Before implementation, list affected subjects and what would disprove each match. Apply the [evidence procedure](evidence/real-world-checks.md) after any implementation or source change.

The lead assigns [bounded reviews](../AGENTS.md#resuming-delegated-work), runs tests and decides acceptance. Use local EGM skills when available.
