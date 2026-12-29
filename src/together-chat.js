// Chat in the information panel, as a multiplayer game has it: a tab for everyone
// nearby, one for the group, and one for each private conversation, each
// with its unread count. A private conversation shows who it is with, where
// they are, and what one visitor can do with another: follow, go to them,
// invite to the group, offer a seat (last, as it comes and goes with the
// car, so the others never move under a finger), and under More, mute,
// block or report.
// Words and emotes are sent from the foot of the window. An offer or an
// invitation arrives with its own buttons, and as a notice when the window
// is showing another tab.
import { PRESENCE, cleanText } from "../shared/presence.js";
import {
  EMOTES,
  OWN,
  SAYS,
  TITLES,
  chatLines,
  chatMarkup,
  typingWords,
} from "./together-lines.js";

export { EMOTES };

export function togetherChat(panel, hooks) {
  const root = document.createElement("div");
  root.id = "visitor-talk";
  root.setAttribute("aria-label", "Chat");
  root.innerHTML = chatMarkup();
  const toasts = document.createElement("div");
  toasts.id = "together-toasts";
  toasts.setAttribute("aria-live", "polite");
  const world = document.querySelector("#world") ?? document.body;
  world.append(toasts);
  const $ = (s) => root.querySelector(s),
    history = $(".talk-history"),
    input = $(".talk-compose input"),
    tabs = new Map([["nearby", { lines: [], unread: 0 }]]),
    muted = new Set();
  let typed = 0,
    typists = [],
    key = "nearby";
  const { line, toast } = chatLines({ toasts, open: (k) => open(k) });

  const nameOf = (k) => (k.startsWith("@") ? k.slice(1) : null);
  function tab(k) {
    if (!tabs.has(k)) tabs.set(k, { lines: [], unread: 0 });
    return tabs.get(k);
  }
  // A line into a tab: shown if the tab is, counted unread if not.
  function log(k, p, { notice, quiet, wake } = {}) {
    const t = tab(k);
    t.lines.push(p);
    if (t.lines.length > 200) t.lines.shift();
    const showing = view.showing && k === key;
    if (showing) {
      history.append(p);
      history.scrollTop = history.scrollHeight;
    } else if (!quiet) t.unread++;
    // Words or an offer to this visitor open their conversation if the
    // panel is shut. While it shows anything else they wait there, counted
    // on the Chat tab: they never replace what is being read. A status line ("… is riding in your car") does not,
    // so it never covers what the visitor was about to touch.
    if (!panel.active && k.startsWith("@") && wake && !hooks.busy?.()) open(k);
    else if (!showing && notice) toast(k, p, notice);
    render();
    hooks.unread(unread());
  }
  const unread = () => [...tabs.values()].reduce((n, t) => n + t.unread, 0);

  // Tabs: Nearby, Group while there is one, then each conversation.
  const keys = () => [
    "nearby",
    ...(hooks.group() || tabs.get("group")?.lines.length ? ["group"] : []),
    ...[...tabs.keys()].filter((k) => k.startsWith("@")),
  ];
  const view = panel.add({
    id: "chat",
    order: 2,
    element: root,
    tabs: () =>
      keys().map((k) => ({
        key: k,
        title: TITLES[k] ?? nameOf(k),
        badge: tab(k).unread,
      })),
    // Beside an object the whole of the chat is one tab.
    brief: () => ({ title: "Chat", badge: unread() }),
    // The bar opens the chat at any time. Its tab is for a conversation.
    idle: () => !unread() && ![...tabs.values()].some((t) => t.lines?.length),
    key: () => key,
    select,
  });
  function render() {
    const name = nameOf(key),
      person = name && hooks.person(name);
    view.changed();
    $(".talk-person").hidden = !name;
    $(".talk-actions").hidden = !name;
    $(".talk-scope").hidden = Boolean(name);
    const blocked = Boolean(name && hooks.blocked(name));
    if (name) {
      $("strong").textContent = name;
      $(".id-chip").style.background = person?.card ?? "#5d7a74";
      $(".talk-who small").textContent = person?.where ?? "Not in the park";
      const near = Boolean(person?.near) && !blocked;
      $('[data-do="follow"]').hidden = !near;
      // Going to them works anywhere in the park: walking here, or by
      // road to their campus.
      $('[data-do="walk"]').hidden = blocked || !person?.go;
      $('[data-do="walk"]').textContent = person?.go ?? "Go to them";
      $('[data-do="ride"]').hidden = !near || !hooks.canOffer();
      $('[data-do="invite"]').hidden = !person || blocked || !person.canInvite;
      $(".talk-actions").hidden = [...$(".talk-actions").children].every(
        (b) => b.hidden,
      );
      $('[data-do="mute"]').textContent = muted.has(name) ? "Unmute" : "Mute";
      $('[data-do="block"]').textContent = blocked ? "Unblock" : "Block";
    } else $(".talk-scope").textContent = hooks.scope(key);
    input.disabled = blocked;
    input.placeholder = blocked
      ? "Unblock them to talk"
      : name
        ? `Message ${name}`
        : key === "group"
          ? "Message your group"
          : "Message everyone nearby";
  }
  const open = (k = key) => view.open(k);
  // The panel shows this tab now.
  function select(k) {
    key = k;
    tab(k).unread = 0;
    $(".talk-more").hidden = true;
    $(".talk-more-button").setAttribute("aria-expanded", "false");
    history.replaceChildren(...tab(k).lines);
    history.scrollTop = history.scrollHeight;
    render();
    showTyping();
    hooks.unread(unread());
    hooks.opened?.();
  }
  const close = () => view.close();
  // Where a message from this window goes.
  // Who is typing in the tab showing, as the park last said.
  function showTyping() {
    const name = nameOf(key),
      who = typists
        .filter((t) =>
          name ? t.channel === "direct" && t.name === name : t.channel === key,
        )
        .map((t) => t.name),
      line = $(".talk-typing");
    line.hidden = !who.length;
    line.textContent = typingWords(who);
  }
  function address(k = key) {
    const name = nameOf(k);
    return name ? { channel: "direct", to: name } : { channel: k };
  }
  function send(kind, text = "", k = key) {
    hooks
      .send({ ...address(k), kind, text })
      .then(() =>
        log(
          k,
          kind === "text"
            ? line(": " + cleanText(text), { who: "You", kind: "me" })
            : line(kind === "emote" ? EMOTES[text].did : OWN[kind], {
                kind: "sys",
              }),
        ),
      )
      .catch((error) =>
        log(k, line(error.message || "Not sent.", { kind: "error" })),
      );
  }

  $(".talk-compose").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    typed = 0;
    send("text", text);
  });
  input.addEventListener("input", () => {
    typed = input.value.trim() ? performance.now() : 0;
  });
  $(".talk-emotes").addEventListener("click", (event) => {
    const id = event.target.closest("[data-emote]")?.dataset.emote;
    if (!id) return;
    send("emote", id);
    // The visitor's own figure is not drawn for them; the bubble shows for
    // the others.
  });
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") event.stopPropagation();
  });
  for (const button of root.querySelectorAll(
    ".talk-person [data-do], .talk-actions [data-do]",
  ))
    button.addEventListener("click", () => {
      const act = button.dataset.do,
        name = nameOf(key),
        k = key;
      const say = (text) => log(k, line(text, { kind: "sys" }));
      if (act === "more") {
        const more = $(".talk-more");
        more.hidden = !more.hidden;
        button.setAttribute("aria-expanded", String(!more.hidden));
        return;
      }
      $(".talk-more").hidden = true;
      if (act === "mute") {
        const on = !muted.has(name);
        if (on) muted.add(name);
        else muted.delete(name);
        hooks.mute(name, on);
        say(on ? "You muted them." : "You unmuted them.");
      } else if (act === "block") {
        const on = !hooks.blocked(name);
        hooks
          .block(name, on)
          .then(() =>
            say(
              on
                ? "You blocked them. Neither of you can reach the other."
                : "You unblocked them.",
            ),
          )
          .catch((error) => say(error.message));
      } else if (act === "report") {
        muted.add(name);
        hooks.report(name, "Reported from the park");
        say("Reported to the park, and muted.");
      } else if (act === "walk")
        Promise.resolve(hooks.go(name)).then((words) => words && say(words));
      else send(act);
    });

  return {
    open,
    openWith: (name) => open("@" + name),
    close,
    toggle: () => (view.showing ? close() : open()),
    render,
    get active() {
      return view.showing;
    },
    // A line from the park, not from a visitor; it is not counted unread.
    system: (k, text) => log(k, line(text, { kind: "sys" }), { quiet: true }),
    hear(message) {
      const { from, kind, text, channel, at } = message;
      if (from && muted.has(from)) return;
      const k = channel === "direct" || !channel ? "@" + from : channel,
        card = from && hooks.person(from)?.card;
      if (kind === "emote") hooks.bubble(from, { glyph: EMOTES[text]?.glyph });
      if (kind === "text" && channel === "nearby") hooks.bubble(from, { text });
      if (kind === "text")
        return log(k, line(": " + text, { who: from, card, at }), {
          wake: true,
        });
      if (kind === "emote")
        return log(
          k,
          line(
            `${from} ${EMOTES[text]?.does ?? "waves"}${k.startsWith("@") ? " at you" : ""}.`,
            { kind: "sys", at },
          ),
          { wake: true },
        );
      if (kind === "group-joined" || kind === "group-left")
        return log("group", line(`${text} ${SAYS[kind]}`, { kind: "sys" }));
      const answer = (reply, then) => () => {
        hooks.answer(from, kind, reply);
        if (then) send(then, "", k);
      };
      const actions =
        kind === "follow"
          ? [["Follow", answer("follow")]]
          : kind === "ride"
            ? [
                [
                  "Ride along",
                  () => {
                    hooks.answer(from, "ride");
                    hooks
                      .send({
                        channel: "direct",
                        to: from,
                        kind: "ride-accept",
                      })
                      .catch(() => {});
                    log(
                      k,
                      line(OWN["ride-accept"], {
                        kind: "sys",
                        actions: [["Get out", () => hooks.answer(from, "out")]],
                      }),
                    );
                  },
                ],
              ]
            : kind === "invite"
              ? [
                  ["Accept", answer("accept", "invite-accept")],
                  ["Decline", answer("decline", "invite-decline")],
                ]
              : [];
      const words = `${from} ${SAYS[kind] ?? ""}`;
      log(
        k,
        line(words, { kind: actions.length ? "offer" : "sys", actions, at }),
        {
          notice: actions.length ? words : null,
          wake: actions.length > 0,
        },
      );
    },
    unread,
    // Where this visitor is typing, while they are: for the park to pass on.
    typing: () =>
      view.showing &&
      !input.disabled &&
      typed &&
      performance.now() - typed < PRESENCE.typingSeconds * 1000
        ? address()
        : null,
    typists(list) {
      typists = list ?? [];
      showTyping();
    },
    state: () => ({
      typingShown: root.querySelector(".talk-typing").hidden
        ? null
        : root.querySelector(".talk-typing").textContent,
      open: view.showing,
      tab: key,
      with: nameOf(key),
      tabs: [...tabs].map(([k, t]) => ({ key: k, unread: t.unread })),
      lines: [...history.querySelectorAll("p")].map((p) => p.textContent),
      toasts: toasts.children.length,
    }),
    dispose: () => {
      view.remove();
      toasts.remove();
    },
  };
}
