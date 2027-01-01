// Shared chrome helpers for /library: breadcrumbs, sidebar tree, wiki tabs,
// infobox and live search bar.
import { el } from "./library-home.js";

export function renderCrumbs(nav, crumbs) {
  nav.replaceChildren();
  if (crumbs.length > 2) {
    const toggle = el("button", "lib-crumb-toggle", "…");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Earlier levels");
    toggle.setAttribute("aria-expanded", "false");
    toggle.title = "Earlier levels";
    toggle.onclick = () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      toggle.textContent = expanded ? "…" : "−";
    };
    nav.append(toggle);
  }
  crumbs.forEach((c, i) => {
    const current = i === crumbs.length - 1;
    const node = el(current ? "span" : "a");
    node.append(el("span", "", c.label));
    node.title = c.label;
    if (current) node.setAttribute("aria-current", "page");
    else node.href = c.href;
    if (i < crumbs.length - 2) node.className = "lib-crumb-earlier";
    nav.append(node);
  });
}

export { renderTree } from "./library-tree.js";

export function makeWikiTabs(tabDefs, activeKey, onSelect) {
  const bar = el("div", "lib-tabs");
  bar.setAttribute("role", "tablist");
  const buttons = [];
  for (const [key, label] of tabDefs) {
    const btn = el("button", "", label);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.id = `lib-tab-${key}`;
    btn.tabIndex = key === activeKey ? 0 : -1;
    btn.setAttribute("aria-selected", String(key === activeKey));
    btn.onclick = () => onSelect(key);
    btn.onkeydown = (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
        return;
      event.preventDefault();
      const index = buttons.indexOf(btn);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? buttons.length - 1
            : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) %
              buttons.length;
      const nextKey = tabDefs[next][0];
      onSelect(nextKey);
      requestAnimationFrame(() =>
        document.getElementById(`lib-tab-${nextKey}`)?.focus(),
      );
    };
    buttons.push(btn);
    bar.append(btn);
  }
  return bar;
}

const INFOBOX_KEY = "wt_lib_infobox_hidden";

function readInfoboxHidden() {
  try {
    return localStorage.getItem(INFOBOX_KEY) === "1";
  } catch {
    return false;
  }
}

export function applyInfoboxState(hasInfobox) {
  const shell = document.querySelector(".lib-shell");
  const toggle = document.querySelector("#lib-info-toggle");
  const hiddenPref = readInfoboxHidden();
  shell?.classList.toggle("is-infobox-hidden", hasInfobox && hiddenPref);
  if (toggle) {
    const label = hiddenPref ? "Show info" : "Hide info";
    toggle.hidden = !hasInfobox;
    toggle.setAttribute("aria-expanded", String(!hiddenPref));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
}

export function renderInfobox(box, rows, relations = []) {
  box.hidden = false;
  const setHidden = (next) => {
    try {
      localStorage.setItem(INFOBOX_KEY, next ? "1" : "0");
    } catch {
      // ignore private-mode storage errors
    }
    applyInfoboxState(true);
  };
  const toggle = document.querySelector("#lib-info-toggle");
  if (toggle) toggle.onclick = () => setHidden(!readInfoboxHidden());

  const head = el("div", "lib-info-head");
  head.append(el("h3", "", "Infobox"));
  box.replaceChildren(head);
  applyInfoboxState(true);
  const dl = el("dl");
  for (const [k, v] of rows)
    if (v != null && v !== "")
      dl.append(el("dt", "", k), el("dd", "", String(v)));
  box.append(dl);
  if (relations.length) {
    box.append(el("h3", "", "Related"));
    const ul = el("ul", "lib-rel-list");
    for (const r of relations.slice(0, 14)) {
      const li = el("li");
      const a = el("a", "", r.label);
      a.href = r.href;
      a.title = r.label;
      li.append(a);
      ul.append(li);
    }
    box.append(ul);
  }
}

const TYPE_BADGES = {
  object: "OBJ",
  floor: "FLR",
  building: "BLD",
  campus: "CMP",
  cluster: "CLS",
  process: "PRC",
  lesson: "LES",
  curriculum: "MOD",
  formula: "FRM",
};

export function bindLibrarySearch({ searchIn, resultsBox, getCat }) {
  let searchTimer = 0;
  let searchSerial = 0;
  searchIn.oninput = () => {
    clearTimeout(searchTimer);
    const serial = ++searchSerial;
    const q = searchIn.value.trim();
    if (!q) return (resultsBox.hidden = true);
    resultsBox.hidden = true;
    searchTimer = setTimeout(async () => {
      try {
        const data = await fetch(
          `/api/library/search?q=${encodeURIComponent(q)}&category=${encodeURIComponent(getCat())}&limit=18`,
          { cache: "no-store" },
        ).then((r) => r.json());
        if (serial !== searchSerial || searchIn.value.trim() !== q) return;
        resultsBox.replaceChildren();
        if (!data.results?.length)
          resultsBox.append(
            Object.assign(el("div", "lib-muted", "No matches."), {
              style: "padding:8px 10px",
            }),
          );
        else
          for (const r of data.results) {
            const a = el("a", "lib-search-item");
            a.href = `/library/${r.type}/${encodeURIComponent(r.id)}`;
            const top = el("div", "lib-search-top");
            top.append(
              el(
                "span",
                `lib-code-tag is-${r.type}`,
                TYPE_BADGES[r.type] || r.type.slice(0, 3).toUpperCase(),
              ),
              el(
                "span",
                "lib-search-title",
                `${r.code ? r.code + " · " : ""}${r.title}`,
              ),
            );
            const meta = el("small", "lib-search-meta", r.meta || "");
            a.title = `${r.code ? r.code + " · " : ""}${r.title}${r.meta ? ` (${r.meta})` : ""}`;
            a.append(top, meta);
            a.addEventListener("click", () => (resultsBox.hidden = true));
            resultsBox.append(a);
          }
        resultsBox.hidden = false;
      } catch {
        if (serial === searchSerial) resultsBox.hidden = true;
      }
    }, 180);
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lib-search-wrap")) resultsBox.hidden = true;
  });
}
