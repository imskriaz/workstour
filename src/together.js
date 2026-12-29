// Visiting together in the browser, as a multiplayer game does it. Where
// this visitor is goes to the park four times a second with their status,
// and the visitors near them come back with anything said to them. Others
// are drawn as their own figures (together-figures.js); a click or tap on
// one, or on their row in the people list (together-people.js), opens a
// private conversation in the chat window (together-chat.js), which also
// has a tab for everyone nearby and one for the group. A visitor who takes
// a seat rides in the other's car, here and on the road to another campus
// (together-ride.js).
import { campuses } from "../core/world.js";
import { PRESENCE, TOGETHER } from "../shared/presence.js";
import { togetherChat } from "./together-chat.js";
import { createFigures } from "./together-figures.js";
import { togetherPeople } from "./together-people.js";
import { createRide } from "./together-ride.js";

const SAVED = "park.together";
const INPUTS = ["pointerdown", "keydown", "wheel", "touchstart"];
const WORDS = { available: "available", away: "away", busy: "do not disturb" };

function remembered() {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? "{}");
  } catch {
    return {};
  }
}

export function createTogether(
  scene,
  { panel, post, get, site, range, hooks },
) {
  const figures = createFigures(scene, { hooks }),
    others = figures.others,
    rider = createRide({ scene, site, range, post, hooks, others }),
    saved = remembered(),
    // When each nearby visitor was last seen, and whether they were
    // announced as nearby.
    seen = new Map();
  let due = 0,
    busy = false,
    latest = [],
    following = null,
    sent = 0,
    received = 0,
    group = null,
    blocked = [],
    myName = null,
    chosen = saved.status === "busy" ? "busy" : "available",
    accept = PRESENCE.accepts.includes(saved.accept)
      ? saved.accept
      : "everyone",
    lastInput = performance.now(),
    link = { ok: true, ms: 0, at: performance.now() },
    where = { x: 0, z: 0 };

  // Away is the park's to set, after a while without input.
  const status = () =>
    chosen === "busy"
      ? "busy"
      : (performance.now() - lastInput) / 1000 > PRESENCE.awaySeconds
        ? "away"
        : "available";
  const keep = () =>
    localStorage.setItem(SAVED, JSON.stringify({ status: chosen, accept }));
  const input = () => (lastInput = performance.now());
  for (const kind of INPUTS) addEventListener(kind, input, { passive: true });

  // Where another visitor is, in words.
  function place(o) {
    if (!o?.campus) return "In the park";
    const inside = o.floor ? "inside a floor" : "on the grounds";
    return o.campus === site.slug
      ? `This campus, ${inside}`
      : `${campuses.get(o.campus)?.name ?? o.campus}, ${inside}`;
  }
  const distance = (o) => Math.hypot(o.x - where.x, o.z - where.z);
  const near = (name) => latest.find((o) => o.name === name);
  function person(name) {
    const close = near(name),
      o = close ?? people.rosterOf(name),
      inMine = Boolean(group?.members.includes(name));
    return {
      card: o?.card,
      near: Boolean(close),
      where: close
        ? `${Math.round(distance(close))} m away · ${WORDS[close.status] ?? WORDS.available}`
        : o
          ? place(o)
          : "Not in the park",
      // A visitor not in a group, or the leader of one, invites.
      canInvite: !inMine && (!group || group.leader === myName),
      // How to reach them: on foot on this campus, by road to another.
      go: !o
        ? null
        : o.campus && o.campus !== site.slug
          ? "Travel to them"
          : "Go to them",
    };
  }
  // Going to another visitor, wherever in the park they are. Says what
  // happens, or why it cannot.
  async function go(name) {
    const entry = others.get(name),
      o = entry?.report ?? people.rosterOf(name);
    if (!o) return `${name} is not in the park now.`;
    if (o.campus && o.campus !== site.slug) {
      const refused = await hooks.travel(o.campus);
      return (
        refused ??
        `A car is coming to take you by road to ${campuses.get(o.campus)?.name ?? o.campus}, where ${name} is.`
      );
    }
    if (o.floor && o.floor !== hooks.floor()) {
      const refused = hooks.toDoor(o.floor);
      return (
        refused ??
        `Walking to the door of ${name}'s floor. Read your pass at its reader to go in.`
      );
    }
    return hooks.approach(entry?.shown ?? o, TOGETHER.followGap)
      ? `Walking to ${name}.`
      : `There is no way through to ${name} from here.`;
  }
  const send = ({ channel, to, kind, text }) =>
    post("presence/say", { channel, to, kind, text }).then((answer) => {
      sent++;
      if (kind === "ride") rider.offered(to);
      return answer;
    });

  const chat = togetherChat(panel, {
    send,
    person,
    group: () => group,
    blocked: (name) => blocked.includes(name),
    canOffer: () => hooks.canOffer?.() ?? hooks.driving(),
    scope: (key) =>
      key === "group"
        ? group
          ? `Your group · ${group.members.length} members · led by ${group.leader === myName ? "you" : group.leader}`
          : "You are not in a group."
        : latest.length
          ? `Everyone near you hears this · ${latest.length} nearby`
          : "Nobody is near enough to hear yet.",
    mute: (who, on) => post("presence/mute", { who, on }),
    block: (who, on) =>
      post("presence/block", { who, on }).then((answer) => {
        blocked = answer.blocked;
        if (on && following === who) following = null;
        people.update();
      }),
    report: (who, text) => post("presence/report", { who, text }),
    go,
    answer(from, kind) {
      if (kind === "follow") following = from;
      if (kind === "ride") rider.take(from);
      if (kind === "out") rider.getOut();
    },
    bubble: (name, content) => figures.say(name, content),
    unread: (n) => people.unread(n),
    // The chat, the people list and a talk with the crew take turns, as a
    // game's menus do. Words that arrive during a talk wait, counted.
    opened: () => {
      people.close();
      hooks.opened?.();
    },
    busy: () => hooks.talking?.() ?? false,
  });
  const people = togetherPeople({
    me: () => ({ status: status(), accept }),
    myName: () => myName,
    roster: () =>
      get("presence/people").then((answer) => {
        group = answer.group;
        return answer;
      }),
    nearby: () => latest.map((o) => ({ ...o, distance: distance(o) })),
    group: () => group,
    where: place,
    link: () => link,
    blockedList: () => blocked,
    unblock: (who) =>
      post("presence/block", { who, on: false }).then((answer) => {
        blocked = answer.blocked;
      }),
    leaveGroup: () =>
      post("presence/group/leave").then(() => {
        group = null;
        chat.system("nearby", "You left the group.");
      }),
    setStatus: (value) => {
      chosen = value;
      keep();
    },
    setAccept: (value) => {
      accept = value;
      keep();
    },
    talkTo: (name) => chat.openWith(name),
    toggleChat: () => chat.toggle(),
    opened: () => {
      chat.close();
      hooks.opened?.();
    },
  });

  // "… is nearby" when someone comes into sight who was not just here, and
  // "… went out of sight" once they have been gone a few seconds.
  function announce(now) {
    for (const o of latest) {
      const last = seen.get(o.name);
      if (!last?.shown) chat.system("nearby", `${o.name} is nearby.`);
      seen.set(o.name, { at: now, shown: true });
    }
    for (const [name, last] of seen)
      if (last.shown && now - last.at > PRESENCE.staleSeconds) {
        chat.system("nearby", `${name} went out of sight.`);
        last.shown = false;
      }
  }
  function hear(messages) {
    for (const message of messages) {
      received++;
      if (message.kind === "ride-accept" || message.kind === "ride-leave")
        rider.answered(message.from);
      if (message.kind === "ride-accept") hooks.notice(message.from);
      if (message.kind === "ride-leave") hooks.notice(message.from, true);
      chat.hear(message);
    }
  }
  function heard(answer, asked) {
    link = {
      ok: true,
      ms: Math.round(performance.now() - asked),
      at: performance.now(),
    };
    latest = answer.people;
    const before = JSON.stringify(group);
    group = answer.group ?? null;
    blocked = answer.blocked ?? blocked;
    myName = answer.you ?? myName;
    figures.update(latest);
    announce(performance.now() / 1000);
    hear(answer.messages);
    chat.typists(answer.typing);
    if (before !== JSON.stringify(group) || chat.active) chat.render();
    people.update();
  }

  let left = null;
  return {
    // Called every frame with where this visitor is.
    step(dt, now, mine, p) {
      where = p;
      if (now >= due && !busy && !left) {
        due = now + 1 / PRESENCE.sendHz;
        busy = true;
        const asked = performance.now();
        post("presence", {
          ...mine,
          riding: rider.guestOf,
          status: status(),
          accept,
          typing: chat.typing(),
        })
          .then((answer) => heard(answer, asked))
          .catch(() => {
            if (performance.now() - link.at > 2000)
              link = { ...link, ok: false };
          })
          .finally(() => (busy = false));
      }
      figures.step(dt, p);
      rider.step();
      const leader = following && others.get(following);
      if (following && !leader) following = null;
      // A follower, or a guest whose driver is not in the car yet, walks
      // after them.
      const after = rider.waiting
        ? others.get(rider.guestOf)
        : !rider.guestOf && leader;
      if (after && !p.seated) {
        const gap = Math.hypot(after.shown.x - p.x, after.shown.z - p.z);
        if (gap > TOGETHER.followGap + 1)
          hooks.walkTo(after.shown, TOGETHER.followGap);
      }
    },
    hold: rider.hold,
    rejoin: rider.rejoin,
    waitingFor: rider.waitingFor,
    open: (name) => chat.openWith(name),
    shutPeople: () => people.close(),
    shut() {
      chat.close();
      people.close();
    },
    get guestOf() {
      return rider.guestOf;
    },
    get active() {
      return chat.active || people.active;
    },
    stopFollowing: () => (following = null),
    get following() {
      return following;
    },
    // Once, while the session still stands: signing out says goodbye first,
    // and the later teardown must not post again without a session.
    leave() {
      if (left) return left;
      left = post("presence/leave").catch(() => {});
      return left;
    },
    state: () => ({
      near: latest.map((o) => o.name),
      shown: figures.state(),
      following,
      ...rider.state(),
      sent,
      received,
      status: status(),
      accept,
      group,
      blocked,
      link: { ok: link.ok, ms: link.ms },
      panel: chat.state(),
      people: people.state(),
    }),
    dispose() {
      for (const kind of INPUTS) removeEventListener(kind, input);
      figures.dispose();
      rider.dispose();
      chat.dispose();
      people.dispose();
    },
  };
}
