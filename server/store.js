// What the park keeps, in two shapes, each over PostgreSQL or, for tests and
// audits that must leave nothing behind, over memory alone.
//
//   table(…)  A small set of records read on almost every request, such as
//             accounts and sessions. Every record is also held here, so
//             reading is instant; a write is answered only once the database
//             has kept it. Changes from other processes are read in.
//   journal(…) Entries that are only ever added, such as messages and
//             activity. They stay in the database and are searched there.

const columnsOf = (def) => Object.values(def.columns);

// `def` is { table, key, columns: { field: column }, json: [field] }: `key`
// is the field that names a record.
export function table(db, def) {
  const held = new Map(),
    fields = Object.keys(def.columns),
    columns = columnsOf(def),
    json = new Set(def.json),
    values = (entry) =>
      fields.map((field) =>
        json.has(field)
          ? JSON.stringify(entry[field])
          : (entry[field] ?? def.defaults?.[field] ?? null),
      ),
    // A record as it was given: what it never had is left out.
    entryOf = (row) =>
      Object.fromEntries(
        fields
          .map((field) => [field, row[def.columns[field]]])
          .filter(([field, value]) => value !== null || def.nulls?.has(field)),
      ),
    marks = columns.map((_, i) => "$" + (i + 1)).join(", "),
    insert = `insert into ${def.table} (${columns.join(", ")}) values (${marks})`,
    keyColumn = def.columns[def.key];
  // One change at a time, so a record read back never replaces a newer one.
  let turn = Promise.resolve();
  const next = (work) => {
    const done = turn.then(work);
    turn = done.catch(() => {});
    return done;
  };
  async function read() {
    const { rows } = await db.query(
      `select ${columns.join(", ")} from ${def.table} order by ${def.order ?? keyColumn}`,
    );
    held.clear();
    for (const row of rows) {
      const entry = entryOf(row);
      held.set(entry[def.key], entry);
    }
  }
  if (db) db.watch(def.table, () => next(read).catch(() => {}));
  const ready = db ? next(read) : Promise.resolve();
  const upsert = `${insert} on conflict (${keyColumn}) do update set ${columns
    .map((column) => `${column} = excluded.${column}`)
    .join(", ")}`;
  // Everything in one `apply` is kept, or none of it.
  const apply = ({ put = [], drop = [] }) =>
    next(async () => {
      if (db)
        await db.within(async (query) => {
          for (const key of drop)
            await query(`delete from ${def.table} where ${keyColumn} = $1`, [
              key,
            ]);
          for (const entry of put) await query(upsert, values(entry));
          await db.tell(query, def.table);
        });
      for (const key of drop) held.delete(key);
      for (const entry of put) held.set(entry[def.key], entry);
    });
  return {
    // Resolves once the records have first been read.
    ready,
    all: () => [...held.values()],
    get: (key) => held.get(key),
    apply,
    put: (entry) => apply({ put: [entry] }),
    drop: (key) => apply({ drop: [key] }),
    // False if the name, or anything else that must be unique, is taken.
    add: (entry) =>
      next(async () => {
        if (held.has(entry[def.key])) return false;
        if (db) {
          const added = await db.within(async (query) => {
            const { rowCount } = await query(
              insert + " on conflict do nothing",
              values(entry),
            );
            if (rowCount) await db.tell(query, def.table);
            return rowCount;
          });
          if (!added) {
            // Another process got there first: know what it kept.
            await read();
            return false;
          }
        }
        held.set(entry[def.key], entry);
        return true;
      }),
    // The record as it is now, changed by `turnInto(entry)`, with nobody else
    // able to change it meanwhile. What `turnInto` throws, this throws.
    change: (key, turnInto) =>
      next(async () => {
        if (!db) {
          const entry = turnInto(held.get(key));
          held.set(key, entry);
          return entry;
        }
        const entry = await db.within(async (query) => {
          const { rows } = await query(
            `select ${columns.join(", ")} from ${def.table} where ${keyColumn} = $1 for update`,
            [key],
          );
          const changed = turnInto(rows[0] && entryOf(rows[0]));
          await query(upsert, values(changed));
          await db.tell(query, def.table);
          return changed;
        });
        held.set(key, entry);
        return entry;
      }),
    // Everything asked for so far is done.
    settled: () => turn,
  };
}

// How many entries one page shows, and the most one request may ask for.
export const JOURNAL = Object.freeze({ page: 200, most: 1000, memory: 5000 });

// `def` is { table, columns: { field: column } }. A filter is a list of
// tests, all of which an entry must pass: { fields, is } for a value any of
// the fields holds, { fields, has } for words in one, { field, before } and
// { field, after } for an order. Names compare without regard to case.
export function journal(db, def) {
  const kept = [],
    fields = Object.keys(def.columns),
    columns = columnsOf(def),
    insert = `insert into ${def.table} (${columns.join(", ")}) values (${columns
      .map((_, i) => "$" + (i + 1))
      .join(", ")})`,
    values = (entry) =>
      fields.map((field) => entry[field] ?? def.defaults?.[field] ?? null);
  let turn = Promise.resolve(),
    n = 0;
  const low = (value) => String(value ?? "").toLowerCase();
  const passes = (entry, test) =>
    "is" in test
      ? test.fields.some((field) => low(entry[field]) === low(test.is))
      : "has" in test
        ? test.fields.some((field) => low(entry[field]).includes(low(test.has)))
        : "after" in test
          ? entry[test.field] >= test.after
          : entry[test.field] < test.before;
  function where(tests) {
    const values = [],
      mark = (value) => "$" + values.push(value);
    const parts = tests.map((test) => {
      if ("is" in test) {
        const m = mark(low(test.is));
        return `(${test.fields.map((f) => `lower(${def.columns[f]}::text) = ${m}`).join(" or ")})`;
      }
      if ("has" in test) {
        const m = mark(low(test.has));
        return `(${test.fields.map((f) => `strpos(lower(${def.columns[f]}::text), ${m}) > 0`).join(" or ")})`;
      }
      const column = test.field === "n" ? "n" : def.columns[test.field];
      return "after" in test
        ? `${column} >= ${mark(test.after)}`
        : `${column} < ${mark(test.before)}`;
    });
    return { sql: parts.length ? " where " + parts.join(" and ") : "", values };
  }
  const entryOf = (row) => ({
    n: row.n,
    ...Object.fromEntries(
      fields.map((field) => [field, row[def.columns[field]]]),
    ),
  });
  return {
    // Added in order. Resolves once kept; `settled` waits for them all.
    add(entry) {
      const done = turn.then(async () => {
        if (!db) {
          kept.push({ n: ++n, ...entry });
          if (kept.length > JOURNAL.memory) kept.shift();
          return;
        }
        await db.query(insert, values(entry));
      });
      turn = done.catch(() => {});
      return done;
    },
    // Old entries put into an empty journal, all of them or none. Returns how
    // many: 0 if there was something in it already.
    fill(entries) {
      const done = turn.then(async () => {
        if (!db) {
          if (kept.length) return 0;
          for (const entry of entries) kept.push({ n: ++n, ...entry });
          return entries.length;
        }
        return db.within(async (query) => {
          await query(`lock table ${def.table} in share row exclusive mode`);
          const { rowCount } = await query(
            `select 1 from ${def.table} limit 1`,
          );
          if (rowCount) return 0;
          for (const entry of entries) await query(insert, values(entry));
          return entries.length;
        });
      });
      turn = done.catch(() => {});
      return done;
    },
    // The newest first, a page at a time, and how many there are in all.
    async search(tests = [], limit = JOURNAL.page) {
      // What was added before this was asked is found by it.
      await turn;
      const most = Math.min(
        db ? JOURNAL.most : JOURNAL.memory,
        Math.max(1, Math.floor(Number(limit)) || JOURNAL.page),
      );
      if (!db) {
        const found = kept.filter((entry) =>
          tests.every((test) => passes(entry, test)),
        );
        return {
          entries: found.slice(-most).reverse(),
          total: found.length,
        };
      }
      const { sql, values } = where(tests),
        [page, count] = await Promise.all([
          db.query(
            `select n, ${columns.join(", ")} from ${def.table}${sql} order by n desc limit ${most}`,
            values,
          ),
          db.query(`select count(*) as total from ${def.table}${sql}`, values),
        ]);
      return { entries: page.rows.map(entryOf), total: count.rows[0].total };
    },
    // Entries from before a time are removed. Returns how many.
    async forget(before) {
      if (db)
        return (
          await db.query(`delete from ${def.table} where at < $1`, [before])
        ).rowCount;
      const old = kept.filter((entry) => entry.at < before).length;
      kept.splice(0, kept.length, ...kept.filter((e) => e.at >= before));
      return old;
    },
    settled: () => turn,
  };
}
