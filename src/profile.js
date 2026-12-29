// The visitor's own profile: who they are in the park, what they have seen,
// and the log of what they did. The server decides what is theirs to see.
import { FLOORS } from "../shared/campus.js";
import { freeUntilText } from "../shared/free-time.js";
import {
  campusName,
  floorName,
  lasted,
  sentence,
  when,
} from "../shared/log-words.js";

const PAGE = 30;
const $ = (selector) => document.querySelector(selector);
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// `profile()` and `log(query)` ask the server; `flush()` first sends what
// this visit has not reported yet, so the page is up to date; `here()` is
// the floor the visitor is on and for how long, or null.
export function createProfile({ profile, log, flush, here }) {
  const dialog = $("#profile-dialog"),
    list = $("#profile-log"),
    more = $("#profile-more");
  let oldest = null;

  function entries(page) {
    for (const entry of page.entries) {
      const { text, place } = sentence(entry),
        item = el("li"),
        words = el("span", text);
      if (place) words.append(" ", el("small", place));
      item.append(el("time", when(entry.at)), words);
      list.append(item);
    }
    oldest = page.entries.at(-1)?.n ?? oldest;
    more.hidden = list.children.length >= page.total || !page.entries.length;
    $("#profile-none").hidden = list.children.length > 0;
  }
  function seen(floors) {
    const groups = new Map();
    for (const floor of floors) {
      const campus = FLOORS[floor.floor - 1]?.campus;
      groups.set(campus, [...(groups.get(campus) ?? []), floor]);
    }
    $("#profile-seen").replaceChildren(
      ...[...groups].map(([campus, list]) => {
        const block = el("details"),
          table = el("ul");
        block.open = groups.size === 1;
        block.append(
          el(
            "summary",
            `${campusName(campus)} · ${list.length} floor${list.length === 1 ? "" : "s"}`,
          ),
          table,
        );
        for (const { floor, seconds } of list) {
          const row = el("li", floorName(floor));
          if (seconds) row.append(" ", el("small", lasted(seconds)));
          table.append(row);
        }
        return block;
      }),
    );
    $("#profile-unseen").hidden = floors.length > 0;
  }
  async function open() {
    list.replaceChildren();
    oldest = null;
    $("#profile-error").hidden = true;
    dialog.showModal();
    try {
      await flush();
      const me = await profile(),
        stay = here();
      // The floor they are on now counts up to this moment.
      const on = stay && me.seen.find((floor) => floor.floor === stay.floor);
      if (on) {
        on.seconds += stay.seconds;
        me.seconds += stay.seconds;
      }
      $("#profile-title").textContent = me.username;
      $("#profile-about").textContent = [
        me.card?.label,
        me.freeUntil
          ? `every floor free until ${freeUntilText(me.freeUntil)}`
          : `${me.pass.floors} of ${me.pass.of} floors on your pass`,
        me.made &&
          "member since " +
            new Date(me.made).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }),
      ]
        .filter(Boolean)
        .join(" · ");
      $("#profile-contact").textContent = [me.name, me.email, me.phone]
        .filter(Boolean)
        .join(" · ");
      $("#profile-shared").hidden = !me.shared;
      $("#profile-tiles").replaceChildren(
        ...[
          [me.seen.length, "floors seen"],
          [lasted(me.seconds) || "0 min", "on the floors"],
          [me.machines, "machines used"],
          [me.people, "conversations"],
        ].map(([value, label]) => {
          const tile = el("div");
          tile.append(el("b", String(value)), el("span", label));
          return tile;
        }),
      );
      seen(me.seen);
      entries(await log({ limit: PAGE }));
    } catch (error) {
      $("#profile-error").textContent =
        error.status === 401
          ? "Your session has ended. Sign in again to see your profile."
          : "Your profile could not be loaded. Try again.";
      $("#profile-error").hidden = false;
    }
  }
  more.onclick = async () => {
    more.disabled = true;
    try {
      entries(await log({ limit: PAGE, before: oldest }));
    } catch {
      $("#profile-error").textContent = "Older entries could not be loaded.";
      $("#profile-error").hidden = false;
    } finally {
      more.disabled = false;
    }
  };
  $("#profile-close").onclick = () => dialog.close();
  return { open, close: () => dialog.open && dialog.close() };
}
