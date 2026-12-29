# Campus guide and process library

## Software scope

The visitor-centre liaison actor now has a campus-qualified identity and the Campus Guide add-on is separate from the AI crew add-on. The guide state accepts or declines the offer, validates a granted destination, emits follow and ride events, and records arrival. Guide questions use the existing crew conversation endpoint and the configured AI service. The Admin Features & Support screen now exposes the AI endpoint, model, fallback mode and a connected-state message. The secret API key remains server-only.

The Object Library index now includes process-flow records from `shared/process.js`. Each flow has a stable `P0001` style ID, search result, home card and detail page.

## Open comparisons

Guide staffing, office placement, route timing, cart seating and per-campus liaison procedure are design values. The next real-world check must name a Bangladesh factory visitor-management reference, measure the liaison desk and route, and compare the guide handoff and vehicle seating before acceptance. Browser mouse, direct-touch and keyboard onboarding, destination routing, cart boarding and cross-campus continuity remain open.


## Release gate

Version 1.2.29 full gate on 29 December 2026 passed with 554 tests, 544 passing, 10 PostgreSQL skips and 0 failures. Vite production build completed. Process links are mapped to installed floor routes so process, campus, floor and object pages remain connected.
