// The park's administration: an overview, payments to verify, users and
// coupons (admin-tables.js); the visitors, the activity and the prices have
// modules of their own. Every entry and every confirmation is made in one
// dialog. The page only shows what the server says and asks the server to
// change it; every rule is held on the server.
import { campusName, floorName } from "../shared/log-words.js";
import { FLOORS } from "../shared/campus.js";
import {
  action,
  createModal,
  failed,
  keepFocus,
  loading,
  once,
  toast,
} from "./admin-kit.js";
import { createForms } from "./admin-forms.js";
import { createActivityView } from "./admin-activity.js";
import { createSettings, inWords } from "./admin-settings.js";
import { createTables, stats } from "./admin-tables.js";
import { createVisitors } from "./admin-visitors.js";
import { createCommunityAdmin } from "./admin-community.js";
import { mountAdminBell } from "./admin-notify.js";

const $ = (selector) => document.querySelector(selector);
// Everything that can be bought, by its id: the passes, and the add-ons the
// server lists.
const PASSES = { floor: "One floor", campus: "A campus", all: "Every campus" };
// Design value: how long a change may take before the page stops waiting.
const ANSWER_MS = 20000;

async function api(path, data) {
  const reading = data === undefined;
  let response, json;
  try {
    response = await fetch("/api/admin/" + path, {
      signal: AbortSignal.timeout(ANSWER_MS),
      ...(reading
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }),
    });
    json = await response.json();
  } catch (cause) {
    // A change may have been made although its answer was lost.
    throw new Error(
      reading
        ? "The park cannot be reached. Check the connection and try again."
        : "The park did not answer, so this may or may not be saved. Refresh and look before you try again.",
      { cause },
    );
  }
  if (!response.ok) {
    const error = new Error(
      json.error
        ? inWords(json.error)
        : "The park could not do that. Try again.",
    );
    error.status = response.status;
    throw error;
  }
  return json;
}

// What the server last said.
let state = null;

const money = (amount) =>
  `${state.access.currency} ${amount.toLocaleString("en")}`;
// Floor codes start again on every campus, so a floor is named with its own.
const placeOf = (entry) =>
  entry.plan === "floor"
    ? [floorName(entry.floor), campusName(FLOORS[entry.floor - 1]?.campus)]
        .filter(Boolean)
        .join(", ")
    : (entry.campusName ?? "");
const passOf = (entry) =>
  [PASSES[entry.plan], placeOf(entry)].filter(Boolean).join(" · ");
const { decide, editUser, editCoupon } = createForms({
  api,
  openModal: (spec) => openModal(spec),
  money: (amount) => money(amount),
  passOf: (entry) => passOf(entry),
  currency: () => state.access.currency,
  passes: () => PASSES,
  addons: () => state.addons,
});
const { open: openModal, confirm: confirmBox } = createModal({
  done(next, said) {
    if (next) show(next);
    toast(said);
  },
  expired: () => fail({ status: 401 }),
});
const settings = createSettings({
  api,
  openModal: (spec) => openModal(spec),
  money: (amount) => money(amount),
});

const tables = createTables({
  api,
  held: () => state,
  act: (run, said) => act(run, said),
  money,
  passes: PASSES,
  placeOf,
  confirm: confirmBox,
  forms: { decide, editUser, editCoupon },
});

// --- Showing what the server said ---
function show(next) {
  const back = keepFocus();
  state = next;
  for (const addon of state.addons) PASSES[addon.id] = addon.title + " add-on";
  tables.show();
  settings.show(state.access, state.addons);
  settings.loadCatalog();
  $("#settings").hidden = false;
  $("#settings-wait").hidden = true;
  back();
}
// The tables that show what the server said last, before it has said anything.
const HELD = ["waiting", "payments", "users", "coupons"].map((id) =>
  $(`#${id} tbody`),
);
async function load() {
  if (!state) {
    HELD.forEach(loading);
    stats([
      ["…", "payments waiting to be checked"],
      ["…", "verified this month"],
      ["…", "users"],
      ["…", "coupons in use"],
    ]);
    $("#settings-wait").textContent = "Loading…";
  }
  try {
    show(await api("state"));
    return true;
  } catch (error) {
    if (error.status === 401 || state) return fail(error);
    stats([]);
    for (const body of HELD) failed(body, error, load);
    $("#settings-wait").replaceChildren(
      error.message + " ",
      action("Try again", load),
    );
  }
}
// A change made straight from the page, without a dialog.
async function act(run, said) {
  try {
    show(await run());
    toast(said);
  } catch (error) {
    fail(error);
  }
}

// --- Sections ---
const NAV = $(".side nav"),
  opened = {
    visitors: () => visitors.show(),
    activity: () => activity.show(),
    settings: () => {
      community.loadSupport();
      settings.loadCatalog();
    },
    feedback: () => community.loadFeedback(),
    wiki: () => community.loadWiki(),
    health: () => community.loadHealth(),
  };
const SUPPORT_TABS = new Set(["modules", "support", "ai"]);
function openSettingsTab(tab = "modules") {
  const buttons = [...document.querySelectorAll("[data-stab]")];
  if (!buttons.length) return;
  const active = buttons.some((b) => b.dataset.stab === tab) ? tab : "modules";
  for (const b of buttons) {
    const on = b.dataset.stab === active;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  }
  for (const p of document.querySelectorAll("[data-spanel]"))
    p.hidden = p.dataset.spanel !== active;
  const bar = $("#support-savebar");
  if (bar) bar.hidden = !SUPPORT_TABS.has(active);
  if (active === "server") settings.loadCatalog();
}
for (const b of document.querySelectorAll("[data-stab]")) {
  b.onclick = () => openSettingsTab(b.dataset.stab);
  b.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const all = [...document.querySelectorAll("[data-stab]")];
    const i = all.indexOf(b);
    const next =
      all[(i + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
    openSettingsTab(next.dataset.stab);
    next.focus();
  };
}
const srvFilter = $("#runtime-settings-filter");
if (srvFilter)
  srvFilter.oninput = () => {
    const q = srvFilter.value.trim().toLowerCase();
    for (const tr of document.querySelectorAll(
      "#runtime-settings-table tbody tr",
    ))
      tr.hidden = Boolean(q && !tr.textContent.toLowerCase().includes(q));
  };
function view(name) {
  const left = document.activeElement?.closest("main > section");
  for (const section of document.querySelectorAll("main > section"))
    section.hidden = section.id !== "view-" + name;
  for (const button of NAV.querySelectorAll("button"))
    if (button.dataset.view === name) {
      button.setAttribute("aria-current", "page");
      // On a phone the sections are a row that scrolls sideways.
      NAV.scrollTo({
        left: button.offsetLeft - (NAV.clientWidth - button.offsetWidth) / 2,
      });
    } else button.removeAttribute("aria-current");
  const title = $(`#${name}-title`);
  document.title = `${title.textContent} — Works Tour administration`;
  // A reload opens the same section again.
  history.replaceState(null, "", "#" + name);
  scrollTo(0, 0);
  // A button that led here from inside another section is out of sight now.
  if (left && left.hidden) title.focus();
  opened[name]?.();
}
// The row of sections fades at an end with more behind it.
function navEnds() {
  NAV.classList.toggle("before", NAV.scrollLeft > 2);
  NAV.classList.toggle(
    "after",
    NAV.scrollLeft + NAV.clientWidth < NAV.scrollWidth - 2,
  );
}
NAV.addEventListener("scroll", navEnds, { passive: true });
new ResizeObserver(navEnds).observe(NAV);
const fail = (error) =>
    error.status === 401
      ? signedOut("Your sign-in has ended. Sign in again.")
      : toast(error.message, true),
  visitors = createVisitors({ api, fail }),
  activity = createActivityView({ api, fail }),
  community = createCommunityAdmin({ api, fail, openModal, confirmBox });
for (const button of document.querySelectorAll("[data-view]"))
  button.onclick = () => view(button.dataset.view);
// Both dialogs offer what the server lists, so they wait for it.
$("#add-user").onclick = () => state && editUser(null);
$("#add-coupon").onclick = () => state && editCoupon(null);
for (const id of ["refresh", "payments-refresh"])
  $("#" + id).onclick = (event) =>
    once(
      event.currentTarget,
      async () => (await load()) && toast("Up to date."),
      "Refreshing…",
    );

// --- Signing in and out ---
function signedOut(message) {
  mountAdminBell(document.querySelector(".side"), { isAdmin: false });
  community.clearAi();
  if ($("#modal").open) $("#modal").close();
  $("#starting").hidden = true;
  $("#app").hidden = true;
  $("#signin").hidden = false;
  $("#signin-error").hidden = !message;
  $("#signin-error").textContent = message ?? "";
  document.title = "Works Tour — Park administration";
  $("#password").focus();
  $("#password").select();
}
async function signedIn() {
  $("#starting").hidden = true;
  $("#signin").hidden = true;
  $("#app").hidden = false;
  const rawHash = location.hash.slice(1);
  const alias = ["support", "pricing", "ai"].includes(rawHash)
    ? ["settings", rawHash]
    : [rawHash, "modules"];
  const [target, stab] = alias;
  view(document.getElementById("view-" + target) ? target : "overview");
  if (target === "settings") openSettingsTab(stab);
  document.querySelector("main > section:not([hidden]) h1").focus();
  if (await load()) {
    visitors.probe();
    community.probe();
    void mountAdminBell(document.querySelector(".side"), {
      isAdmin: true,
      before: document.querySelector(".side nav"),
      onSelectView: (v) => view(v),
    });
  }
}
$("#signin").onsubmit = (event) => {
  event.preventDefault();
  once(
    $("#signin button"),
    async () => {
      try {
        await api("login", { password: $("#password").value });
      } catch (error) {
        return signedOut(
          error.status
            ? error.message
            : "The park cannot be reached. Check the connection and try again.",
        );
      }
      $("#password").value = "";
      await signedIn();
    },
    "Signing in…",
  );
};
$("#signout").onclick = (event) =>
  once(
    event.currentTarget,
    async () => {
      community.clearAi();
      try {
        await api("logout", {});
      } catch (error) {
        // Still signed in on the park's side: say so rather than look closed.
        if (error.status !== 401)
          return toast(
            "The park did not answer, so you may still be signed in. Try Sign out again.",
            true,
          );
      }
      // Nothing of one administrator's session stays on the page.
      history.replaceState(null, "", location.pathname);
      location.reload();
    },
    "Signing out…",
  );

try {
  const session = await api("session");
  if (!session.enabled) {
    signedOut(
      "No administrator is set up on this park. Set PARK_ADMIN_PASSWORD on the server and restart it.",
    );
    $("#signin button").disabled = $("#password").disabled = true;
  } else if (session.signedIn) await signedIn();
  else signedOut();
} catch {
  signedOut(
    "The park cannot be reached. Check the connection, then sign in again.",
  );
}
