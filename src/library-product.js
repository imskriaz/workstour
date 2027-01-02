// Dedicated /product/:id and /products pages following the compact Library
// object-page pattern (hero + tabs + two-column Overview with live 3D viewer).
import { makeWikiTabs } from "./library-chrome.js";
import { el, libraryHero, pendingView } from "./library-home.js";
import { modelIndex, viewerModels } from "./status-installations.js";
import { viewBadge } from "./status-object-card.js";
import { mountObjectViewer } from "./status-viewer.js";

function extLink(url, text) {
  const a = el("a", "lib-btn quiet", text);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

export function extSupplierIconLink(url, source, name) {
  const a = document.createElement("a");
  a.className = "lib-ext-icon-link";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const label = source
    ? `Open ${source} for ${name}`
    : `Open supplier link for ${name}`;
  a.title = source ? `${source} ↗` : "Open supplier link ↗";
  a.setAttribute("aria-label", label);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<path d="M9.5 2.5h4v4M13.5 2.5 7 9M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>';
  a.append(svg);
  return a;
}

function buildProductGate(objItem, access) {
  const gate = el("div", "lib-gate-card is-compact is-side");
  const copy = el("div", "lib-gate-copy");
  if (access?.accessReason === "login-required") {
    copy.append(
      el("h3", "", "3D locked · Log in required"),
      el(
        "p",
        "",
        "Log in for live 3D controls and inspection" +
          (access.isFreeFloor ? " (free on this floor)." : "."),
      ),
    );
    const a = el("a", "lib-btn", "Log in / Sign up");
    a.href = "/#signin";
    a.onclick = (e) => {
      e.preventDefault();
      import("./auth-modal.js").then(({ openAuthModal }) =>
        openAuthModal({ mode: "login", onSignedIn: () => location.reload() }),
      );
    };
    gate.append(copy, a);
  } else {
    copy.append(
      el("h3", "", "3D locked · Floor pass required"),
      el(
        "p",
        "",
        `Activate a pass including ${objItem?.floorCode || "this floor"}.`,
      ),
    );
    const a = el("a", "lib-btn", "Get access pass");
    a.href = "/#passes";
    gate.append(copy, a);
  }
  return gate;
}

export async function renderProductsList({
  drawCrumbs,
  main,
  infobox,
  isCurrent = () => true,
}) {
  document.title = "Products & Models — Works Tour";
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Products", href: "/products" },
  ]);
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading products & models…"));
  const res = await fetch("/api/library/products", { cache: "no-cache" });
  const data = await res.json();
  if (!isCurrent()) return;
  if (!res.ok) throw new Error(data.error || "Could not load products.");
  const products = data.products || [];

  const params = new URLSearchParams(location.search);
  let activeCat = (params.get("cat") || "all").toLowerCase();
  let activeMatch = (params.get("match") || "all").toLowerCase();
  let activeSource = params.get("source") || "all";
  let activeSort = params.get("sort") || "name";
  let only3d = params.get("has3d") === "1";

  const catCounts = new Map([["all", products.length]]);
  const matchCounts = new Map([["all", products.length]]);
  const sourceCounts = new Map();
  let has3dTotal = 0;
  for (const p of products) {
    const c = (p.category || "other").toLowerCase();
    catCounts.set(c, (catCounts.get(c) || 0) + 1);
    const m = (p.match || "alternative").toLowerCase();
    matchCounts.set(m, (matchCounts.get(m) || 0) + 1);
    if (p.source)
      sourceCounts.set(p.source, (sourceCounts.get(p.source) || 0) + 1);
    if (p.has3d) has3dTotal++;
  }
  const catOrder = ["all", "machine", "equipment", "record", "other"].filter(
    (c) => catCounts.has(c),
  );
  const catLabel = (c) =>
    c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1);
  const catShort = (c) =>
    (c === "equipment"
      ? "EQU"
      : c === "record"
        ? "REC"
        : c === "machine"
          ? "MAC"
          : c.slice(0, 3)
    ).toUpperCase();

  const hero = libraryHero(`Products & Models (${products.length})`, {
    tags: [el("span", "lib-code-tag is-process", "PROD")],
    request: "product",
    shareTitle: "Products & Models — Works Tour",
  });

  const bar = el("div", "lib-tool-bar");
  const pills = el("div", "lib-tool-pills");
  pills.setAttribute("role", "group");
  pills.setAttribute("aria-label", "Product categories");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Find product";
  qIn.setAttribute("aria-label", "Filter products");
  qIn.value = params.get("q") || "";
  let filtersOpen =
    activeMatch !== "all" ||
    activeSource !== "all" ||
    activeSort !== "name" ||
    only3d;
  const filtersBtn = el("button", "lib-filter-chip lib-filters-btn", "Filters");
  filtersBtn.type = "button";
  filtersBtn.setAttribute("aria-expanded", String(filtersOpen));
  const countBadge = el("span", "lib-code-tag", String(products.length));
  bar.append(pills, qIn, filtersBtn, countBadge);

  const filtersRow = el("div", "lib-filter-row");
  const matchSel = document.createElement("select");
  matchSel.className = "lib-filter-select";
  matchSel.setAttribute("aria-label", "Filter by match quality");
  for (const [val, lbl] of [
    ["all", `All matches (${products.length})`],
    ["closest", `Closest (${matchCounts.get("closest") || 0})`],
    ["alternative", `Alternative (${matchCounts.get("alternative") || 0})`],
  ]) {
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = lbl;
    matchSel.append(opt);
  }
  matchSel.value = ["all", "closest", "alternative"].includes(activeMatch)
    ? activeMatch
    : "all";

  const srcSel = document.createElement("select");
  srcSel.className = "lib-filter-select";
  srcSel.setAttribute("aria-label", "Filter by supplier or source");
  const allSrcOpt = document.createElement("option");
  allSrcOpt.value = "all";
  allSrcOpt.textContent = `All sources (${sourceCounts.size})`;
  srcSel.append(allSrcOpt);
  for (const [src, cnt] of [...sourceCounts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )) {
    const opt = document.createElement("option");
    opt.value = src;
    opt.textContent = `${src} (${cnt})`;
    srcSel.append(opt);
  }
  srcSel.value = sourceCounts.has(activeSource) ? activeSource : "all";

  const sortSel = document.createElement("select");
  sortSel.className = "lib-filter-select";
  sortSel.setAttribute("aria-label", "Sort products");
  for (const [val, lbl] of [
    ["name", "Sort: Name"],
    ["linked", "Sort: Most linked"],
    ["closest", "Sort: Closest first"],
    ["source", "Sort: Source"],
  ]) {
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = lbl;
    sortSel.append(opt);
  }
  sortSel.value = ["name", "linked", "closest", "source"].includes(activeSort)
    ? activeSort
    : "name";

  filtersRow.append(matchSel, srcSel, sortSel);
  let chip3d = null;
  if (has3dTotal > 0) {
    chip3d = el("button", "lib-filter-chip", `3D only (${has3dTotal})`);
    chip3d.type = "button";
    chip3d.setAttribute("aria-pressed", String(only3d));
    chip3d.onclick = () => {
      only3d = !only3d;
      chip3d.setAttribute("aria-pressed", String(only3d));
      syncAndDraw();
    };
    filtersRow.append(chip3d);
  }
  const resetBtn = el("button", "lib-filter-chip is-reset", "Reset");
  resetBtn.type = "button";
  resetBtn.onclick = () => {
    activeCat = "all";
    activeMatch = "all";
    activeSource = "all";
    activeSort = "name";
    only3d = false;
    qIn.value = "";
    matchSel.value = "all";
    srcSel.value = "all";
    sortSel.value = "name";
    if (chip3d) chip3d.setAttribute("aria-pressed", "false");
    syncAndDraw();
  };
  filtersRow.append(resetBtn);

  for (const cat of catOrder) {
    const btn = el(
      "button",
      "lib-tool-pill",
      `${catLabel(cat)} (${catCounts.get(cat)})`,
    );
    btn.type = "button";
    btn.dataset.cat = cat;
    btn.onclick = () => {
      activeCat = cat;
      syncAndDraw();
    };
    pills.append(btn);
  }

  const card = el("div", "lib-dossier-card lib-catalog lib-products-catalog");
  const list = el("ul", "lib-ref-list");
  card.append(list);

  const syncUrl = () => {
    const next = new URLSearchParams();
    if (activeCat !== "all") next.set("cat", activeCat);
    if (activeMatch !== "all") next.set("match", activeMatch);
    if (activeSource !== "all") next.set("source", activeSource);
    if (activeSort !== "name") next.set("sort", activeSort);
    if (only3d) next.set("has3d", "1");
    if (qIn.value.trim()) next.set("q", qIn.value.trim());
    const qs = next.toString();
    history.replaceState(history.state, "", `/products${qs ? `?${qs}` : ""}`);
  };

  const draw = () => {
    const q = qIn.value.trim().toLowerCase();
    for (const p of pills.children)
      p.setAttribute("aria-pressed", String(p.dataset.cat === activeCat));

    const filtered = products
      .filter((p) => {
        if (
          activeCat !== "all" &&
          (p.category || "other").toLowerCase() !== activeCat
        )
          return false;
        if (
          activeMatch !== "all" &&
          (p.match || "alternative").toLowerCase() !== activeMatch
        )
          return false;
        if (activeSource !== "all" && p.source !== activeSource) return false;
        if (only3d && !p.has3d) return false;
        if (
          q &&
          !`${p.name} ${p.id} ${p.subjectTitle} ${p.source} ${p.note}`
            .toLowerCase()
            .includes(q)
        )
          return false;
        return true;
      })
      .sort((a, b) => {
        if (activeSort === "linked")
          return (
            (b.linkedCount || 0) - (a.linkedCount || 0) ||
            a.name.localeCompare(b.name)
          );
        if (activeSort === "closest")
          return (
            (a.match === "closest" ? 0 : 1) - (b.match === "closest" ? 0 : 1) ||
            a.name.localeCompare(b.name)
          );
        if (activeSort === "source")
          return (
            (a.source || "").localeCompare(b.source || "") ||
            a.name.localeCompare(b.name)
          );
        return a.name.localeCompare(b.name);
      });

    const secCount =
      (activeMatch !== "all" ? 1 : 0) +
      (activeSource !== "all" ? 1 : 0) +
      (activeSort !== "name" ? 1 : 0) +
      (only3d ? 1 : 0);
    filtersBtn.textContent = secCount ? `Filters (${secCount})` : "Filters";
    filtersBtn.setAttribute("aria-expanded", String(filtersOpen));
    filtersBtn.setAttribute(
      "aria-pressed",
      String(filtersOpen || secCount > 0),
    );
    filtersRow.hidden = !filtersOpen;

    countBadge.textContent = String(filtered.length);
    countBadge.hidden =
      activeCat === "all" &&
      activeMatch === "all" &&
      activeSource === "all" &&
      !only3d &&
      !q;
    resetBtn.hidden =
      activeCat === "all" &&
      activeMatch === "all" &&
      activeSource === "all" &&
      activeSort === "name" &&
      !only3d &&
      !q;

    list.replaceChildren();
    for (const p of filtered) {
      const li = el("li", "lib-product-row");
      const a = el("a", "lib-ref-link lib-prod-link");
      a.href = `/product/${encodeURIComponent(p.id)}`;
      if (p.note) a.title = p.note;
      a.append(el("span", "lib-prod-name", p.name));
      if (p.subjectTitle)
        a.append(el("span", "lib-product-sub", p.subjectTitle));
      const meta = el("span", "lib-product-row-meta");
      meta.append(
        el("span", "lib-cat-mini", catShort(p.category || "other")),
        el(
          "span",
          `lib-product-match${p.match === "closest" ? " is-closest" : ""}`,
          p.match === "closest" ? "Closest" : "Alt",
        ),
      );
      if (p.linkedCount)
        meta.append(
          el("span", "lib-muted lib-product-cnt", `×${p.linkedCount}`),
        );
      if (p.has3d) meta.append(viewBadge("t-view-icon"));
      a.append(meta);
      li.append(a);
      if (p.url) li.append(extSupplierIconLink(p.url, p.source, p.name));
      list.append(li);
    }
    if (!list.children.length)
      list.append(el("li", "lib-muted", "No matching products."));
  };

  const syncAndDraw = () => {
    syncUrl();
    draw();
  };
  qIn.oninput = syncAndDraw;
  matchSel.onchange = () => {
    activeMatch = matchSel.value;
    syncAndDraw();
  };
  srcSel.onchange = () => {
    activeSource = srcSel.value;
    syncAndDraw();
  };
  sortSel.onchange = () => {
    activeSort = sortSel.value;
    syncAndDraw();
  };
  filtersBtn.onclick = () => {
    filtersOpen = !filtersOpen;
    draw();
  };
  draw();
  main.replaceChildren(hero, bar, filtersRow, card);
}

export async function renderProductDetail({
  id,
  drawCrumbs,
  main,
  infobox,
  onSetViewer,
  isCurrent = () => true,
}) {
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading product…"));
  const res = await fetch(`/api/library/product/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  const data = await res.json();
  if (!isCurrent()) return;
  if (!res.ok) throw new Error(data.error || "Product not found.");
  const { product, siblings = [], linkedObjects = [] } = data;

  const firstObj = linkedObjects[0] || null;
  let objLoadPromise = null;
  const loadObjPayload = () => {
    if (!firstObj) return Promise.resolve(null);
    if (!objLoadPromise) {
      objLoadPromise = fetch(
        `/api/library/item/object/${encodeURIComponent(firstObj.id)}`,
        { cache: "no-store" },
      )
        .then(async (r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return objLoadPromise;
  };

  document.title = `${product.name} — Works Tour`;
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Products", href: "/products" },
    { label: product.name, href: `/product/${encodeURIComponent(product.id)}` },
  ]);

  const hero = libraryHero(product.name, {
    shareTitle: product.name,
    tags: [
      el("span", "lib-code-tag is-formula", "PRODUCT"),
      el(
        "span",
        `lib-status-tag${product.match === "closest" ? " is-live" : ""}`,
        product.match === "closest" ? "Closest match" : "Alternative",
      ),
      el("span", "lib-status-tag", "Reference only"),
    ],
  });

  const tabDefs = [
    ["overview", "Overview"],
    ["objects", `Objects (${linkedObjects.length})`],
  ];
  if (siblings.length)
    tabDefs.push(["models", `Models (${siblings.length + 1})`]);

  const tabHost = el("div", "lib-tabs-row");
  const bodyHost = el("div");
  let activeTab = "overview";
  let viewerGen = 0;

  const stopProductViewer = () => {
    viewerGen += 1;
    onSetViewer?.(null);
  };

  const buildViewerColumn = (viewCol, gen) => {
    if (!firstObj) {
      viewCol.append(
        pendingView("No registry object is linked to this model."),
      );
      return;
    }
    if (product.has3d === false) {
      viewCol.append(pendingView());
      return;
    }
    const stage = el("div", "lib-viewer-box");
    const loadingMsg = el(
      "p",
      "lib-loading lib-product-vload",
      "Loading 3D view…",
    );
    stage.append(loadingMsg);
    viewCol.append(stage);

    const mountFromPayload = (payload) => {
      if (!isCurrent() || gen !== viewerGen || !stage.isConnected) return;
      if (!payload?.item?.object) {
        stage.replaceWith(pendingView("3D view unavailable."));
        return;
      }
      const models = viewerModels(
        payload.item.object,
        payload.item.floorDescriptor,
      );
      const matchedIdx = modelIndex(models, product.id);
      const access = payload.access || {};
      if (matchedIdx < 0) {
        stage.replaceWith(pendingView());
        return;
      }
      if (access.canView3d === false) {
        stage.replaceWith(buildProductGate(payload.item, access));
        return;
      }
      stage.replaceChildren();
      const viewer = mountObjectViewer(
        stage,
        {
          object: payload.item.object,
          status: payload.item.status?.status || "Reference",
          lane: payload.item.status?.lane || "software",
          models,
          floorId: payload.item.floorId ?? null,
          modelKey: product.id,
        },
        { enforceAccess: false },
      );
      onSetViewer?.(viewer);
    };

    // A cached payload also needs to wait for drawTab to attach the stage.
    loadObjPayload().then(mountFromPayload);
  };

  const drawOverview = () => {
    const split = el("div", "lib-ov-split");
    const infoCol = el("div", "lib-ov-info");
    const viewCol = el("div", "lib-ov-view");

    infoCol.append(
      el(
        "p",
        "lib-summary-copy",
        product.note ||
          `Reference model for ${product.subjectTitle}. Verified on-site evidence is still pending.`,
      ),
    );

    const folds = el("div", "lib-ov-folds lib-product-folds");
    const specFold = el("details", "lib-ov-fold");
    specFold.open = true;
    specFold.append(el("summary", "lib-ov-fold-head", "Specification"));
    const specBody = el("div", "lib-ov-fold-body");
    const dl = el("dl", "lib-side-dl lib-product-dl");
    for (const [k, v] of [
      ["Model ID", product.id],
      ["Subject", product.subjectTitle],
      ["Category", product.category || "—"],
      ["Status", "Reference only (not verified installed)"],
      ["Source", product.source || "—"],
    ]) {
      dl.append(el("dt", "", k), el("dd", "", v));
    }
    specBody.append(dl);
    const acts = el("div", "lib-cta-row");
    if (product.url) acts.append(extLink(product.url, "Source ↗"));
    if (firstObj) {
      const objLink = el("a", "lib-btn", "Object page →");
      objLink.href = `/library/object/${encodeURIComponent(firstObj.id)}?model=${encodeURIComponent(product.id)}`;
      acts.append(objLink);
    }
    if (acts.childElementCount) specBody.append(acts);
    specFold.append(specBody);
    folds.append(specFold);

    if (siblings.length) {
      const sibFold = el("details", "lib-ov-fold");
      sibFold.open = siblings.length <= 4;
      sibFold.append(
        el("summary", "lib-ov-fold-head", `Other models (${siblings.length})`),
      );
      const sibBody = el("div", "lib-ov-fold-body");
      const sibUl = el("ul", "lib-ref-list");
      for (const s of siblings) {
        const li = el("li", "lib-product-row");
        const a = el("a", "lib-ref-link", s.name);
        a.href = `/product/${encodeURIComponent(s.id)}`;
        const meta = el("span", "lib-product-row-meta");
        meta.append(
          el(
            "span",
            `lib-product-match${s.match === "closest" ? " is-closest" : ""}`,
            s.match === "closest" ? "Closest" : "Alt",
          ),
        );
        if (s.url) meta.append(extSupplierIconLink(s.url, s.source, s.name));
        li.append(a, meta);
        sibUl.append(li);
      }
      sibBody.append(sibUl);
      sibFold.append(sibBody);
      folds.append(sibFold);
    }

    infoCol.append(folds);
    buildViewerColumn(viewCol, viewerGen);
    split.append(infoCol, viewCol);
    return split;
  };

  const drawObjectsTab = () => {
    const card = el("div", "lib-dossier-card lib-catalog");
    const bar = el("div", "lib-list-toolbar");
    const qIn = el("input");
    qIn.type = "search";
    qIn.placeholder = "Filter linked objects or floors…";
    qIn.setAttribute("aria-label", "Filter linked objects");
    bar.append(qIn);

    const scroll = el("div", "lib-product-obj-scroll");
    const objUl = el("ul", "lib-ref-list");
    const paint = () => {
      const q = qIn.value.trim().toLowerCase();
      objUl.replaceChildren();
      for (const obj of linkedObjects) {
        const loc = obj.location || obj.code;
        if (q && !`${obj.title} ${loc}`.toLowerCase().includes(q)) continue;
        const li = el("li", "lib-product-row");
        const a = el("a", "lib-ref-link", obj.title);
        a.href = `/library/object/${encodeURIComponent(obj.id)}?model=${encodeURIComponent(product.id)}`;
        li.append(a, el("span", "lib-muted lib-product-row-meta", loc));
        objUl.append(li);
      }
      if (!objUl.children.length)
        objUl.append(el("li", "lib-muted", "No matching objects."));
    };
    qIn.oninput = paint;
    paint();
    scroll.append(objUl);
    card.append(bar, scroll);
    return card;
  };

  const drawModelsTab = () => {
    const card = el("div", "lib-dossier-card lib-catalog");
    const ul = el("ul", "lib-ref-list");
    const all = [{ ...product, isCurrent: true }, ...siblings];
    for (const s of all) {
      const li = el("li", "lib-product-row");
      const label = s.isCurrent
        ? el("span", "lib-ref-link lib-product-cur", s.name)
        : Object.assign(el("a", "lib-ref-link", s.name), {
            href: `/product/${encodeURIComponent(s.id)}`,
          });
      const meta = el("span", "lib-product-row-meta");
      if (s.isCurrent) meta.append(el("span", "lib-code-tag", "Current"));
      meta.append(
        el(
          "span",
          `lib-product-match${s.match === "closest" ? " is-closest" : ""}`,
          s.match === "closest" ? "Closest match" : "Alternative",
        ),
      );
      if (s.url) meta.append(extSupplierIconLink(s.url, s.source, s.name));
      li.append(label, meta);
      ul.append(li);
    }
    card.append(ul);
    return card;
  };

  const drawTab = (next) => {
    stopProductViewer();
    activeTab = next;
    tabHost.replaceChildren(makeWikiTabs(tabDefs, activeTab, drawTab));
    bodyHost.replaceChildren(
      activeTab === "objects"
        ? drawObjectsTab()
        : activeTab === "models"
          ? drawModelsTab()
          : drawOverview(),
    );
  };

  main.replaceChildren(hero, tabHost, bodyHost);
  drawTab(activeTab);
}
