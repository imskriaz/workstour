# Database, visitor log and administration

## Storage and migration

11 December 2026 · Requests 194 and 196. [Schema](../../server/schema.js) · [Transactions](../../server/store.js)

Set `PARK_DATABASE_URL` in `.env.local`. A missing value stops startup. Use `memory` for disposable trials. PostgreSQL stores accounts, visitor sessions, payments, settings, coupons, messages, reports and activity. Writes commit before acknowledgement. The server and payment tool share changes and reload after reconnection. Visitor sessions use cookie digests and survive restart. Changing a password ends existing sessions. Administrator sessions expire on restart.

`npm run move-data` validates the legacy data folder before import, leaves originals intact and supports retries. Review fixes covered floor addresses, invalid prices, atomic message import, CLI cleanup on error, session limits for shared accounts, retrying failed log entries and hiding database errors.

- [Record tests](../../tests/records.test.js) exercised memory and PostgreSQL 18 for competing account creation, duplicate transfers and decisions, two processes, reconnect, restart, search, paging and migration. The PostgreSQL cases create and remove a database and skip without `PARK_TEST_DATABASE_URL`. Use a disposable server.
- Deployment checks, scheduled backups, account recovery and [account-linked figures](figure-dialog.md) remain open.

## Visitor log

The [visitor log](../../tests/visit-log.test.js) records registration, sign-in and out, campuses, floor duration, controls (once per minute per floor), crew contacts, cart use, kit, payments and administrative changes. Browsers report park activity on permitted floors. The log excludes coordinates, conversation text and IPs. `PARK_ACTIVITY_DAYS` defaults to 365. `PARK_FEATURES=-visitor-log` disables logging, profile and Activity.

`npm run audits -- profile profile-touch` covered account creation, keyboard and touch [profile access](profile.png), physical floor entry and history after signing in again. Demo profiles show only that session. Administrators can inspect all sessions. The [Activity audit](admin-activity.png) found the visitor, filtered by kind and day, paged and exported CSV. Visual review caught invalid pass counts, zero floor time and a phone filter covering pagination. The audit guards the first two.

## Administration and checkout

2 December 2026 · [Original admin checks](https://github.com/imskriaz/workstour/blob/099f351/docs/evidence/admin-and-coupons.md) · [Screen](admin-page.png) · [Park](../../server/park.js) · [Routes](../../server/park-routes.js) · [Administration](../../server/admin.js)

`/admin` has a separate session, six attempts per address per minute in the original test and no access without `PARK_ADMIN_PASSWORD` (8–200 characters). Saving prices, term, currency and wallet numbers affects the next checkout. Only populated `PARK_BKASH`, `PARK_ROCKET` and `PARK_NAGAD` appear. A coupon can specify an amount or percentage, pass type, use limit and expiry. Pending requests reserve a use. The minimum discounted charge is 1. The server recalculates on submission and preserves that price. An administrator checks the wallet statement and verifies or rejects via the page or `npm run payments`. This owner-defined process moves no funds.

- [Admin](../../tests/admin.test.js), [coupon](../../tests/coupons.test.js) and [payment](../../tests/payments.test.js) tests covered sign-in limits, visitor rejection, settings validation, persistence and reset, wallet visibility, discount rules and pending uses.
- The [admin audit](../../tools/admin-audit.mjs), isolated in memory, rejected bad credentials and settings, accepted valid changes, showed the price and second wallet at checkout, listed and applied a coupon, verified a request for all 64 fixture floors and closed access after sign-out.
- [Reader checks](id-card-and-reader.md#checked) covered unknown and valid coupons by mouse and touch. See also [compact layouts](landing-redesign-and-last-place.md#compact-layouts).
