// Dedicated /product/:id and /products pages linked from every object's
// compact "Products & models" reference list.
import { el } from "./library-home.js";
import { createShareBar } from "./share-bar.js";

function extLink(url, text) {
  const a = el("a", "lib-btn quiet", text);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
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

export async function renderProductDetail({ id, drawCrumbs, main, infobox }) {
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading product…"));
  const res = await fetch(`/api/library/product/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Product not found.");
  const { product, siblings = [], linkedObjects = [] } = data;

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
  const titleRow = el("div", "ppl-hero-row");
  titleRow.append(
    el("h1", "", product.name),
    createShareBar({ url: location.href, title: product.name }),
  );
  hero.append(top, titleRow);

  const dossier = el("div", "lib-dossier");
  const specCard = el("div", "lib-dossier-card");
  specCard.append(el("h2", "lib-mat-h2", "Specification & reference"));
  const dl = el("dl", "lib-side-dl lib-product-dl");
  for (const [k, v] of [
    ["Model ID", product.id],
    ["Subject", product.subjectTitle],
    ["Category", product.category || "—"],
    ["Status", "Reference model only (not verified installed)"],
    ["Source", product.source || "—"],
  ]) {
    dl.append(el("dt", "", k), el("dd", "", v));
  }
  specCard.append(dl);
  if (product.note) specCard.append(el("p", "lib-mat-p", product.note));
  const acts = el("div", "lib-cta-row");
  if (product.url)
    acts.append(extLink(product.url, `Open ${product.source || "source"} ↗`));
  if (linkedObjects[0]) {
    const objLink = el("a", "lib-btn", `View on ${linkedObjects[0].title} →`);
    objLink.href = `/library/object/${encodeURIComponent(linkedObjects[0].id)}?model=${encodeURIComponent(product.id)}`;
    acts.append(objLink);
  }
  if (acts.childElementCount) specCard.append(acts);

  const linkCard = el("div", "lib-dossier-card");
  linkCard.append(
    el("h2", "lib-mat-h2", `Linked registry objects (${linkedObjects.length})`),
  );
  const objUl = el("ul", "lib-ref-list");
  for (const obj of linkedObjects) {
    const li = el("li", "lib-product-row");
    const a = el("a", "lib-ref-link", obj.title);
    a.href = `/library/object/${encodeURIComponent(obj.id)}?model=${encodeURIComponent(product.id)}`;
    const meta = el(
      "span",
      "lib-muted lib-product-row-meta",
      obj.location || obj.code,
    );
    li.append(a, meta);
    objUl.append(li);
  }
  linkCard.append(
    linkedObjects.length
      ? objUl
      : el("p", "lib-muted lib-mat-p", "No linked objects found."),
  );
  dossier.append(specCard, linkCard);

  const blocks = [hero, dossier];
  if (siblings.length) {
    const sibCard = el("div", "lib-dossier-card lib-product-sibs");
    sibCard.append(el("h2", "lib-mat-h2", "Other models for this subject"));
    const sibUl = el("ul", "lib-ref-list");
    for (const s of siblings) {
      const li = el("li", "lib-product-row");
      const a = el("a", "lib-ref-link", s.name);
      a.href = `/product/${encodeURIComponent(s.id)}`;
      const tag = el(
        "span",
        `lib-product-match${s.match === "closest" ? " is-closest" : ""}`,
        s.match === "closest" ? "Closest match" : "Alternative",
      );
      li.append(a, tag);
      sibUl.append(li);
    }
    sibCard.append(sibUl);
    blocks.push(sibCard);
  }

  main.replaceChildren(...blocks);
}
