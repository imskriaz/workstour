// Lazy Discussion tab for Status board campus/building/floor/commons modals.
// Fetches all Library discussions (this campus or all Library) with direct
// links to open each thread in /library and compact System/author badges.
import { node } from "./info-blocks.js";

const KIND_LABELS = {
  discussion: "COMMENT",
  suggestion: "SUGGESTION",
  edit: "EDIT",
  feedback: "FEEDBACK",
  media: "MEDIA",
};

const fmtWhen = (iso) => {
  const ms = Date.parse(String(iso ?? ""));
  if (!Number.isFinite(ms)) return "";
  return new Date(ms).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function renderItem(item, isReply = false) {
  const card = node(
    "article",
    [],
    isReply ? "st-disc-card is-reply" : "st-disc-card",
  );
  const meta = node("div", [], "st-disc-meta");
  const isSys = String(item.author || "").toLowerCase() === "system";
  meta.append(
    node(
      "span",
      isSys ? "System" : item.author || "Visitor",
      isSys ? "st-disc-author is-system" : "st-disc-author",
    ),
    node(
      "span",
      KIND_LABELS[item.kind] || String(item.kind || "NOTE").toUpperCase(),
      "st-disc-kind",
    ),
  );
  if (item.status && item.status !== "approved")
    meta.append(node("span", item.status, "st-disc-status"));
  const when = fmtWhen(item.at);
  if (when) meta.append(node("span", when, "st-disc-time"));
  card.append(meta);

  if (item.label && item.href) {
    const loc = node("a", `${item.label} ↗`, "st-disc-loc");
    loc.href = item.href;
    loc.target = "_blank";
    loc.rel = "noopener noreferrer";
    card.append(loc);
  }
  if (item.title && item.title !== "Materials article update")
    card.append(node("h4", item.title, "st-disc-title"));
  if (item.body) card.append(node("p", item.body, "st-disc-body"));
  if (item.hasMedia)
    card.append(
      node(
        "small",
        item.mediaCaption
          ? `Attachment: ${item.mediaCaption}`
          : "Has attachment",
        "st-disc-time",
      ),
    );
  return card;
}

export function discussionPage({
  campus = "",
  floor = "",
  defaultScope = "all",
} = {}) {
  return {
    title: "Discussion",
    draw: () => {
      const wrap = node("div", [], "st-disc-wrap");
      const bar = node("div", [], "st-disc-bar");
      const pills = node("div", [], "st-disc-pills");
      const countEl = node("span", "…", "st-disc-count");
      const list = node("div", [], "st-disc-list");
      let activeScope = defaultScope;

      const makePill = (scope, label) => {
        const b = node("button", label, "st-disc-pill");
        b.type = "button";
        b.setAttribute("aria-pressed", String(scope === activeScope));
        b.onclick = () => {
          if (activeScope === scope) return;
          activeScope = scope;
          for (const ch of pills.children)
            ch.setAttribute("aria-pressed", String(ch === b));
          void load();
        };
        return b;
      };

      if (campus) pills.append(makePill("campus", "This campus"));
      if (floor) pills.append(makePill("floor", "This floor"));
      pills.append(makePill("all", "All Library"));

      const openLib = node("a", "Open Library ↗", "st-disc-open");
      openLib.href = campus
        ? `/library/campus/${encodeURIComponent(campus)}`
        : "/library";
      openLib.target = "_blank";
      openLib.rel = "noopener noreferrer";

      bar.append(pills, countEl, openLib);
      wrap.append(bar, list);

      const load = async () => {
        list.replaceChildren(
          node("p", "Loading discussions…", "st-disc-empty"),
        );
        try {
          const qs = new URLSearchParams({
            scope: activeScope === "floor" ? "campus" : activeScope,
            limit: "100",
          });
          if (campus) qs.set("campus", campus);
          if (activeScope === "floor" && floor) qs.set("floor", floor);
          const res = await fetch(`/api/library/discussions?${qs}`);
          const data = await res.json();
          if (!res.ok)
            throw new Error(data.error || "Could not load discussions.");
          const items = Array.isArray(data.items) ? data.items : [];
          countEl.textContent =
            activeScope === "all"
              ? `${data.total ?? items.length}`
              : `${items.length}/${data.total ?? items.length}`;
          if (!items.length) {
            list.replaceChildren(
              node(
                "p",
                activeScope === "all"
                  ? "No discussions posted in the Library yet."
                  : "No discussions on this selection yet. Switch to All Library to browse all threads.",
                "st-disc-empty",
              ),
            );
            return;
          }
          const byId = new Set(items.map((x) => x.id));
          const replies = new Map();
          const roots = [];
          for (const item of items) {
            if (item.replyTo && byId.has(item.replyTo)) {
              if (!replies.has(item.replyTo)) replies.set(item.replyTo, []);
              replies.get(item.replyTo).push(item);
            } else roots.push(item);
          }
          list.replaceChildren();
          for (const r of roots) {
            list.append(renderItem(r, false));
            const kids = replies.get(r.id) || [];
            kids
              .sort((a, b) => String(a.at).localeCompare(String(b.at)))
              .forEach((k) => list.append(renderItem(k, true)));
          }
        } catch (err) {
          countEl.textContent = "!";
          list.replaceChildren(
            node(
              "p",
              err?.message || "Could not load discussions.",
              "st-disc-empty",
            ),
          );
        }
      };

      void load();
      return [wrap];
    },
  };
}
