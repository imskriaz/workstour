// The visitors' log: what each did in the park, for them to look back on
// and for the administrator to audit. The rules of an entry are in
// shared/activity.js; where entries are kept is server/records.js.
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import {
  ACTIVITY,
  ACTIVITY_LIMITS,
  ADMINISTRATOR,
  cleanActivity,
  tallyOf,
} from "../shared/activity.js";

// One row for each name, as tallyOf() counts them.
const TALLY = `
  count(distinct visit) as visits,
  count(distinct floor) filter (where kind = 'floor') as floors,
  count(distinct campus) filter (where kind in ('floor', 'campus')) as campuses,
  count(*) filter (where kind = 'machine') as machines,
  count(*) filter (where kind = 'crew') as people,
  coalesce(sum(seconds), 0) as seconds,
  min(at) as first, max(at) as last`;

export function createActivity(
  { activity: kept, db: store, kept: where },
  { days = 365, now = Date.now, log = () => {} } = {},
) {
  // Redis keeps a store too, but only the database answers questions in SQL.
  const db = typeof store?.query === "function" ? store : null;
  // How many entries each visitor has sent in this hour.
  const hours = new Map();
  function note(username, kind, more = {}) {
    if (!Object.hasOwn(ACTIVITY, kind)) throw Error(`No activity "${kind}"`);
    return (
      kept
        .add({
          at: new Date(now()).toISOString(),
          username,
          visit: null,
          kind,
          campus: null,
          floor: null,
          detail: "",
          seconds: null,
          ...more,
        })
        // A visit never stops because its log could not be written.
        .catch((error) => log(`Activity not kept: ${error.message}`))
    );
  }
  // What a visitor's browser says they did. Returns how many were kept. The
  // limit is each visitor's own; on an account many people share (`shared`),
  // each visit's.
  async function report({ username, grants }, visit, events, shared = false) {
    const who = shared ? visit : username,
      hour = Math.floor(now() / 3600000),
      sent = hours.get(who),
      used = sent?.hour === hour ? sent.n : 0,
      fit = cleanActivity(events, {
        floors: FLOORS,
        campuses: CAMPUSES,
        grants,
      }).slice(0, Math.max(0, ACTIVITY_LIMITS.perHour - used));
    if (sent?.hour !== hour)
      for (const [name, other] of hours)
        if (other.hour !== hour) hours.delete(name);
    hours.set(who, { hour, n: used + fit.length });
    for (const { kind, ...entry } of fit)
      await note(username, kind, { ...entry, visit });
    return { kept: fit.length };
  }
  // Entries of one name, one visit, one kind or one campus, between two
  // times, or with some words in them; older than entry `before` for the
  // next page. Any may be left out.
  function testsOf(filter = {}) {
    const tests = [],
      text = (value) =>
        typeof value === "string" ? value.trim().slice(0, 80) : "",
      is = (field, value) =>
        value && tests.push({ fields: [field], is: value });
    is("username", text(filter.who));
    is("visit", text(filter.visit));
    is("kind", text(filter.kind));
    if (/^\d{1,3}$/.test(filter.campus ?? "")) is("campus", filter.campus);
    if (text(filter.q))
      tests.push({ fields: ["detail", "username"], has: text(filter.q) });
    for (const [field, side] of [
      ["from", "after"],
      ["to", "before"],
    ]) {
      const at = new Date(text(filter[field]));
      if (text(filter[field]) && !Number.isNaN(at.getTime()))
        tests.push({ field: "at", [side]: at.toISOString() });
    }
    const before = Number(filter.before);
    if (Number.isInteger(before) && before > 0)
      tests.push({ field: "n", before });
    return tests;
  }
  const search = async (filter = {}) => ({
    ...(await kept.search(testsOf(filter), filter.limit)),
    kept: where,
  });
  const everything = async (tests) =>
    (await kept.search(tests, Infinity)).entries;
  return {
    note,
    report,
    search,
    // What one visitor, or one visit, adds up to, and each floor they saw.
    async of(username, visit = null) {
      if (!db) {
        const entries = await everything(
            testsOf({ who: username, visit: visit ?? undefined }),
          ),
          floors = new Map();
        for (const e of entries) {
          if (e.floor === null || !e.kind.startsWith("floor")) continue;
          const seen = floors.get(e.floor) ?? {
            floor: e.floor,
            times: 0,
            seconds: 0,
            first: e.at,
            last: e.at,
          };
          if (e.kind === "floor") seen.times++;
          seen.seconds += e.seconds ?? 0;
          if (e.at > seen.last) seen.last = e.at;
          if (e.at < seen.first) seen.first = e.at;
          floors.set(e.floor, seen);
        }
        return {
          ...tallyOf(entries),
          seen: [...floors.values()].sort((a, b) => a.floor - b.floor),
        };
      }
      const whose =
          "lower(username) = lower($1) and ($2::uuid is null or visit = $2)",
        values = [username, visit],
        [total, seen] = await Promise.all([
          db.query(`select ${TALLY} from activity where ${whose}`, values),
          db.query(
            `select floor, count(*) filter (where kind = 'floor') as times,
              coalesce(sum(seconds), 0) as seconds, min(at) as first,
              max(at) as last
             from activity where ${whose} and floor is not null
              and kind in ('floor', 'floor-left')
             group by floor order by floor`,
            values,
          ),
        ]);
      return { ...total.rows[0], seen: seen.rows };
    },
    // Every visitor with something in the log, the latest first.
    async visitors() {
      if (db)
        return (
          await db.query(
            `select username, ${TALLY} from activity where username <> $1
             group by username order by max(at) desc, username`,
            [ADMINISTRATOR],
          )
        ).rows;
      const names = new Map();
      for (const e of await everything([]))
        if (e.username !== ADMINISTRATOR)
          names.set(e.username, [...(names.get(e.username) ?? []), e]);
      return [...names]
        .map(([username, entries]) => ({ username, ...tallyOf(entries) }))
        .sort(
          (a, b) =>
            b.last.localeCompare(a.last) ||
            a.username.localeCompare(b.username),
        );
    },
    // Entries older than the park keeps them are removed.
    tidy: () => kept.forget(new Date(now() - days * 86400000).toISOString()),
  };
}
