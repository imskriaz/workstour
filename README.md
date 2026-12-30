# Works Tour

Visit a textile park from fibre bale to export carton. Start at Offices. Open the [live board](https://workstour.com/status) for progress and the campus inventory.

[Status](docs/STATUS.md) | [Project rules](AGENTS.md) | [Release gates](docs/PLAN.md)

Generate a floor census with `node tools/building-setup-census.mjs` (add `--json` for data). Run `node tools/write-inventory.mjs` for the 64-floor regression site. Both reports describe software. Unmeasured dimensions remain design values.

## Run it

Use Node 22.12 or newer and a WebGL 2 browser. In a fresh checkout, run this disposable demo in a separate PowerShell session. Keep the [live preview](http://127.0.0.1:4173/status) on 4173.

```powershell
npm ci
$env:PORT = '4174'
$env:PARK_DATABASE_URL = 'memory'
$env:PARK_FILES = 'dist-dev'
npm run build -- --outDir dist-dev
npm start
```

Open [the visitor entrance](http://127.0.0.1:4174). Rebuild after client edits and restart after server edits. Memory data disappears on restart. For persistent storage see [PostgreSQL](#the-database).

| Demonstration pass | Password       | Floors                                                                       |
| ------------------ | -------------- | ---------------------------------------------------------------------------- |
| `demo`             | `demo`         | All floors                                                                   |
| `visitor`          | `loom-pass`    | All floors                                                                   |
| `weaver`           | `shuttle-pass` | F01, F02, F06, F12, F16, F17, F19, F27, F51, F64 plus the free public floors |

Use these shared credentials only for local demonstrations.

## Controls

| Input                                              | Action                                                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Click or tap the ground                            | Walk there                                                                                                    |
| Double-click or double-tap the same open ground    | Run there when the park enables `ground-run`                                                                  |
| Click or tap a door, sign, control or person       | Walk up and use it, or start a conversation                                                                   |
| Drag                                               | Look around. Releasing a drag never presses anything                                                          |
| WASD or arrow keys; R                              | Walk; switch running on and off                                                                               |
| I J K L                                            | Look, from the keyboard                                                                                       |
| V                                                  | First-person or shoulder camera                                                                               |
| M, or the corner radar                             | Open the atlas. Escape closes it                                                                              |
| **Return to nearest landing**                      | In the atlas, and offered above the radar when you cannot move                                                |
| Information plate or panel                         | Read it close up. Walk or press Escape to step back                                                           |
| Rest the mouse on something                        | A hand cursor, an outline and a prompt show what a click would do                                             |
| "Your figure" at the desk, or your ID card inside  | Choose your body, headwear and clothing colour while watching the figure                                      |
| Select a floor door, its sign or its card reader   | You walk to the reader and present your ID card; the door opens if the floor is on your pass                  |
| Right click, the menu key or Shift+F10             | A menu on the thing: what it is, what a click would do, and walking up to it                                  |
| Bottom-left pad                                    | Drag to walk. Double-tap and drag to run. Release to stop or tap to cancel a route. Atlas is at bottom right. |
| On the cart, driving: arrows or WASD; Space; 1 2 3 | Drive and steer; brake; speed range. The same keys are on the cart's console                                  |

## A first visit

Open the atlas at the Offices gate. Search a campus to see its site. For a different campus, call the car, board the same vehicle and ride to its gate. At your destination, follow the walking route to a floor door and tap its reader. A floor pass also opens the map’s interior view at the current campus.

## Crew conversation

Without setup, crew answer from their floor notes. To let them answer open questions and speak, connect any OpenAI-compatible service through the environment before starting the server. It is set on the server only: a visitor is never asked for a provider, a model or a key.

| Variable                                                                                | Purpose                                        |
| --------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `PARK_AI_API_KEY`                                                                       | Key for the park's shared service              |
| `PARK_AI_BASE_URL`                                                                      | Service address; defaults to OpenAI's          |
| `PARK_AI_MODEL`, `PARK_AI_TRANSCRIPTION_MODEL`, `PARK_AI_SPEECH_MODEL`, `PARK_AI_VOICE` | Chat, speech-to-text, text-to-speech and voice |
| `PARK_AI_NO_AUTH=1`                                                                     | For a local service that needs no key          |

The park operator configures crew AI on the server.

## The database

Everything the park keeps is in one PostgreSQL database: accounts, who is signed in, payment requests, settings and coupons from `/admin`, messages and reports, and the visitors' log. Its address is the setting `PARK_DATABASE_URL`, kept in `.env.local`, which is never committed. The server does not start without it and says so.

Give the park a login of its own that owns only its own database. As the database's administrator, in `psql`:

```sql
create role tour_factory login password 'a-long-password';
create database tour_factory owner tour_factory;
```

Then in `.env.local`:

```sh
PARK_DATABASE_URL=postgres://tour_factory:a-long-password@127.0.0.1:5432/tour_factory
```

The park makes its tables when it first starts and brings them up to date after an upgrade ([schema.js](server/schema.js)). A park that kept its records in the `data` folder moves them once, with the server stopped:

```sh
npm run move-data   # can be run again; the old files are left as they are
```

Passwords are kept as salted scrypt verifiers and a sign-in as a digest of its cookie, so neither can be read back from the database. Back it up with `pg_dump`.

## The visitors' log

Each visit is logged: the floors entered and how long the visitor stayed, controls used, crew spoken with, cart rides, sign-ins and payments. A visitor sees their own under **My profile**, opened from their ID card. The administrator sees everyone's under **Activity** at `/admin`, narrowed by visitor, kind, campus and day, and can save it as a CSV file. A demonstration account is shared, so its profile shows the present visit only. Entries are removed after `PARK_ACTIVITY_DAYS`. `PARK_FEATURES=-visitor-log` switches the log off.

## Private accounts

Set `PARK_PASSWORD`, then run `npm run account -- <username> 1-6,65,jute-mill/D12/1 [package]` and clear the variable. The account is kept in the database. The package (`visitor`, `student` or `teacher`; `visitor` if left out) decides the colour of the ribbon the account's ID card hangs from; the visitor cannot change it. `PARK_ACCOUNTS` can still point at a private accounts file made before the database, kept outside `dist`; what the database says of an account comes first. The server listens on loopback by default.

The user editor at `/admin` and the private-account command accept global floor IDs, numeric ranges and qualified addresses in the same list. The editor also accepts `all` and `none`. Use a lowercase campus slug, the displayed building code such as `D01`, and a storey number beginning at `1` for the ground floor. A private file's `grants` array can contain integer IDs and address strings. The server resolves both to numeric grants, and newly saved grants use numeric IDs.

Optional private account field `"staffRooms": ["teaching-block/chemistry-lab"]` grants practice access only with an existing floor grant. The other room is `teaching-block/block-store`. Shared demos have no staff card. Set `PARK_FEATURES=-room-readers` to disable entry practice.

## Payments

The owner’s free-access policy covers the grounds, roads, atlas and one sample floor per campus. F01 is the compact park’s default sample. `PARK_FREE_FLOORS` defaults to the first floor of each site plus both buying office floors at Offices and can be overridden. The atlas is free by default and can be switched off or priced in the test park. Paid floor, campus and full passes are monthly. Making an account opens every floor free for a time the administrator sets (`PARK_SIGNUP_FREE`, one day by default); an account made by the administrator does not get it. Retaining learning progress after expiry is required and still needs implementation. [Owner decisions](docs/STATUS.md#decisions-the-owner-has-settled)

A visitor whose card is refused at a floor's reader is offered a checkout with three passes, each for one month: that floor (BDT 20), every floor of the campus (BDT 100), or every campus (BDT 500). It tells them to send the price by Send Money to the park's number for the wallet they choose, and takes the transaction ID from the wallet's message. A coupon from the park lowers the price. The request then waits. The park checks it against its own wallet statement and records the verdict at `/admin`, where the prices, the wallets' numbers and the coupons are also set, or from a terminal:

```sh
npm run payments                  # what is waiting
npm run payments -- all           # every request
npm run payments -- verify P0001  # on that visitor's pass at once, for one month
npm run payments -- reject P0001
```

Nothing here talks to a wallet or moves money; a person verifies each request. The number, the wallets and the price are settings, kept for this machine in `.env.local` beside the code, which is never committed:

```sh
PARK_BKASH=01XXXXXXXXX
PARK_ADMIN_PASSWORD=a-long-password
```

`.env.example` lists every setting. Until a wallet's number is set the checkout says the park has not set up payment yet. Requests are kept in the database.

## Settings

Set environment variables before startup. [Server configuration](server/config.js) defines defaults, bounds and validation. Keep secrets in `.env.local`.

- Bind with `PARK_HOST` and `PORT`. Expose the service only behind HTTPS. Set `PARK_CLIENT_HEADER` only for a trusted proxy that overwrites the header. List allowed website origins in `PARK_WEBSITES`, separated by commas.
- Set `PARK_FEATURES=-crew-talk` to disable one feature or `none +crew-talk` to enable just that feature. See the [feature registry](core/features.js). Override ribbon colours with `PARK_RIBBONS="visitor=#c8102e security=#222222"`.
- Configure sales with `PARK_*_PRICE`, `PARK_PASS_MONTHS`, `PARK_CURRENCY` and `PARK_*_INCLUDES` (e.g. `cart,atlas`). Use `PARK_FREE_FLOORS=1,65` or `none`. Set `PARK_SIGNUP_FREE` to a duration such as `12h`, or `0` to disable.
- For a refused practice visit, set `PARK_VISITOR_HOST_REPLY=refused`. Set `PARK_RENDER_QUALITY` to `auto`, `low`, `medium` or `high`. The browser receives render settings at sign-in.

## API

The [route table](server/http.js) lists paths, permissions and inputs. Sessions use a cookie. [Routing](server/router.js) enforces limits and returns JSON errors.

Open [/status](http://127.0.0.1:4173/status) and select the latest update to search results, audits, milestones, the queue or the plan. The visible board polls `GET /api/status` every five seconds. Set `PARK_FEATURES=-status` to switch both off.

## Check it

Use the [run instructions](docs/STATUS.md#run-it-and-check-it) and [audit catalog](docs/STATUS.md#browser-audit-catalog). Follow the [module boundaries](AGENTS.md#code-rule).
