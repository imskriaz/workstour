// Content & References tab controller for /library entity pages.
// Article defaults, block rendering, commercial models, sample records and
// citations live in library-dossier.js.
import {
  buildDossier,
  defaultArticle,
  renderArticleBlocks,
} from "./library-dossier.js";
import { openAuthModal } from "./auth-modal.js";
import { buildModBar, fmtShortDate, authorNode } from "./library-history.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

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

function wrapSelection(area, before, after = before, placeholder = "text") {
  const start = area.selectionStart ?? area.value.length;
  const end = area.selectionEnd ?? start;
  const picked = area.value.slice(start, end) || placeholder;
  const next = before + picked + after;
  area.setRangeText(next, start, end, "select");
  area.focus();
  const innerStart = start + before.length;
  area.setSelectionRange(innerStart, innerStart + picked.length);
  area.dispatchEvent(new Event("input"));
}

function prefixLines(area, prefix, numbered = false) {
  const start = area.selectionStart ?? 0;
  const end = area.selectionEnd ?? start;
  const lineStart = area.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const nlAfter = area.value.indexOf("\n", end);
  const lineEnd = nlAfter === -1 ? area.value.length : nlAfter;
  const chunk = area.value.slice(lineStart, lineEnd);
  const replaced = chunk
    .split("\n")
    .map((line, i) => `${numbered ? `${i + 1}. ` : prefix}${line}`)
    .join("\n");
  area.setRangeText(replaced, lineStart, lineEnd, "end");
  area.focus();
  area.dispatchEvent(new Event("input"));
}

function insertBlock(area, snippet) {
  const start = area.selectionStart ?? area.value.length;
  const end = area.selectionEnd ?? start;
  const lead = start > 0 && area.value[start - 1] !== "\n" ? "\n\n" : "";
  const tail = end < area.value.length && area.value[end] !== "\n" ? "\n" : "";
  area.setRangeText(`${lead}${snippet}${tail}`, start, end, "end");
  area.focus();
  area.dispatchEvent(new Event("input"));
}

export function renderMaterialsTab({
  type,
  id,
  item,
  code,
  posts,
  access,
  extraPages = [],
  onPosted,
  onEditingChange,
}) {
  const wrap = el("section", "lib-mat-wrap");
  const signedIn = access.signedIn || access.isAdmin;
  const approvedRevs = posts.filter(
    (p) =>
      p.status === "approved" &&
      typeof p.proposedChanges?.materialArticle === "string" &&
      p.proposedChanges.materialArticle.trim(),
  );
  const pendingRevs = posts.filter(
    (p) =>
      p.status === "pending" &&
      typeof p.proposedChanges?.materialArticle === "string" &&
      p.proposedChanges.materialArticle.trim(),
  );
  const latestApproved = approvedRevs[0] ?? null;
  const activeText = latestApproved
    ? latestApproved.proposedChanges.materialArticle
    : defaultArticle(type, item, code);

  const toolbar = el("div", "lib-mat-bar");
  const meta = el("div", "lib-mat-meta");
  meta.append(
    el(
      "span",
      "lib-status-tag",
      latestApproved
        ? `Rev by ${latestApproved.author} · ${fmtDate(latestApproved.at)}`
        : "Registry baseline",
    ),
  );
  if (pendingRevs.length)
    meta.append(
      el("span", "lib-status-tag", `${pendingRevs.length} pending review`),
    );

  const editBtn = el(
    "button",
    "lib-btn quiet lib-mat-edit-btn",
    signedIn ? "Edit content" : "Log in to edit",
  );
  editBtn.type = "button";
  toolbar.append(meta, editBtn);

  const articleCard = el("article", "lib-mat-article");
  renderArticleBlocks(articleCard, activeText);

  const form = el("form", "lib-mat-editor");
  form.hidden = true;

  const toolRow = el("div", "lib-ed-toolbar");
  toolRow.setAttribute("role", "toolbar");
  toolRow.setAttribute("aria-label", "Wiki formatting tools");
  const toolsGroup = el("div", "lib-ed-tools");

  const area = document.createElement("textarea");
  area.name = "article";
  area.rows = 18;
  area.maxLength = 16000;
  area.required = true;
  area.value = activeText;
  area.setAttribute("aria-label", "Content article text");

  const previewCard = el("article", "lib-mat-article lib-ed-preview");
  previewCard.hidden = true;

  const addTool = (label, title, onClick, cls = "") => {
    const b = el("button", `lib-ed-btn${cls ? ` ${cls}` : ""}`, label);
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.onclick = () => {
      if (!previewCard.hidden) setMode("write");
      onClick();
    };
    toolsGroup.append(b);
  };

  addTool("H1", "Heading 1 (# )", () => prefixLines(area, "# "));
  addTool("H2", "Heading 2 (## )", () => prefixLines(area, "## "));
  addTool("H3", "Heading 3 (### )", () => prefixLines(area, "### "));
  toolsGroup.append(el("span", "lib-ed-sep"));
  addTool(
    "B",
    "Bold (**text**)",
    () => wrapSelection(area, "**", "**", "bold"),
    "is-bold",
  );
  addTool(
    "I",
    "Italic (*text*)",
    () => wrapSelection(area, "*", "*", "italic"),
    "is-italic",
  );
  addTool(
    "S",
    "Strikethrough (~~text~~)",
    () => wrapSelection(area, "~~", "~~", "struck"),
    "is-strike",
  );
  addTool(
    "Hi",
    "Highlight (==text==)",
    () => wrapSelection(area, "==", "==", "highlight"),
    "is-mark",
  );
  addTool("`", "Inline code (`code`)", () =>
    wrapSelection(area, "`", "`", "code"),
  );
  toolsGroup.append(el("span", "lib-ed-sep"));
  addTool("•", "Bullet list (- )", () => prefixLines(area, "- "));
  addTool("1.", "Numbered list (1. )", () => prefixLines(area, "", true));
  addTool("❝", "Blockquote (> )", () => prefixLines(area, "> "));
  addTool("<>", "Code block (```)", () => insertBlock(area, "```\ncode\n```"));
  addTool("⊞", "Insert table", () =>
    insertBlock(
      area,
      "| Parameter | Value | Notes |\n| --- | --- | --- |\n| Spec | — | — |",
    ),
  );
  addTool("―", "Horizontal divider (---)", () => insertBlock(area, "---"));
  toolsGroup.append(el("span", "lib-ed-sep"));
  addTool("Link", "External or internal link", () =>
    wrapSelection(area, "[", "](https://)", "label"),
  );
  addTool("[[]]", "Related wiki link ([[campus:denim|Denim mill]])", () =>
    wrapSelection(area, "[[", "|Label]]", "campus:denim"),
  );
  const blockPicker = el("select", "lib-ed-block-menu");
  blockPicker.setAttribute("aria-label", "Insert rich wiki UI block");
  blockPicker.add(new Option("+ Block", ""));
  const BLOCK_SNIPPETS = {
    callout: ":::callout tip Key takeaway\nWrite helpful guidance here.\n:::",
    warn: ":::callout warn Safety / Quality Note\nImportant warning details.\n:::",
    kpis: ":::kpis\n100 | Metric A\n24 h | Metric B\n:::",
    steps: ":::steps\nFirst step\nSecond step\nThird step\n:::",
    checklist: "- [x] Verified item\n- [ ] Pending check",
    formula: ":::formula Formula name | Output = Input × Factor | units",
    details: ":::details Expandable notes\nAdditional details live here.\n:::",
    tabs: ":::tabs\n=== Overview\nFirst tab content.\n=== Checks\nSecond tab content.\n:::",
    image: ":::image /link-image.png | Figure caption",
    badge: "[[badge:Label|good]]",
    user: "[[user:username]]",
  };
  for (const [k, label] of [
    ["callout", "Callout (info/tip)"],
    ["warn", "Callout (warning)"],
    ["kpis", "KPI strip"],
    ["steps", "Numbered steps"],
    ["checklist", "Checklist"],
    ["formula", "Formula card"],
    ["details", "Collapsible details"],
    ["tabs", "Interactive tabs"],
    ["image", "Framed image"],
    ["badge", "Inline badge"],
    ["user", "User mention"],
  ])
    blockPicker.add(new Option(label, k));
  blockPicker.onchange = () => {
    const key = blockPicker.value;
    blockPicker.value = "";
    if (!key) return;
    if (!previewCard.hidden) setMode("write");
    insertBlock(area, BLOCK_SNIPPETS[key]);
  };
  toolsGroup.append(blockPicker);

  const modeTabs = el("div", "lib-ed-modes");
  modeTabs.setAttribute("role", "tablist");
  const writeTab = el("button", "lib-ed-mode", "Write");
  writeTab.type = "button";
  writeTab.setAttribute("role", "tab");
  const prevTab = el("button", "lib-ed-mode", "Preview");
  prevTab.type = "button";
  prevTab.setAttribute("role", "tab");
  modeTabs.append(writeTab, prevTab);
  toolRow.append(toolsGroup, modeTabs);

  function setMode(next) {
    const previewing = next === "preview";
    writeTab.setAttribute("aria-selected", String(!previewing));
    prevTab.setAttribute("aria-selected", String(previewing));
    area.hidden = previewing;
    previewCard.hidden = !previewing;
    if (previewing) renderArticleBlocks(previewCard, area.value);
    else area.focus();
  }
  writeTab.onclick = () => setMode("write");
  prevTab.onclick = () => setMode("preview");
  setMode("write");

  const foot = el("div", "lib-mat-editor-foot");
  const summaryIn = document.createElement("input");
  summaryIn.name = "summary";
  summaryIn.maxLength = 240;
  summaryIn.placeholder = "Edit summary (what changed and why)";
  summaryIn.setAttribute("aria-label", "Edit summary");
  const cancelBtn = el("button", "lib-btn quiet", "Cancel");
  cancelBtn.type = "button";
  const saveBtn = el("button", "lib-btn", "Submit update");
  saveBtn.type = "submit";
  foot.append(summaryIn, cancelBtn, saveBtn);

  const hint = el(
    "p",
    "lib-ed-hint",
    "Syntax: **bold** · *italic* · ==hi== · `code` · - [x] task · :::callout · :::kpis · :::steps · :::formula · :::details · :::tabs · :::image · [[badge:Text|good]] · [[user:name]]",
  );
  const msg = el("p", "lib-msg");
  msg.setAttribute("role", "status");
  form.append(toolRow, area, previewCard, hint, foot, msg);

  const dossierEl = buildDossier(type, item);
  let foldsEl = null;

  function setEditing(opening) {
    form.hidden = !opening;
    articleCard.hidden = opening;
    dossierEl.hidden = opening;
    if (foldsEl) foldsEl.hidden = opening;
    wrap.classList.toggle("is-editing", opening);
    editBtn.textContent = opening ? "View content" : "Edit content";
    editBtn.setAttribute("aria-pressed", String(opening));
    onEditingChange?.(opening);
    if (opening) {
      setMode("write");
      area.focus();
    } else {
      msg.textContent = "";
      msg.classList.remove("err");
    }
  }

  area.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setEditing(false);
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "b"
    ) {
      event.preventDefault();
      wrapSelection(area, "**", "**", "bold");
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "i"
    ) {
      event.preventDefault();
      wrapSelection(area, "*", "*", "italic");
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k"
    ) {
      event.preventDefault();
      wrapSelection(area, "[", "](https://)", "label");
    }
  });

  editBtn.onclick = () => {
    if (!signedIn) {
      openAuthModal({ mode: "login", onSignedIn: onPosted });
      return;
    }
    setEditing(form.hidden);
  };
  cancelBtn.onclick = () => setEditing(false);
  form.onsubmit = async (event) => {
    event.preventDefault();
    saveBtn.disabled = true;
    msg.classList.remove("err");
    msg.textContent = "Submitting…";
    try {
      const article = area.value.trim();
      if (article.length < 10)
        throw new Error("Please write at least 10 characters.");
      const res = await fetch(
        `/api/library/item/${encodeURIComponent(type)}/${encodeURIComponent(id)}/post`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "edit",
            title: "Materials article update",
            body: summaryIn.value.trim() || `Updated content for ${id}.`,
            proposedChanges: { materialArticle: article },
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not submit revision.");
      msg.textContent = json.message || "Revision submitted.";
      setEditing(false);
      await onPosted();
    } catch (err) {
      msg.classList.add("err");
      msg.textContent = err.message;
    } finally {
      saveBtn.disabled = false;
    }
  };

  wrap.append(articleCard, form, dossierEl);
  if (
    pendingRevs.length &&
    (access.isAdmin ||
      access.canModerate ||
      pendingRevs.some((p) => p.author === access.username))
  ) {
    const revBanner = el("div", "lib-dossier-card");
    revBanner.append(
      el(
        "h3",
        "lib-mat-h2",
        `Pending content revisions (${pendingRevs.length})`,
      ),
    );
    for (const p of pendingRevs) {
      const row = el("div", "lib-ref-item");
      row.append(
        el("strong", "", p.title || "Revision"),
        document.createTextNode(` · ${fmtShortDate(p.at)} · `),
        authorNode(p.author),
      );
      if (p.body) row.append(el("p", "lib-mat-p lib-muted", p.body));
      const modBar = buildModBar(p, access, onPosted);
      if (modBar) row.append(modBar);
      revBanner.append(row);
    }
    wrap.prepend(revBanner);
  }
  wrap.toolbar = toolbar;
  const stops = [];
  if (extraPages.length) {
    const folds = el("div", "lib-ov-folds wt-folds");
    foldsEl = folds;
    extraPages.forEach((p, idx) => {
      const det = el("details", "lib-ov-fold wt-fold");
      det.append(el("summary", "lib-ov-fold-head wt-fold-head", p.title));
      const body = el("div", "lib-ov-fold-body wt-fold-body info-body");
      let loaded = false;
      const mount = () => {
        if (loaded) return;
        loaded = true;
        const nodes = p.draw();
        for (const n of nodes) if (n?.stop) stops.push(n.stop);
        body.append(...nodes);
      };
      det.addEventListener("toggle", () => {
        if (det.open) mount();
      });
      if (idx === 0 && extraPages.length === 1) {
        det.open = true;
        mount();
      }
      det.append(body);
      folds.append(det);
    });
    wrap.append(folds);
  }
  wrap.stops = stops;
  return wrap;
}
