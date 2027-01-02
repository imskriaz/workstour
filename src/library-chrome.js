// Shared chrome helpers for /library: breadcrumbs, sidebar tree, wiki tabs,
// infobox and live search bar.
import { el } from "./library-home.js";

const BACK_ARROW_SVG =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg>';
const PATH_CHEVRON_SVG =
  '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>';

export function renderCrumbs(nav, crumbs) {
  nav.replaceChildren();
  const parentIndex = crumbs.length - 2;
  crumbs.forEach((c, i) => {
    const current = i === crumbs.length - 1;
    const isParent = i === parentIndex;
    const node = el(current ? "span" : "a");
    if (isParent) {
      node.className = "lib-crumb-parent";
      node.setAttribute("aria-label", `Back to ${c.label}`);
      const arrow = el("span", "lib-crumb-arrow");
      arrow.innerHTML = BACK_ARROW_SVG;
      node.append(arrow);
    }
    node.append(el("span", "", c.label));
    node.title = isParent ? `Back to ${c.label}` : c.label;
    if (current) node.setAttribute("aria-current", "page");
    else node.href = c.href;
    if (i < parentIndex) node.className = "lib-crumb-earlier";
    nav.append(node);
    if (isParent && crumbs.length > 2) {
      const toggle = el("button", "lib-crumb-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-label", "Earlier levels");
      toggle.setAttribute("aria-expanded", "false");
      toggle.title = "Earlier levels";
      toggle.innerHTML = PATH_CHEVRON_SVG;
      toggle.onclick = () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
      };
      nav.append(toggle);
    }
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

export function applyInfoboxState() {
  const shell = document.querySelector(".lib-shell");
  const toggle = document.querySelector("#lib-info-toggle");
  shell?.classList.remove("is-infobox-hidden");
  if (toggle) toggle.hidden = true;
}

export function renderInfobox(box, rows, relations = []) {
  const validRows = rows.filter(([, v]) => v != null && v !== "");
  if (!validRows.length && !relations.length) {
    box.hidden = true;
    applyInfoboxState();
    return;
  }
  box.hidden = false;
  const head = el("div", "lib-info-head");
  head.append(el("h3", "", "Infobox"));
  box.replaceChildren(head);
  applyInfoboxState();
  if (validRows.length) {
    const dl = el("dl");
    for (const [k, v] of validRows)
      dl.append(el("dt", "", k), el("dd", "", String(v)));
    box.append(dl);
  }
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
