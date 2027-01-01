import { randomUUID } from "node:crypto";
import { createClient } from "redis";
import { JOURNALS, recordsOver, TABLES } from "./records.js";
import { JOURNAL } from "./store.js";

const encode = JSON.stringify;
const decode = JSON.parse;

// Every process holds the records it reads. The park and its MCP server write to
// the same ones, so each says what it changed and the others read that again:
// a reply written by one is on the page served by the other at once, and
// neither writes over the other with what it held before.
async function createNotices(client, log) {
  const self = randomUUID(),
    // Notices reach every numbered database of a server, so each has its own.
    channel = `park:changed:${client.options?.database ?? 0}`,
    watchers = new Map(),
    listener = client.duplicate();
  listener.on("error", (error) => log(`Redis notices: ${error.message}`));
  // What was changed while the connection was down was not heard.
  let connected = false;
  listener.on("ready", () => {
    if (connected) for (const reread of watchers.values()) reread();
    connected = true;
  });
  await listener.connect();
  await listener.subscribe(channel, (text) => {
    const [from, key] = text.split(" ");
    if (from !== self) watchers.get(key)?.();
  });
  return {
    tell: (key) => client.publish(channel, `${self} ${key}`),
    watch: (key, reread) => watchers.set(key, reread),
    close: () => listener.quit(),
  };
}

// Several notices that arrive while a reading waits its turn need one reading.
function rereader(next, read, log) {
  let waiting = false;
  return () => {
    if (waiting) return;
    waiting = true;
    next(() => {
      waiting = false;
      return read();
    }).catch((error) => log(`Redis records not read again: ${error.message}`));
  };
}

function redisTable(client, def, notices, log) {
  const key = `table:${def.table}`;
  const held = new Map();
  let turn = Promise.resolve();
  const next = (work) => {
    const done = turn.then(work);
    turn = done.catch(() => {});
    return done;
  };
  const normalize = (entry) =>
    Object.fromEntries(
      Object.keys(def.columns)
        .map((field) => [field, entry[field]])
        .filter(
          ([field, value]) =>
            value !== undefined && (value !== null || def.nulls?.has(field)),
        ),
    );
  const read = async () => {
    const values = await client.hGetAll(key);
    held.clear();
    for (const [id, value] of Object.entries(values)) {
      const entry = normalize(decode(value));
      held.set(entry[def.key] ?? id, entry);
    }
  };
  const ready = next(read);
  notices.watch(key, rereader(next, read, log));
  const apply = ({ put = [], drop = [] }) =>
    next(async () => {
      if (drop.length) await client.hDel(key, drop);
      for (const entry of put) {
        const value = normalize({ ...def.defaults, ...entry });
        await client.hSet(key, value[def.key], encode(value));
        held.set(value[def.key], value);
      }
      for (const id of drop) held.delete(id);
      await notices.tell(key);
    });
  return {
    ready,
    all: () => [...held.values()],
    get: (id) => held.get(id),
    apply,
    put: (entry) => apply({ put: [entry] }),
    drop: (id) => apply({ drop: [id] }),
    add: (entry) =>
      next(async () => {
        const value = normalize({ ...def.defaults, ...entry });
        const added = await client.hSetNX(key, value[def.key], encode(value));
        if (!added) {
          await read();
          return false;
        }
        held.set(value[def.key], value);
        await notices.tell(key);
        return true;
      }),
    change: (id, turnInto) =>
      next(async () => {
        const changed = normalize({
          ...def.defaults,
          ...turnInto(held.get(id)),
        });
        await client.hSet(key, changed[def.key], encode(changed));
        held.set(changed[def.key], changed);
        await notices.tell(key);
        return changed;
      }),
    settled: () => turn,
  };
}

function redisJournal(client, def, notices, log) {
  const key = `journal:${def.table}`;
  const kept = [];
  let n = 0;
  let turn = Promise.resolve();
  const next = (work) => {
    const done = turn.then(work);
    turn = done.catch(() => {});
    return done;
  };
  const read = async () => {
    const values = await client.lRange(key, 0, -1);
    kept.splice(0, kept.length, ...values.map(decode));
    n = kept.reduce((max, entry) => Math.max(max, entry.n ?? 0), 0);
  };
  const ready = next(read);
  notices.watch(key, rereader(next, read, log));
  const add = (entry) =>
    next(async () => {
      const value = { n: ++n, ...entry };
      await client.rPush(key, encode(value));
      kept.push(value);
      while (kept.length > JOURNAL.memory) {
        kept.shift();
        await client.lPop(key);
      }
      await notices.tell(key);
    });
  return {
    ready,
    add,
    fill: (entries) =>
      next(async () => {
        if (kept.length) return 0;
        const values = entries.map((entry) => ({ n: ++n, ...entry }));
        if (values.length) await client.rPush(key, values.map(encode));
        kept.push(...values);
        await notices.tell(key);
        return values.length;
      }),
    search: async (tests = [], limit = JOURNAL.page) => {
      await turn;
      const most = Math.min(
        JOURNAL.most,
        Math.max(1, Math.floor(Number(limit)) || JOURNAL.page),
      );
      const low = (value) => String(value ?? "").toLowerCase();
      const passes = (entry, test) =>
        "is" in test
          ? test.fields.some((field) => low(entry[field]) === low(test.is))
          : "has" in test
            ? test.fields.some((field) =>
                low(entry[field]).includes(low(test.has)),
              )
            : "after" in test
              ? entry[test.field] >= test.after
              : entry[test.field] < test.before;
      const found = kept.filter((entry) =>
        tests.every((test) => passes(entry, test)),
      );
      return { entries: found.slice(-most).reverse(), total: found.length };
    },
    forget: (before) =>
      next(async () => {
        const fresh = kept.filter((entry) => entry.at >= before);
        const old = kept.length - fresh.length;
        if (!old) return 0;
        await client.del(key);
        if (fresh.length) await client.rPush(key, fresh.map(encode));
        kept.splice(0, kept.length, ...fresh);
        await notices.tell(key);
        return old;
      }),
    settled: () => turn,
  };
}

export async function openRedisRecords({ url, log = () => {} }) {
  const client = createClient({ url });
  client.on("error", (error) => log(`Redis connection: ${error.message}`));
  try {
    await client.connect();
  } catch (error) {
    await client.disconnect().catch(() => {});
    throw Error(
      `PARK_DATABASE_URL: Redis at ${new URL(url).hostname} cannot be used: ${error.message}`,
      { cause: error },
    );
  }
  const notices = await createNotices(client, log);
  const records = recordsOver(client, {
    tableFactory: (db, def) => redisTable(db, def, notices, log),
    journalFactory: (db, def) => redisJournal(db, def, notices, log),
    close: async () => {
      await notices.close();
      await client.quit();
    },
  });
  await Promise.all(
    [...Object.keys(TABLES), ...Object.keys(JOURNALS)].map(
      (name) => records[name].ready,
    ),
  );
  records.url = url;
  records.kept = "Redis";
  return records;
}
