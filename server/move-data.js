// Moves what an older park kept in its data folder (PARK_DATA) into the
// database: accounts, payment requests, settings, coupons, messages and
// reports. It can be run again: what the database already has is left as it
// is, and the files are never changed.
//   npm run move-data
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cleanCoupon } from "../shared/coupons.js";
import { accountFrom } from "./auth.js";
import { DEFAULTS, accessFrom, loadConfig } from "./config.js";
import { recordsFor } from "./records.js";
import {
  FLOOR_MOVE_OFFICES,
  legacyFloorMove,
  movedGrant,
} from "./floor-move.js";
import { moveOfficesFreeFloors, movedOfficePayment } from "./offices-move.js";
import {
  moveBuyingOfficeFreeFloors,
  splitBuyingOfficeGrant,
  splitBuyingOfficePayment,
} from "./buying-office-move.js";

// Everything is read and checked first, so a file with a fault in it stops
// the move, by name, before anything has been moved.
export async function moveData(dir, records, base = DEFAULTS.access) {
  // The files predate the floor renumbering in database step 3.
  const move = legacyFloorMove(),
    floor = (n) => (n === null || n === undefined ? n : movedGrant(n, move));
  const text = (name) =>
      existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : "",
    read = (name, empty, check) => {
      try {
        return check(JSON.parse(text(name) || empty));
      } catch (error) {
        throw Error(`${name}: ${error.message}. Nothing was moved.`, {
          cause: error,
        });
      }
    },
    lines = (name) =>
      text(name)
        .split("\n")
        .filter((line) => line.trim())
        .flatMap((line) => {
          try {
            return [JSON.parse(line)];
          } catch {
            // A line cut short by a crash.
            return [];
          }
        }),
    found = {
      accounts: read("accounts.json", "[]", (list) =>
        list.map((raw) =>
          raw.removed
            ? { username: raw.username, removed: true }
            : accountFrom({
                ...raw,
                grants: (raw.grants ?? [])
                  .map(floor)
                  .flatMap(splitBuyingOfficeGrant),
              }),
        ),
      ),
      payments: read("payments.json", "[]", (list) =>
        list.map((p) =>
          splitBuyingOfficePayment(
            movedOfficePayment({ ...p, floor: floor(p.floor) }),
          ),
        ),
      ),
      settings: read("settings.json", "{}", (given) => {
        const changes = { ...given };
        if ("PARK_FREE_FLOORS" in changes)
          changes.PARK_FREE_FLOORS = moveBuyingOfficeFreeFloors(
            moveOfficesFreeFloors(
              String(changes.PARK_FREE_FLOORS),
              legacyFloorMove(FLOOR_MOVE_OFFICES),
            ),
          );
        accessFrom(base, changes);
        return Object.entries(changes).map(([name, value]) => ({
          name,
          value: String(value),
        }));
      }),
      coupons: read("coupons.json", "[]", (list) =>
        list.map(cleanCoupon).map((terms) => ({ code: terms.code, terms })),
      ),
      messages: lines("visitor-messages.jsonl"),
      reports: lines("visitor-reports.jsonl"),
    },
    moved = {};
  for (const [name, list] of Object.entries(found)) {
    moved[name] = { found: list.length, moved: 0 };
    // Messages and reports have no name to tell them apart, so they move
    // only into an empty log.
    if (records[name].fill) moved[name].moved = await records[name].fill(list);
    else
      for (const entry of list)
        if (await records[name].add(entry)) moved[name].moved++;
  }
  return moved;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const envFile = process.env.PARK_ENV_FILE ?? ".env.local";
  if (envFile && existsSync(envFile)) process.loadEnvFile(envFile);
  const config = loadConfig(),
    records = await recordsFor(config);
  try {
    const moved = await moveData(
      fileURLToPath(new URL("../" + config.server.data + "/", import.meta.url)),
      records,
      config.access,
    );
    for (const [name, { found, moved: n }] of Object.entries(moved))
      console.log(`${name.padEnd(9)} ${n} moved of ${found} found`);
  } finally {
    await records.close();
  }
}
