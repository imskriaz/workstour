import assert from "node:assert/strict";
import test from "node:test";
import { createMcpTools } from "../server/mcp-tools.js";
import { memoryRecords } from "../server/records.js";
import { createSocialStore } from "../server/social-store.js";
import { JOURNAL } from "../server/store.js";

function open({ readOnly = false, records = memoryRecords() } = {}) {
  const social = createSocialStore(records.settings),
    tools = createMcpTools({ records, social, readOnly }),
    call = (name, args) => tools.call(name, args);
  return { records, social, call };
}
const at = (minute) => `2027-01-01T06:${String(minute).padStart(2, "0")}:00Z`;

test("the inbox holds what waits for an answer, and an answer empties it", async () => {
  const { records, social, call } = open();
  await social.saveMessage({
    from: "rina",
    to: "system",
    text: "Hi",
    at: at(1),
  });
  await records.feedback.put({
    id: "FB-1",
    source: "web",
    username: "rina",
    email: "rina@example.com",
    category: "bug",
    message: "The lift stops",
    state: "open",
    note: "",
    at: at(2),
  });
  await records.wiki.put({
    id: "WK-1",
    kind: "discussion",
    entityType: "floor",
    entityId: "C1F1",
    author: "rina",
    title: "",
    body: "How many bales?",
    status: "approved",
    at: at(3),
  });
  const before = await call("inbox");
  assert.equal(before.messages.total, 1);
  assert.equal(before.feedback.total, 1);
  assert.equal(before.discussions.total, 1);
  assert.doesNotMatch(JSON.stringify(before), /example\.com/, "no address");

  await call("community_reply", {
    kind: "message",
    id: before.messages.items[0].id,
    text: "Hello Rina",
  });
  const answer = await call("feedback_reply", {
    id: "FB-1",
    reply: "Fixed",
    state: "resolved",
  });
  assert.equal(answer.delivered, true);
  assert.equal(answer.to, "rina");
  assert.ok(
    social.listMessages().some((m) => m.to === "rina" && /Fixed/.test(m.text)),
    "the answer is in her messages",
  );
  await call("wiki_reply", { id: "WK-1", body: "Forty" });
  const after = await call("inbox");
  assert.equal(after.messages.total, 0);
  assert.equal(after.feedback.total, 0);
  assert.equal(after.discussions.total, 0);
});

test("feedback from someone not signed in says it reached nobody", async () => {
  const { records, call } = open();
  await records.feedback.put({
    id: "FB-2",
    source: "web",
    username: null,
    message: "Nice",
    state: "open",
    note: "",
    at: at(1),
  });
  const answer = await call("feedback_reply", { id: "FB-2", reply: "Thanks" });
  assert.equal(answer.delivered, false);
  assert.match(answer.reason, /not signed in/);
});

test("activity can be searched and added up for each visitor", async () => {
  const { records, call } = open();
  for (const [username, floor] of [
    ["rina", 1],
    ["rina", 2],
    ["karim", 1],
  ])
    await records.activity.add({
      at: at(floor),
      username,
      visit: "v",
      kind: "floor",
      floor,
      campus: 1,
      detail: "",
      seconds: 30,
    });
  assert.equal((await call("activity_search", { who: "rina" })).total, 2);
  const { visitors } = await call("activity_visitors");
  assert.equal(visitors.length, 2);
  const one = await call("activity_visitors", { username: "rina" });
  assert.equal(one.seen.length, 2);
});

test("Redis activity totals keep duplicate and out-of-order numbers at page boundaries", async () => {
  const records = memoryRecords();
  const at = (second) =>
    new Date(Date.UTC(2027, 0, 1, 0, 0, second)).toISOString();
  const note = (n, second, username, kind, more = {}) => ({
    n,
    at: at(second),
    username,
    kind,
    visit: null,
    campus: null,
    floor: null,
    seconds: null,
    ...more,
  });
  await records.activity.fill([
    note(5000, 0, "karim", "login"),
    note(2, 1, "rina", "floor", { floor: 34, campus: 1, visit: "first" }),
    ...Array.from({ length: JOURNAL.most }, (_, index) =>
      note(2, index + 2, "rina", "crew", { visit: "first" }),
    ),
    note(2, JOURNAL.most + 2, "rina", "floor-left", { floor: 34, seconds: 21 }),
  ]);
  const journal = records.activity;
  const { call } = open({
    records: {
      ...records,
      db: {},
      kept: "Redis",
      activity: {
        ...journal,
        search: (tests, limit = JOURNAL.page) =>
          journal.search(tests, Math.min(limit, JOURNAL.most)),
      },
    },
  });
  const { total, visitors } = await call("activity_visitors", { limit: 1 });
  assert.equal(total, 2);
  assert.equal(visitors.length, 1);
  assert.equal(visitors[0].username, "rina");
  assert.equal(visitors[0].first, at(1));
  assert.equal(visitors[0].people, JOURNAL.most);
  const detail = await call("activity_visitors", { username: "Rina" });
  assert.equal(detail.people, JOURNAL.most);
  assert.equal(detail.visits, 1);
  assert.deepEqual(detail.seen, [
    {
      floor: 34,
      times: 1,
      seconds: 21,
      first: at(1),
      last: at(JOURNAL.most + 2),
    },
  ]);
});

test("moderation clears pending items and keeps world reports readable", async () => {
  const { records, social, call } = open();
  await records.wiki.put({
    id: "WK-PENDING",
    status: "pending",
    author: "rina",
    entityType: "floor",
    entityId: "34",
    kind: "edit",
    title: "Correction",
    body: "New detail",
    at: at(1),
  });
  await social.saveArticle({
    slug: "new-article",
    title: "New entry",
    author: "rina",
    status: "pending",
    updatedAt: at(2),
  });
  const flagged = await social.savePost({
    author: "rina",
    text: "Flagged entry",
    flags: ["karim"],
    at: at(3),
  });
  await records.reports.add({
    from: "rina",
    who: "karim",
    text: "World report",
    at: at(4),
  });
  await records.messages.add({
    from: "rina",
    to: "karim",
    channel: "floor",
    kind: "say",
    text: "Hello",
    at: at(5),
  });
  const inbox = await call("inbox");
  assert.equal(inbox.moderation.items[0].id, "WK-PENDING");
  assert.equal(inbox.articles.items[0].slug, "new-article");
  assert.equal(inbox.flagged.items[0].id, flagged.id);
  assert.equal(inbox.reports.items[0].text, "World report");
  assert.equal(
    (await call("world_messages", { who: "karim", channel: "floor" }))
      .entries[0].text,
    "Hello",
  );
  assert.equal(
    (await call("world_messages", { show: "reports", who: "karim" })).total,
    1,
  );

  const approved = await call("wiki_update", {
    id: "WK-PENDING",
    status: "approved",
    moderatorNote: "Checked the floor",
  });
  assert.equal(approved.moderatorNote, "Checked the floor");
  await call("community_update", {
    kind: "article",
    id: "new-article",
    status: "rejected",
  });
  await call("community_delete", { kind: "post", id: flagged.id });
  const after = await call("inbox");
  assert.equal(after.moderation.total, 0);
  assert.equal(after.articles.total, 0);
  assert.equal(after.flagged.total, 0);
});

test("the owner decides payments and roles, and references stay short", async () => {
  const { records, call } = open();
  await records.payments.put({
    id: "R1",
    username: "rina",
    plan: "all",
    state: "pending",
    transaction: "TX-SECRET-4821",
    asked: at(1),
    months: 1,
  });
  const listed = await call("payments_list");
  assert.equal(listed.payments[0].transaction, "…4821");
  await assert.rejects(
    call("payment_decide", { id: "R1", verdict: "verified" }),
    /owner decides/,
  );
  assert.equal(records.payments.get("R1").state, "pending");
  const decided = await call("payment_decide", {
    id: "R1",
    verdict: "rejected",
    ownerConfirmed: true,
  });
  assert.equal(decided.state, "rejected");
  await records.accounts.put({
    username: "rina",
    role: "visitor",
    salt: "test-salt",
    hash: "test-hash",
    email: "rina@example.com",
    phone: "0123456789",
  });
  await assert.rejects(
    call("user_set_role", { username: "rina", role: "moderator" }),
    /owner decides/,
  );
  await assert.rejects(
    call("user_set_role", {
      username: "rina",
      role: "admin",
      ownerConfirmed: true,
    }),
    /administration page/,
  );
  await call("user_set_role", {
    username: "rina",
    role: "moderator",
    ownerConfirmed: true,
  });
  const profile = await call("user_update_profile", {
    username: "Rina",
    headline: "Visitor",
  });
  assert.equal(profile.updatedBy, "system");
  const account = await call("user_get", { username: "Rina" });
  assert.equal(account.role, "moderator");
  assert.equal(account.profile.headline, "Visitor");
  for (const field of ["salt", "hash", "email", "phone"])
    assert.equal(Object.hasOwn(account, field), false);
  const { users } = await call("users_list", { q: "rina" });
  assert.equal(users[0].role, "moderator");
});

test("a read-only server changes nothing", async () => {
  const { call } = open({ readOnly: true });
  for (const name of [
    "docs_write",
    "docs_add_reference",
    "status_note",
    "status_task_save",
    "status_task_remove",
    "status_check_save",
    "audit_run",
    "wiki_update",
    "community_reply",
    "feedback_reply",
    "payment_decide",
    "user_set_role",
    "settings_set",
    "events_ack",
    "hook_configure",
    "hook_test",
  ])
    await assert.rejects(call(name), /read-only/, name);
});
