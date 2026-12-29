// The people list, as a multiplayer game's social menu: who is in this
// visitor's group, who is nearby and how far, and who else is in the park
// and where; this visitor's own status and whom they take messages from;
// the connection; and anyone they have blocked. Two buttons on the screen
// open it and the chat, each with its count.
import { PRESENCE } from "../shared/presence.js";

const STATUS = Object.freeze({
  available: "Available",
  away: "Away",
  busy: "Do not disturb",
});
const ACCEPT = Object.freeze({
  everyone: "Everyone",
  group: "My group only",
  nobody: "Nobody",
});
const PEOPLE_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 19c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/><circle cx="17" cy="9" r="2.6"/><path d="M16.4 13.6c2.7.1 4.6 1.8 5.1 4.6"/></svg>`;
const CHAT_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z"/></svg>`;

const options = (all, chosen) =>
  Object.entries(all)
    .map(
      ([value, label]) =>
        `<option value="${value}"${value === chosen ? " selected" : ""}>${label}</option>`,
    )
    .join("");

export function togetherPeople(hooks) {
  const bar = document.createElement("nav");
  bar.id = "together-bar";
  bar.setAttribute("aria-label", "Visiting together");
  bar.innerHTML = `
    <button type="button" id="open-people" aria-haspopup="dialog" aria-expanded="false" aria-label="People">${PEOPLE_ICON}<span>People</span><b class="badge count" hidden></b></button>
    <button type="button" id="open-chat" aria-label="Chat">${CHAT_ICON}<span>Chat</span><b class="badge unread" hidden></b></button>`;
  const sheet = document.createElement("aside");
  sheet.id = "people-panel";
  sheet.className = "together-glass";
  sheet.hidden = true;
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "People");
  const me = hooks.me();
  sheet.innerHTML = `
    <header>
      <h2>People</h2>
      <small class="people-count"></small>
      <button type="button" class="people-close" aria-label="Close people">✕</button>
    </header>
    <div class="people-me">
      <label>Status <select name="status">${options({ available: STATUS.available, busy: STATUS.busy }, me.status)}</select></label>
      <label>Messages from <select name="accept">${options(ACCEPT, me.accept)}</select></label>
      <p class="people-link" role="status"></p>
    </div>
    <div class="people-lists"></div>`;
  const world = document.querySelector("#world") ?? document.body;
  document.querySelector("#park-tools").append(bar);
  world.append(sheet);
  const $ = (s) => sheet.querySelector(s);
  let roster = { people: [], group: null, count: 0 },
    timer = 0;

  async function refresh() {
    try {
      roster = await hooks.roster();
    } catch {
      // The connection line says what is wrong; the list keeps what it had.
    }
    render();
  }
  function row(person, detail, extra = "") {
    const li = document.createElement("li"),
      b = document.createElement("button");
    b.type = "button";
    b.dataset.person = person.name;
    b.innerHTML = `<span class="id-chip" aria-hidden="true"></span><span class="people-name"></span><span class="people-where"></span><i class="status ${person.status ?? "available"}" aria-hidden="true"></i>`;
    b.querySelector(".id-chip").style.background = person.card ?? "#5d7a74";
    b.querySelector(".people-name").textContent = person.name + extra;
    b.querySelector(".people-where").textContent = detail;
    b.title = `${person.name} · ${STATUS[person.status] ?? STATUS.available}`;
    li.append(b);
    return li;
  }
  function section(title, rows, after) {
    if (!rows.length && !after) return null;
    const s = document.createElement("section"),
      h = document.createElement("h3"),
      ul = document.createElement("ul");
    h.textContent = `${title} · ${rows.length}`;
    if (after) h.append(after);
    ul.append(...rows);
    s.append(h, ul);
    return s;
  }
  function render() {
    const near = hooks.nearby(),
      nearNames = new Set(near.map((o) => o.name)),
      group = hooks.group() ?? roster.group,
      mine = new Set(group?.members ?? []),
      everyone = new Map(roster.people.map((o) => [o.name, o]));
    for (const o of near)
      everyone.set(o.name, { ...everyone.get(o.name), ...o });
    const where = (o) =>
      nearNames.has(o.name)
        ? `${Math.round(near.find((n) => n.name === o.name).distance)} m away`
        : hooks.where(o);
    const leave = document.createElement("button");
    leave.type = "button";
    leave.className = "people-leave";
    leave.textContent = "Leave group";
    leave.addEventListener("click", () => hooks.leaveGroup().then(refresh));
    const groupRows = [...mine]
      .filter((name) => name !== hooks.myName())
      .map((name) =>
        row(
          everyone.get(name) ?? { name },
          everyone.has(name) ? where(everyone.get(name)) : "Not in the park",
          name === group.leader ? " ★" : "",
        ),
      );
    const others = [...everyone.values()].filter((o) => !mine.has(o.name));
    const blocked = hooks.blockedList().map((name) => {
      const li = document.createElement("li"),
        b = document.createElement("button");
      b.type = "button";
      b.className = "people-unblock";
      b.textContent = `Unblock ${name}`;
      b.addEventListener("click", () => hooks.unblock(name).then(refresh));
      li.append(b);
      return li;
    });
    show(
      [
        group &&
          section(
            group.leader === hooks.myName()
              ? "Your group (you lead)"
              : "Your group",
            groupRows,
            leave,
          ),
        section(
          "Nearby",
          others
            .filter((o) => nearNames.has(o.name))
            .sort(
              (a, b) =>
                near.find((n) => n.name === a.name).distance -
                near.find((n) => n.name === b.name).distance,
            )
            .map((o) => row(o, where(o))),
        ) ??
          (near.length
            ? null
            : empty(
                "Nobody is within sight. Visitors appear here as they come near.",
              )),
        section(
          "Elsewhere in the park",
          others
            .filter((o) => !nearNames.has(o.name))
            .map((o) => row(o, where(o))),
        ),
        section("Blocked", blocked),
      ].filter(Boolean),
    );
    const count = Math.max(roster.count, near.length + 1);
    $(".people-count").textContent =
      count === 1 ? "Only you in the park" : `${count} in the park`;
    const badge = bar.querySelector(".count");
    badge.hidden = near.length === 0;
    badge.textContent = near.length;
    link();
  }
  // Reports come four times a second. The same rows keep their buttons and
  // only change their words: a button replaced between press and release
  // would lose the click.
  function show(sections) {
    const lists = $(".people-lists"),
      fresh = document.createElement("div");
    fresh.append(...sections);
    const buttons = (within) => [...within.querySelectorAll("button")],
      shape = (within) =>
        JSON.stringify([
          [...within.querySelectorAll("h3, .people-empty")].map(
            (node) => node.firstChild.textContent,
          ),
          buttons(within).map(
            (b) =>
              b.querySelector(".people-name")?.textContent ?? b.textContent,
          ),
        ]);
    if (shape(lists) !== shape(fresh)) {
      lists.replaceChildren(...sections);
      return;
    }
    const now = buttons(fresh);
    for (const [i, old] of buttons(lists).entries()) {
      if (!old.dataset.person) continue;
      for (const part of [".people-where", ".people-name"])
        old.querySelector(part).textContent =
          now[i].querySelector(part).textContent;
      old.querySelector(".status").className =
        now[i].querySelector(".status").className;
      old.querySelector(".id-chip").style.background =
        now[i].querySelector(".id-chip").style.background;
      old.title = now[i].title;
    }
  }
  function empty(text) {
    const p = document.createElement("p");
    p.className = "people-empty";
    p.textContent = text;
    return p;
  }
  function link() {
    const state = hooks.link();
    $(".people-link").textContent = state.ok
      ? `Connected · ${state.ms} ms · ${STATUS[hooks.me().status]}`
      : "Reconnecting…";
    $(".people-link").dataset.ok = String(state.ok);
    bar.dataset.link = String(state.ok);
  }
  function open() {
    sheet.hidden = false;
    bar.querySelector("#open-people").setAttribute("aria-expanded", "true");
    hooks.opened?.();
    refresh();
    clearInterval(timer);
    timer = setInterval(refresh, PRESENCE.rosterSeconds * 1000);
  }
  function close() {
    sheet.hidden = true;
    bar.querySelector("#open-people").setAttribute("aria-expanded", "false");
    clearInterval(timer);
  }
  bar
    .querySelector("#open-people")
    .addEventListener("click", () => (sheet.hidden ? open() : close()));
  bar.querySelector("#open-chat").addEventListener("click", hooks.toggleChat);
  $(".people-close").addEventListener("click", close);
  $(".people-lists").addEventListener("click", (event) => {
    const name = event.target.closest("[data-person]")?.dataset.person;
    if (name) hooks.talkTo(name);
  });
  $('[name="status"]').addEventListener("change", (e) =>
    hooks.setStatus(e.target.value),
  );
  $('[name="accept"]').addEventListener("change", (e) =>
    hooks.setAccept(e.target.value),
  );
  sheet.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") close();
  });

  return {
    open,
    close,
    get active() {
      return !sheet.hidden;
    },
    // Called as reports come back: redraw what is showing.
    update() {
      if (!sheet.hidden) render();
      else {
        const near = hooks.nearby().length,
          badge = bar.querySelector(".count");
        badge.hidden = near === 0;
        badge.textContent = near;
        bar.dataset.link = String(hooks.link().ok);
      }
    },
    rosterOf: (name) => roster.people.find((o) => o.name === name),
    unread(n) {
      const badge = bar.querySelector(".unread");
      badge.hidden = !n;
      badge.textContent = n > 9 ? "9+" : n;
    },
    state: () => ({
      open: !sheet.hidden,
      count: roster.count,
      rows: [...sheet.querySelectorAll("[data-person]")].map(
        (b) => b.dataset.person,
      ),
      link: $(".people-link").textContent,
    }),
    dispose() {
      clearInterval(timer);
      bar.remove();
      sheet.remove();
    },
  };
}
