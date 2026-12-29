// Threaded Discussion feed & compact combined composer for /library pages.
// Public visitors must enter Name + Email (kept private on the server).
import {
  LOG_LABELS,
  fmtShortDate,
  renderHistoryTab,
  visibleDiffEntries,
} from "./library-history.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 1_500_000)
      return reject(new Error("File must be 1.5 MB or smaller."));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function initialsOf(name) {
  const parts = String(name || "V")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return ((parts[0]?.[0] || "V") + (parts[1]?.[0] || "")).toUpperCase();
}

function postCard(post, { onReply, isReply = false } = {}) {
  const card = el(
    "article",
    isReply ? "lib-post-card is-reply" : "lib-post-card",
  );
  const row = el("div", "lib-post-row");
  row.append(el("span", "lib-avatar", initialsOf(post.author)));

  const col = el("div", "lib-post-main");
  const meta = el("div", "lib-post-meta");
  meta.append(
    el("strong", "", post.author),
    el(
      "span",
      `lib-kind-chip kind-${post.kind}`,
      LOG_LABELS[post.kind] || post.kind.toUpperCase(),
    ),
  );
  if (post.status !== "approved")
    meta.append(el("span", "lib-status-tag", post.status));
  if (post.at) meta.append(el("span", "lib-post-time", fmtShortDate(post.at)));
  if (onReply && !isReply) {
    const rep = el("button", "lib-reply-btn", "Reply");
    rep.type = "button";
    rep.onclick = () => onReply(post);
    meta.append(rep);
  }
  col.append(meta);
  if (post.title && post.title !== "Materials article update")
    col.append(el("h4", "lib-post-title", post.title));
  col.append(el("p", "lib-post-body", post.body));
  if (post.mediaData) {
    if (post.mediaData.startsWith("data:image/")) {
      const img = document.createElement("img");
      img.src = post.mediaData;
      img.alt = post.mediaCaption || post.title || "Attachment";
      img.loading = "lazy";
      col.append(img);
    } else {
      const dl = el(
        "a",
        "lib-attach-link",
        `Attachment: ${post.mediaCaption || "Download file"}`,
      );
      dl.href = post.mediaData;
      dl.download = (post.mediaCaption || "attachment").replace(
        /[^\w.-]/g,
        "_",
      );
      col.append(dl);
    }
  }
  const diffs = visibleDiffEntries(post.proposedChanges);
  if (diffs.length) {
    const pre = el("dl", "lib-diff");
    for (const [k, v] of diffs)
      pre.append(el("dt", "lib-kicker", k), el("dd", "", String(v)));
    col.append(pre);
  }
  if (post.moderatorNote)
    col.append(el("small", "lib-muted", `Moderator: ${post.moderatorNote}`));
  row.append(col);
  card.append(row);
  return card;
}

export function renderCommunityTab({
  kind,
  type,
  id,
  posts,
  changelogs = [],
  access,
  onPosted,
}) {
  if (kind === "history") return renderHistoryTab(posts, changelogs);

  const wrap = el("div", "lib-community-wrap");
  const signedIn = access.signedIn || access.isAdmin;
  let replyToId = null;

  const listHost = el("div", "lib-post-list");
  const byId = new Set(posts.map((p) => p.id));
  const repliesByParent = new Map();
  const roots = [];
  for (const p of posts) {
    if (p.replyTo && byId.has(p.replyTo)) {
      if (!repliesByParent.has(p.replyTo)) repliesByParent.set(p.replyTo, []);
      repliesByParent.get(p.replyTo).push(p);
    } else roots.push(p);
  }

  const form = el("form", "lib-post-form is-compact");
  const replyBanner = el("div", "lib-replying-chip");
  replyBanner.hidden = true;
  const replyLabel = el("span", "");
  const replyCancel = el("button", "lib-reply-clear", "×");
  replyCancel.type = "button";
  replyCancel.setAttribute("aria-label", "Cancel reply");
  replyCancel.onclick = () => {
    replyToId = null;
    replyBanner.hidden = true;
  };
  replyBanner.append(replyLabel, replyCancel);

  const publicIdRow = el("div", "lib-public-id-row");
  const nameIn = el("input", "lib-inline-input");
  Object.assign(nameIn, {
    name: "authorName",
    maxLength: 60,
    required: !signedIn,
    autocomplete: "name",
    placeholder: "Your name *",
  });
  nameIn.setAttribute("aria-label", "Your name (required)");
  const emailIn = el("input", "lib-inline-input");
  Object.assign(emailIn, {
    name: "authorEmail",
    type: "email",
    maxLength: 160,
    required: !signedIn,
    autocomplete: "email",
    placeholder: "Your email * (private)",
  });
  emailIn.setAttribute("aria-label", "Your email (required, kept private)");
  publicIdRow.append(nameIn, emailIn);

  const composeRow = el("div", "lib-compose-row");
  const bodyIn = el("textarea");
  Object.assign(bodyIn, {
    name: "body",
    rows: 2,
    required: true,
    maxLength: 3000,
    placeholder: "Write a comment, suggestion, edit note or feedback…",
  });
  bodyIn.setAttribute("aria-label", "Message");
  const submit = el("button", "lib-btn lib-compose-send", "Send");
  submit.type = "submit";
  composeRow.append(bodyIn, submit);

  const startReply = (post) => {
    replyToId = post.id;
    replyLabel.textContent = `Replying to ${post.author}`;
    replyBanner.hidden = false;
    form.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    (signedIn ? bodyIn : nameIn).focus();
  };

  if (!roots.length) {
    listHost.append(
      el("p", "lib-muted lib-empty-note", "No comments yet — start below."),
    );
  } else {
    for (const root of roots) {
      const thread = el("div", "lib-thread");
      thread.append(postCard(root, { onReply: startReply }));
      const kids = (repliesByParent.get(root.id) ?? []).sort((a, b) =>
        a.at.localeCompare(b.at),
      );
      if (kids.length) {
        const repList = el("div", "lib-reply-list");
        for (const kid of kids)
          repList.append(postCard(kid, { isReply: true }));
        thread.append(repList);
      }
      listHost.append(thread);
    }
  }

  const fileIn = el("input", "sr-only");
  fileIn.type = "file";
  fileIn.accept =
    "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,text/csv,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/zip";
  const tools = el("div", "lib-compose-tools");
  const attachBtn = el("button", "lib-tool-pill", "+ Attachment");
  attachBtn.type = "button";
  attachBtn.onclick = () => fileIn.click();
  const fileChip = el("button", "lib-tool-pill is-active");
  fileChip.type = "button";
  fileChip.hidden = true;
  fileChip.onclick = () => {
    fileIn.value = "";
    fileChip.hidden = true;
    attachBtn.hidden = false;
  };
  fileIn.onchange = () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    fileChip.textContent = `${f.name.slice(0, 22)} ×`;
    fileChip.hidden = false;
    attachBtn.hidden = true;
  };
  tools.append(attachBtn, fileIn, fileChip);

  const msg = el("p", "lib-msg");
  msg.setAttribute("role", "status");
  tools.append(msg);

  if (!signedIn) form.append(replyBanner, publicIdRow, composeRow, tools);
  else form.append(replyBanner, composeRow, tools);

  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    msg.classList.remove("err");
    msg.textContent = "Sending…";
    try {
      const fd = new FormData(form);
      const body = String(fd.get("body") || "");
      const file = fileIn.files?.[0];
      const mediaData = file ? await readFileAsDataUrl(file) : null;
      const isImage = Boolean(file?.type?.startsWith("image/"));
      const postKind = !signedIn
        ? "feedback"
        : mediaData && isImage
          ? "media"
          : "discussion";
      const res = await fetch(
        `/api/library/item/${encodeURIComponent(type)}/${encodeURIComponent(id)}/post`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: postKind,
            title: "",
            body,
            replyTo: replyToId || "",
            authorName: String(fd.get("authorName") || ""),
            authorEmail: String(fd.get("authorEmail") || ""),
            mediaData,
            mediaCaption: file ? file.name.slice(0, 120) : "",
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed.");
      form.reset();
      replyToId = null;
      replyBanner.hidden = true;
      fileIn.value = "";
      fileChip.hidden = true;
      attachBtn.hidden = false;
      msg.textContent = json.message || "Submitted.";
      await onPosted();
    } catch (err) {
      msg.classList.add("err");
      msg.textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };

  wrap.append(listHost, form);
  return wrap;
}
