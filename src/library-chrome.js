// Shared chrome helpers for /library: breadcrumbs, sidebar tree, wiki tabs,
// infobox and live search bar.
import { el } from "./library-home.js";
import { loadFloorObjects } from "./library-tree-objects.js";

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

function buildingMatchesRoute(building, campus, route) {
  if (!route?.id) return false;
  const bKey = building.key || `${campus.slug}--${building.code}`;
  if (route.type === "building")
    return route.id === bKey || route.id === building.code;
  if (route.type === "floor" || route.type === "object")
    return (building.floors ?? []).some(
      (f) => f.code === route.id || route.id.startsWith(`${f.code}-`),
    );
  return false;
}

function campusMatchesRoute(campus, route) {
  if (!route?.id) return false;
  if (["campus", "cluster"].includes(route.type))
    return route.id === campus.slug;
  if (route.type === "building")
    return (
      route.id.startsWith(`${campus.slug}--`) ||
      campus.buildings.some((b) => b.key === route.id || b.code === route.id)
    );
  if (route.type === "floor" || route.type === "object")
    return new RegExp(`^${campus.code}(?:F|-|$)`, "i").test(route.id);
  return false;
}

const SIDE_W_KEY = "wt_lib_side_w";
const SIDE_MIN = 180;
const SIDE_MAX = 480;
const SIDE_DEFAULT = 224;

function bindSidebarResize(treeEl) {
  const sidebar = treeEl.closest(".lib-sidebar");
  const shell = sidebar?.closest(".lib-shell");
  if (!sidebar || !shell || sidebar.dataset.resizeReady) return;
  sidebar.dataset.resizeReady = "1";
  const apply = (px) => {
    const clamped = Math.max(SIDE_MIN, Math.min(SIDE_MAX, Math.round(px)));
    shell.style.setProperty("--lib-side-w", `${clamped}px`);
    return clamped;
  };
  try {
    const saved = Number(localStorage.getItem(SIDE_W_KEY));
    if (saved >= SIDE_MIN && saved <= SIDE_MAX) apply(saved);
  } catch {
    // ignore private-mode storage errors
  }
  const handle = el("div", "lib-side-resizer");
  handle.setAttribute("role", "separator");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-label", "Resize sidebar");
  handle.tabIndex = 0;
  handle.title = "Drag to resize · Double-click to reset";
  shell.append(handle);

  const save = (w) => {
    try {
      localStorage.setItem(SIDE_W_KEY, String(w));
    } catch {
      // ignore
    }
  };
  handle.ondblclick = () => save(apply(SIDE_DEFAULT));
  handle.onkeydown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const cur = sidebar.getBoundingClientRect().width || SIDE_DEFAULT;
    save(apply(cur + (e.key === "ArrowRight" ? 20 : -20)));
  };
  handle.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("is-dragging");
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    const startX = e.clientX;
    const startW = sidebar.getBoundingClientRect().width || SIDE_DEFAULT;
    let latest = startW;
    const move = (ev) => {
      latest = apply(startW + (ev.clientX - startX));
    };
    const stop = () => {
      handle.classList.remove("is-dragging");
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      save(latest);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };
}

export function renderTree({ indexData, currentRoute, treeEl, sideCountEl }) {
  if (!indexData) return;
  bindSidebarResize(treeEl);
  const searchEl = document.querySelector("#lib-tree-search");
  sideCountEl.textContent = `${indexData.totals.campuses ?? indexData.totals.clusters}C · ${indexData.totals.floors}F`;

  function collapseSiblings(det, container, selector) {
    if (!det.open) return;
    for (const other of container.querySelectorAll(selector))
      if (other !== det) other.open = false;
  }

  function draw(raw = "") {
    const q = raw.trim().toLowerCase();
    treeEl.replaceChildren();
    let shown = 0;
    let activeDet = null;
    const rootList = indexData.sectorClusters?.[0];
    const hasActiveRoute = Boolean(
      currentRoute &&
        ["cluster", "campus", "building", "floor", "object"].includes(
          currentRoute.type,
        ),
    );
    const clusterKids = el("div", "t-kids");
    const clusterDet = el("details", "t-node t-cluster");
    const onlyOneCluster = (indexData.sectorClusters?.length ?? 1) === 1;
    clusterDet.open = Boolean(q || hasActiveRoute || onlyOneCluster);
    const clusterSum = el("summary");
    const clCode = rootList?.code || "CL-01";
    const clTitle = rootList?.title || "Textile & Garment";
    clusterSum.title = `${clCode} · ${clTitle}`;
    clusterSum.append(
      el("span", "t-code", clCode),
      el("span", "t-label", clTitle),
    );
    clusterDet.append(clusterSum);
    const clLink = el("a", "t-leaf");
    clLink.href = `/library/cluster/${rootList?.slug || "textile-garment"}`;
    clLink.title = `${clCode} · ${clTitle} — Cluster overview`;
    clLink.append(el("span", "t-label", "Cluster overview"));
    if (currentRoute?.type === "cluster")
      clLink.setAttribute("aria-current", "page");
    clusterKids.append(clLink);

    for (const campus of indexData.clusters) {
      const campusHay =
        `${campus.code} ${campus.title} ${campus.slug}`.toLowerCase();
      const matchingBuildings = q
        ? campus.buildings.filter((b) => {
            const floorHit = (b.floors ?? []).some((f) =>
              `${f.code} ${f.title}`.toLowerCase().includes(q),
            );
            return (
              `${b.code} ${b.name} ${campusHay}`.toLowerCase().includes(q) ||
              floorHit
            );
          })
        : campus.buildings;
      if (q && !campusHay.includes(q) && !matchingBuildings.length) continue;
      shown++;
      const det = el("details", "t-node t-campus");
      const isCampusActive = campusMatchesRoute(campus, currentRoute);
      det.open = q ? true : isCampusActive;
      if (det.open && !q) {
        det.style.order = "-1";
        activeDet = det;
      }
      det.addEventListener("toggle", () => {
        if (!q && det.open)
          collapseSiblings(det, clusterKids, ":scope > details.t-campus");
      });
      const sum = el("summary");
      sum.title = `${campus.code} · ${campus.title}`;
      sum.append(
        el("span", "t-code", campus.code),
        el("span", "t-label", campus.title),
      );
      det.append(sum);

      const kids = el("div", "t-kids");
      const cLink = el("a", "t-leaf");
      cLink.href = `/library/campus/${campus.slug}`;
      cLink.title = `${campus.code} · ${campus.title} — Overview & buildings`;
      cLink.append(el("span", "t-label", "Overview & buildings"));
      if (
        ["campus", "cluster"].includes(currentRoute?.type) &&
        currentRoute.id === campus.slug
      )
        cLink.setAttribute("aria-current", "page");
      kids.append(cLink);

      const bList =
        q && !campusHay.includes(q) ? matchingBuildings : campus.buildings;
      for (const b of bList) {
        const bKey = b.key || `${campus.slug}--${b.code}`;
        const floors = b.floors ?? [];
        const bActive = buildingMatchesRoute(b, campus, currentRoute);
        const bDet = el("details", "t-node t-building");
        bDet.open = q
          ? floors.some((f) => `${f.code} ${f.title}`.toLowerCase().includes(q))
          : bActive;
        if (bDet.open && !q) bDet.style.order = "-1";
        bDet.addEventListener("toggle", () => {
          if (!q && bDet.open)
            collapseSiblings(bDet, kids, ":scope > details.t-building");
        });
        const bSum = el("summary");
        bSum.title = `${b.code} · ${b.name}`;
        bSum.append(
          el("span", "t-code", b.code),
          el("span", "t-label", b.name),
        );
        bDet.append(bSum);

        const fKids = el("div", "t-kids");
        const bLink = el("a", "t-leaf");
        bLink.href = `/library/building/${encodeURIComponent(bKey)}`;
        bLink.title = `${b.code} · ${b.name} — Building overview`;
        bLink.append(el("span", "t-label", "Building overview"));
        if (
          currentRoute?.type === "building" &&
          (currentRoute.id === bKey || currentRoute.id === b.code)
        )
          bLink.setAttribute("aria-current", "page");
        fKids.append(bLink);
        for (const f of floors) {
          const isFloorActive =
            (currentRoute?.type === "floor" && currentRoute.id === f.code) ||
            (currentRoute?.type === "object" &&
              currentRoute.id.startsWith(`${f.code}-`));
          const fDet = el("details", "t-node t-floor");
          fDet.open = !q && isFloorActive;
          if (fDet.open) fDet.style.order = "-1";
          const fSum = el("summary");
          fSum.title = `${f.code} · ${f.title}`;
          fSum.append(
            el("span", "t-code", f.code),
            el("span", "t-label", f.title),
          );
          const oKids = el("div", "t-kids");
          const fLink = el("a", "t-leaf");
          fLink.href = `/library/floor/${f.code}`;
          fLink.title = `${f.code} · ${f.title} — Floor overview`;
          fLink.append(el("span", "t-label", "Floor overview"));
          if (currentRoute?.type === "floor" && currentRoute.id === f.code)
            fLink.setAttribute("aria-current", "page");
          oKids.append(fLink);
          fDet.append(fSum, oKids);
          if (fDet.open) loadFloorObjects(f.code, oKids, currentRoute);
          fDet.addEventListener("toggle", () => {
            if (!fDet.open) return;
            if (!q) collapseSiblings(fDet, fKids, ":scope > details.t-floor");
            loadFloorObjects(f.code, oKids, currentRoute);
          });
          fKids.append(fDet);
        }
        bDet.append(fKids);
        kids.append(bDet);
      }
      det.append(kids);
      clusterKids.append(det);
    }
    clusterDet.append(clusterKids);
    if (!shown)
      treeEl.append(el("p", "lib-muted lib-tree-empty", "No matches."));
    else treeEl.append(clusterDet);
    const side = treeEl.closest(".lib-sidebar");
    if (activeDet && side) side.scrollTop = 0;
  }

  if (searchEl) searchEl.oninput = () => draw(searchEl.value);
  draw(searchEl?.value || "");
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
