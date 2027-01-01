// Dedicated /docs index and /doc/<slug> Markdown document viewer inside the
// Library shell, plus shared link-only reference node formatter so raw repo
// paths (docs/...md) never appear as plain text on any Library page.
import { el } from "./library-home.js";
import { createShareBar } from "./share-bar.js";
import { createRequestButton } from "./library-request.js";
import { extSupplierIconLink } from "./library-product.js";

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
  let activeFolder = String(
    folder || new URLSearchParams(location.search).get("folder") || "",
  )
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
  infobox.hidden = true;
  main.replaceChildren(el("p", "lib-loading", "Loading documents…"));
  const res = await fetch("/api/library/docs", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load documents.");
  const allDocs = data.docs || [];

  const normFolder = (f) =>
    String(f || "")
      .toLowerCase()
      .replace(/\s*\/\s*/g, "/");
  const matchesFolder = (d, key) => {
    if (!key) return true;
    return (
      d.slug.toLowerCase().startsWith(`${key}/`) || normFolder(d.folder) === key
    );
  };
  const folderDefs = [
    ["", "All"],
    ["evidence", "Evidence"],
    ["evidence/real-world", "Real-world"],
    ["evidence/campus-research", "Research"],
    ["campus-register", "Register"],
    ["general", "General"],
  ]
    .map(([key, label]) => ({
      key,
      label,
      count: allDocs.filter((d) => matchesFolder(d, key)).length,
    }))
    .filter((f) => f.key === "" || f.count > 0);

  const hero = el("section", "lib-hero");
  const top = el("div", "lib-hero-top");
  top.append(
    el("span", "lib-code-tag is-curriculum", "DOCS"),
    el("span", "lib-kicker", "DOCUMENTATION & EVIDENCE"),
  );
  const titleEl = el("h1", "", `Documents (${allDocs.length})`);
  const heroRow = el("div", "lib-hero-row");
  const heroActs = el("div", "lib-cta-row");
  heroActs.append(
    createRequestButton({ defaultType: "doc", label: "Request" }),
    createShareBar({ url: location.href, title: "Documents — Works Tour" }),
  );
  heroRow.append(titleEl, heroActs);
  hero.append(top, heroRow);

  const bar = el("div", "lib-tool-bar");
  const pills = el("div", "lib-tool-pills");
  pills.setAttribute("role", "tablist");
  pills.setAttribute("aria-label", "Document folders");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Search titles & content…";
  qIn.setAttribute("aria-label", "Search documents and content");
  const countBadge = el("span", "lib-code-tag", String(allDocs.length));
  bar.append(pills, qIn, countBadge);

  for (const f of folderDefs) {
    const btn = el("button", "lib-tool-pill", `${f.label} (${f.count})`);
    btn.type = "button";
    btn.dataset.folder = f.key;
    btn.onclick = () => {
      activeFolder = f.key;
      const nextUrl = activeFolder
        ? `/docs?folder=${encodeURIComponent(activeFolder)}`
        : "/docs";
      history.replaceState(history.state, "", nextUrl);
      draw();
    };
    pills.append(btn);
  }

  const host = el("div", "lib-dossier-card");
  const list = el("ul", "lib-ref-list");
  let searchSeq = 0;
  let searchTimer = 0;

  const paintRows = (rows, hasQuery) => {
    list.replaceChildren();
    for (const d of rows) {
      const li = el("li", "lib-product-row lib-doc-row");
      const left = el("div", "lib-doc-main");
      const a = el("a", "lib-ref-link", d.title);
      a.href = `/doc/${d.slug}`;
      left.append(a);
      if (hasQuery && d.matches?.length) {
        const snips = el("div", "lib-doc-snips");
        for (const m of d.matches) {
          const s = el("div", "lib-doc-snip");
          s.append(el("span", "lib-doc-line", `L${m.line}`), m.text);
          snips.append(s);
        }
        left.append(snips);
      }
      const meta = el("span", "lib-muted lib-product-row-meta");
      meta.textContent = d.lines ? `${d.folder} · ${d.lines}L` : d.folder;
      li.append(left, meta);
      list.append(li);
    }
    countBadge.textContent = String(rows.length);
    if (!rows.length)
      list.append(el("li", "lib-muted", "No matching documents."));
  };

  const draw = () => {
    const q = qIn.value.trim();
    for (const b of pills.children)
      b.setAttribute("aria-pressed", String(b.dataset.folder === activeFolder));
    const folderDocs = allDocs.filter((d) => matchesFolder(d, activeFolder));
    document.title = activeFolder
      ? `${humanizeDocTitle(activeFolder)} Docs — Works Tour Library`
      : "Documents — Works Tour Library";
    titleEl.textContent = activeFolder
      ? `${humanizeDocTitle(activeFolder)} (${folderDocs.length})`
      : `Documents (${allDocs.length})`;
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

    if (!q) {
      paintRows(folderDocs, false);
      return;
    }
    const seq = ++searchSeq;
    const qs = new URLSearchParams({ q, snippets: "1", limit: "100" });
    if (activeFolder) qs.set("folder", activeFolder);
    fetch(`/api/library/docs?${qs.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (seq !== searchSeq || !json) return;
        paintRows(json.docs || [], true);
      })
      .catch(() => {});
  };
  qIn.oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(draw, 160);
  };
  draw();
  host.append(list);
  main.replaceChildren(hero, bar, host);
}

function resolveDocRelSlug(currentSlug, target) {
  const clean = String(target || "")
    .trim()
    .replace(/#.*$/, "")
    .replace(/\.md$/i, "");
  if (!clean || /^https?:\/\//i.test(clean) || clean.startsWith("#")) return "";
  const baseParts = String(currentSlug || "")
    .split("/")
    .slice(0, -1);
  for (const part of clean.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!baseParts.length) return "";
      baseParts.pop();
    } else baseParts.push(part);
  }
  const slug = baseParts.join("/");
  return /^[a-z0-9/_-]+$/i.test(slug) ? slug : "";
}

function hydrateDocMarkdownLinks(rootEl, currentSlug) {
  const LINK_RE = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let n;
  while ((n = walker.nextNode())) {
    const parentTag = n.parentElement?.tagName;
    if (parentTag === "CODE" || parentTag === "PRE" || parentTag === "A")
      continue;
    if (n.nodeValue && n.nodeValue.includes("](")) textNodes.push(n);
  }
  for (const tn of textNodes) {
    const src = tn.nodeValue;
    LINK_RE.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    let m;
    let changed = false;
    while ((m = LINK_RE.exec(src))) {
      changed = true;
      if (m.index > last)
        frag.append(document.createTextNode(src.slice(last, m.index)));
      const label = m[1];
      const target = m[2];
      const hashIdx = target.indexOf("#");
      const hash = hashIdx >= 0 ? target.slice(hashIdx) : "";
      if (/^https?:\/\//i.test(target)) {
        const a = el("a", "lib-ref-link", label);
        a.href = target;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        frag.append(a);
      } else if (target.startsWith("#")) {
        const a = el("a", "lib-ref-link", label);
        a.href = target;
        frag.append(a);
      } else if (/\.md(?:#.*)?$/i.test(target) || /^\/?docs\//i.test(target)) {
        const rel = resolveDocRelSlug(
          currentSlug,
          target.replace(/^\/?docs\//i, ""),
        );
        if (rel) {
          const a = el("a", "lib-ref-link", label);
          a.href = `/doc/${rel}${hash}`;
          a.title = `${rel}${hash}`;
          frag.append(a);
        } else {
          const s = el("span", "lib-doc-path-ref", label);
          s.title = target;
          frag.append(s);
        }
      } else {
        const s = el("span", "lib-doc-path-ref", label);
        s.title = target;
        frag.append(s);
      }
      last = LINK_RE.lastIndex;
    }
    if (!changed) continue;
    if (last < src.length)
      frag.append(document.createTextNode(src.slice(last)));
    tn.replaceWith(frag);
  }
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
  hydrateDocMarkdownLinks(article, data.slug);

  const refFold = buildDocAttachmentsFold(data.slug, data.attachments || []);
  main.replaceChildren(hero, article, refFold);

  const anchor = decodeURIComponent(location.hash.slice(1));
  if (anchor) {
    requestAnimationFrame(() =>
      document.getElementById(anchor)?.scrollIntoView({ block: "start" }),
    );
  }
}

function buildDocAttachmentsFold(slug, initialItems = []) {
  const fold = el("details", "lib-ov-fold lib-doc-attach-fold");
  fold.open = initialItems.length > 0;
  const summary = el(
    "summary",
    "lib-ov-fold-head",
    `References & attachments (${initialItems.length})`,
  );
  const body = el("div", "lib-ov-fold-body");
  const ul = el("ul", "lib-ref-list");
  const items = [...initialItems];

  const paintList = () => {
    summary.textContent = `References & attachments (${items.length})`;
    ul.replaceChildren();
    if (!items.length) {
      ul.append(
        el("li", "lib-muted", "No attachments or reference links yet."),
      );
      return;
    }
    for (const p of items) {
      const li = el("li", "lib-product-row lib-doc-row");
      const left = el("div", "lib-doc-main");
      const titleText = p.title || p.body || "Reference";
      left.append(el("strong", "", titleText));
      if (p.body && p.body !== p.title)
        left.append(el("span", "lib-product-sub", p.body));
      if (p.mediaData && p.mediaData.startsWith("data:image/")) {
        const img = document.createElement("img");
        img.className = "lib-doc-attach-img";
        img.src = p.mediaData;
        img.alt = p.mediaCaption || titleText;
        left.append(img);
      }
      const meta = el("span", "lib-product-row-meta");
      if (p.author) {
        const isSys = String(p.author).toLowerCase() === "system";
        meta.append(
          el(
            "span",
            isSys ? "lib-status-tag lib-author-system" : "lib-muted",
            isSys ? "System" : p.author,
          ),
        );
      }
      if (p.proposedChanges?.refUrl) {
        meta.append(
          extSupplierIconLink(
            p.proposedChanges.refUrl,
            "Reference link",
            titleText,
          ),
        );
      }
      if (p.mediaData && !p.mediaData.startsWith("data:image/")) {
        const dl = el("a", "lib-ref-link", "Download");
        dl.href = p.mediaData;
        dl.download = p.mediaCaption || "attachment";
        meta.append(dl);
      }
      li.append(left, meta);
      ul.append(li);
    }
  };
  paintList();

  const form = el("form", "lib-doc-attach-form");
  const grid = el("div", "lib-doc-attach-grid");
  const titleIn = document.createElement("input");
  titleIn.placeholder = "Title / source label";
  titleIn.required = true;
  titleIn.maxLength = 120;
  const urlIn = document.createElement("input");
  urlIn.type = "url";
  urlIn.placeholder = "https://… reference link (optional)";
  urlIn.maxLength = 500;
  grid.append(titleIn, urlIn);

  const fileIn = document.createElement("input");
  fileIn.type = "file";
  fileIn.className = "sr-only";
  fileIn.accept =
    ".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xlsx,.zip";

  const clipSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  clipSvg.setAttribute("viewBox", "0 0 24 24");
  clipSvg.setAttribute("aria-hidden", "true");
  clipSvg.innerHTML =
    '<path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 1 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
  const clipBtn = el("button", "lib-icon-btn lib-attach-icon");
  clipBtn.type = "button";
  clipBtn.title = "Attach file (max 4 MB)";
  clipBtn.setAttribute("aria-label", "Attach file");
  clipBtn.append(clipSvg);
  clipBtn.onclick = () => fileIn.click();

  const noteIn = document.createElement("input");
  noteIn.type = "text";
  noteIn.placeholder = "Reference note or citation summary…";
  noteIn.required = true;
  noteIn.maxLength = 2000;

  const saveBtn = el("button", "lib-btn lib-doc-attach-btn", "Add");
  saveBtn.type = "submit";
  const composeRow = el("div", "lib-doc-attach-compose");
  composeRow.append(clipBtn, fileIn, noteIn, saveBtn);

  const fileChip = el("button", "lib-tool-pill is-active");
  fileChip.type = "button";
  fileChip.hidden = true;
  fileChip.onclick = () => {
    fileIn.value = "";
    fileChip.hidden = true;
    clipBtn.classList.remove("has-file");
  };
  fileIn.onchange = () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    fileChip.textContent = `${f.name.slice(0, 26)} ×`;
    fileChip.hidden = false;
    clipBtn.classList.add("has-file");
  };

  const msg = el("p", "lib-doc-attach-msg");
  const foot = el("div", "lib-cta-row");
  foot.append(fileChip, msg);
  form.append(grid, composeRow, foot);

  form.onsubmit = async (e) => {
    e.preventDefault();
    msg.className = "lib-doc-attach-msg";
    msg.textContent = "Saving…";
    saveBtn.disabled = true;
    try {
      let mediaData = "";
      let mediaCaption = "";
      const file = fileIn.files?.[0];
      if (file) {
        if (file.size > 4 * 1024 * 1024)
          throw new Error("Attachment must be under 4 MB.");
        mediaCaption = file.name.slice(0, 120);
        mediaData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read file."));
          reader.readAsDataURL(file);
        });
      }
      const res = await fetch(
        `/api/library/item/doc/${encodeURIComponent(slug)}/post`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: mediaData ? "media" : "discussion",
            title: titleIn.value.trim(),
            body: noteIn.value.trim(),
            refUrl: urlIn.value.trim() || undefined,
            mediaData: mediaData || undefined,
            mediaCaption: mediaCaption || undefined,
          }),
        },
      );
      const out = await res.json();
      if (!res.ok)
        throw new Error(
          res.status === 401
            ? "Sign in first to add references or attachments."
            : out.error || "Could not save attachment.",
        );
      items.unshift(
        out.post || {
          title: titleIn.value.trim(),
          body: noteIn.value.trim(),
          mediaData,
          mediaCaption,
          proposedChanges: urlIn.value.trim()
            ? { refUrl: urlIn.value.trim() }
            : null,
        },
      );
      titleIn.value = "";
      urlIn.value = "";
      noteIn.value = "";
      fileIn.value = "";
      fileChip.hidden = true;
      clipBtn.classList.remove("has-file");
      paintList();
      msg.textContent = "Saved.";
    } catch (err) {
      msg.className = "lib-doc-attach-msg is-err";
      msg.textContent = err.message || "Save failed.";
    } finally {
      saveBtn.disabled = false;
    }
  };

  body.append(ul, form);
  fold.append(summary, body);
  return fold;
}
