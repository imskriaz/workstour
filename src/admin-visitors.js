// The Visitors section of the administration: who is in the park now, the
// messages visitors send one another and the reports they make. It reads the
// kept log from the server, newest first, and narrows it by words, visitor,
// channel and kind. When visiting together is switched off on the server the
// section is hidden.
import { lasted } from "../shared/say-time.js";
import { CAMPUSES } from "../shared/campus.js";
import { floorName } from "../shared/log-words.js";
import {
  action,
  actions,
  badge,
  cell,
  counted,
  el,
  failed,
  leaveOut,
  loading,
  moment,
  rows,
  tabs,
  tally,
} from "./admin-kit.js";

const $ = (selector) => document.querySelector(selector);
const CHANNELS = { nearby: "Nearby", group: "Group", direct: "Private" };
const KINDS = {
  text: "Words",
  emote: "Emote",
  follow: "Follow me",
  ride: "Seat offered",
  "ride-accept": "Seat taken",
  "ride-leave": "Got out",
  invite: "Group invite",
  "invite-accept": "Joined group",
  "invite-decline": "Declined group",
  "group-joined": "In the group",
  "group-left": "Left the group",
};
// A visitor's status (PRESENCE.statuses) in words, and its badge.
const STATUS = {
  available: ["Here", "on"],
  away: ["Away", "pending"],
  busy: ["Do not disturb", "off"],
};

const where = (v) => {
  const campus = CAMPUSES.find(({ slug }) => slug === v.campus)?.name;
  return [
    campus ?? v.campus,
    v.floor ? floorName(v.floor) || "Floor " + v.floor : "Grounds",
  ].join(" · ");
};
// How long since the park last heard from them.
const since = (seconds) =>
  seconds < 5 ? "Just now" : lasted(Math.round(seconds)) + " ago";

export function createVisitors({ api, fail }) {
  let active = "online",
    timer = 0,
    asked = 0;
  const search = {
    messages: () => ({
      q: $("#message-search").value,
      who: $("#message-who").value,
      channel: $("#message-channel").value,
      kind: $("#message-kind").value,
    }),
    reports: () => ({ q: $("#report-search").value }),
  };
  const query = (filter) =>
    new URLSearchParams(
      Object.entries(filter).filter(([, value]) => value.trim()),
    ).toString();
  const filtered = (which) => Boolean(query(search[which]()));
  function footnote(id, shown, total) {
    $(id).textContent =
      total > shown
        ? `Newest ${shown.toLocaleString("en")} of ${total.toLocaleString("en")}. Narrow the search to see older ones.`
        : `${total.toLocaleString("en")} in all.`;
  }
  // How many are in the park, on the tab and in the sidebar alike.
  function present(n) {
    for (const id of ["online", "visitors"]) tally(id, n, "in the park");
  }
  function online(data) {
    present(data.visitors.length);
    rows(
      $("#online tbody"),
      data.visitors.sort((a, b) => a.name.localeCompare(b.name)),
      "Nobody is in the park now. Refresh to look again.",
      (v) => {
        const tr = el("tr"),
          st = badge(...(STATUS[v.status] ?? STATUS.available));
        st.classList.add("rec-state");
        tr.append(
          cell(v.name, "rec-name"),
          cell(where(v), "rec-meta"),
          st,
          cell(v.riding ? "In a cart" : "On foot", "rec-meta"),
          cell(since(v.age), "rec-meta"),
        );
        return tr;
      },
    );
    $("#online-groups").textContent = counted(data.groups, "group");
  }
  function messages(data) {
    const empty = filtered("messages")
      ? "No message matches. Clear a box above to see more."
      : "No messages yet. What visitors write to one another is kept here.";
    rows($("#messages tbody"), data.entries, empty, (m) => {
      const tr = el("tr"),
        at = moment(m.at),
        to = m.channel === "direct" ? m.to : "—";
      at.classList.add("rec-meta");
      tr.append(
        at,
        cell(m.from ?? "The park", "rec-name"),
        cell(to, "rec-meta" + (to === "—" ? " is-blank" : "")),
        cell(CHANNELS[m.channel] ?? m.channel, "rec-state"),
        cell(KINDS[m.kind] ?? m.kind, "rec-meta"),
        cell(m.text || "", "said rec-meta" + (m.text ? "" : " is-blank")),
      );
      return tr;
    });
    footnote("#messages-count", data.entries.length, data.total);
  }
  function reportCount({ total }) {
    tally("reports", total, "in all");
  }
  function reports(data) {
    const empty = filtered("reports")
      ? "No report matches. Clear the search to see them all."
      : "No reports. When a visitor reports another, it is listed here.";
    rows($("#reports tbody"), data.entries, empty, (r) => {
      const tr = el("tr"),
        at = moment(r.at);
      at.classList.add("rec-state");
      tr.append(
        at,
        cell(r.from, "rec-meta rec-by"),
        cell(r.who, "rec-name"),
        cell(r.text || "", "said rec-meta" + (r.text ? "" : " is-blank")),
        actions(
          action("Their messages", () => {
            $("#message-who").value = r.who;
            for (const id of ["search", "channel", "kind"])
              $("#message-" + id).value = "";
            switcher.select("messages", true);
          }),
        ),
      );
      return tr;
    });
    footnote("#reports-count", data.entries.length, data.total);
  }
  async function load(which = active) {
    const mine = ++asked,
      body = $(`#${which} tbody`);
    loading(body);
    try {
      const data = await api(
        which === "online"
          ? "presence"
          : `presence/${which}?${query(search[which]())}`,
      );
      // An answer to an earlier question must not replace a later one.
      if (mine !== asked) return;
      ({ online, messages, reports })[which](data);
      // The number on the Reports tab is of every report, whatever is
      // searched for and whichever tab is open.
      if (which === "reports" && !filtered("reports")) reportCount(data);
      else reportCount(await api("presence/reports?limit=1"));
    } catch (error) {
      if (error.status === 404) return hide();
      if (error.status === 401) return fail(error);
      if (mine !== asked) return;
      // The count was of rows that are no longer shown.
      if (which !== "online") $(`#${which}-count`).textContent = "";
      failed(body, error, () => load(which));
    }
  }
  function hide() {
    leaveOut("visitors");
  }
  const switcher = tabs($("#visitor-tabs"), (name) => {
    active = name;
    load(name);
  });
  // Typing waits for a pause before asking the server.
  for (const input of document.querySelectorAll("#view-visitors .tools input"))
    input.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => load(), 250);
    };
  for (const select of document.querySelectorAll(
    "#view-visitors .tools select",
  ))
    select.onchange = () => load();
  $("#visitors-refresh").onclick = () => load();
  for (const [value, label] of Object.entries(CHANNELS))
    $("#message-channel").append(new Option(label, value));
  for (const [value, label] of Object.entries(KINDS))
    $("#message-kind").append(new Option(label, value));
  return {
    show: () => load(),
    // Ask once at sign-in whether the feature is on, and say how many are in.
    async probe() {
      try {
        const data = await api("presence");
        present(data.visitors.length);
      } catch (error) {
        if (error.status === 404) hide();
      }
    },
  };
}
