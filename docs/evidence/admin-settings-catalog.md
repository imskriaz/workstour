# Admin settings catalog evidence

## Scope

The Admin settings page now exposes every non-secret setting from `server/config.js` through an authenticated catalog. Each row names its area and environment variable, shows the running value and default where safe, and states that it applies on the next restart. `PARK_ADMIN_PASSWORD`, `PARK_DATABASE_URL` and `PARK_DATA` are masked. The AI API key is never returned. Live checkout settings and the AI endpoint, model and fallback remain editable in their existing Admin controls.

## Verification

The community route test verifies unauthenticated rejection, safe catalog rows, masked administrator credentials, and the platform AI fields. The focused `admin-settings` browser audit passed on 30 December 2026. It rendered all 43 rows, confirmed `PARK_RENDER_QUALITY`, `Hidden secret`, `On next restart`, and the live AI endpoint, model and fallback controls. The final `npm run check` gate passed on v1.2.34 with 554 tests, 544 passing, 10 PostgreSQL skips, 0 failures and a successful Vite production build. Before the v1.2.34 publication, local and production `/status` returned 200 with footer v1.2.33, and production `/api/admin/config` returned 401 without an admin cookie.
