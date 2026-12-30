// The park's connection to PostgreSQL: the address from the environment, the
// schema brought up to date at start-up, and word from other processes that
// a table has changed (the payments tool runs beside the server).
import { randomUUID } from "node:crypto";
import pg from "pg";
import { STEPS } from "./schema.js";

const CHANNEL = "park_changed";
// Any number, the same for every park process: one brings the schema up to
// date while the others wait.
const SCHEMA_LOCK = 7140194;
const RETRY_MS = 2000;

// Times are kept as ISO text throughout the park, numbers as numbers.
const types = {
  getTypeParser(oid, format) {
    if (format !== "binary") {
      if (oid === pg.types.builtins.TIMESTAMPTZ)
        return (value) => new Date(value).toISOString();
      if (oid === pg.types.builtins.NUMERIC || oid === pg.types.builtins.INT8)
        return Number;
    }
    return pg.types.getTypeParser(oid, format);
  },
};

// The address with its password hidden, for messages.
export function addressOf(url) {
  const at = new URL(url);
  const port = at.port || (at.protocol.startsWith("redis") ? 6379 : 5432);
  return `${at.hostname}:${port}${at.pathname}`;
}

export async function openDatabase(url, { log = () => {} } = {}) {
  const me = randomUUID(),
    options = {
      connectionString: url,
      types,
      application_name: "tour-factory",
      connectionTimeoutMillis: 5000,
    },
    pool = new pg.Pool({ ...options, max: 10 }),
    watchers = new Map();
  // An idle connection that drops is replaced by the pool.
  pool.on("error", (error) => log(`Database connection: ${error.message}`));

  async function within(work) {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const result = await work((sql, values) => client.query(sql, values));
      await client.query("commit");
      client.release();
      return result;
    } catch (error) {
      await client.query("rollback").catch(() => {});
      client.release();
      throw error;
    }
  }
  const migrate = () =>
    within(async (query) => {
      await query("select pg_advisory_xact_lock($1)", [SCHEMA_LOCK]);
      await query(`create table if not exists schema_steps (
        step integer primary key, name text not null,
        applied timestamptz not null default now())`);
      const { rows } = await query("select step from schema_steps");
      if (rows.length > STEPS.length)
        throw Error(
          `The database was made by a newer park (step ${rows.length}; this one knows ${STEPS.length}).`,
        );
      for (const [i, step] of STEPS.entries()) {
        if (rows.some((row) => row.step === i + 1)) continue;
        if (step.run) await step.run(query);
        else await query(step.sql);
        await query("insert into schema_steps (step, name) values ($1, $2)", [
          i + 1,
          step.name,
        ]);
      }
    });

  try {
    await migrate();
  } catch (error) {
    await pool.end();
    throw Error(
      `PARK_DATABASE_URL: the database at ${addressOf(url)} cannot be used: ${error.message}`,
      { cause: error },
    );
  }

  // One connection stays open to hear of changes. If it drops, everything
  // watched is read again once it is back, since a change may have been missed.
  let listener = null,
    closing = false,
    retry = null;
  async function listen(again) {
    const client = new pg.Client(options);
    const lost = () => {
      if (listener !== client) return;
      listener = null;
      client.end().catch(() => {});
      if (!closing) retry = setTimeout(() => listen(true), RETRY_MS);
    };
    client.on("error", lost);
    client.on("end", lost);
    client.on("notification", ({ payload }) => {
      const [table, from] = payload.split(" ");
      if (from !== me) watchers.get(table)?.();
    });
    listener = client;
    try {
      await client.connect();
      await client.query("listen " + CHANNEL);
      if (again) for (const reread of watchers.values()) reread();
    } catch (error) {
      log(`Waiting for the database: ${error.message}`);
      lost();
    }
  }
  await listen(false);

  return {
    query: (sql, values) => pool.query(sql, values),
    within,
    // Tell the other processes that a table has changed, as part of `query`'s
    // transaction: they hear of it only if it is kept.
    tell: (query, table) =>
      query("select pg_notify($1, $2)", [CHANNEL, `${table} ${me}`]),
    watch: (table, reread) => watchers.set(table, reread),
    async close() {
      closing = true;
      clearTimeout(retry);
      const client = listener;
      listener = null;
      await client?.end().catch(() => {});
      await pool.end();
    },
  };
}
