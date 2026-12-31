// Content & References tab controller for /library entity pages.
// Article defaults, block rendering, commercial models, sample records and
// citations live in library-dossier.js.
import {
  buildDossier,
  defaultArticle,
  renderArticleBlocks,
} from "./library-dossier.js";
import { openAuthModal } from "./auth-modal.js";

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

export function renderMaterialsTab({
  type,
  id,
  item,
  code,
  posts,
  access,
  extraPages = [],
  onPosted,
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
  const area = document.createElement("textarea");
  area.name = "article";
  area.rows = 12;
  area.maxLength = 8000;
  area.required = true;
  area.value = activeText;
  area.setAttribute("aria-label", "Content article text");

  const foot = el("div", "lib-mat-editor-foot");
  const summaryIn = document.createElement("input");
  summaryIn.name = "summary";
  summaryIn.maxLength = 240;
  summaryIn.placeholder = "Edit summary";
  summaryIn.setAttribute("aria-label", "Edit summary");
  const cancelBtn = el("button", "lib-btn quiet", "Cancel");
  cancelBtn.type = "button";
  const saveBtn = el("button", "lib-btn", "Submit update");
  saveBtn.type = "submit";
  foot.append(summaryIn, cancelBtn, saveBtn);

  const msg = el("p", "lib-msg");
  msg.setAttribute("role", "status");
  form.append(area, foot, msg);

  editBtn.onclick = () => {
    if (!signedIn) {
      openAuthModal({ mode: "login", onSignedIn: onPosted });
      return;
    }
    const opening = form.hidden;
    form.hidden = !opening;
    articleCard.hidden = opening;
    editBtn.textContent = opening ? "View content" : "Edit content";
    if (opening) area.focus();
  };
  cancelBtn.onclick = () => {
    form.hidden = true;
    articleCard.hidden = false;
    editBtn.textContent = "Edit content";
    msg.textContent = "";
    msg.classList.remove("err");
  };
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
      form.hidden = true;
      articleCard.hidden = false;
      editBtn.textContent = "Edit content";
      await onPosted();
    } catch (err) {
      msg.classList.add("err");
      msg.textContent = err.message;
    } finally {
      saveBtn.disabled = false;
    }
  };

  wrap.append(toolbar, articleCard, form, buildDossier(type, item));
  const stops = [];
  if (extraPages.length) {
    const folds = el("div", "lib-ov-folds wt-folds");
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
