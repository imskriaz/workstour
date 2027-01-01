// Premium Engineering Journal & Articles (/journal & /journal/:slug) with
// editorial cards, starter templates, rich wiki toolbar + live Write/Preview/Split
// editor, cover upload, group linking, auto-TOC reader, likes, comments and
// inline moderation.
import { el } from "./library-home.js";
import { renderArticleBlocks } from "./library-dossier.js";
import { createShareBar, makeFramedImage } from "./share-bar.js";
import { openAuthModal } from "./auth-modal.js";
import { buildReactionBar } from "./community-modal.js";

const fmtDate = (iso) => {
  if (!iso) return "";
  const ms = Date.parse(iso);
  return Number.isFinite(ms)
    ? new Date(ms).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
};

const readMins = (text) => {
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};

const apiJson = async (url, body) => {
  const res = await fetch(
    url,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Request failed.");
  return json;
};

const readImg = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (file.size > 1_500_000)
      return reject(new Error("Cover image must be 1.5 MB or smaller."));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("Could not read image."));
    r.readAsDataURL(file);
  });

const TEMPLATES = [
  {
    id: "case-study",
    label: "Mill Case Study",
    desc: "KPIs, process steps, observations and corrective actions.",
    tags: "case-study,production",
    title: "Production Line Improvement Case Study",
    summary:
      "Measured cycle-time, defect and efficiency improvements on the floor.",
    body: `# Overview\nSummarize the campus, floor, machine line and problem observed.\n\n:::kpis\n+8.5% | Efficiency gain\n-32% | Defect rate\n14 days | Trial window\n:::\n\n## Process Sequence\n:::steps\nMeasure baseline output and defect distribution\nAdjust machine tension, speed or operator balancing\nVerify stability over 3 consecutive shifts\n:::\n\n## Quality Verification\n- [x] Baseline logged against floor register\n- [ ] Supervisor acceptance signed off`,
  },
  {
    id: "formula-guide",
    label: "Formula Field Guide",
    desc: "Equation card, worked example, parameter table and checks.",
    tags: "formulas,calculations",
    title: "Practical Textile Formula Field Guide",
    summary:
      "Quick reference equation, units and shop-floor calculation checklist.",
    body: `# Purpose\nExplain when engineers and supervisors apply this formula.\n\n:::formula Yarn Count to Tex | Tex = 590.5 / Ne | tex\n\n:::callout tip Unit check\nAlways verify conditioned moisture regain before recording final count.\n:::\n\n## Worked Parameters\n| Parameter | Example | Units |\n| --- | --- | --- |\n| Input Ne | 30 | Ne |\n| Output Tex | 19.68 | tex |\n\n## Related Links\n- [[formula:F1|F1 · Cotton count to Tex]]`,
  },
  {
    id: "fault-analysis",
    label: "Fault & Quality Note",
    desc: "Root-cause breakdown, warning callout and corrective checklist.",
    tags: "quality,faults",
    title: "Defect Root-Cause & Prevention Note",
    summary:
      "Diagnostic checklist covering symptoms, root causes and preventive checks.",
    body: `:::callout warn Severity notice\nQuarantine affected lots before cutting or dispatch until QA clears re-inspection.\n:::\n\n## Symptoms & Root Cause\nDescribe visual defect markers, test results and upstream triggers.\n\n## Corrective Checklist\n- [ ] Check raw material lot traceability\n- [ ] Inspect machine settings and wear parts\n- [ ] Update shift inspection record`,
  },
];

const BLOCK_SNIPPETS = {
  callout: ":::callout tip Key takeaway\nWrite helpful guidance here.\n:::",
  warn: ":::callout warn Quality / Safety Note\nImportant warning details.\n:::",
  kpis: ":::kpis\n100% | Metric A\n24 h | Metric B\n:::",
  steps: ":::steps\nFirst step\nSecond step\nThird step\n:::",
  checklist: "- [x] Verified item\n- [ ] Pending check",
  formula: ":::formula Formula name | Output = Input × Factor | units",
  details: ":::details Expandable notes\nAdditional details live here.\n:::",
  tabs: ":::tabs\n=== Overview\nFirst tab content.\n=== Checks\nSecond tab content.\n:::",
  table: "| Parameter | Value | Notes |\n| --- | --- | --- |\n| Spec | — | — |",
  image: ":::image /link-image.png | Figure caption",
  badge: "[[badge:Verified|good]]",
  user: "[[user:username]]",
};

function wrapSel(area, before, after = before, placeholder = "text") {
  const s = area.selectionStart ?? area.value.length;
  const e = area.selectionEnd ?? s;
  const picked = area.value.slice(s, e) || placeholder;
  area.setRangeText(before + picked + after, s, e, "select");
  area.focus();
  area.setSelectionRange(s + before.length, s + before.length + picked.length);
  area.dispatchEvent(new Event("input"));
}

function insertBlock(area, snippet) {
  const s = area.selectionStart ?? area.value.length;
  const e = area.selectionEnd ?? s;
  const lead = s > 0 && area.value[s - 1] !== "\n" ? "\n\n" : "";
  const tail = e < area.value.length && area.value[e] !== "\n" ? "\n" : "";
  area.setRangeText(`${lead}${snippet}${tail}`, s, e, "end");
  area.focus();
  area.dispatchEvent(new Event("input"));
}

function openJournalEditor(
  host,
  { initial = null, groups = [], access, onSaved, onCancel },
) {
  const wrap = el("section", "jrn-editor-card");
  const head = el("div", "jrn-editor-head");
  head.append(
    el("strong", "", initial?.slug ? "Edit article" : "Write new article"),
  );
  const closeBtn = el("button", "lib-btn quiet", "Close");
  closeBtn.type = "button";
  closeBtn.onclick = onCancel;
  head.append(closeBtn);

  const form = el("form", "jrn-editor-form");
  const titleIn = el("input", "jrn-title-input");
  titleIn.placeholder = "Article headline…";
  titleIn.required = true;
  titleIn.maxLength = 140;
  titleIn.value = initial?.title || "";

  const sumIn = el("input");
  sumIn.placeholder = "One-line summary (shown on feed and cards)…";
  sumIn.maxLength = 280;
  sumIn.value = initial?.summary || "";

  const metaRow = el("div", "jrn-meta-inputs");
  const tagsIn = el("input");
  tagsIn.placeholder = "Tags (comma-separated, e.g. spinning, quality)";
  tagsIn.value = (initial?.tags || []).join(", ");
  const grpSel = el("select");
  grpSel.add(new Option("General articles (no group)", ""));
  for (const g of groups) grpSel.add(new Option(`Group: ${g.name}`, g.slug));
  if (initial?.groupSlug) grpSel.value = initial.groupSlug;
  const visSel = el("select");
  visSel.setAttribute("aria-label", "Article privacy");
  visSel.add(new Option("Public", "public"));
  visSel.add(new Option("Members only", "members"));
  visSel.add(new Option("Private", "private"));
  visSel.value = initial?.visibility || "public";
  metaRow.append(tagsIn, grpSel, visSel);

  let coverData = initial?.coverData || null;
  const coverRow = el("div", "jrn-cover-row");
  const coverIn = el("input", "wt-sup-sr");
  coverIn.type = "file";
  coverIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  const coverBtn = el(
    "button",
    "lib-btn quiet",
    coverData ? "Change cover" : "Add cover image",
  );
  coverBtn.type = "button";
  coverBtn.onclick = () => coverIn.click();
  const coverState = el(
    "small",
    "lib-muted",
    coverData ? "Cover attached" : "Optional 16:9 image (max 1.5 MB)",
  );
  const coverClear = el("button", "lib-btn quiet", "Remove cover");
  coverClear.type = "button";
  coverClear.hidden = !coverData;
  coverClear.onclick = () => {
    coverData = null;
    coverIn.value = "";
    coverState.textContent = "Cover removed";
    coverClear.hidden = true;
  };
  coverIn.onchange = async () => {
    try {
      coverData = await readImg(coverIn.files?.[0]);
      coverState.textContent = coverIn.files?.[0]?.name || "Cover attached";
      coverClear.hidden = !coverData;
    } catch (err) {
      coverState.textContent = err.message;
    }
  };
  coverRow.append(coverBtn, coverIn, coverClear, coverState);

  const area = document.createElement("textarea");
  area.className = "jrn-textarea";
  area.rows = 14;
  area.maxLength = 16000;
  area.required = true;
  area.placeholder =
    "Write with rich wiki syntax (# Heading, **bold**, :::callout, :::kpis, :::steps, :::formula, | tables |, [[campus:denim|Denim mill]])…";
  area.value = initial?.body || "";

  const preview = el("article", "lib-mat-article jrn-preview");
  preview.hidden = true;

  const toolbar = el("div", "lib-ed-toolbar");
  const tools = el("div", "lib-ed-tools");
  const addT = (lbl, tip, fn) => {
    const b = el("button", "lib-ed-btn", lbl);
    b.type = "button";
    b.title = tip;
    b.onclick = fn;
    tools.append(b);
  };
  addT("H2", "Heading 2", () => insertBlock(area, "## Section heading"));
  addT("B", "Bold", () => wrapSel(area, "**", "**", "bold"));
  addT("I", "Italic", () => wrapSel(area, "*", "*", "italic"));
  addT("Hi", "Highlight", () => wrapSel(area, "==", "==", "highlight"));
  addT("`", "Code", () => wrapSel(area, "`", "`", "code"));
  addT("Link", "Link", () => wrapSel(area, "[", "](https://)", "label"));
  addT("[[]]", "Wiki link", () =>
    wrapSel(area, "[[", "|Label]]", "campus:denim"),
  );
  const blockSel = el("select", "lib-ed-block-menu");
  blockSel.add(new Option("+ Block", ""));
  for (const k of Object.keys(BLOCK_SNIPPETS)) blockSel.add(new Option(k, k));
  blockSel.onchange = () => {
    const k = blockSel.value;
    blockSel.value = "";
    if (k) insertBlock(area, BLOCK_SNIPPETS[k]);
  };
  tools.append(blockSel);

  const modes = el("div", "lib-ed-modes");
  let mode = "write";
  const bodyGrid = el("div", "jrn-split");
  const setMode = (m) => {
    mode = m;
    for (const btn of modes.children)
      btn.setAttribute("aria-selected", String(btn.dataset.mode === m));
    bodyGrid.classList.toggle("is-split", m === "split");
    area.hidden = m === "preview";
    preview.hidden = m === "write";
    if (m !== "write") renderArticleBlocks(preview, area.value);
  };
  for (const [m, lbl] of [
    ["write", "Write"],
    ["split", "Split"],
    ["preview", "Preview"],
  ]) {
    const b = el("button", "lib-ed-mode", lbl);
    b.type = "button";
    b.dataset.mode = m;
    b.onclick = () => setMode(m);
    modes.append(b);
  }
  toolbar.append(tools, modes);
  bodyGrid.append(area, preview);

  const stats = el("small", "lib-muted jrn-word-stat");
  const syncStats = () => {
    const words = area.value.trim().split(/\s+/).filter(Boolean).length;
    stats.textContent = `${words} words · ${readMins(area.value)} min read`;
    if (mode === "split") renderArticleBlocks(preview, area.value);
  };
  area.addEventListener("input", syncStats);
  syncStats();
  setMode("write");

  const foot = el("div", "jrn-editor-foot");
  const msg = el("small", "lib-muted");
  const draftBtn = el("button", "lib-btn quiet", "Save draft");
  draftBtn.type = "button";
  const pubBtn = el(
    "button",
    "lib-btn",
    access.isAdmin || access.canModerate ? "Publish now" : "Submit for review",
  );
  pubBtn.type = "submit";
  foot.append(stats, msg, draftBtn, pubBtn);

  const submit = async (status) => {
    msg.textContent = "Saving…";
    try {
      const res = await apiJson("/api/social/articles", {
        slug: initial?.slug || "",
        title: titleIn.value.trim(),
        summary: sumIn.value.trim(),
        tags: tagsIn.value,
        groupSlug: grpSel.value,
        visibility: visSel.value,
        coverData,
        body: area.value.trim(),
        status,
      });
      await onSaved?.(res.article);
    } catch (err) {
      msg.textContent = err.message;
    }
  };
  draftBtn.onclick = () => submit("draft");
  form.onsubmit = (e) => {
    e.preventDefault();
    submit(access.isAdmin || access.canModerate ? "published" : "pending");
  };

  form.append(titleIn, sumIn, metaRow, coverRow, toolbar, bodyGrid, foot);
  wrap.append(head, form);
  host.replaceChildren(wrap);
  titleIn.focus();
}

function articleCard(a, { featured = false, access, onRefresh }) {
  const card = el("article", `jrn-card${featured ? " is-featured" : ""}`);
  if (a.coverData) {
    const coverLink = el("a", "jrn-card-cover");
    coverLink.href = `/articles/${encodeURIComponent(a.slug)}`;
    const img = document.createElement("img");
    img.src = a.coverData;
    img.alt = a.title;
    img.loading = "lazy";
    coverLink.append(img);
    card.append(coverLink);
  }
  const body = el("div", "jrn-card-body");
  const top = el("div", "ppl-post-meta");
  if (a.status !== "published")
    top.append(el("span", "lib-status-tag", a.status));
  top.append(el("span", "lib-code-tag", `${readMins(a.body)} MIN READ`));
  if (a.groupSlug) top.append(el("span", "ppl-tag", `#${a.groupSlug}`));
  const link = el("a", "jrn-card-title", a.title);
  link.href = `/articles/${encodeURIComponent(a.slug)}`;
  body.append(top, link, el("p", "jrn-card-sum", a.summary || ""));
  if (a.tags?.length) {
    const tags = el("div", "ppl-tags");
    a.tags
      .slice(0, 4)
      .forEach((t) => tags.append(el("span", "ppl-tag", `#${t}`)));
    body.append(tags);
  }
  const foot = el("div", "jrn-card-foot");
  const author =
    String(a.author || "").toLowerCase() === "system"
      ? el("span", "ppl-author-sys", "System")
      : Object.assign(el("a", "lib-wiki-link", a.author), {
          href: `/people/${encodeURIComponent(String(a.author).toLowerCase())}`,
        });
  const meta = el("span", "ppl-post-meta");
  meta.append(
    author,
    el(
      "span",
      "",
      `· ${fmtDate(a.updatedAt || a.at)} · ♥ ${a.likes?.length ?? 0} · 💬 ${a.comments?.length ?? 0}`,
    ),
  );
  foot.append(meta);
  if ((access.isAdmin || access.canModerate) && a.status !== "published") {
    const app = el("button", "lib-btn is-approve-btn", "Publish");
    app.type = "button";
    app.onclick = async () => {
      await apiJson(
        `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
        {
          action: "approve",
        },
      );
      onRefresh();
    };
    foot.append(app);
  }
  body.append(foot);
  card.append(body);
  return card;
}

export async function renderJournalView(main, access, slug = "") {
  const { groups = [] } = await apiJson("/api/social/groups").catch(() => ({
    groups: [],
  }));

  // Dedicated full-page focused editor: /articles/new and /articles/:slug/edit
  const isNew = slug === "new";
  const isEdit = slug.endsWith("/edit");
  if (isNew || isEdit) {
    if (!access.signedIn) {
      document.title = "Sign in to write — Works Tour Articles";
      const gate = el("div", "ppl-card jrn-page-editor");
      gate.append(
        el("h1", "", "Sign in to write an article"),
        el(
          "p",
          "lib-muted",
          "Create a free account to publish case studies, formula guides and field notes.",
        ),
      );
      const btn = el("button", "lib-btn", "Log in");
      btn.type = "button";
      btn.onclick = () =>
        openAuthModal({ mode: "login", onSignedIn: () => location.reload() });
      const back = el("a", "lib-btn quiet", "← Back to Articles");
      back.href = "/articles";
      const row = el("div", "ppl-row-actions");
      row.append(btn, back);
      gate.append(row);
      main.replaceChildren(gate);
      return;
    }
    let initial = null;
    if (isEdit) {
      const targetSlug = slug.slice(0, -"/edit".length);
      const { article } = await apiJson(
        `/api/social/articles/${encodeURIComponent(targetSlug)}`,
      ).catch(() => ({ article: null }));
      if (!article) {
        const back = el("a", "lib-btn quiet", "← Back to Articles");
        back.href = "/articles";
        main.replaceChildren(el("p", "lib-muted", "Article not found."), back);
        return;
      }
      initial = article;
      document.title = `Edit: ${article.title} — Works Tour Articles`;
    } else {
      const sp = new URLSearchParams(location.search);
      const tplId = sp.get("template") || "";
      const grpSlug = sp.get("group") || "";
      const found = TEMPLATES.find((t) => t.id === tplId);
      if (found)
        initial = {
          title: found.title,
          summary: found.summary,
          tags: found.tags.split(","),
          body: found.body,
          groupSlug: grpSlug,
        };
      else if (grpSlug) initial = { groupSlug: grpSlug };
      document.title = "New article — Works Tour Articles";
    }
    const pageWrap = el("div", "jrn-page-editor");
    const back = el("a", "lib-btn quiet", "← Back to Articles");
    back.href =
      isEdit && initial?.slug
        ? `/articles/${encodeURIComponent(initial.slug)}`
        : "/articles";
    const editorHost = el("div");
    pageWrap.append(back, editorHost);
    main.replaceChildren(pageWrap);
    openJournalEditor(editorHost, {
      initial,
      groups,
      access,
      onSaved: (saved) => {
        if (saved?.slug)
          location.href = `/articles/${encodeURIComponent(saved.slug)}`;
        else location.href = "/articles";
      },
      onCancel: () => {
        location.href =
          isEdit && initial?.slug
            ? `/articles/${encodeURIComponent(initial.slug)}`
            : "/articles";
      },
    });
    return;
  }

  if (slug) {
    const { article } = await apiJson(
      `/api/social/articles/${encodeURIComponent(slug)}`,
    );
    document.title = `${article.title} — Works Tour Articles`;
    const isMod = Boolean(access.isAdmin || access.canModerate);
    const isAuthor = Boolean(
      access.username && article.author === access.username,
    );
    const reader = el("div", "jrn-reader-layout");
    const mainCol = el("div", "jrn-reader-main");
    const hero = el("section", "jrn-reader-hero");
    const by =
      String(article.author || "").toLowerCase() === "system"
        ? el("span", "ppl-author-sys", "System")
        : Object.assign(el("a", "lib-wiki-link", article.author), {
            href: `/people/${encodeURIComponent(article.author.toLowerCase())}`,
          });
    const meta = el("div", "ppl-post-meta");
    meta.append(
      el("span", "lib-status-tag", article.status),
      el("span", "lib-code-tag", `${readMins(article.body)} MIN READ`),
      document.createTextNode("By "),
      by,
      el("span", "", `· ${fmtDate(article.updatedAt || article.at)}`),
    );
    hero.append(meta, el("h1", "", article.title));
    if (article.summary) hero.append(el("p", "jrn-lead", article.summary));
    if (article.tags?.length) {
      const tags = el("div", "ppl-tags");
      article.tags.forEach((t) => tags.append(el("span", "ppl-tag", `#${t}`)));
      hero.append(tags);
    }

    const bodyCard = el("article", "lib-mat-article jrn-article-body");
    if (article.coverData)
      bodyCard.append(makeFramedImage(article.coverData, article.title));
    const prose = el("div");
    renderArticleBlocks(prose, article.body);
    bodyCard.append(prose);

    const acts = el("div", "lib-inline-mod");
    const likeBtn = el("button", "", `♥ ${article.likes?.length ?? 0}`);
    likeBtn.type = "button";
    likeBtn.onclick = async () => {
      if (!access.signedIn)
        return openAuthModal({
          mode: "login",
          onSignedIn: () => location.reload(),
        });
      await apiJson(
        `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
        { action: "like" },
      );
      location.reload();
    };
    acts.append(likeBtn);
    if (isMod && article.status !== "published") {
      const pub = el("button", "is-approve", "Approve & Publish");
      pub.type = "button";
      pub.onclick = async () => {
        await apiJson(
          `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
          { action: "approve" },
        );
        location.reload();
      };
      acts.append(pub);
    }
    if (isMod && article.status !== "rejected") {
      const rej = el("button", "is-reject", "Reject");
      rej.type = "button";
      rej.onclick = async () => {
        await apiJson(
          `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
          { action: "reject" },
        );
        location.reload();
      };
      acts.append(rej);
    }
    if (isMod || (isAuthor && article.status !== "published")) {
      const ed = el("a", "lib-btn quiet", "Edit");
      ed.href = `/articles/${encodeURIComponent(article.slug)}/edit`;
      const del = el("button", "is-delete", "Delete");
      del.type = "button";
      del.onclick = async () => {
        if (!window.confirm("Delete this article?")) return;
        await apiJson(
          `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
          { action: "delete" },
        );
        location.href = "/articles";
      };
      acts.append(ed, del);
    }
    acts.append(createShareBar({ url: location.href, title: article.title }));

    const commentsSec = el("section", "jrn-comments");
    commentsSec.append(
      el(
        "h2",
        "lib-section-title",
        `Comments (${article.comments?.length ?? 0})`,
      ),
    );
    (article.comments ?? []).forEach((c, idx) => {
      const row = el("div", "ppl-comment");
      const aLink =
        String(c.author || "").toLowerCase() === "system"
          ? el("span", "ppl-author-sys", "System")
          : Object.assign(el("a", "lib-wiki-link", c.author), {
              href: `/people/${encodeURIComponent(c.author.toLowerCase())}`,
            });
      row.append(
        aLink,
        el("small", "lib-muted", ` · ${fmtDate(c.at)}`),
        el("div", "", c.text),
        buildReactionBar({
          comment: c,
          index: idx,
          access,
          compact: true,
          onRequireLogin: () =>
            openAuthModal({
              mode: "login",
              onSignedIn: () => location.reload(),
            }),
          onReact: async ({ commentId, index, emoji }) => {
            await apiJson(
              `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
              { action: "react", commentId, index, emoji },
            );
            location.reload();
          },
        }),
      );
      commentsSec.append(row);
    });
    const cForm = el("form", "ppl-chat-form");
    const cIn = el("input");
    cIn.placeholder = access.signedIn
      ? "Write a comment…"
      : "Log in to comment…";
    cIn.disabled = !access.signedIn;
    const cBtn = el("button", "lib-btn", "Post");
    cBtn.type = "submit";
    cBtn.disabled = !access.signedIn;
    cForm.append(cIn, cBtn);
    cForm.onsubmit = async (ev) => {
      ev.preventDefault();
      if (!cIn.value.trim()) return;
      await apiJson(
        `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
        { action: "comment", text: cIn.value.trim() },
      );
      location.reload();
    };
    commentsSec.append(cForm);

    const back = el("a", "lib-btn quiet", "← All articles");
    back.href = "/articles";
    mainCol.append(back, hero, bodyCard, acts, commentsSec);

    const toc = el("aside", "jrn-toc");
    toc.append(el("strong", "lib-kicker", "ON THIS PAGE"));
    const headings = [...prose.querySelectorAll("h2, h3, h4")];
    if (headings.length) {
      headings.forEach((h, i) => {
        h.id = h.id || `sec-${i}`;
        const a = el("a", "", h.textContent);
        a.href = `#${h.id}`;
        toc.append(a);
      });
    } else toc.append(el("small", "lib-muted", "Single-section article"));
    reader.append(mainCol, toc);
    main.replaceChildren(reader);
    return;
  }

  // ---- /articles Front Page ----
  document.title = "Articles — Works Tour";
  const hero = el("section", "jrn-hero");
  const heroRow = el("div", "ppl-hero-row");
  const left = el("div");
  left.append(
    el("span", "lib-kicker", "WORKS TOUR PUBLICATIONS"),
    el("h1", "", "Articles"),
    el(
      "p",
      "",
      "Case studies, formula field guides, quality diagnostics and peer-reviewed mill notes.",
    ),
  );
  const writeBtn = el(
    "a",
    "lib-btn",
    access.signedIn ? "+ Write article" : "Log in to write",
  );
  writeBtn.href = "/articles/new";
  if (!access.signedIn) {
    writeBtn.onclick = (e) => {
      e.preventDefault();
      openAuthModal({
        mode: "login",
        onSignedIn: () => (location.href = "/articles/new"),
      });
    };
  }
  heroRow.append(left, writeBtn);
  hero.append(heroRow);

  const contentHost = el("div");
  let allArticles = [];

  const drawList = () => {
    const q = searchIn.value.trim().toLowerCase();
    const st = statusSel.value;
    const shown = allArticles.filter(
      (a) =>
        (!st || a.status === st) &&
        (!q ||
          `${a.title} ${a.summary} ${a.author} ${(a.tags || []).join(" ")}`
            .toLowerCase()
            .includes(q)),
    );
    contentHost.replaceChildren();
    if (!shown.length) {
      const empty = el("div", "jrn-empty");
      empty.append(
        el(
          "h3",
          "",
          allArticles.length
            ? "No matching articles"
            : "Start publishing Articles",
        ),
        el(
          "p",
          "lib-muted",
          allArticles.length
            ? "Adjust your search or status filter."
            : "Pick a structured template below to publish the first rich article in 1 click.",
        ),
      );
      const tplGrid = el("div", "ppl-grid");
      for (const t of TEMPLATES) {
        const card = el("button", "jrn-tpl-card");
        card.type = "button";
        card.append(
          el("span", "lib-code-tag", "TEMPLATE"),
          el("strong", "", t.label),
          el("small", "lib-muted", t.desc),
        );
        card.onclick = () => {
          location.href = `/articles/new?template=${encodeURIComponent(t.id)}`;
        };
        tplGrid.append(card);
      }
      empty.append(tplGrid);
      contentHost.append(empty);
      return;
    }
    contentHost.append(
      articleCard(shown[0], { featured: true, access, onRefresh: load }),
    );
    if (shown.length > 1) {
      const grid = el("div", "jrn-grid");
      shown
        .slice(1)
        .forEach((a) =>
          grid.append(
            articleCard(a, { featured: false, access, onRefresh: load }),
          ),
        );
      contentHost.append(grid);
    }
  };

  const load = async () => {
    const data = await apiJson("/api/social/articles");
    allArticles = data.articles || [];
    drawList();
  };
  const toolbar = el("div", "lib-list-toolbar");
  const searchIn = el("input");
  searchIn.type = "search";
  searchIn.placeholder = "Search articles, tags or authors…";
  const statusSel = el("select");
  for (const [v, l] of [
    ["", "All statuses"],
    ["published", "Published"],
    ["pending", "Pending review"],
    ["draft", "Drafts"],
  ])
    statusSel.add(new Option(l, v));
  toolbar.append(searchIn, statusSel);
  searchIn.oninput = drawList;
  statusSel.onchange = drawList;
  main.replaceChildren(hero, toolbar, contentHost);
  await load();
}
