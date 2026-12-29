// Changelog timeline renderer extracted from library-community.js so each
// module stays well under 400 lines.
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

function logRow(entry) {
  const det = el("details", "lib-log-item");
  det.dataset.kind = entry.kind;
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
  if (entry.author) meta.append(el("span", "", entry.author));
  if (entry.status && entry.status !== "active" && entry.status !== "recorded")
    meta.append(el("span", "lib-status-tag", entry.status));
  sum.append(top);
  if (meta.childElementCount) sum.append(meta);

  const body = el("div", "lib-log-body");
  if (entry.body) body.append(el("p", "lib-post-body", entry.body));
  if (entry.mediaData) {
    if (entry.mediaData.startsWith("data:image/")) {
      const img = document.createElement("img");
      img.src = entry.mediaData;
      img.alt = entry.mediaCaption || "Attachment";
      img.loading = "lazy";
      body.append(img);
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
  det.append(sum, body);
  return det;
}

export function renderHistoryTab(posts, changelogs = []) {
  const wrap = el("div", "lib-community-wrap");
  const entries = changelogs.length
    ? changelogs
    : posts.map((p) => ({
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
  entries.forEach((entry) => list.append(logRow(entry)));
  wrap.append(list);
  return wrap;
}
