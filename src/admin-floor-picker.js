// Reusable searchable Campus → Floor visual picker replacing raw numeric ID
// text inputs (e.g. PARK_FREE_FLOORS and user floor grants). Syncs directly to
// its backing <input> using canonical compressed ranges ("none", "all", "1-3,12").
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import { el, floorsText } from "./admin-kit.js";

const CAMPUS_BY_ID = new Map(CAMPUSES.map((c) => [c.id, c]));
const FLOOR_BY_ID = new Map(FLOORS.map((f) => [f.id, f]));
const FLOOR_BY_ADDR = new Map(
  FLOORS.filter((f) => f.address).map((f) => [f.address.toLowerCase(), f.id]),
);

const GROUPS = (() => {
  const byCampus = new Map();
  for (const f of FLOORS) {
    const key = f.campus ?? 0;
    if (!byCampus.has(key)) byCampus.set(key, []);
    byCampus.get(key).push(f);
  }
  return [...byCampus.entries()]
    .sort(([a], [b]) => a - b)
    .map(([id, floors]) => {
      const c = CAMPUS_BY_ID.get(id);
      return {
        id,
        label: c ? `C${c.id} · ${c.name}` : `Campus ${id}`,
        floors: floors.sort((a, b) => a.id - b.id),
      };
    });
})();

function parseSelection(raw) {
  const txt = String(raw ?? "").trim();
  if (!txt || txt.toLowerCase() === "none")
    return { all: false, ids: new Set() };
  if (txt.toLowerCase() === "all") return { all: true, ids: new Set() };
  const ids = new Set();
  for (const part of txt.split(/[\s,]+/)) {
    if (!part) continue;
    const range = /^(\d+)-(\d+)$/.exec(part);
    if (range) {
      const a = Math.min(Number(range[1]), Number(range[2]));
      const b = Math.max(Number(range[1]), Number(range[2]));
      for (let i = a; i <= b; i++) if (FLOOR_BY_ID.has(i)) ids.add(i);
    } else if (/^\d+$/.test(part)) {
      const n = Number(part);
      if (FLOOR_BY_ID.has(n)) ids.add(n);
    } else {
      const mapped = FLOOR_BY_ADDR.get(part.toLowerCase());
      if (mapped) ids.add(mapped);
    }
  }
  return { all: false, ids };
}

export function createFloorPicker({
  input,
  allowAll = false,
  emptyText = "None selected",
  startOpen = false,
}) {
  const wrap = el("div", null, "fp");
  input.type = "hidden";
  // Never nest buttons/search/select inside a <label>, which breaks touch hit-testing.
  const hostLabel = input.closest("label");
  if (hostLabel && hostLabel.parentNode) {
    hostLabel.parentNode.insertBefore(wrap, hostLabel.nextSibling);
    hostLabel.classList.add("fp-heading-only");
  } else {
    input.parentNode.insertBefore(wrap, input.nextSibling);
  }

  let state = parseSelection(input.value);
  let open = startOpen;
  let query = "";
  let campusFilter = "all";

  const bar = el("div", null, "fp-bar");
  const summary = el("span", "", "fp-summary");
  const actions = el("div", null, "fp-actions");
  const toggleBtn = el("button", "Pick floors", "quiet fp-toggle");
  toggleBtn.type = "button";
  const allBtn = allowAll ? el("button", "All", "quiet") : null;
  if (allBtn) allBtn.type = "button";
  const clearBtn = el("button", "Clear", "quiet");
  clearBtn.type = "button";
  actions.append(toggleBtn, ...(allBtn ? [allBtn] : []), clearBtn);
  bar.append(summary, actions);

  const chips = el("div", null, "fp-chips");
  const drawer = el("div", null, "fp-drawer");
  drawer.hidden = !open;

  const filterRow = el("div", null, "fp-filters");
  const searchIn = el("input");
  searchIn.type = "search";
  searchIn.placeholder = "Search code, floor or campus…";
  searchIn.setAttribute("aria-label", "Search floors");
  const campusSel = el("select");
  campusSel.setAttribute("aria-label", "Filter by campus");
  campusSel.add(new Option("All campuses", "all"));
  for (const g of GROUPS) campusSel.add(new Option(g.label, String(g.id)));
  filterRow.append(searchIn, campusSel);

  const listBox = el("div", null, "fp-list");
  drawer.append(filterRow, listBox);
  wrap.append(bar, chips, drawer);

  function commit() {
    const next = state.all
      ? "all"
      : state.ids.size
        ? floorsText([...state.ids])
        : allowAll
          ? "none"
          : "";
    if (input.value !== next) {
      input.value = next;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    render();
  }

  function renderChips() {
    chips.replaceChildren();
    if (state.all) {
      chips.append(el("span", `All ${FLOORS.length} floors`, "fp-chip is-all"));
      return;
    }
    const sorted = [...state.ids].sort((a, b) => a - b);
    for (const id of sorted.slice(0, 10)) {
      const f = FLOOR_BY_ID.get(id);
      if (!f) continue;
      const chip = el("button", null, "fp-chip");
      chip.type = "button";
      chip.title = `Remove ${f.code} · ${f.name}`;
      chip.append(el("strong", f.code), document.createTextNode(" ×"));
      chip.onclick = () => {
        state.ids.delete(id);
        commit();
      };
      chips.append(chip);
    }
    if (sorted.length > 10)
      chips.append(
        el("span", `+${sorted.length - 10} more`, "fp-chip is-more"),
      );
  }

  function renderList() {
    listBox.replaceChildren();
    const q = query.trim().toLowerCase();
    for (const g of GROUPS) {
      if (campusFilter !== "all" && String(g.id) !== campusFilter) continue;
      const matches = g.floors.filter(
        (f) =>
          !q ||
          `${f.code} ${f.name} ${g.label} ${f.id}`.toLowerCase().includes(q),
      );
      if (!matches.length) continue;
      const picked = g.floors.filter(
        (f) => state.all || state.ids.has(f.id),
      ).length;
      const det = el("details", null, "fp-group");
      det.open = Boolean(q || campusFilter !== "all" || picked > 0);
      const sum = el("summary");
      const btn = el(
        "button",
        picked === g.floors.length ? "Clear" : "Select all",
        "fp-group-btn",
      );
      btn.type = "button";
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state.all) {
          state = { all: false, ids: new Set(FLOORS.map((f) => f.id)) };
        }
        if (picked === g.floors.length)
          for (const f of g.floors) state.ids.delete(f.id);
        else for (const f of g.floors) state.ids.add(f.id);
        commit();
      };
      sum.append(
        el("span", g.label, "fp-group-title"),
        el("small", `${picked}/${g.floors.length}`, "fp-group-count"),
        btn,
      );
      const rows = el("div", null, "fp-rows");
      for (const f of matches) {
        const lbl = el("label", null, "fp-row");
        const box = el("input");
        box.type = "checkbox";
        box.checked = state.all || state.ids.has(f.id);
        box.onchange = () => {
          if (state.all)
            state = { all: false, ids: new Set(FLOORS.map((x) => x.id)) };
          if (box.checked) state.ids.add(f.id);
          else state.ids.delete(f.id);
          commit();
        };
        lbl.append(
          box,
          el("code", f.code, "fp-code"),
          el("span", f.name, "fp-name"),
        );
        rows.append(lbl);
      }
      det.append(sum, rows);
      listBox.append(det);
    }
    if (!listBox.children.length)
      listBox.append(el("p", "No matching floors.", "hint"));
  }

  function render() {
    summary.textContent = state.all
      ? `All ${FLOORS.length} floors`
      : state.ids.size
        ? `${state.ids.size} ${state.ids.size === 1 ? "floor" : "floors"} selected`
        : emptyText;
    toggleBtn.textContent = open ? "Done" : "Pick floors";
    toggleBtn.setAttribute("aria-expanded", String(open));
    clearBtn.disabled = !state.all && state.ids.size === 0;
    drawer.hidden = !open;
    renderChips();
    if (open) renderList();
  }

  toggleBtn.onclick = () => {
    open = !open;
    render();
    if (open) searchIn.focus();
  };
  if (allBtn)
    allBtn.onclick = () => {
      state = { all: true, ids: new Set() };
      commit();
    };
  clearBtn.onclick = () => {
    state = { all: false, ids: new Set() };
    commit();
  };
  searchIn.oninput = () => {
    query = searchIn.value;
    renderList();
  };
  campusSel.onchange = () => {
    campusFilter = campusSel.value;
    renderList();
  };

  render();
  return {
    element: wrap,
    sync(rawValue) {
      state = parseSelection(rawValue);
      render();
    },
  };
}
