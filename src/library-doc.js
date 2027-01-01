// Dedicated /docs index and /doc/<slug> Markdown document viewer inside the
// Library shell, plus shared link-only reference node formatter so raw repo
// paths (docs/...md) never appear as plain text on any Library page.
import { el } from "./library-home.js";
import { createShareBar } from "./share-bar.js";

const DOC_PATH_RE =
  /^(?:\.\/)?docs\/([a-z0-9/_-]+?)(?:\.md)?(?:#([a-z0-9_-]+))?$/i;

export function humanizeDocTitle(slug) {
  const leaf =
    String(slug || "")
      .split("/")
      .pop() || "Document";
  const words = leaf.replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Document";
}

export function parseDocRef(raw) {
  const trimmed = String(raw ?? "").trim();
  const match = trimmed.match(DOC_PATH_RE);
  if (!match) return null;
  const slug = match[1].replace(/^\/+|\/+$/g, "");
  const hash = match[2] || "";
  if (match[1].endsWith("/") && !trimmed.toLowerCase().includes(".md")) {
    return {
      slug,
      hash: "",
      isFolder: true,
      href: `/docs?folder=${encodeURIComponent(slug)}`,
      title: humanizeDocTitle(slug),
    };
  }
  return {
    slug,
    hash,
    isFolder: false,
    href: `/doc/${slug}${hash ? `#${hash}` : ""}`,
    title: humanizeDocTitle(slug),
  };
}

// Link-only reference helper: external URLs stay external with note in tooltip;
// repo docs/...md paths become clean /doc/<slug> links without raw filenames.
export function makeRefNode(url, text, noteText = "") {
  const rawUrl = String(url ?? "").trim();
  const rawText = String(text ?? "").trim();
  const docFromUrl = parseDocRef(rawUrl);
  const docFromText = parseDocRef(rawText);
  const doc = docFromUrl || docFromText;

  if (doc) {
    const a = el("a", "lib-ref-link", doc.title);
    a.href = doc.href;
    a.title = noteText
      ? `${doc.title} — ${noteText}`
      : doc.hash
        ? `${doc.title} (${doc.hash.replace(/[-_]+/g, " ")})`
        : doc.title;
    return a;
  }
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    const a = el("a", "lib-ref-link", rawText || rawUrl);
    a.href = rawUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    if (noteText) a.title = noteText;
    return a;
  }
  if (rawText) {
    const span = el("span", "", rawText);
    if (noteText) span.title = noteText;
    return span;
  }
  return null;
}

export async function renderDocsList({
  drawCrumbs,
  main,
  infobox,
  folder = "",
}) {
  const activeFolder = String(
    folder || new URLSearchParams(location.search).get("folder") || "",
  )
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
  document.title = activeFolder
    ? `${humanizeDocTitle(activeFolder)} Docs — Works Tour Library`
    : "Documents — Works Tour Library";
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Docs", href: "/docs" },
    ...(activeFolder
      ? [
          {
            label: humanizeDocTitle(activeFolder),
            href: `/docs?folder=${encodeURIComponent(activeFolder)}`,
          },
        ]
      : []),
  ]);
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading documents…"));
  const res = await fetch("/api/library/docs", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load documents.");
  const allDocs = data.docs || [];
  const docs = activeFolder
    ? allDocs.filter(
        (d) =>
          d.slug.toLowerCase().startsWith(`${activeFolder}/`) ||
          d.folder.toLowerCase().replace(/\s*\/\s*/g, "/") === activeFolder,
      )
    : allDocs;

  const hero = el("section", "lib-hero lib-home-hero");
  const copy = el("div", "lib-hero-copy");
  copy.append(
    el("span", "lib-kicker", "DOCUMENTATION & EVIDENCE"),
    el(
      "h1",
      "",
      activeFolder
        ? `${humanizeDocTitle(activeFolder)} (${docs.length})`
        : `Documents (${docs.length})`,
    ),
    el(
      "p",
      "",
      "Browse engineering notes, review guides and evidence reports directly inside Works Tour.",
    ),
  );
  hero.append(copy);

  const bar = el("div", "lib-list-toolbar");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Filter documents…";
  bar.append(qIn);
  if (activeFolder) {
    const allBtn = el("a", "lib-btn quiet", `All docs (${allDocs.length})`);
    allBtn.href = "/docs";
    bar.append(allBtn);
  }

  const host = el("div", "lib-dossier-card");
  const list = el("ul", "lib-ref-list");
  const draw = () => {
    const q = qIn.value.trim().toLowerCase();
    list.replaceChildren();
    for (const d of docs) {
      if (q && !`${d.title} ${d.folder}`.toLowerCase().includes(q)) continue;
      const li = el("li", "lib-product-row");
      const a = el("a", "lib-ref-link", d.title);
      a.href = `/doc/${d.slug}`;
      li.append(a, el("span", "lib-muted lib-product-row-meta", d.folder));
      list.append(li);
    }
    if (!list.children.length)
      list.append(el("li", "lib-muted", "No matching documents."));
  };
  qIn.oninput = draw;
  draw();
  host.append(list);
  main.replaceChildren(hero, bar, host);
}

export async function renderDocViewer({
  slug,
  drawCrumbs,
  main,
  infobox,
  renderArticleBlocks,
}) {
  const rawSlug = String(slug || "");
  const cleanSlug = rawSlug.replace(/^\/+|\/+$/g, "");
  if (rawSlug.endsWith("/") || !cleanSlug) {
    const target = cleanSlug
      ? `/docs?folder=${encodeURIComponent(cleanSlug)}`
      : "/docs";
    history.replaceState(history.state, "", target);
    return renderDocsList({ drawCrumbs, main, infobox, folder: cleanSlug });
  }
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading document…"));
  const res = await fetch(
    `/api/library/doc?path=${encodeURIComponent(cleanSlug)}`,
    {
      cache: "no-store",
    },
  );
  const data = await res.json();
  if (!res.ok) {
    const docsRes = await fetch("/api/library/docs", { cache: "no-store" });
    if (docsRes.ok) {
      const docsData = await docsRes.json();
      const prefix = `${cleanSlug.toLowerCase()}/`;
      if (
        (docsData.docs || []).some((d) =>
          d.slug.toLowerCase().startsWith(prefix),
        )
      ) {
        const target = `/docs?folder=${encodeURIComponent(cleanSlug)}`;
        history.replaceState(history.state, "", target);
        return renderDocsList({ drawCrumbs, main, infobox, folder: cleanSlug });
      }
    }
    throw new Error(data.error || "Document not found.");
  }

  document.title = `${data.title} — Works Tour Docs`;
  drawCrumbs([
    { label: "Library", href: "/library" },
    { label: "Docs", href: "/docs" },
    { label: data.title, href: `/doc/${data.slug}` },
  ]);

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(
    el("span", "lib-code-tag is-curriculum", "DOCUMENT"),
    el("span", "lib-status-tag", data.folder || "General"),
  );
  const titleRow = el("div", "lib-hero-row");
  const acts = el("div", "lib-cta-row");
  const allLink = el("a", "lib-btn quiet", "All docs");
  allLink.href = "/docs";
  acts.append(
    allLink,
    createShareBar({ url: location.href, title: data.title }),
  );
  titleRow.append(el("h1", "", data.title), acts);
  hero.append(top, titleRow);

  const article = el("article", "lib-mat-article lib-doc-body");
  renderArticleBlocks(article, data.markdown || "");
  main.replaceChildren(hero, article);

  const anchor = decodeURIComponent(location.hash.slice(1));
  if (anchor) {
    requestAnimationFrame(() =>
      document.getElementById(anchor)?.scrollIntoView({ block: "start" }),
    );
  }
}
