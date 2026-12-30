// Compact Library hierarchy tree and sidebar resize behavior.
import { el } from "./library-home.js";
import { loadFloorObjects } from "./library-tree-objects.js";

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

export function renderTree({
  indexData,
  currentRoute,
  treeEl,
  sideCountEl,
  category = "all",
}) {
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
    const recordsOnly = category === "process" || category === "lesson";
    treeEl.replaceChildren();
    let shown = 0;
    let activeDet = null;
    const rootList = indexData.sectorClusters?.[0];
    const hasActiveRoute = Boolean(
      currentRoute &&
        [
          "cluster",
          "campus",
          "building",
          "floor",
          "object",
          "lesson",
          "process",
        ].includes(currentRoute.type),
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
    const overviewLink = el("a", "t-leaf t-overview-link");
    overviewLink.href = "/library";
    overviewLink.title = "Library overview";
    overviewLink.append(
      el("span", "t-code", "HOME"),
      el("span", "t-label", "Library overview"),
    );
    if (currentRoute?.type === "home")
      overviewLink.setAttribute("aria-current", "page");
    clusterKids.append(overviewLink);
    const clLink = el("a", "t-leaf");
    clLink.href = `/library/cluster/${rootList?.slug || "textile-garment"}`;
    clLink.title = `${clCode} · ${clTitle} — Cluster overview`;
    clLink.append(el("span", "t-label", "Cluster overview"));
    if (currentRoute?.type === "cluster")
      clLink.setAttribute("aria-current", "page");
    clusterKids.append(clLink);
    const recordBranch = (matches, label, code, hash, activeType) => {
      if (!matches.length) return;
      const det = el("details", "t-node t-records");
      det.open = Boolean(q || currentRoute?.type === activeType);
      if (!q && currentRoute?.type === activeType) det.style.order = "-1";
      const sum = el("summary");
      sum.title = `${matches.length} ${label.toLowerCase()}`;
      sum.append(
        el("span", "t-code", code),
        el("span", "t-label", `${label} (${matches.length})`),
      );
      const kids = el("div", "t-kids");
      const overview = el("a", "t-leaf t-process-link t-overview-link");
      overview.href = `/library#${hash}`;
      overview.title = `Open ${label.toLowerCase()} catalogue`;
      overview.append(
        el("span", "t-code", code),
        el("span", "t-label", "Overview"),
      );
      kids.append(overview);
      for (const record of matches) {
        const link = el("a", "t-leaf t-process-link");
        const id = record.id;
        link.href = `/library/${activeType}/${encodeURIComponent(id)}`;
        link.title = `${record.id} · ${record.title}`;
        link.append(
          el("span", "t-code", record.code ?? record.shortId ?? record.id),
          el("span", "t-label", record.title),
        );
        if (currentRoute?.type === activeType && currentRoute.id === record.id)
          link.setAttribute("aria-current", "page");
        kids.append(link);
      }
      det.append(sum, kids);
      clusterKids.append(det);
    };
    const processMatches = (indexData.processes ?? []).filter(
      (p) =>
        (category === "all" || category === "process") &&
        (!q ||
          `${p.id} ${p.title} ${p.type} ${p.fromCode} ${p.toCode} ${p.campusCode ?? ""} ${p.campusTitle ?? ""}`
            .toLowerCase()
            .includes(q)),
    );
    const lessonMatches = (indexData.academy ?? []).filter(
      (lesson) =>
        (category === "all" || category === "lesson") &&
        (!q ||
          `${lesson.id} ${lesson.title} ${lesson.category}`
            .toLowerCase()
            .includes(q)),
    );
    recordBranch(processMatches, "Process flows", "P", "processes", "process");
    recordBranch(lessonMatches, "Lessons", "L", "academy", "lesson");

    clusterDet.append(clusterKids);
    if (recordsOnly) {
      treeEl.append(clusterDet);
      return;
    }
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
    if (!shown)
      clusterKids.append(
        el("p", "lib-muted lib-tree-empty", "No matching campus entries."),
      );
    treeEl.append(clusterDet);
    const side = treeEl.closest(".lib-sidebar");
    if (activeDet && side) side.scrollTop = 0;
  }

  if (searchEl) searchEl.oninput = () => draw(searchEl.value);
  draw(searchEl?.value || "");
}
