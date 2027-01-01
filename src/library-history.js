// Changelog timeline renderer with inline moderation (Approve/Reject/Delete),
// author Edit/Delete until approved, profile links, and framed image previews.
import { makeFramedImage } from "./share-bar.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export const LOG_LABELS = {
  check: "CHECK",
  accepted: "ACCEPTED",
  software: "SOFTWARE",
  registered: "REGISTERED",
  discussion: "COMMENT",
  media: "MEDIA",
  suggestion: "SUGGESTION",
  edit: "EDIT",
  feedback: "FEEDBACK",
};

const SYSTEM_AUTHORS = new Set([
  "Registry",
  "Library",
  "Project log",
  "admin",
  "system",
  "System",
]);

export function authorNode(author) {
  const name = String(author || "").trim();
  if (!name) return el("span", "", "");
  if (name.toLowerCase() === "system")
    return el("span", "lib-status-tag lib-author-system", "System");
  if (SYSTEM_AUTHORS.has(name) || /\s/.test(name) || name.length > 24)
    return el("span", "", name);
  const a = el("a", "lib-wiki-link", name);
  a.href = `/people/${encodeURIComponent(name.toLowerCase())}`;
  return a;
}

export const fmtShortDate = (iso) => {
  if (!iso) return "";
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return String(iso);
  return new Date(parsed).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export function visibleDiffEntries(diff) {
  if (!diff || typeof diff !== "object") return [];
  return Object.entries(diff).filter(
    ([k]) => !k.startsWith("_") && k !== "materialArticle",
  );
}

export async function runModerationAction(id, payload, onDone, msgEl) {
  try {
    const endpoint =
      payload.scope === "author"
        ? `/api/library/post/${encodeURIComponent(id)}`
        : `/api/library/moderate/${encodeURIComponent(id)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Action failed.");
    await onDone?.();
  } catch (err) {
    if (msgEl) {
      msgEl.textContent = err.message;
      msgEl.classList.add("err");
    }
  }
}

export function buildModBar(entry, access, onDone) {
  if (!entry?.id || !String(entry.id).startsWith("WK-")) return null;
  const canMod = Boolean(access?.isAdmin || access?.canModerate);
  const isAuthor =
    Boolean(access?.username) && entry.author === access.username;
  const canAuthorEdit = isAuthor && entry.status !== "approved";
  if (!canMod && !canAuthorEdit) return null;

  const bar = el("div", "lib-inline-mod");
  const statusMsg = el("span", "lib-muted");

  const mkBtn = (label, cls, fn) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.onclick = fn;
    return b;
  };

  if (canMod && entry.status !== "approved") {
    bar.append(
      mkBtn("Approve", "is-approve", () =>
        runModerationAction(entry.id, { action: "approve" }, onDone, statusMsg),
      ),
    );
  }
  if (canMod && entry.status !== "rejected") {
    bar.append(
      mkBtn("Reject", "is-reject", () =>
        runModerationAction(entry.id, { action: "reject" }, onDone, statusMsg),
      ),
    );
  }
  if (canAuthorEdit || canMod) {
    bar.append(
      mkBtn("Edit", "", async () => {
        const nextBody = window.prompt("Update text:", entry.body || "");
        if (nextBody === null || nextBody.trim().length < 3) return;
        await runModerationAction(
          entry.id,
          { scope: "author", action: "edit", body: nextBody.trim() },
          onDone,
          statusMsg,
        );
      }),
      mkBtn("Delete", "is-delete", () => {
        if (!window.confirm("Delete this entry permanently?")) return;
        runModerationAction(
          entry.id,
          canMod ? { action: "delete" } : { scope: "author", action: "delete" },
          onDone,
          statusMsg,
        );
      }),
    );
  }
  bar.append(statusMsg);
  return bar;
}

function logRow(entry, access, onDone) {
  const det = el("details", "lib-log-item");
  det.dataset.kind = entry.kind;
  if (
    entry.status === "pending" &&
    (access?.isAdmin ||
      access?.canModerate ||
      (access?.username && entry.author === access.username))
  ) {
    det.open = true;
  }
  const sum = el("summary", "lib-log-summary");
  const top = el("div", "lib-log-top");
  top.append(
    el(
      "span",
      `lib-kind-chip kind-${entry.kind}`,
      LOG_LABELS[entry.kind] || entry.kind.toUpperCase(),
    ),
    el(
      "strong",
      "lib-log-title",
      entry.title || (entry.body || "").slice(0, 80) || "Update",
    ),
  );
  const meta = el("div", "lib-log-meta");
  if (entry.date) meta.append(el("span", "", fmtShortDate(entry.date)));
  if (entry.author) meta.append(authorNode(entry.author));
  if (entry.status && entry.status !== "active" && entry.status !== "recorded")
    meta.append(el("span", "lib-status-tag", entry.status));
  sum.append(top);
  if (meta.childElementCount) sum.append(meta);

  const body = el("div", "lib-log-body");
  if (entry.body) body.append(el("p", "lib-post-body", entry.body));
  if (entry.mediaData) {
    if (entry.mediaData.startsWith("data:image/")) {
      body.append(makeFramedImage(entry.mediaData, entry.mediaCaption || ""));
    } else {
      const dl = el(
        "a",
        "lib-attach-link",
        `Attachment: ${entry.mediaCaption || "Download file"}`,
      );
      dl.href = entry.mediaData;
      dl.download = (entry.mediaCaption || "attachment").replace(
        /[^\w.-]/g,
        "_",
      );
      body.append(dl);
    }
  }
  const diffs = visibleDiffEntries(entry.diff);
  if (diffs.length) {
    const dl = el("dl", "lib-diff");
    for (const [k, v] of diffs)
      dl.append(el("dt", "lib-kicker", k), el("dd", "", String(v)));
    body.append(dl);
  }
  if (entry.note) body.append(el("small", "lib-muted", entry.note));
  const modBar = buildModBar(entry, access, onDone);
  if (modBar) body.append(modBar);
  det.append(sum, body);
  return det;
}

export function renderHistoryTab(posts, changelogs = [], access = {}, onDone) {
  const wrap = el("div", "lib-community-wrap");
  const entries = changelogs.length
    ? changelogs
    : posts.map((p) => ({
        id: p.id,
        kind: p.kind,
        author: p.author,
        title: p.title || "",
        body: p.body,
        date: p.at,
        status: p.status,
        diff: p.proposedChanges ?? null,
        note: p.moderatorNote || "",
        mediaData: p.mediaData || null,
        mediaCaption: p.mediaCaption || "",
      }));
  const head = el("div", "lib-log-head");
  head.append(
    el("span", "lib-kicker", "CHANGELOG"),
    el(
      "span",
      "lib-status-tag",
      `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`,
    ),
  );
  wrap.append(head);
  if (!entries.length) {
    wrap.append(el("p", "lib-muted", "No changelog entries recorded yet."));
    return wrap;
  }
  const list = el("div", "lib-log-list");
  entries.forEach((entry) => list.append(logRow(entry, access, onDone)));
  wrap.append(list);
  return wrap;
}
