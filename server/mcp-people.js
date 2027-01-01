// The MCP server's tools for the people of the park: what waits for an answer,
// what visitors did, what they said and reported in the 3D world, and their
// passes. Names are shown; passwords, e-mail addresses, telephone numbers and
// full payment references never are.
import { cleanRole, roleKey } from "../core/identity.js";
import { createActivity } from "./activity.js";
import { createPayments } from "./payments.js";
import { createPresenceLog } from "./presence-log.js";

const MOST = 200;
const str = (description) => ({ type: "string", description });
const num = (description) => ({ type: "number", description });
const few = (limit, usual = 40) =>
  Math.min(MOST, Math.max(1, Math.floor(Number(limit)) || usual));
// The last figures are enough to tell two payments apart.
const masked = (reference) =>
  reference ? "…" + String(reference).slice(-4) : null;
const short = (text, most = 400) => String(text ?? "").slice(0, most);

export const payment = ({ transaction, ...entry }) => ({
  ...entry,
  transaction: masked(transaction),
});

// Sends the answer to a feedback entry to the person who wrote it. Someone who
// was not signed in has no inbox here, and that is said.
export async function answerFeedback(entry, text, { social, from }) {
  if (!entry.username)
    return {
      delivered: false,
      reason:
        "The sender was not signed in, so the answer is kept on the entry only.",
    };
  const message = await social.saveMessage({
    from,
    to: entry.username,
    groupSlug: "",
    text: `About your feedback ${entry.id}: ${text}`.slice(0, 1500),
    imageData: null,
    imageCaption: "",
    at: new Date().toISOString(),
  });
  return { delivered: true, messageId: message.id, to: entry.username };
}

// The Redis journal caps each search even if the activity summary asks for
// everything. Split the search into disjoint ranges because different writers
// can reuse an entry number, and the journal can contain them out of order.
function redisActivityJournal(journal) {
  async function collect(tests, { entries, total }) {
    if (entries.length === total) return entries;
    for (const field of ["n", "at"]) {
      const values = [...new Set(entries.map((entry) => entry[field]))].sort(
        field === "n" ? (a, b) => a - b : undefined,
      );
      if (values.length < 2) continue;
      const pivot = values[Math.floor(values.length / 2)];
      const older = [...tests, { field, before: pivot }];
      const newer = [...tests, { field, after: pivot }];
      const [early, late] = await Promise.all([
        journal.search(older, Infinity),
        journal.search(newer, Infinity),
      ]);
      if (!early.total || !late.total || early.total + late.total !== total)
        throw new Error(
          "The Redis activity journal changed. Try the summary again.",
        );
      const [first, second] = await Promise.all([
        collect(older, early),
        collect(newer, late),
      ]);
      return [...first, ...second];
    }
    throw new Error("Too many Redis activity entries share a number and time.");
  }
  return {
    ...journal,
    async search(tests = [], limit) {
      const page = await journal.search(tests, limit);
      if (limit !== Infinity || page.entries.length === page.total) return page;
      return { ...page, entries: await collect(tests, page) };
    },
  };
}

export function createPeopleTools({
  records,
  social,
  guardWrite,
  actor,
  flagsOf,
}) {
  const activity = createActivity(
      records.kept === "Redis"
        ? { ...records, activity: redisActivityJournal(records.activity) }
        : records,
    ),
    payments = createPayments(records.payments),
    world = createPresenceLog(records);

  // The newest word of each conversation with the system, if it is not ours.
  const unansweredMessages = () => {
    const talks = new Map();
    for (const message of social.listMessages()) {
      if (message.groupSlug) continue;
      if (message.from !== actor && message.to !== actor) continue;
      const other = message.from === actor ? message.to : message.from;
      talks.set(other, message);
    }
    return [...talks.values()].filter(({ from }) => from !== actor);
  };
  // Discussions nobody has answered: the latest entry of a thread is a
  // person's, and no reply points at it.
  const unansweredDiscussions = () => {
    const entries = records.wiki.all(),
      answered = new Set(
        entries.map((e) => e.proposedChanges?._replyTo).filter(Boolean),
      );
    return entries.filter(
      (e) =>
        e.status === "approved" &&
        ["discussion", "suggestion", "feedback"].includes(e.kind) &&
        e.author !== actor &&
        !answered.has(e.id),
    );
  };

  return [
    {
      name: "inbox",
      description:
        "Everything that waits for an answer or a decision: messages to the system, open feedback, unanswered Library discussions, entries and articles to moderate, flagged posts, reports from the 3D world and payments to check. Each item names the tool that answers it.",
      readOnly: true,
      schema: {
        type: "object",
        properties: { limit: num("Most items of each kind (default 20)") },
      },
      run: async ({ limit } = {}) => {
        const most = few(limit, 20),
          part = (items, answerWith, shape) => ({
            total: items.length,
            answerWith,
            items: items.slice(0, most).map(shape),
          });
        const wiki = records.wiki.all(),
          reports = await world.reports({ limit: most });
        return {
          messages: part(
            unansweredMessages(),
            "community_reply kind=message",
            ({ id, from, text, at }) => ({ id, from, text: short(text), at }),
          ),
          feedback: part(
            records.feedback.all().filter(({ state }) => state === "open"),
            "feedback_reply",
            ({ id, username, category, message, at }) => ({
              id,
              username: username ?? null,
              category,
              message: short(message),
              at,
            }),
          ),
          discussions: part(
            unansweredDiscussions(),
            "wiki_reply",
            ({ id, author, entityType, entityId, body, at }) => ({
              id,
              author,
              on: `${entityType}:${entityId}`,
              body: short(body),
              at,
            }),
          ),
          moderation: part(
            wiki.filter(({ status }) => status === "pending"),
            "wiki_update",
            ({ id, author, kind, entityType, entityId, title, at }) => ({
              id,
              author,
              kind,
              on: `${entityType}:${entityId}`,
              title,
              at,
            }),
          ),
          articles: part(
            social.listArticles().filter(({ status }) => status === "pending"),
            "community_update kind=article",
            ({ slug, title, author, updatedAt }) => ({
              slug,
              title,
              author,
              updatedAt,
            }),
          ),
          flagged: part(
            flagsOf(),
            "community_update or community_delete",
            (x) => x,
          ),
          reports: {
            total: reports.total,
            answerWith: "community_create kind=message",
            items: reports.entries,
          },
          payments: part(
            payments.all().filter(({ state }) => state === "pending"),
            "payment_decide",
            payment,
          ),
        };
      },
    },
    {
      name: "activity_search",
      description:
        "What visitors did: entries of the log, newest first, narrowed by visitor, kind, campus, time or words. Page back with before = the n of the last entry.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          who: str("Username"),
          kind: str("e.g. login, campus, floor, machine, crew"),
          campus: str("Campus number"),
          from: str("ISO time, earliest"),
          to: str("ISO time, latest"),
          q: str("Words in the detail"),
          before: num("Entry number to page back from"),
          limit: num("Default 40, most 200"),
        },
      },
      run: async (filter = {}) =>
        activity.search({ ...filter, limit: few(filter.limit) }),
    },
    {
      name: "activity_visitors",
      description:
        "Every visitor with something in the log: visits, floors, campuses, machines, time spent, first and last seen. With username, that visitor's floors too.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          username: str("One visitor"),
          limit: num("Default 40, most 200"),
        },
      },
      run: async ({ username, limit } = {}) => {
        if (username)
          return { username, ...(await activity.of(String(username))) };
        const all = await activity.visitors();
        return { total: all.length, visitors: all.slice(0, few(limit)) };
      },
    },
    {
      name: "world_messages",
      description:
        "What visitors said to each other in the 3D world, or what they reported, newest first.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          show: { ...str("Default messages"), enum: ["messages", "reports"] },
          who: str("Username"),
          channel: str("Channel"),
          q: str("Words in the text"),
          limit: num("Default 40, most 200"),
        },
      },
      run: async ({ show = "messages", limit, ...filter } = {}) =>
        world[show === "reports" ? "reports" : "messages"]({
          ...filter,
          limit: few(limit),
        }),
    },
    {
      name: "payments_list",
      description:
        "Requests for paid passes and the discount codes. Payment references are shortened to their last four characters.",
      readOnly: true,
      schema: {
        type: "object",
        properties: {
          state: str("pending, verified or rejected"),
          username: str("Username"),
          limit: num("Default 40, most 200"),
        },
      },
      run: async ({ state, username, limit } = {}) => {
        const found = payments
          .all()
          .filter(
            (entry) =>
              (!state || entry.state === state) &&
              (!username || entry.username === username),
          )
          .reverse();
        return {
          total: found.length,
          payments: found.slice(0, few(limit)).map(payment),
          coupons: records.coupons.all(),
        };
      },
    },
    {
      name: "payment_decide",
      description:
        "Record the owner's decision on a payment request. 'verified' opens the paid floors, so use it only after the owner said the money arrived.",
      schema: {
        type: "object",
        required: ["id", "verdict", "ownerConfirmed"],
        properties: {
          id: str("Request number"),
          verdict: { ...str("Decision"), enum: ["verified", "rejected"] },
          ownerConfirmed: {
            type: "boolean",
            description: "True only when the owner decided this request",
          },
        },
      },
      run: async ({ id, verdict, ownerConfirmed }) => {
        guardWrite();
        if (ownerConfirmed !== true)
          throw new Error("The owner decides payments. Ask them first.");
        return payment(await payments.decide(String(id), verdict));
      },
    },
    {
      name: "user_set_role",
      description:
        "Make a member a moderator, who may approve and remove other people's entries, or a visitor again. Administrators are made on the administration page only.",
      schema: {
        type: "object",
        required: ["username", "role", "ownerConfirmed"],
        properties: {
          username: str("Username"),
          role: { ...str("Role"), enum: ["visitor", "moderator"] },
          ownerConfirmed: {
            type: "boolean",
            description: "True only when the owner asked for it",
          },
        },
      },
      run: async ({ username, role, ownerConfirmed }) => {
        guardWrite();
        const name = String(username ?? "").toLowerCase(),
          next = cleanRole(role);
        if (!records.accounts.get(name))
          throw new Error(`There is no registered member "${name}".`);
        if (next === "admin")
          throw new Error(
            "Administrators are made on the administration page.",
          );
        if (ownerConfirmed !== true)
          throw new Error("The owner decides roles. Ask them first.");
        await records.settings.put({ name: roleKey(name), value: next });
        return { username: name, role: next };
      },
    },
  ];
}
