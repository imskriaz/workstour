// The visitors' messages and reports, as the administrator reads them: newest
// first, narrowed by visitor, channel, kind and words. They outlast a restart
// when the park has a database.
const clean = (value, most = 80) =>
  typeof value === "string" ? value.trim().slice(0, most) : "";

export function createPresenceLog({ messages, reports, kept }) {
  // filter: { who, channel, kind, q, limit } — any may be left out.
  const search =
    (journal, names) =>
    async (filter = {}) => {
      const tests = [],
        who = clean(filter.who, 40),
        channel = clean(filter.channel, 20),
        kind = clean(filter.kind, 20),
        q = clean(filter.q);
      if (who) tests.push({ fields: names, is: who });
      // A report has neither a channel nor a kind.
      if (journal === messages) {
        if (channel) tests.push({ fields: ["channel"], is: channel });
        if (kind) tests.push({ fields: ["kind"], is: kind });
      }
      if (q) tests.push({ fields: ["text"], has: q });
      return { ...(await journal.search(tests, filter.limit)), kept };
    };
  return {
    messages: search(messages, ["from", "to"]),
    reports: search(reports, ["from", "who"]),
  };
}
