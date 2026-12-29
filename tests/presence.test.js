import test from "node:test";
import assert from "node:assert/strict";
import { createPresence } from "../server/presence.js";
import { memoryRecords } from "../server/records.js";
import { PRESENCE, cleanReport, cleanText } from "../shared/presence.js";

const visitor = (username) => ({ username, card: { colour: "#2f9e6e" } });
const at = (campus, floor, x, z) => ({ campus, floor, x, y: 0, z, yaw: 0 });

test("visitors see only those on the same campus and floor, near them", () => {
  let clock = 1000;
  const presence = createPresence({ radius: 60, now: () => clock });
  const a = visitor("ana"),
    b = visitor("bo"),
    c = visitor("cy"),
    d = visitor("di");
  presence.report(b, at("cotton-spinning", 0, 10, 0));
  presence.report(c, at("cotton-spinning", 3, 10, 0));
  presence.report(d, at("cotton-spinning", 0, 200, 0));
  const seen = presence.report(a, at("cotton-spinning", 0, 0, 0));
  assert.deepEqual(
    seen.people.map((p) => p.name),
    ["bo"],
  );
  assert.equal(seen.people[0].card, "#2f9e6e");
  // A visitor who stops reporting is gone after the stale time.
  clock += PRESENCE.staleSeconds * 1000 + 1;
  assert.deepEqual(
    presence.report(a, at("cotton-spinning", 0, 0, 0)).people,
    [],
  );
});

test("a message reaches only the visitor it is sent to, filtered and once", () => {
  const presence = createPresence({ radius: 60 });
  const a = visitor("ana"),
    b = visitor("bo"),
    c = visitor("cy");
  for (const [who, x] of [
    [a, 0],
    [b, 5],
    [c, 8],
  ])
    presence.report(who, at("jute-mill", 0, x, 0));
  presence.say(a, {
    to: "bo",
    kind: "text",
    text: "  Meet   at the\ncarding line, shit ",
  });
  presence.say(a, { to: "bo", kind: "emote", text: "wave" });
  const heard = presence.report(b, at("jute-mill", 0, 5, 0)).messages;
  assert.deepEqual(
    heard.map((m) => [m.from, m.kind, m.text]),
    [
      ["ana", "text", "Meet at the carding line, ****"],
      ["ana", "emote", "wave"],
    ],
  );
  assert.deepEqual(presence.report(b, at("jute-mill", 0, 5, 0)).messages, []);
  assert.deepEqual(presence.report(c, at("jute-mill", 0, 8, 0)).messages, []);
  // Nobody out of sight, nobody unknown, and no empty or unknown messages.
  assert.throws(
    () => presence.say(a, { to: "zed", kind: "emote", text: "wave" }),
    { status: 404 },
  );
  assert.throws(
    () => presence.say(a, { to: "bo", kind: "emote", text: "dance" }),
    { status: 400 },
  );
  assert.throws(() => presence.say(a, { to: "bo", kind: "text", text: " " }), {
    status: 400,
  });
  assert.throws(() => presence.say(a, { to: "bo", kind: "shout" }), {
    status: 400,
  });
});

test("mute and report stop a visitor's messages and are kept for the park", () => {
  const presence = createPresence({ radius: 60 });
  const a = visitor("ana"),
    b = visitor("bo");
  presence.report(a, at("park", 0, 0, 0));
  presence.report(b, at("park", 0, 1, 0));
  presence.complain(b, { who: "ana", text: "rude" });
  presence.say(a, { to: "bo", kind: "text", text: "hello" });
  assert.deepEqual(presence.report(b, at("park", 0, 1, 0)).messages, []);
  const { log } = presence.overview();
  assert.ok(log.some((e) => e.who === "ana" && e.text === "rude"));
  assert.ok(log.some((e) => e.from === "ana" && e.text === "hello"));
  presence.mute(b, "ana", false);
  presence.say(a, { to: "bo", kind: "ride" });
  assert.equal(
    presence.report(b, at("park", 0, 1, 0)).messages[0].kind,
    "ride",
  );
});

test("the administrator searches the kept messages and reports, after a restart too", async () => {
  const kept = memoryRecords();
  {
    let clock = 1000;
    const first = createPresence({ kept, now: () => clock++ }),
      a = visitor("ana"),
      b = visitor("bo");
    first.report(a, at("park", 0, 0, 0));
    first.report(b, at("park", 0, 1, 0));
    first.say(a, { to: "bo", kind: "text", text: "Meet at the gate" });
    first.say(b, { channel: "nearby", kind: "text", text: "hello all" });
    first.say(a, { channel: "nearby", kind: "emote", text: "wave" });
    first.complain(b, { who: "ana", text: "spam" });
    // A new run reads what the last one kept.
    const park = createPresence({ kept });
    const all = await park.messages();
    assert.equal(all.total, 3);
    assert.equal(all.entries[0].kind, "emote", "newest first");
    assert.equal(all.kept, "this run only");
    assert.deepEqual(
      (await park.messages({ channel: "direct" })).entries.map((e) => e.text),
      ["Meet at the gate"],
    );
    assert.equal(
      (await park.messages({ who: "BO" })).total,
      2,
      "sent or received",
    );
    assert.equal((await park.messages({ q: "GATE" })).total, 1);
    assert.equal((await park.messages({ kind: "emote" })).total, 1);
    assert.equal((await park.messages({ limit: 1 })).entries.length, 1);
    assert.equal((await park.messages({ limit: 1 })).total, 3);
    assert.deepEqual(
      (await park.reports({ who: "ana" })).entries.map((e) => [e.from, e.text]),
      [["bo", "spam"]],
    );
  }
});

test("a report is cleaned or refused, and the park has a limit", () => {
  assert.equal(
    cleanReport({ campus: "Bad Slug", floor: 0, x: 0, y: 0, z: 0 }),
    null,
  );
  assert.equal(
    cleanReport({ campus: "park", floor: 0, x: "a", y: 0, z: 0 }),
    null,
  );
  const clean = cleanReport({
    campus: "park",
    floor: 2,
    x: 1.234,
    y: 0,
    z: 2,
    riding: "ana",
    avatar: { body: 9 },
  });
  assert.equal(clean.x, 1.23);
  assert.equal(clean.riding, "ana");
  assert.equal(clean.avatar.body, 2);
  // A driver's car and trip go through; a car without a driver does not.
  const driving = cleanReport({
    campus: "park",
    floor: 0,
    x: 0,
    y: 0,
    z: 0,
    driving: true,
    car: { x: 1, y: 0, z: 2, heading: 1.5708 },
    trip: { destination: "jute-mill", distance: 12.5, total: 1306.91 },
  });
  assert.deepEqual(driving.car, { x: 1, y: 0, z: 2, heading: 1.571 });
  assert.equal(driving.trip.destination, "jute-mill");
  assert.equal(
    cleanReport({
      campus: "park",
      floor: 0,
      x: 0,
      y: 0,
      z: 0,
      car: { x: 1, z: 2, heading: 0 },
    }).car,
    null,
  );
  assert.equal(cleanText("x".repeat(500)).length, PRESENCE.maxText);
  assert.equal(cleanText("magic shop"), "magic shop");
  const full = createPresence({ max: 2 });
  full.report(visitor("a"), at("park", 0, 0, 0));
  full.report(visitor("b"), at("park", 0, 0, 0));
  assert.throws(() => full.report(visitor("c"), at("park", 0, 0, 0)), {
    status: 503,
  });
});

// Four visitors: two near each other at the jute mill, one on its far side,
// one on another campus.
function park() {
  const presence = createPresence({ radius: 60 });
  const who = Object.fromEntries(
    ["ana", "bo", "cy", "di"].map((name) => [name, visitor(name)]),
  );
  const place = {
    ana: at("jute-mill", 0, 0, 0),
    bo: at("jute-mill", 0, 5, 0),
    cy: at("jute-mill", 0, 300, 0),
    di: at("spinning", 0, 0, 0),
  };
  const report = (name, extra = {}) =>
    presence.report(who[name], { ...place[name], ...extra });
  for (const name of Object.keys(who)) report(name);
  const inbox = (name) => report(name).messages;
  return { presence, who, report, inbox };
}

test("words go to those near, to the group, or to one visitor anywhere", () => {
  const { presence, who, inbox } = park();
  const nearby = presence.say(who.ana, {
    channel: "nearby",
    kind: "text",
    text: "Hello all",
  });
  assert.equal(nearby.reached, 1);
  assert.deepEqual(
    inbox("bo").map((m) => [m.channel, m.text]),
    [["nearby", "Hello all"]],
  );
  assert.deepEqual(inbox("cy"), []);
  // A private message reaches a visitor on another campus; following needs
  // them in sight.
  presence.say(who.ana, { to: "di", kind: "text", text: "Where are you?" });
  assert.equal(inbox("di")[0].text, "Where are you?");
  assert.throws(() => presence.say(who.ana, { to: "di", kind: "follow" }), {
    status: 404,
  });
  assert.throws(
    () => presence.say(who.ana, { channel: "group", kind: "text", text: "x" }),
    { status: 409 },
  );
});

test("a group is formed by invitation, led, left and passed on", () => {
  const { presence, who, report, inbox } = park();
  presence.say(who.ana, { to: "cy", kind: "invite" });
  assert.equal(inbox("cy")[0].kind, "invite");
  presence.say(who.cy, { to: "ana", kind: "invite-accept" });
  assert.deepEqual(report("cy").group, {
    id: 1,
    leader: "ana",
    members: ["ana", "cy"],
  });
  // Only the leader invites; a declined invitation cannot then be taken.
  assert.throws(() => presence.say(who.cy, { to: "bo", kind: "invite" }), {
    status: 403,
  });
  presence.say(who.ana, { to: "di", kind: "invite" });
  presence.say(who.di, { to: "ana", kind: "invite-decline" });
  inbox("di");
  assert.throws(
    () => presence.say(who.di, { to: "ana", kind: "invite-accept" }),
    { status: 404 },
  );
  presence.say(who.ana, { to: "bo", kind: "invite" });
  presence.say(who.bo, { to: "ana", kind: "invite-accept" });
  assert.deepEqual(
    inbox("cy").map((m) => [m.kind, m.text]),
    [["group-joined", "bo"]],
  );
  // Group words reach members wherever they are, and nobody else.
  presence.say(who.cy, { channel: "group", kind: "text", text: "Lunch?" });
  assert.equal(inbox("ana").at(-1).text, "Lunch?");
  assert.equal(inbox("bo").at(-1).text, "Lunch?");
  assert.deepEqual(inbox("di"), []);
  // The leader leaves: the next member leads and the others are told.
  presence.leaveGroup(who.ana);
  assert.equal(report("bo").group.leader, "cy");
  assert.deepEqual(
    inbox("cy").map((m) => [m.kind, m.text]),
    [["group-left", "ana"]],
  );
  presence.leaveGroup(who.bo);
  assert.equal(report("cy").group, null);
});

test("a block cuts contact both ways and hides each from the other", () => {
  const { presence, who, report } = park();
  presence.block(who.bo, "ana");
  assert.deepEqual(report("ana").people, []);
  assert.ok(!presence.roster(who.bo).people.some((p) => p.name === "ana"));
  for (const [from, to] of [
    ["ana", "bo"],
    ["bo", "ana"],
  ])
    assert.throws(
      () => presence.say(who[from], { to, kind: "text", text: "hi" }),
      { status: 404, message: "That visitor is not available." },
    );
  assert.equal(
    presence.say(who.ana, { channel: "nearby", kind: "text", text: "hi" })
      .reached,
    0,
  );
  presence.block(who.bo, "ana", false);
  assert.equal(report("ana").people[0].name, "bo");
});

test("do not disturb and who may make contact are the receiver's", () => {
  const { presence, who, report, inbox } = park();
  report("bo", { status: "busy" });
  assert.throws(
    () => presence.say(who.ana, { to: "bo", kind: "text", text: "hi" }),
    { status: 404 },
  );
  report("bo", { status: "available", accept: "group" });
  assert.throws(
    () => presence.say(who.ana, { to: "bo", kind: "text", text: "hi" }),
    { status: 404 },
  );
  // An invitation still reaches them, and once grouped, words do too.
  presence.say(who.ana, { to: "bo", kind: "invite" });
  presence.say(who.bo, { to: "ana", kind: "invite-accept" });
  inbox("bo");
  presence.say(who.ana, { to: "bo", kind: "text", text: "hi" });
  assert.equal(inbox("bo")[0].text, "hi");
  report("cy", { accept: "nobody" });
  assert.throws(() => presence.say(who.ana, { to: "cy", kind: "invite" }), {
    status: 404,
  });
});

test("the people list shows everyone in the park and where they are", () => {
  const { presence, who } = park();
  const { people, count } = presence.roster(who.ana);
  assert.equal(count, 4);
  assert.deepEqual(
    people.map((p) => [p.name, p.campus, p.status]),
    [
      ["bo", "jute-mill", "available"],
      ["cy", "jute-mill", "available"],
      ["di", "spinning", "available"],
    ],
  );
});

test("typing shows only to whom it is meant, while the typist reports", () => {
  let clock = 1000;
  const presence = createPresence({ radius: 60, now: () => clock });
  const who = Object.fromEntries(
    ["ana", "bo", "cy", "di"].map((name) => [name, visitor(name)]),
  );
  const place = {
    ana: at("jute-mill", 0, 0, 0),
    bo: at("jute-mill", 0, 5, 0),
    cy: at("jute-mill", 0, 8, 0),
    di: at("spinning", 0, 0, 0),
  };
  const report = (name, typing) =>
    presence.report(who[name], { ...place[name], typing });
  for (const name of Object.keys(who)) report(name);
  const typing = (name) => report(name).typing.map((t) => t.name + t.channel);
  // Privately to a visitor on another campus: only they see it.
  report("ana", { channel: "direct", to: "di" });
  assert.deepEqual(typing("di"), ["anadirect"]);
  assert.deepEqual(typing("bo"), []);
  // To everyone near: those in sight see it, the far campus does not.
  report("ana", { channel: "nearby" });
  assert.deepEqual(typing("bo"), ["ananearby"]);
  assert.deepEqual(typing("cy"), ["ananearby"]);
  assert.deepEqual(typing("di"), []);
  // A muted typist is not shown; nor one whose reports have stopped.
  presence.mute(who.cy, "ana");
  assert.deepEqual(typing("cy"), []);
  clock += PRESENCE.typingFresh * 1000 + 1;
  assert.deepEqual(typing("bo"), []);
  // What someone types to is not passed on with where they are.
  report("ana", { channel: "direct", to: "di" });
  assert.equal(report("bo").people[0].typing, undefined);
  assert.equal(
    cleanReport({ ...place.ana, typing: { channel: "shout" } }).typing,
    null,
  );
});
