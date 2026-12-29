// Visiting together on the server: where each signed-in visitor is, who can
// see whom, and what they say to one another, as a multiplayer game's
// server does it. Chat goes to those nearby, to a visitor's group, or to one
// visitor anywhere in the park; actions that need the other person there
// (following, a seat, an emote at someone) need them nearby. A block cuts
// all contact both ways; "do not disturb" and who may contact a visitor are
// the receiver's to set. Held in memory: a restart forgets who was where,
// and visitors report again within a second. Messages and reports are
// also kept in the park's database, where the administrator reads them.
import {
  PRESENCE,
  canSee,
  cleanReport,
  cleanText,
} from "../shared/presence.js";
import { createGroups } from "./presence-groups.js";
import { createPresenceLog } from "./presence-log.js";
import { memoryRecords } from "./records.js";
import { fail } from "./router.js";

// Kinds that only make sense with the other visitor in sight.
const PHYSICAL = new Set(["follow", "ride", "ride-accept", "ride-leave"]);
// Kinds a busy visitor, or one who takes contact only from their group or
// from nobody, is not sent.
const CONTACT = new Set(["text", "emote", "follow", "ride", "invite"]);

export function createPresence({
  radius = 60,
  max = 200,
  kept = memoryRecords(),
  log: tell = () => {},
  now = Date.now,
} = {}) {
  const people = new Map(),
    waiting = new Map(),
    muted = new Map(),
    blocks = new Map(),
    groups = createGroups({ now }),
    recent = [],
    log = createPresenceLog(kept);
  function record(journal, entry) {
    recent.push(entry);
    if (recent.length > 500) recent.shift();
    // Delivery does not wait for the log, and goes on if it cannot be written.
    journal
      .add(entry)
      .catch((error) => tell(`Message not kept: ${error.message}`));
  }
  // A message from the park itself, to one visitor.
  function notify(to, kind, text = "", from = null) {
    queue(to, {
      id: `${now().toString(36)}-n${recent.length}`,
      from,
      to,
      kind,
      text,
      channel: "group",
      at: new Date(now()).toISOString(),
    });
  }
  function queue(to, entry) {
    const list = waiting.get(to) ?? [];
    list.push(entry);
    while (list.length > PRESENCE.maxWaiting) list.shift();
    waiting.set(to, list);
  }
  function gone(name) {
    people.delete(name);
    waiting.delete(name);
    for (const member of groups.leave(name)) notify(member, "group-left", name);
  }
  function sweep() {
    const old = now() - PRESENCE.staleSeconds * 1000;
    for (const [name, entry] of people) if (entry.at < old) gone(name);
  }
  const blocked = (a, b) =>
    Boolean(blocks.get(a)?.has(b) || blocks.get(b)?.has(a));
  function seen(entry) {
    const { at, username, accept, typing, ...rest } = entry;
    return { name: username, ...rest, age: (now() - at) / 1000 };
  }
  // A visitor reports where they are and hears who is near and what was said.
  function report(session, raw) {
    const place = cleanReport(raw);
    if (!place) throw fail(400, "Send a campus, a floor and a position.");
    sweep();
    if (!people.has(session.username) && people.size >= max)
      throw fail(503, "The park is full of visitors. Try again soon.");
    const me = {
      ...place,
      username: session.username,
      card: session.card?.colour ?? null,
      at: now(),
    };
    people.set(session.username, me);
    const near = [...people.values()]
      .filter(
        (other) =>
          other !== me &&
          canSee(me, other, radius) &&
          !blocked(me.username, other.username),
      )
      .map((other) => ({
        ...seen(other),
        group: groups.same(me.username, other.username),
      }));
    // Who is typing to this visitor: privately, in their group, or to all
    // near; never someone blocked or muted, or whose reports have stopped.
    const typing = [...people.values()]
      .filter(
        (o) =>
          o !== me &&
          o.typing &&
          me.at - o.at < PRESENCE.typingFresh * 1000 &&
          !blocked(me.username, o.username) &&
          !muted.get(me.username)?.has(o.username) &&
          (o.typing.channel === "direct"
            ? o.typing.to === me.username
            : o.typing.channel === "group"
              ? groups.same(me.username, o.username)
              : canSee(me, o, radius)),
      )
      .map((o) => ({ name: o.username, channel: o.typing.channel }));
    const messages = waiting.get(session.username) ?? [];
    waiting.delete(session.username);
    return {
      you: session.username,
      people: near,
      typing,
      messages,
      group: groups.of(session.username),
      blocked: [...(blocks.get(session.username) ?? [])],
    };
  }
  // Everyone in the park, for the people list: where each is, and whether
  // they share this visitor's group. A blocked visitor is left out.
  function roster(session) {
    sweep();
    const me = session.username;
    return {
      people: [...people.values()]
        .filter((o) => o.username !== me && !blocked(me, o.username))
        .map((o) => ({
          name: o.username,
          campus: o.campus,
          floor: o.floor,
          y: o.y,
          status: o.status,
          card: o.card,
          group: groups.same(me, o.username),
          x: o.x,
          z: o.z,
        })),
      group: groups.of(me),
      count: people.size,
    };
  }
  // Whether `to` takes this kind of message from `from`.
  function reachable(from, to, kind) {
    if (blocked(from, to)) return false;
    if (!CONTACT.has(kind)) return true;
    const them = people.get(to),
      friend = groups.same(from, to);
    if (them?.status === "busy" && !friend) return false;
    if (them?.accept === "nobody") return false;
    if (them?.accept === "group" && !friend && kind !== "invite") return false;
    return true;
  }
  function say(session, raw) {
    const from = session.username,
      kind = PRESENCE.kinds.includes(raw?.kind) ? raw.kind : null,
      channel = PRESENCE.channels.includes(raw?.channel)
        ? raw.channel
        : "direct",
      to = typeof raw?.to === "string" ? raw.to : "";
    if (!kind) throw fail(400, "Unknown kind of message.");
    const text =
      kind === "text"
        ? cleanText(raw.text)
        : kind === "emote" && PRESENCE.emotes.includes(raw.text)
          ? raw.text
          : "";
    if (kind === "text" && !text) throw fail(400, "Write a message.");
    if (kind === "emote" && !text) throw fail(400, "Unknown emote.");
    sweep();
    const me = people.get(from);
    if (!me) throw fail(409, "Report where you are first.");
    const entry = {
      id: `${now().toString(36)}-${recent.length}`,
      from,
      to: channel === "direct" ? to : null,
      kind,
      text,
      channel,
      at: new Date(now()).toISOString(),
    };
    // To everyone near, or to the group: a channel reaches whoever it can.
    if (channel !== "direct") {
      if (!["text", "emote"].includes(kind))
        throw fail(400, "Only words and emotes go to a channel.");
      const listeners =
        channel === "group"
          ? groups.members(from).filter((name) => name !== from)
          : [...people.values()]
              .filter((o) => o !== me && canSee(me, o, radius))
              .map((o) => o.username);
      if (channel === "group" && !listeners.length)
        throw fail(409, "You are not in a group.");
      record(kept.messages, entry);
      let reached = 0;
      for (const name of listeners)
        if (!blocked(from, name) && !muted.get(name)?.has(from)) {
          queue(name, entry);
          reached++;
        }
      return { sent: true, reached };
    }
    const them = people.get(to);
    if (!them || to === from || !reachable(from, to, kind))
      throw fail(404, "That visitor is not available.");
    if (PHYSICAL.has(kind) && !canSee(me, them, radius))
      throw fail(404, "That visitor is not near you now.");
    if (kind === "invite") groups.invite(from, to);
    if (kind === "invite-accept") {
      const group = groups.accept(from, to);
      for (const member of group.members)
        if (member !== from && member !== to)
          notify(member, "group-joined", from);
    }
    if (kind === "invite-decline") groups.decline(from, to);
    record(kept.messages, entry);
    if (!muted.get(to)?.has(from) || !CONTACT.has(kind)) queue(to, entry);
    return { sent: true };
  }
  function leaveGroup(session) {
    const left = groups.leave(session.username);
    for (const member of left) notify(member, "group-left", session.username);
    return { group: null };
  }
  function mute(session, who, on = true) {
    const set = muted.get(session.username) ?? new Set();
    if (on) set.add(String(who));
    else set.delete(String(who));
    muted.set(session.username, set);
    return { muted: [...set] };
  }
  // A block: no messages, emotes, invitations or seats either way, and
  // neither is shown to the other.
  function block(session, who, on = true) {
    const name = String(who ?? "").slice(0, 40);
    if (!name || name === session.username)
      throw fail(400, "Say which visitor.");
    const set = blocks.get(session.username) ?? new Set();
    if (on) set.add(name);
    else set.delete(name);
    blocks.set(session.username, set);
    return { blocked: [...set] };
  }
  function complain(session, raw) {
    const who = String(raw?.who ?? "").slice(0, 40);
    if (!who) throw fail(400, "Say which visitor.");
    record(kept.reports, {
      from: session.username,
      who,
      text: cleanText(raw?.text),
      at: new Date(now()).toISOString(),
    });
    mute(session, who);
    return { reported: true };
  }
  function leave(session) {
    gone(session.username);
    return { left: true };
  }
  return {
    report,
    roster,
    say,
    leaveGroup,
    mute,
    block,
    complain,
    leave,
    // For the administrator: who is in the park now and the latest messages.
    overview: () => {
      sweep();
      return {
        visitors: [...people.values()].map(seen),
        groups: groups.count(),
        log: recent.slice(-100),
      };
    },
    // The kept messages and reports, searched.
    messages: log.messages,
    reports: log.reports,
  };
}
