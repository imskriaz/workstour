// The lines of the chat window and the notices beside it: who said what
// and when, and the buttons an offer or an invitation carries. One answer
// settles an offer wherever its buttons show, in the window or the notice.
import { PRESENCE } from "../shared/presence.js";

export const EMOTES = Object.freeze({
  wave: { label: "Wave", glyph: "👋", does: "waves", did: "You waved." },
  "thumbs-up": {
    label: "Thumbs up",
    glyph: "👍",
    does: "gives a thumbs up",
    did: "You gave a thumbs up.",
  },
  clap: { label: "Clap", glyph: "👏", does: "claps", did: "You clapped." },
  point: { label: "Point", glyph: "👉", does: "points", did: "You pointed." },
});
export const SAYS = Object.freeze({
  follow: "asks you to follow them.",
  ride: "offers you a seat in their car.",
  "ride-accept": "is riding in your car.",
  "ride-leave": "got out of your car.",
  invite: "invites you to their group.",
  "invite-accept": "joined your group.",
  "invite-decline": "declined your invitation.",
  "group-joined": "joined the group.",
  "group-left": "left the group.",
});
export const OWN = Object.freeze({
  follow: "You asked them to follow you.",
  ride: "You offered a seat in your car.",
  "ride-accept": "You took the seat.",
  invite: "You invited them to your group.",
  "invite-accept": "You joined their group.",
  "invite-decline": "You declined the invitation.",
});
export const TITLES = { nearby: "Nearby", group: "Group" };
const time = (iso) =>
  new Date(iso ?? Date.now()).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

// The chat window: its tabs, who a private tab is with and what can be done
// with them, the lines, who is typing, emotes and the message box.
export const chatMarkup = () => `
    <div class="talk-person" hidden>
      <span class="id-chip" aria-hidden="true"></span>
      <div class="talk-who"><strong></strong><small></small></div>
      <button type="button" class="talk-more-button" data-do="more" aria-expanded="false" aria-label="More">⋯</button>
      <div class="talk-more" aria-label="More actions" hidden>
        <button type="button" data-do="mute">Mute</button>
        <button type="button" data-do="block">Block</button>
        <button type="button" data-do="report">Report</button>
      </div>
    </div>
    <div class="talk-actions" hidden>
      <button type="button" data-do="follow">Follow me</button>
      <button type="button" data-do="walk">Go to them</button>
      <button type="button" data-do="invite">Invite to group</button>
      <button type="button" data-do="ride">Offer a seat</button>
    </div>
    <p class="talk-scope"></p>
    <div class="talk-history" role="log" aria-live="polite"></div>
    <p class="talk-typing" hidden></p>
    <div class="talk-emotes" role="group" aria-label="Emotes">${Object.entries(
      EMOTES,
    )
      .map(
        ([id, e]) =>
          `<button type="button" data-emote="${id}" aria-label="${e.label}" title="${e.label}">${e.glyph}</button>`,
      )
      .join("")}</div>
    <form class="talk-compose">
      <input name="text" maxlength="${PRESENCE.maxText}" autocomplete="off" aria-label="Message" />
      <button type="submit">Send</button>
    </form>`;

// Who is typing, as a chat shows it.
export const typingWords = (names) =>
  names.length === 1
    ? `${names[0]} is typing…`
    : names.length === 2
      ? `${names[0]} and ${names[1]} are typing…`
      : "Several people are typing…";

// One line of a conversation, with who said it and when.
export function chatLine(text, { who, card, kind = "", at } = {}) {
  const p = document.createElement("p");
  p.className = kind;
  p.dataset.time = time(at);
  if (who) {
    const b = document.createElement("b");
    b.textContent = who;
    if (card) b.style.color = card;
    p.append(b, text);
  } else p.append(text);
  return p;
}

export function chatLines({ toasts, open }) {
  let offers = 0;
  function line(text, { actions = [], ...about } = {}) {
    const p = chatLine(text, about);
    if (actions.length) {
      const id = `offer-${++offers}`;
      p.dataset.offer = id;
      const row = document.createElement("span");
      row.className = "offer-actions";
      row.append(...buttons(id, actions));
      p.append(row);
    }
    return p;
  }
  // Buttons that answer an offer, here and on its notice; one answer
  // settles both.
  function buttons(id, actions) {
    return actions.map(([label, act]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        for (const b of document.querySelectorAll(
          `[data-offer="${id}"] button`,
        ))
          b.disabled = true;
        toasts.querySelector(`.together-toast[data-offer="${id}"]`)?.remove();
        act();
      });
      return button;
    });
  }
  function toast(k, p, text) {
    const card = document.createElement("div");
    card.className = "together-toast together-glass";
    card.dataset.offer = p.dataset.offer;
    const words = document.createElement("button");
    words.type = "button";
    words.className = "toast-text";
    words.textContent = text;
    words.addEventListener("click", () => {
      card.remove();
      open(k);
    });
    const labels = [...p.querySelectorAll("button")];
    const answers = document.createElement("div");
    for (const b of labels) {
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = b.textContent;
      copy.addEventListener("click", () => b.click());
      answers.append(copy);
    }
    card.append(words, answers);
    toasts.prepend(card);
    while (toasts.children.length > 3) toasts.lastChild.remove();
    setTimeout(() => card.remove(), PRESENCE.inviteSeconds * 1000);
  }
  return { line, toast };
}
