// The Prices and add-ons section of the administration: what each pass and
// add-on costs, what comes with what, and the wallets the money is sent to.
// What was typed stays until it is saved or undone, whatever else happens on
// the page, and a save first shows every value that is about to change.
import { el, facts, rows, toast } from "./admin-kit.js";
import { createFloorPicker } from "./admin-floor-picker.js";

const $ = (selector) => document.querySelector(selector);
// Each setting on the form: where the server keeps it, and its name in words.
const FIELDS = {
  PARK_FLOOR_PRICE: ["floorPrice", "Price of one floor"],
  PARK_CAMPUS_PRICE: ["campusPrice", "Price of a whole campus"],
  PARK_ALL_PRICE: ["allPrice", "Price of every campus"],
  PARK_PASS_MONTHS: ["passMonths", "Months a pass lasts"],
  PARK_CURRENCY: ["currency", "Currency"],
  PARK_FREE_FLOORS: ["freeFloors", "Free floors"],
  PARK_SIGNUP_FREE: ["signupFree", "Every floor free after sign-up"],
  PARK_BKASH: ["bkash", "bKash number"],
  PARK_ROCKET: ["rocket", "Rocket number"],
  PARK_NAGAD: ["nagad", "Nagad number"],
};
// The add-ons a pass includes: its setting, by the pass.
const INCLUDES = {
  floor: ["PARK_FLOOR_INCLUDES", "Comes with a floor pass"],
  campus: ["PARK_CAMPUS_INCLUDES", "Comes with a campus pass"],
  all: ["PARK_ALL_INCLUDES", "Comes with every campus"],
};
const WORDS = new Map([
  ...Object.entries(FIELDS).map(([name, [, words]]) => [name, words]),
  ...Object.values(INCLUDES),
]);
// The server names a setting as its environment does. The administrator reads
// the words that stand on the form.
export const inWords = (text) =>
  String(text).replace(/PARK_[A-Z_]+/g, (name) => WORDS.get(name) ?? name);

// `api` asks the server; `openModal` shows the dialog; `money` words a price.
export function createSettings({ api, openModal, money }) {
  const form = $("#settings"),
    input = (name) => form.querySelector(`[name="${name}"]`),
    boxes = (plan) => [
      ...form.querySelectorAll(`#addons input[data-plan="${plan}"]`),
    ];
  const freeFloorPicker = input("PARK_FREE_FLOORS")
    ? createFloorPicker({
        input: input("PARK_FREE_FLOORS"),
        allowAll: false,
        emptyText: "No free floors",
      })
    : null;
  let addons = [],
    // What the server holds, by the setting's name, as the form writes it.
    kept = {},
    saved = false;

  const listed = (text) => String(text ?? "").split(/[\s,]+/);
  const served = (access) =>
    Object.fromEntries([
      ...Object.entries(FIELDS).map(([name, [key]]) => [name, access[key]]),
      ...addons.map((addon) => [addon.setting, access[addon.price]]),
      ...Object.entries(INCLUDES).map(([plan, [name]]) => [
        name,
        addons
          .filter(({ id }) => listed(access[plan + "Includes"]).includes(id))
          .map(({ id }) => id)
          .join(","),
      ]),
    ]);
  const written = () =>
    Object.fromEntries([
      ...[...Object.keys(FIELDS), ...addons.map((a) => a.setting)].map(
        (name) => [name, input(name).value],
      ),
      ...Object.entries(INCLUDES).map(([plan, [name]]) => [
        name,
        boxes(plan)
          .filter((box) => box.checked)
          .map((box) => box.value)
          .join(","),
      ]),
    ]);
  function write(name, value) {
    const plan = Object.keys(INCLUDES).find((id) => INCLUDES[id][0] === name);
    if (!plan) {
      input(name).value = value ?? "";
      if (name === "PARK_FREE_FLOORS") freeFloorPicker?.sync(value);
      return;
    }
    for (const box of boxes(plan))
      box.checked = listed(value).includes(box.value);
  }
  const changed = () =>
    Object.entries(written()).filter(
      ([name, value]) => value !== String(kept[name] ?? ""),
    );
  function count() {
    const n = changed().length;
    $("#settings-state").textContent = n
      ? `${n} ${n === 1 ? "change" : "changes"} not saved.`
      : "";
    $("#settings-undo").hidden = !n;
    $("#settings .savebar").classList.toggle("unsaved", n > 0);
  }

  function addonRow(addon) {
    const tr = el("tr"),
      name = el("td"),
      cost = el("td"),
      price = el("input");
    tr.dataset.addon = addon.id;
    name.append(el("b", addon.title), el("small", addon.does));
    price.name = addon.setting;
    price.inputMode = "decimal";
    price.setAttribute("aria-label", `Price of ${addon.title}; 0 is free`);
    cost.append(price);
    tr.append(name, cost);
    for (const [plan, [, words]] of Object.entries(INCLUDES)) {
      const td = el("td"),
        // The whole cell can be pressed, not only the small box.
        tick = el("label", null, "tick"),
        box = el("input");
      box.type = "checkbox";
      box.dataset.plan = plan;
      box.value = addon.id;
      box.setAttribute("aria-label", `${addon.title}: ${words.toLowerCase()}`);
      tick.append(box);
      td.append(tick);
      tr.append(td);
    }
    return tr;
  }

  // What the server holds now. A box the administrator has written in keeps
  // what they wrote.
  function show(access, list) {
    if (list.map((a) => a.id).join() !== addons.map((a) => a.id).join()) {
      addons = list;
      kept = {};
      for (const addon of addons)
        WORDS.set(addon.setting, "Price of " + addon.title);
      rows($("#addons tbody"), addons, "No add-ons.", addonRow);
    }
    const next = served(access),
      mine = saved || !Object.keys(kept).length ? [] : changed(),
      touched = new Set(mine.map(([name]) => name));
    for (const [name, value] of Object.entries(next))
      if (!touched.has(name)) write(name, value);
    kept = next;
    saved = false;
    count();
  }

  const isPrice = (name) => name.endsWith("_PRICE");
  function said(name, value) {
    const text = String(value ?? "").trim();
    if (Object.values(INCLUDES).some(([setting]) => setting === name))
      return (
        addons
          .filter(({ id }) => listed(text).includes(id))
          .map(({ title }) => title)
          .join(", ") || "none"
      );
    if (!text) return "empty";
    if (!isPrice(name) || !Number.isFinite(Number(text))) return text;
    if (Number(text)) return money(Number(text));
    return `${money(0)} (${name in FIELDS ? "off sale" : "free"})`;
  }

  form.oninput = (event) => {
    event.target.removeAttribute("aria-invalid");
    count();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const changes = changed();
    if (!changes.length)
      return toast("Nothing has changed, so there is nothing to save.");
    let wrong = null;
    const emptied = changes.some(
      ([name, value]) => name in FIELDS && !value.trim(),
    );
    openModal({
      title:
        changes.length === 1
          ? "Save this change?"
          : `Save these ${changes.length} changes?`,
      label: "Save changes",
      fields: [
        facts(
          changes.map(([name, value]) => [
            WORDS.get(name),
            `${said(name, kept[name])} → ${said(name, value)}`,
          ]),
        ),
        el(
          "p",
          "In force for every visitor's next checkout. Payments already given keep their price. To undo it later, write the old value and save again.",
          "hint",
        ),
        ...(emptied
          ? [
              el(
                "p",
                "An empty box goes back to what the park started with.",
                "hint",
              ),
            ]
          : []),
      ],
      submit: async () => {
        const values = written();
        // Nothing ticked is written as a space: an empty value would bring
        // back what the park started with.
        for (const [name] of Object.values(INCLUDES)) values[name] ||= " ";
        try {
          const state = await api("settings", { changes: values });
          saved = true;
          wrong = null;
          return state;
        } catch (error) {
          wrong = [...form.elements].find(
            ({ name }) =>
              WORDS.has(name) && error.message.startsWith(WORDS.get(name)),
          );
          throw error;
        }
      },
      said: `${changes.length === 1 ? "The change is" : "The changes are"} saved and in force.`,
      // Back on the form, at the box the park refused.
      closed: () => {
        wrong?.setAttribute("aria-invalid", "true");
        wrong?.focus();
      },
    });
  };
  $("#settings-undo").onclick = () => {
    for (const [name, value] of Object.entries(kept)) write(name, value);
    for (const box of form.querySelectorAll("[aria-invalid]"))
      box.removeAttribute("aria-invalid");
    count();
    toast("Your unsaved changes are undone.");
    $("#settings button[type=submit]").focus();
  };
  function display(value, privateValue = false) {
    if (privateValue) return "Hidden secret";
    if (value === undefined || value === null || value === "") return "empty";
    if (typeof value === "boolean") return value ? "on" : "off";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }
  function drawCatalog(list) {
    const body = $("#runtime-settings-table tbody");
    if (!body) return;
    body.replaceChildren(
      ...list.map((setting) => {
        const row = el("tr");
        row.append(
          el("td", setting.group),
          el("td", setting.name),
          el("td", display(setting.value, setting.private)),
          el("td", display(setting.default, setting.private)),
          el("td", setting.restartRequired ? "On next restart" : "Live"),
        );
        return row;
      }),
    );
  }
  async function loadCatalog() {
    try {
      const result = await api("config");
      drawCatalog(result.settings || []);
    } catch (error) {
      const body = $("#runtime-settings-table tbody");
      body?.replaceChildren(el("tr", error.message, "error"));
    }
  }
  $("#runtime-settings-refresh")?.addEventListener("click", loadCatalog);
  return { show, loadCatalog };
}
