// Shared chrome helpers for /library: breadcrumbs, sidebar tree, wiki tabs,
// infobox and live search bar.
import { el } from "./library-home.js";

export function renderCrumbs(nav, crumbs) {
  nav.replaceChildren();
  crumbs.forEach((c, i) => {
    if (i > 0) nav.append(el("span", "", "›"));
    if (i === crumbs.length - 1) {
      const cur = el("span", "", c.label);
      cur.setAttribute("aria-current", "page");
      nav.append(cur);
    } else {
      const a = el("a", "", c.label);
      a.href = c.href;
      nav.append(a);
    }
  });
}

export function renderTree({ indexData, currentRoute, treeEl, sideCountEl }) {
  if (!indexData) return;
  treeEl.replaceChildren();
  sideCountEl.textContent = `${indexData.totals.campuses ?? indexData.totals.clusters}C · ${indexData.totals.floors}F`;
  for (const campus of indexData.clusters) {
    const det = el("details");
    if (
      (["campus", "cluster"].includes(currentRoute?.type) &&
        currentRoute.id === campus.slug) ||
      currentRoute?.id?.startsWith?.(campus.code)
    )
      det.open = true;
    const sum = el("summary");
    sum.append(el("span", "t-code", campus.code), el("span", "", campus.title));
    det.append(sum);
    const cLink = el("a");
    cLink.href = `/library/campus/${campus.slug}`;
    cLink.append(el("span", "", "Overview & buildings"));
    if (
      ["campus", "cluster"].includes(currentRoute?.type) &&
      currentRoute.id === campus.slug
    )
      cLink.setAttribute("aria-current", "page");
    det.append(cLink);
    for (const b of campus.buildings) {
      const bKey = b.key || `${campus.slug}--${b.code}`;
      const bLink = el("a");
      bLink.href = `/library/building/${encodeURIComponent(bKey)}`;
      bLink.append(el("span", "t-code", b.code), el("span", "", b.name));
      if (
        currentRoute?.type === "building" &&
        (currentRoute.id === bKey || currentRoute.id === b.code)
      )
        bLink.setAttribute("aria-current", "page");
      det.append(bLink);
    }
    treeEl.append(det);
  }
}

export function makeWikiTabs(tabDefs, activeKey, onSelect) {
  const bar = el("div", "lib-tabs");
  bar.setAttribute("role", "tablist");
  for (const [key, label] of tabDefs) {
    const btn = el("button", "", label);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(key === activeKey));
    btn.onclick = () => onSelect(key);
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
    toggle.hidden = !hasInfobox;
    toggle.setAttribute("aria-expanded", String(!hiddenPref));
    toggle.textContent = hiddenPref ? "Show Infobox" : "Hide Infobox";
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
  const hideBtn = el("button", "lib-info-hide", "Hide");
  hideBtn.type = "button";
  hideBtn.setAttribute("aria-label", "Hide Infobox");
  hideBtn.onclick = () => setHidden(true);
  head.append(el("h3", "", "Infobox"), hideBtn);
  box.replaceChildren(head);
  applyInfoboxState(true);
  const dl = el("dl");
  for (const [k, v] of rows)
    if (v != null && v !== "")
      dl.append(el("dt", "", k), el("dd", "", String(v)));
  box.append(dl);
  if (relations.length) {
    box.append(el("h3", "", "Related Pages"));
    const ul = el("ul", "lib-rel-list");
    for (const r of relations.slice(0, 16)) {
      const li = el("li");
      const a = el("a", "", r.label);
      a.href = r.href;
      li.append(a);
      ul.append(li);
    }
    box.append(ul);
  }
}

export function bindLibrarySearch({ searchIn, resultsBox, getCat }) {
  let searchTimer = 0;
  searchIn.oninput = () => {
    clearTimeout(searchTimer);
    const q = searchIn.value.trim();
    if (!q) return (resultsBox.hidden = true);
    searchTimer = setTimeout(async () => {
      try {
        const data = await fetch(
          `/api/library/search?q=${encodeURIComponent(q)}&category=${encodeURIComponent(getCat())}&limit=18`,
          { cache: "no-store" },
        ).then((r) => r.json());
        resultsBox.replaceChildren();
        if (!data.results?.length)
          resultsBox.append(
            Object.assign(el("div", "lib-muted", "No matches."), {
              style: "padding:8px 10px",
            }),
          );
        else
          for (const r of data.results) {
            const a = el("a");
            a.href = `/library/${r.type}/${encodeURIComponent(r.id)}`;
            a.append(
              el("span", "", `${r.code ? r.code + " · " : ""}${r.title}`),
              el("small", "", `${r.type.toUpperCase()} · ${r.meta}`),
            );
            a.addEventListener("click", () => (resultsBox.hidden = true));
            resultsBox.append(a);
          }
        resultsBox.hidden = false;
      } catch {
        resultsBox.hidden = true;
      }
    }, 180);
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lib-search-wrap")) resultsBox.hidden = true;
  });
}
