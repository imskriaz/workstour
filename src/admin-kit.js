// What the administration page is built from: table cells and badges, the
// toast, and the one dialog used for every entry and every confirmation.
import { when } from "../shared/say-time.js";

const $ = (selector) => document.querySelector(selector);

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export const cell = (text, className) => el("td", text, className);
// A cell with a quieter second line under what it says.
export const noted = (text, note, className) => {
  const td = cell(text, className);
  if (note) td.append(el("small", note));
  return td;
};
// A figure: set to the right, so that units stand under units.
export const figure = (value, note) =>
  noted(
    typeof value === "number" ? value.toLocaleString("en") : value,
    note,
    "num",
  );
// The word on a badge says the state; its colour only repeats it.
export const badge = (text, kind, note) => {
  const td = el("td");
  td.append(el("span", text, "badge " + kind));
  if (note) td.append(el("small", note));
  return td;
};
// Who a user is: what they gave when they made their account.
const contactOf = (user) => [user.name, user.email, user.phone].filter(Boolean);
export const contactCell = (user) =>
  cell(contactOf(user).join("\n") || "—", "lines");
// Whether a search, in lower case, is in a user's name or how to reach them.
export const isLike = (user, text) =>
  [user.username, ...contactOf(user)].some((part) =>
    part.toLowerCase().includes(text),
  );
// A day as it is read, "26 Dec 2026", on the administrator's own calendar. A
// day that was written as a day, such as a coupon's last, is given as "UTC".
export const day = (iso, timeZone) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone,
      })
    : "";
// The same day as a date field holds it.
export const dayField = (iso) => (iso ? iso.slice(0, 10) : "");
// The clock time of a moment: "17:59".
export const clock = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
// A moment in the log, on one line and in figures of one width.
export const moment = (iso) => cell(when(iso), "time");
// The number beside a section or a tab, gone at none. What it counts is said
// to a screen reader, which cannot see where it stands.
export function tally(id, n, what) {
  const node = $("#count-" + id);
  node.hidden = !n;
  node.replaceChildren(n.toLocaleString("en"), el("span", " " + what, "sr"));
}
// "1 visitor", "12 visitors".
export const counted = (n, one, many = one + "s") =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

// Floors as they are written: [1,2,3,12] is "1-3,12".
export function floorsText(list) {
  const runs = [];
  for (const id of [...list].sort((a, b) => a - b)) {
    const run = runs[runs.length - 1];
    if (run && id === run[1] + 1) run[1] = id;
    else runs.push([id, id]);
  }
  return runs.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(",");
}

const ACTION_ICONS = {
  Edit: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>',
  Remove:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/></svg>',
  Delete:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/></svg>',
  Verify:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  Approve:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  Publish:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  Resolve:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  Reject:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  Reopen:
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg>',
  "Switch off":
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>',
  "Switch on":
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>',
  "Their messages":
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z"/></svg>',
  "Their log":
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
};

export function actions(...buttons) {
  const td = el("td", null, "actions");
  td.append(...buttons);
  return td;
}
export function action(label, run, className = "quiet") {
  const b = el("button", null, className);
  b.type = "button";
  const svg = ACTION_ICONS[label];
  if (svg) {
    b.classList.add("has-icon");
    b.innerHTML = svg;
    b.append(el("span", label, "act-lbl"));
    b.title = label;
  } else {
    b.textContent = label;
  }
  b.onclick = run;
  return b;
}
// Tabs as the WAI-ARIA tabs pattern has them: the chosen tab is the one in
// the tab order, arrow keys, Home and End move between tabs, and each tab
// shows its own panel.
export function tabs(list, onSelect) {
  const all = () => [...list.querySelectorAll('[role="tab"]')];
  function select(name, focus = false) {
    for (const tab of all()) {
      const on = tab.dataset.tab === name;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !on;
      if (on && focus) tab.focus();
    }
    onSelect?.(name);
  }
  list.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tab.dataset.tab);
  });
  list.addEventListener("keydown", (event) => {
    const list = all(),
      at = list.indexOf(document.activeElement),
      next = {
        ArrowRight: at + 1,
        ArrowLeft: at - 1,
        Home: 0,
        End: list.length - 1,
      }[event.key];
    if (at < 0 || next === undefined) return;
    event.preventDefault();
    select(list[(next + list.length) % list.length].dataset.tab, true);
  });
  return { select };
}

// On a phone a table is shown as cards, which takes its meaning away from a
// screen reader; the roles say it again.
for (const table of document.querySelectorAll("table")) {
  table.setAttribute("role", "table");
  for (const part of table.querySelectorAll("thead, tbody"))
    part.setAttribute("role", "rowgroup");
  for (const row of table.querySelectorAll("tr"))
    row.setAttribute("role", "row");
  for (const head of table.querySelectorAll("th"))
    head.setAttribute("role", "columnheader");
}
// A section the server has switched off leaves the sidebar. If a reload opened
// it, the overview opens instead.
export function leaveOut(name) {
  $(`.side [data-view="${name}"]`).hidden = true;
  if (!$("#view-" + name).hidden) $('.side [data-view="overview"]').click();
}
// Each cell carries its column's heading, which a card shows beside it.
const headings = (tbody) =>
  [...tbody.closest("table").tHead.rows[0].cells].map((th) => th.textContent);
function dress(tr, names) {
  tr.setAttribute("role", "row");
  [...tr.cells].forEach((td, i) => {
    td.setAttribute("role", "cell");
    if (td.colSpan === 1) td.dataset.label = names[i];
  });
  return tr;
}
export function addRows(tbody, list, build) {
  const names = headings(tbody);
  for (const item of list) tbody.append(dress(build(item), names));
}
// One line across the whole table: why it is empty, or what went wrong.
function notice(tbody, text, className, ...more) {
  const names = headings(tbody),
    tr = el("tr"),
    td = cell(text, className);
  td.colSpan = names.length;
  td.append(...more);
  tr.append(td);
  tbody.replaceChildren(dress(tr, names));
}
// Fill a table body, or say why it is empty.
export function rows(tbody, list, empty, build) {
  tbody.closest("table").removeAttribute("aria-busy");
  if (!list.length) return notice(tbody, empty, "empty");
  tbody.replaceChildren();
  addRows(tbody, list, build);
}
// What a table says while the park is asked: what it already shows stays.
export function loading(tbody) {
  tbody.closest("table").setAttribute("aria-busy", "true");
  if (!tbody.rows.length || tbody.querySelector(".failed"))
    notice(tbody, "Loading…", "empty");
}
// What it says when the park did not answer, with a way to ask again.
export function failed(tbody, error, again) {
  tbody.closest("table").removeAttribute("aria-busy");
  const back = keepFocus(tbody);
  notice(
    tbody,
    error.message,
    "empty failed",
    action("Try again", () => {
      again();
      // The button goes with its line: stay at the table.
      tbody.closest(".scroll")?.focus({ preventScroll: true });
    }),
  );
  back();
}

// A table is filled afresh after every change, which would drop the keyboard
// at the top of the page. The function this returns puts it back: on the same
// button of the same row or, when that row is gone, on the table itself.
const rowKey = (tr) => tr?.dataset.id ?? tr?.dataset.user ?? tr?.dataset.code;
export function keepFocus(within = document) {
  const was = document.activeElement,
    tr = was?.closest?.("tbody tr"),
    body = tr?.parentElement,
    at = tr ? [...tr.querySelectorAll("button, input")].indexOf(was) : -1,
    key = rowKey(tr);
  return () => {
    if (at < 0 || was.isConnected || !within.contains(body)) return;
    const row = key && [...body.rows].find((other) => rowKey(other) === key);
    (
      row?.querySelectorAll("button, input")[at] ?? body.closest(".scroll")
    )?.focus();
  };
}

// Runs one thing at a time from a button: a second press while the first is
// still being answered does nothing. The button keeps the keyboard.
export async function once(button, run, label) {
  if (button.getAttribute("aria-disabled") === "true") return;
  const target = button.querySelector(".act-lbl") ?? button;
  const said = target.textContent;
  button.setAttribute("aria-disabled", "true");
  if (label) target.textContent = label;
  try {
    return await run();
  } finally {
    button.removeAttribute("aria-disabled");
    if (label && target.textContent === label) target.textContent = said;
  }
}

// Design values: long enough to read what was done, and longer to read what
// went wrong.
const TOAST_MS = 5000,
  BAD_TOAST_MS = 12000;
let toastTimer = 0;
export function toast(text, bad = false) {
  const node = $("#toast");
  clearTimeout(toastTimer);
  node.textContent = text;
  node.classList.toggle("bad", bad);
  toastTimer = setTimeout(
    () => (node.textContent = ""),
    bad ? BAD_TOAST_MS : TOAST_MS,
  );
}

// One labelled field of a form in the dialog.
export function field(label, name, options = {}) {
  const wrap = el("label", label),
    input = el(options.choices ? "select" : "input");
  input.name = name;
  if (options.choices)
    for (const [value, text] of options.choices)
      input.add(new Option(text, value, false, value === options.value));
  else {
    input.type = options.type ?? "text";
    input.value = options.value ?? "";
    if (options.placeholder) input.placeholder = options.placeholder;
    if (options.maxLength) input.maxLength = options.maxLength;
    if (options.autocomplete) input.autocomplete = options.autocomplete;
    if (options.inputMode) input.inputMode = options.inputMode;
  }
  input.required = Boolean(options.required);
  input.disabled = Boolean(options.disabled);
  wrap.append(input);
  if (options.hint) wrap.append(el("span", options.hint, "hint"));
  return wrap;
}
// A row of tick boxes sharing one name, under a label.
export function checks(label, name, choices, ticked) {
  const wrap = el("div"),
    row = el("div", null, "checks"),
    title = el("span", label, "label");
  title.id = "checks-" + name;
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-labelledby", title.id);
  for (const [value, text] of choices) {
    const item = el("label"),
      box = el("input");
    box.type = "checkbox";
    box.name = name;
    box.value = value;
    box.checked = ticked.includes(value);
    item.append(box, text);
    row.append(item);
  }
  wrap.append(title, row);
  return wrap;
}
export const pair = (...nodes) => {
  const div = el("div", null, "row");
  div.append(...nodes);
  return div;
};
export function facts(list) {
  const dl = el("dl");
  for (const [term, value] of list) dl.append(el("dt", term), el("dd", value));
  return dl;
}

// The dialog. `done(state, said)` is given what the server answered when a
// form is accepted, and what to tell the administrator about it; `expired()`
// is called when the administrator's sign-in has ended.
export function createModal({ done, expired }) {
  const modal = $("#modal"),
    go = $("#modal-submit"),
    waiting = () => go.getAttribute("aria-disabled") === "true",
    // What has been sent cannot be called back, so the dialog stays until the
    // park has answered.
    close = () => waiting() || modal.close();
  let current = null;
  $("#modal-close").onclick = $("#modal-cancel").onclick = close;
  modal.addEventListener("cancel", (event) => {
    if (waiting()) event.preventDefault();
  });
  modal.addEventListener("close", () => current?.closed?.());
  $("#modal-form").onsubmit = (event) => {
    event.preventDefault();
    const form = event.target;
    if (waiting() || !form.reportValidity()) return;
    const data = new FormData(form),
      values = Object.fromEntries(data.entries()),
      { submit, said } = current;
    values.plans = data.getAll("plans");
    values.addons = data.getAll("addons");
    $("#modal-error").hidden = true;
    once(go, () => submit(values), "Saving…").then(
      (next) => {
        modal.close();
        done(next, typeof said === "function" ? said(values) : said);
      },
      (error) => {
        if (error.status === 401) {
          modal.close();
          return expired();
        }
        $("#modal-error").textContent = error.message;
        $("#modal-error").hidden = false;
      },
    );
  };
  // `fields` are nodes for the body; `submit(values)` asks the server and
  // returns the new state. It stays open, with the reason, if that fails.
  // `said`, words or a function of the values, is what the page says once it
  // is done. A dialog with nothing to
  // fill in starts on Cancel: pressing Enter twice must not decide a payment
  // or remove an account.
  function open({
    title,
    fields,
    label,
    danger = false,
    submit,
    said,
    closed,
  }) {
    $("#modal-title").textContent = title;
    $("#modal-body").replaceChildren(...fields);
    $("#modal-body").scrollTop = 0;
    $("#modal-error").hidden = true;
    go.textContent = label;
    go.className = danger ? "danger" : "primary";
    current = { submit, said, closed };
    modal.showModal();
    (
      $("#modal-body").querySelector("input:not(:disabled), select") ??
      $("#modal-cancel")
    ).focus();
  }
  return {
    open,
    confirm: ({ text, ...spec }) => open({ ...spec, fields: [el("p", text)] }),
  };
}
