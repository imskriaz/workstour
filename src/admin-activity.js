// The Activity section of the administration: every visitor's engagement
// added up, and the whole log behind it, narrowed by visitor, kind, campus
// and days, a page at a time, or taken away as a spreadsheet file. When the
// log is switched off on the server the section is hidden.
import { ACTIVITY } from "../shared/activity.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import {
  action,
  actions,
  addRows,
  cell,
  counted,
  el,
  failed,
  figure,
  leaveOut,
  loading,
  moment,
  once,
  rows,
  toast,
} from "./admin-kit.js";
import { inWords } from "./admin-settings.js";
import {
  campusName,
  floorName,
  lasted,
  sentence,
} from "../shared/log-words.js";

const $ = (selector) => document.querySelector(selector);
const PAGE = 100,
  // The most the server answers with at once (server/store.js).
  EXPORT_PAGE = 1000;

// A value a spreadsheet shows as it is: quoted, and never taken as a formula.
const csv = (value) => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
};

export function createActivityView({ api, fail }) {
  let oldest = null,
    shown = 0,
    total = 0,
    timer = 0,
    asked = 0;
  // The days are the administrator's own: from the first midnight to the one
  // after the last.
  const midnight = (value, days) => {
    if (!value) return "";
    const at = new Date(value + "T00:00");
    at.setDate(at.getDate() + days);
    return at.toISOString();
  };
  const filter = (more = {}) =>
    new URLSearchParams(
      Object.entries({
        who: $("#activity-who").value.trim(),
        kind: $("#activity-kind").value,
        campus: $("#activity-campus").value,
        from: midnight($("#activity-from").value, 0),
        to: midnight($("#activity-to").value, 1),
        ...more,
      }).filter(([, value]) => value !== "" && value !== null),
    ).toString();

  function line(entry) {
    const { text, place } = sentence(entry),
      tr = el("tr"),
      at = moment(entry.at),
      what = cell(text, "said log-what");
    at.classList.add("log-time");
    if (place) what.append(" ", el("span", inWords(place), "hint"));
    tr.append(at, cell(entry.username, "log-who"), what);
    return tr;
  }
  async function log(older = false) {
    const mine = ++asked,
      body = $("#activity tbody"),
      narrowed = Boolean(filter());
    if (!older) loading(body);
    try {
      const page = await api(
        "activity?" + filter({ limit: PAGE, before: older ? oldest : "" }),
      );
      // An answer to an earlier question must not replace a later one.
      if (mine !== asked) return;
      if (older) addRows(body, page.entries, line);
      else
        rows(
          body,
          page.entries,
          narrowed
            ? "Nothing matches. Clear shows the whole log again."
            : "Nothing is logged yet. What visitors do in the park is listed here.",
          line,
        );
      shown = (older ? shown : 0) + page.entries.length;
      if (!older) total = page.total;
      oldest = page.entries.at(-1)?.n ?? oldest;
      $("#activity-count").textContent =
        `${shown.toLocaleString("en")} of ${counted(total, "entry", "entries")}`;
      // The last page takes its button away: stay in the log.
      if (shown >= total && document.activeElement === $("#activity-more"))
        body.closest(".scroll").focus({ preventScroll: true });
      $("#activity-more").hidden = shown >= total;
      $("#activity-save").hidden = !total;
    } catch (error) {
      if (error.status === 404) return hide();
      if (older || error.status === 401) return fail(error);
      if (mine !== asked) return;
      $("#activity-count").textContent = "";
      $("#activity-more").hidden = $("#activity-save").hidden = true;
      failed(body, error, () => log());
    }
  }
  async function visitors() {
    const body = $("#engagement tbody");
    loading(body);
    try {
      const list = (await api("engagement")).visitors;
      rows(
        body,
        list,
        "Nobody has been in the park yet. Each visitor is added up here after their first visit.",
        (v) => {
          const tr = el("tr"),
            visits = figure(v.visits),
            floors = figure(v.floors),
            spent = lasted(v.seconds) || "—",
            time = figure(spent),
            machines = figure(v.machines),
            chats = figure(v.people),
            last = moment(v.last);
          visits.classList.add("rec-meta", "rec-visits");
          floors.classList.add("rec-meta", "rec-floors");
          time.classList.add("rec-meta");
          if (spent === "—") time.classList.add("is-blank");
          machines.classList.add("rec-meta", "rec-machines");
          chats.classList.add("rec-meta", "rec-chats");
          last.classList.add("rec-state");
          tr.append(
            cell(v.username, "rec-name"),
            visits,
            floors,
            time,
            machines,
            chats,
            last,
            actions(
              action("Their log", () => {
                clear();
                $("#activity-who").value = v.username;
                log();
                // The keyboard goes with the eye, to the log.
                $("#activity-title-log").focus({ preventScroll: true });
                $("#activity-filter").scrollIntoView({ block: "start" });
              }),
            ),
          );
          return tr;
        },
      );
      $("#engagement-count").textContent = counted(list.length, "visitor");
    } catch (error) {
      if (error.status === 404) return hide();
      if (error.status === 401) return fail(error);
      $("#engagement-count").textContent = "";
      failed(body, error, visitors);
    }
  }
  // Everything that matches, whatever the page shows.
  async function save() {
    const lines = [
      ["Time (UTC)", "Visitor", "What", "Campus", "Floor", "Detail", "Seconds"],
    ];
    try {
      for (let before = ""; ; ) {
        const { entries } = await api(
          "activity?" + filter({ limit: EXPORT_PAGE, before }),
        );
        for (const e of entries)
          lines.push([
            e.at,
            e.username,
            ACTIVITY[e.kind]?.title ?? e.kind,
            e.campus === null ? "" : campusName(e.campus),
            e.floor ? floorName(e.floor) : "",
            e.detail,
            e.seconds,
          ]);
        if (entries.length < EXPORT_PAGE) break;
        before = entries.at(-1).n;
      }
      const link = el("a");
      link.href = URL.createObjectURL(
        // The mark at the start tells a spreadsheet that this is UTF-8.
        new Blob(
          ["\ufeff" + lines.map((l) => l.map(csv).join(",")).join("\r\n")],
          { type: "text/csv" },
        ),
      );
      link.download = `park-activity-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast(`${counted(lines.length - 1, "entry", "entries")} saved as CSV.`);
    } catch (error) {
      fail(error);
    }
  }
  function hide() {
    leaveOut("activity");
  }
  const extraBtn = $("#activity-filters-btn"),
    extraBox = $("#activity-extra"),
    extraCount = $("#activity-filter-count");
  function syncExtraCount() {
    const n = ["campus", "from", "to"].filter(
      (id) => $("#activity-" + id).value,
    ).length;
    if (extraCount) {
      extraCount.hidden = !n;
      extraCount.textContent = String(n);
    }
  }
  extraBtn?.addEventListener("click", () => {
    const open = !extraBox.classList.contains("is-open");
    extraBox.classList.toggle("is-open", open);
    extraBtn.setAttribute("aria-expanded", String(open));
  });
  for (const [id, { title }] of Object.entries(ACTIVITY))
    $("#activity-kind").append(new Option(title, id));
  for (const campus of PUBLIC_CAMPUSES)
    $("#activity-campus").append(new Option(campus.name, campus.id));
  $("#activity-who").oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => log(), 250);
  };
  for (const id of ["kind", "campus", "from", "to"])
    $("#activity-" + id).onchange = () => {
      syncExtraCount();
      log();
    };
  function clear() {
    for (const id of ["who", "kind", "campus", "from", "to"])
      $("#activity-" + id).value = "";
    syncExtraCount();
  }
  $("#activity-more").onclick = (event) =>
    once(event.currentTarget, () => log(true), "Loading…");
  $("#activity-save").onclick = (event) =>
    once(event.currentTarget, save, "Saving…");
  $("#activity-clear").onclick = () => {
    clear();
    log();
  };
  const show = () => Promise.all([visitors(), log()]);
  $("#activity-refresh").onclick = (event) => once(event.currentTarget, show);
  return { show };
}
