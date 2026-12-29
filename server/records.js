// Everything the park keeps, by name: which fields each record has and the
// columns they are kept in (server/schema.js). They can
// also be held in memory alone, for tests and audits.
import { openDatabase } from "./database.js";
import { journal, table } from "./store.js";

const same = (...fields) => Object.fromEntries(fields.map((f) => [f, f]));

const TABLES = {
  accounts: {
    table: "accounts",
    key: "username",
    columns: {
      ...same("username", "salt", "hash", "grants", "package", "addons"),
      ...same("name", "email", "phone", "made", "removed"),
      freeUntil: "free_until",
    },
    defaults: { grants: [], removed: false },
    order: "made nulls first, username",
  },
  sessions: {
    table: "sessions",
    key: "digest",
    columns: same("digest", "username", "visit", "started", "ends"),
  },
  payments: {
    table: "payment_requests",
    key: "id",
    columns: {
      ...same("id", "username", "plan", "floor", "campus", "mode"),
      ...same("transaction", "coupon", "price", "currency", "months"),
      ...same("state", "asked", "decided", "until"),
      listPrice: "list_price",
      sourceCampus: "source_campus",
      pairedFloor: "paired_floor",
    },
    nulls: new Set(["floor", "campus", "coupon", "decided", "until"]),
    order: "length(id), id",
  },
  coupons: {
    table: "coupons",
    key: "code",
    columns: same("code", "terms"),
    json: ["terms"],
  },
  places: {
    table: "visitor_places",
    key: "username",
    columns: same("username", "campus", "x", "z", "yaw", "at"),
  },
  settings: {
    table: "park_settings",
    key: "name",
    columns: same("name", "value"),
  },
};
const JOURNALS = {
  messages: {
    table: "visitor_messages",
    columns: {
      ...same("id", "kind", "channel", "at"),
      from: "sender",
      to: "recipient",
      text: "body",
    },
    defaults: { text: "" },
  },
  reports: {
    table: "visitor_reports",
    columns: { from: "sender", who: "about", text: "body", at: "at" },
    defaults: { text: "" },
  },
  activity: {
    table: "activity",
    columns: same(
      "at",
      "username",
      "visit",
      "kind",
      "campus",
      "floor",
      "detail",
      "seconds",
    ),
    defaults: { detail: "" },
  },
};

function recordsOver(db) {
  const records = { db, kept: db ? "database" : "this run only" };
  for (const [name, def] of Object.entries(TABLES))
    records[name] = table(db, def);
  for (const [name, def] of Object.entries(JOURNALS))
    records[name] = journal(db, def);
  // What was asked for is kept before the connection closes.
  records.close = async () => {
    for (const name of [...Object.keys(TABLES), ...Object.keys(JOURNALS)])
      await records[name].settled();
    await db?.close();
  };
  return records;
}

// Records in memory alone, for code and tests that keep nothing.
export const memoryRecords = () => recordsOver(null);

export async function openRecords({ url, log }) {
  const db = await openDatabase(url, { log }),
    records = recordsOver(db);
  try {
    for (const name of Object.keys(TABLES)) await records[name].ready;
  } catch (error) {
    await db.close();
    throw error;
  }
  return records;
}

// The records the park's own tools work on: those of the running park, so
// there must be a database.
export function recordsFor({ server: { database: url } }) {
  if (!url || url === "memory")
    throw Error(
      "PARK_DATABASE_URL must give the PostgreSQL database the park keeps its records in.",
    );
  return openRecords({ url, log: console.error });
}
