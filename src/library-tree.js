// Compact, zero-gap Library hierarchy tree supporting every type:
// Cluster → Campus → Building → Floor → Object
// Teaching → Curriculum (M00–M08) → Lesson (L1–L45) → Formula (F1–F9)
// Processes → Flow Type → Process (P1–P960)
import { el } from "./library-home.js";
import { TOOLKIT_COUNT } from "./library-toolkit.js";
import { loadFloorObjects } from "./library-tree-objects.js";
import { floorHas3dScene } from "./status-installations.js";
import { viewBadge } from "./status-object-card.js";
import {
  buildProcessTreeBranch,
  buildTeachingTreeBranch,
} from "./library-tree-curriculum.js";

const SIDE_W_KEY = "wt_lib_side_w";
const SIDE_MIN = 180;
const SIDE_MAX = 480;
const SIDE_DEFAULT = 236;

export function makeTreeBranch({
  code,
  codeKind = "",
  label,
  href = "",
  countText = "",
  hasView = false,
  title = "",
  open = false,
  active = false,
  className = "",
  onToggle = null,
}) {
  const wrap = el("div", `t-branch${className ? ` ${className}` : ""}`);
  if (open) wrap.dataset.open = "1";
  const row = el("div", "t-row");
  const twist = el("button", "t-twist", open ? "−" : "+");
  twist.type = "button";
  twist.setAttribute("aria-expanded", String(open));
  twist.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${label}`);

  const main = href ? el("a", "t-row-link") : el("button", "t-row-link");
  if (href) main.href = href;
  else main.type = "button";
  main.title = title || (code ? `${code} · ${label}` : label);
  if (active) main.setAttribute("aria-current", "page");
  if (code)
    main.append(el("span", `t-code${codeKind ? ` is-${codeKind}` : ""}`, code));
  main.append(el("span", "t-label", label));
  if (hasView) main.append(viewBadge("t-view-icon"));
  if (countText) main.append(el("span", "t-count", countText));

  const kids = el("div", "t-kids");
  kids.hidden = !open;

  const setOpen = (next) => {
    const isOpen = Boolean(next);
    wrap.dataset.open = isOpen ? "1" : "0";
    kids.hidden = !isOpen;
    twist.textContent = isOpen ? "−" : "+";
    twist.setAttribute("aria-expanded", String(isOpen));
    twist.setAttribute(
      "aria-label",
      `${isOpen ? "Collapse" : "Expand"} ${label}`,
    );
    if (onToggle) onToggle(isOpen, wrap, kids);
  };
  twist.onclick = (e) => {
    e.stopPropagation();
    setOpen(kids.hidden);
  };
  // Plus/minus only toggles; clicking the item link expands AND opens it.
  if (!href) main.onclick = () => setOpen(kids.hidden);
  else main.onclick = () => setOpen(true);
  row.append(twist, main);
  wrap.append(row, kids);
  wrap.setOpen = setOpen;
  wrap.kids = kids;
  return wrap;
}

export function makeTreeLeaf({
  code,
  codeKind = "",
  label,
  href,
  title = "",
  active = false,
  className = "",
}) {
  const a = el("a", `t-leaf${className ? ` ${className}` : ""}`);
  a.href = href;
  a.title = title || (code ? `${code} · ${label}` : label);
  if (code)
    a.append(el("span", `t-code${codeKind ? ` is-${codeKind}` : ""}`, code));
  a.append(el("span", "t-label", label));
  if (active) a.setAttribute("aria-current", "page");
  return a;
}

function collapseOtherBranches(wrap, container, selector) {
  for (const other of container.querySelectorAll(selector)) {
    if (other !== wrap && other.setOpen && other.dataset.open === "1")
      other.setOpen(false);
  }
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
  if (route.type === "campus") return route.id === campus.slug;
  if (route.type === "building")
    return (
      route.id.startsWith(`${campus.slug}--`) ||
      campus.buildings.some((b) => b.key === route.id || b.code === route.id)
    );
  if (route.type === "floor" || route.type === "object")
    return new RegExp(`^${campus.code}(?:F|-|$)`, "i").test(route.id);
  return false;
}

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
  const t = indexData.totals ?? {};
  sideCountEl.textContent = `${t.campuses ?? t.clusters}C · ${t.floors}F · ${t.curriculum ?? 9}M`;

  function draw(raw = "") {
    const q = raw.trim().toLowerCase();
    treeEl.replaceChildren();
    const showTeachingOnly =
      category === "lesson" ||
      category === "teaching" ||
      category === "curriculum" ||
      category === "formula";
    const showProcOnly = category === "process";
    const rootList = indexData.sectorClusters?.[0];
    const clCode = rootList?.code || "CL-01";
    const clTitle = rootList?.title || "Textile & Garment";
    const rootActive = currentRoute?.type === "cluster";

    const clusterBranch = makeTreeBranch({
      code: clCode,
      codeKind: "cluster",
      label: clTitle,
      href: `/library/cluster/${rootList?.slug || "textile-garment"}`,
      countText: `${t.campuses ?? indexData.clusters.length}`,
      open: true,
      active: rootActive,
      className: "t-root",
    });

    const hash = location.hash;
    const teachingActive =
      ["curriculum", "lesson", "formula"].includes(currentRoute?.type) ||
      (currentRoute?.type === "home" && hash === "#curriculum");
    const procActive =
      currentRoute?.type === "process" ||
      (currentRoute?.type === "home" && hash === "#processes");
    const toolsActive = currentRoute?.type === "list:tools";
    const productsActive =
      currentRoute?.type === "products" || currentRoute?.type === "product";
    const docsActive =
      currentRoute?.type === "docs" || currentRoute?.type === "doc";
    const campusRouteActive =
      ["campus", "building", "floor", "object"].includes(currentRoute?.type) ||
      (currentRoute?.type === "home" && hash === "#campus-scope-note");

    if (!showProcOnly) {
      const teachingBranch = buildTeachingTreeBranch({
        indexData,
        currentRoute,
        query: q,
        openDefault: Boolean(q || teachingActive || showTeachingOnly),
        makeTreeBranch,
        makeTreeLeaf,
        collapseOtherBranches,
      });
      if (teachingBranch) {
        if (!q && teachingActive) teachingBranch.style.order = "-1";
        clusterBranch.kids.append(teachingBranch);
      }
    }

    if (!showTeachingOnly) {
      const procBranch = buildProcessTreeBranch({
        indexData,
        currentRoute,
        query: q,
        openDefault: Boolean(q || procActive || showProcOnly),
        makeTreeBranch,
        makeTreeLeaf,
        collapseOtherBranches,
      });
      if (procBranch) {
        if (!q && procActive) procBranch.style.order = "-1";
        clusterBranch.kids.append(procBranch);
      }
    }

    if (!showProcOnly) {
      const toolsBranch = makeTreeBranch({
        code: "TOOLS",
        codeKind: "formula",
        label: "Toolkit",
        href: "/library/tools",
        countText: String(TOOLKIT_COUNT),
        title: "Works Tour calculators, waste cascade and AI assistants",
        open: Boolean(q || toolsActive),
        active: toolsActive,
        className: "t-group t-tools",
      });
      if (!q && toolsActive) toolsBranch.style.order = "-1";
      clusterBranch.kids.append(toolsBranch);
    }

    if (!showProcOnly && !showTeachingOnly) {
      const prodCount = t.products ? String(t.products) : "";
      const prodActiveParams = new URLSearchParams(location.search);
      const prodBranch = makeTreeBranch({
        code: "PROD",
        codeKind: "process",
        label: "Products",
        href: "/products",
        countText: prodCount,
        title: "Named equipment models and commercial references",
        open: Boolean(q || productsActive),
        active:
          currentRoute?.type === "products" &&
          !prodActiveParams.get("cat") &&
          !prodActiveParams.get("match"),
        className: "t-group t-products",
      });
      for (const [code, label, href, matchFn] of [
        [
          "MAC",
          "Machines",
          "/products?cat=machine",
          () => prodActiveParams.get("cat") === "machine",
        ],
        [
          "EQU",
          "Equipment",
          "/products?cat=equipment",
          () => prodActiveParams.get("cat") === "equipment",
        ],
        [
          "REC",
          "Records",
          "/products?cat=record",
          () => prodActiveParams.get("cat") === "record",
        ],
        [
          "BEST",
          "Closest match",
          "/products?match=closest",
          () => prodActiveParams.get("match") === "closest",
        ],
      ]) {
        if (q && !`${code} ${label} products models`.toLowerCase().includes(q))
          continue;
        prodBranch.kids.append(
          makeTreeLeaf({
            code,
            codeKind: "process",
            label,
            href,
            active: currentRoute?.type === "products" && matchFn(),
          }),
        );
      }
      if (!q && productsActive) prodBranch.style.order = "-1";
      if (!q || prodBranch.kids.childElementCount || "products".includes(q))
        clusterBranch.kids.append(prodBranch);

      const docsCount = t.docs ? String(t.docs) : "";
      const docFolder = (
        prodActiveParams.get("folder") ||
        (currentRoute?.type === "docs" ? currentRoute.id : "")
      )
        .replace(/^\/+|\/+$/g, "")
        .toLowerCase();
      const docsBranch = makeTreeBranch({
        code: "DOCS",
        codeKind: "curriculum",
        label: "Docs",
        href: "/docs",
        countText: docsCount,
        title: "Documentation, review guides and evidence repository",
        open: Boolean(q || docsActive),
        active: currentRoute?.type === "docs" && !docFolder,
        className: "t-group t-docs",
      });
      for (const [code, label, folderKey] of [
        ["EVD", "Evidence", "evidence"],
        ["RW", "Real-world", "evidence/real-world"],
        ["RES", "Campus research", "evidence/campus-research"],
        ["REG", "Campus register", "campus-register"],
        ["GEN", "General", "general"],
      ]) {
        if (q && !`${code} ${label} docs evidence`.toLowerCase().includes(q))
          continue;
        docsBranch.kids.append(
          makeTreeLeaf({
            code,
            codeKind: "curriculum",
            label,
            href: `/docs?folder=${encodeURIComponent(folderKey)}`,
            active: currentRoute?.type === "docs" && docFolder === folderKey,
          }),
        );
      }
      if (!q && docsActive) docsBranch.style.order = "-1";
      if (!q || docsBranch.kids.childElementCount || "docs".includes(q))
        clusterBranch.kids.append(docsBranch);
    }

    if (!showTeachingOnly && !showProcOnly) {
      let shown = 0;
      const campGroup = makeTreeBranch({
        code: "CAMP",
        codeKind: "campus",
        label: "Campuses",
        href: "/library#campus-scope-note",
        countText: String(indexData.clusters.length),
        open: Boolean(q || campusRouteActive),
        className: "t-group",
      });
      if (!q && campusRouteActive) campGroup.style.order = "-1";

      for (const campus of indexData.clusters) {
        const campusHay =
          `${campus.code} ${campus.title} ${campus.slug}`.toLowerCase();
        const matchingBuildings = q
          ? campus.buildings.filter(
              (b) =>
                `${b.code} ${b.name} ${campusHay}`.toLowerCase().includes(q) ||
                (b.floors ?? []).some((f) =>
                  `${f.code} ${f.title}`.toLowerCase().includes(q),
                ),
            )
          : campus.buildings;
        if (q && !campusHay.includes(q) && !matchingBuildings.length) continue;
        shown++;
        const isCampusActive = campusMatchesRoute(campus, currentRoute);
        const cBranch = makeTreeBranch({
          code: campus.code,
          codeKind: "campus",
          label: campus.title,
          href: `/library/campus/${campus.slug}`,
          countText: `${campus.floorCount}F`,
          open: Boolean(q || isCampusActive),
          active:
            currentRoute?.type === "campus" && currentRoute.id === campus.slug,
          className: "t-campus",
          onToggle: (isOpen, wrap) => {
            if (!q && isOpen)
              collapseOtherBranches(wrap, campGroup.kids, ":scope > .t-campus");
          },
        });
        if (!q && isCampusActive) cBranch.style.order = "-1";
        const bList =
          q && !campusHay.includes(q) ? matchingBuildings : campus.buildings;
        for (const b of bList) {
          const bKey = b.key || `${campus.slug}--${b.code}`;
          const floors = b.floors ?? [];
          const bActive = buildingMatchesRoute(b, campus, currentRoute);
          const bBranch = makeTreeBranch({
            code: b.code,
            codeKind: "building",
            label: b.name,
            href: `/library/building/${encodeURIComponent(bKey)}`,
            countText: `${floors.length}F`,
            open: q
              ? floors.some((f) =>
                  `${f.code} ${f.title}`.toLowerCase().includes(q),
                )
              : bActive,
            active:
              currentRoute?.type === "building" &&
              (currentRoute.id === bKey || currentRoute.id === b.code),
            className: "t-building",
            onToggle: (isOpen, wrap) => {
              if (!q && isOpen)
                collapseOtherBranches(
                  wrap,
                  cBranch.kids,
                  ":scope > .t-building",
                );
            },
          });
          if (!q && bActive) bBranch.style.order = "-1";
          for (const f of floors) {
            const isFloorActive =
              (currentRoute?.type === "floor" && currentRoute.id === f.code) ||
              (currentRoute?.type === "object" &&
                currentRoute.id.startsWith(`${f.code}-`));
            const fBranch = makeTreeBranch({
              code: f.code,
              codeKind: "floor",
              label: f.title,
              href: `/library/floor/${f.code}`,
              hasView: floorHas3dScene(f.code),
              open: !q && isFloorActive,
              active:
                currentRoute?.type === "floor" && currentRoute.id === f.code,
              className: "t-floor",
              onToggle: (isOpen, wrap, kids) => {
                if (!isOpen) return;
                if (!q)
                  collapseOtherBranches(
                    wrap,
                    bBranch.kids,
                    ":scope > .t-floor",
                  );
                loadFloorObjects(f.code, kids, currentRoute, category);
              },
            });
            if (!q && isFloorActive) {
              fBranch.style.order = "-1";
              loadFloorObjects(f.code, fBranch.kids, currentRoute, category);
            }
            bBranch.kids.append(fBranch);
          }
          cBranch.kids.append(bBranch);
        }
        campGroup.kids.append(cBranch);
      }
      if (!shown)
        campGroup.kids.append(
          el("p", "lib-muted lib-tree-empty", "No matching campuses."),
        );
      clusterBranch.kids.append(campGroup);
    }
    treeEl.append(clusterBranch);
  }

  if (searchEl) searchEl.oninput = () => draw(searchEl.value);
  draw(searchEl?.value || "");
}
