// Dedicated /product/:id and /products pages following the compact Library
// object-page pattern (hero + tabs + two-column Overview with live 3D viewer).
import { makeWikiTabs } from "./library-chrome.js";
import { el } from "./library-home.js";
import { createShareBar } from "./share-bar.js";
import { modelIndex, viewerModels } from "./status-installations.js";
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

export async function renderProductsList({ drawCrumbs, main, infobox }) {
  document.title = "Products & Models — Works Tour";
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Products", href: "/products" },
  ]);
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading products & models…"));
  const res = await fetch("/api/library/products", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load products.");
  const products = data.products || [];

  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", "REFERENCE CATALOGUE"),
    el("h1", "", `Products & Models (${products.length})`),
    el(
      "p",
      "",
      "Named reference equipment models linked to Works Tour registry objects. Reference only until verified on-site.",
    ),
  );
  hero.append(copy);

  const bar = el("div", "lib-list-toolbar");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Filter products or models…";
  bar.append(qIn);

  const card = el("div", "lib-dossier-card");
  const list = el("ul", "lib-ref-list");
  const draw = () => {
    const q = qIn.value.trim().toLowerCase();
    list.replaceChildren();
    for (const p of products) {
      if (
        q &&
        !`${p.name} ${p.id} ${p.subjectTitle} ${p.source}`
          .toLowerCase()
          .includes(q)
      )
        continue;
      const li = el("li", "lib-product-row");
      const a = el("a", "lib-ref-link", p.name);
      a.href = `/product/${encodeURIComponent(p.id)}`;
      const meta = el("span", "lib-product-row-meta");
      meta.append(
        el(
          "span",
          `lib-product-match${p.match === "closest" ? " is-closest" : ""}`,
          p.match === "closest" ? "Closest match" : "Alternative",
        ),
        el("span", "lib-muted", p.subjectTitle),
      );
      if (p.url) meta.append(extSupplierIconLink(p.url, p.source, p.name));
      li.append(a, meta);
      list.append(li);
    }
    if (!list.children.length)
      list.append(el("li", "lib-muted", "No matching products."));
  };
  qIn.oninput = draw;
  draw();
  card.append(list);
  main.replaceChildren(hero, bar, card);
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
  let objPayload = null;
  let objLoadPromise = null;
  const loadObjPayload = () => {
    if (!firstObj) return Promise.resolve(null);
    if (!objLoadPromise) {
      objLoadPromise = fetch(
        `/api/library/item/object/${encodeURIComponent(firstObj.id)}`,
        { cache: "no-store" },
      )
        .then(async (r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((payload) => {
          objPayload = payload;
          return payload;
        });
    }
    return objLoadPromise;
  };

  document.title = `${product.name} — Works Tour`;
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Products", href: "/products" },
    { label: product.name, href: `/product/${encodeURIComponent(product.id)}` },
  ]);

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(
    el("span", "lib-code-tag is-formula", "PRODUCT"),
    el(
      "span",
      `lib-status-tag${product.match === "closest" ? " is-live" : ""}`,
      product.match === "closest" ? "Closest match" : "Alternative",
    ),
    el("span", "lib-status-tag", "Reference only"),
  );
  const titleRow = el("div", "lib-hero-row");
  titleRow.append(
    el("h1", "", product.name),
    createShareBar({ url: location.href, title: product.name }),
  );
  hero.append(top, titleRow);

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
        el(
          "div",
          "lib-gate-card is-compact is-side",
          el("p", "lib-muted", "No registry object is linked to this model."),
        ),
      );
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
        stage.replaceChildren(
          el("p", "lib-muted lib-product-vload", "3D view unavailable."),
        );
        return;
      }
      const models = viewerModels(
        payload.item.object,
        payload.item.floorDescriptor,
      );
      const matchedIdx = modelIndex(models, product.id);
      const effectiveModelKey = matchedIdx >= 0 ? product.id : undefined;
      const access = payload.access || {};
      if (access.canView3d === false && matchedIdx >= 0) {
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
          modelKey: effectiveModelKey,
        },
        { enforceAccess: false },
      );
      onSetViewer?.(viewer);
    };

    if (objPayload) mountFromPayload(objPayload);
    else loadObjPayload().then(mountFromPayload);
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
    const card = el("div", "lib-dossier-card");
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
    const card = el("div", "lib-dossier-card");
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
