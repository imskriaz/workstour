// Admin Panel extension modules: Features & Support (WhatsApp + ON/OFF switches),
// Feedback Inbox (website/app/library with screenshot preview), Library Moderation,
// and live System Health (/api/health).
import {
  action,
  actions,
  badge,
  cell,
  el,
  moment,
  rows,
  tally,
  toast,
} from "./admin-kit.js";
import { features as featureRegistry } from "../core/features.js";
import { createAiAdmin } from "./admin-ai.js";

const $ = (s) => document.querySelector(s);

function previewImage(src, caption, openModal) {
  openModal({
    title: caption || "Attached screenshot",
    label: "Close",
    fields: [
      Object.assign(document.createElement("img"), {
        src,
        alt: caption || "Image preview",
        style:
          "max-width:100%;max-height:68dvh;display:block;margin:0 auto;border:1px solid rgba(75,184,204,0.34);border-radius:4px;",
      }),
    ],
    submit: async () => null,
    said: "Preview closed.",
  });
}

export function createCommunityAdmin({ api, fail, openModal, confirmBox }) {
  // ---- Features & Live Support ----
  const supportForm = $("#support-form");
  const waLink = $("#support-wa-preview");
  const saveSupport = supportForm?.querySelector('button[type="submit"]');
  const ai = supportForm && createAiAdmin({ api, fail, form: supportForm });
  let supportRequest = 0;

  function syncWaPreview() {
    if (!supportForm || !waLink) return;
    const digits = supportForm.whatsappNumber.value.replace(/[^\d]/g, "");
    if (digits) {
      waLink.href = `https://wa.me/${digits}`;
      waLink.textContent = `Test wa.me/${digits} ↗`;
      waLink.hidden = false;
    } else {
      waLink.hidden = true;
    }
  }

  async function loadSupport() {
    if (saveSupport.disabled) return;
    const request = ++supportRequest;
    try {
      const { settings, communication } = await api("support");
      if (request !== supportRequest) return;
      supportForm.supportEnabled.checked = Boolean(settings.supportEnabled);
      supportForm.feedbackEnabled.checked = Boolean(settings.feedbackEnabled);
      supportForm.libraryEnabled.checked = Boolean(settings.libraryEnabled);
      if (supportForm.public3dEnabled)
        supportForm.public3dEnabled.checked =
          settings.public3dEnabled !== false;
      supportForm.whatsappNumber.value = settings.whatsappNumber || "";
      supportForm.supportLabel.value = settings.supportLabel || "";
      supportForm.supportHours.value = settings.supportHours || "";
      supportForm.whatsappMessage.value = settings.whatsappMessage || "";
      supportForm.brand.value = settings.brand || "";
      supportForm.tagline.value = settings.tagline || "";
      ai.update(settings, communication);
      syncWaPreview();
    } catch (err) {
      if (request === supportRequest) fail(err);
    }
  }

  function clearAi() {
    ++supportRequest;
    ai?.clear();
    ai?.setLocked(false);
    if (saveSupport) saveSupport.disabled = false;
  }

  window.addEventListener("pagehide", clearAi);

  if (supportForm) {
    supportForm.whatsappNumber.oninput = syncWaPreview;
    supportForm.onsubmit = async (e) => {
      e.preventDefault();
      if (saveSupport.disabled) return;
      const request = ++supportRequest;
      saveSupport.disabled = true;
      ai.setLocked(true);
      try {
        const res = await api("support", {
          supportEnabled: supportForm.supportEnabled.checked,
          feedbackEnabled: supportForm.feedbackEnabled.checked,
          libraryEnabled: supportForm.libraryEnabled.checked,
          public3dEnabled: supportForm.public3dEnabled
            ? supportForm.public3dEnabled.checked
            : true,
          whatsappNumber: supportForm.whatsappNumber.value,
          supportLabel: supportForm.supportLabel.value,
          supportHours: supportForm.supportHours.value,
          whatsappMessage: supportForm.whatsappMessage.value,
          brand: supportForm.brand.value,
          tagline: supportForm.tagline.value,
          ...ai.settings(),
        });
        if (request !== supportRequest) return;
        supportForm.whatsappNumber.value = res.settings.whatsappNumber;
        ai.update(res.settings, res.communication);
        syncWaPreview();
        toast("Settings saved.");
      } catch (err) {
        if (request === supportRequest) fail(err);
      } finally {
        if (request === supportRequest) {
          saveSupport.disabled = false;
          ai.setLocked(false);
        }
      }
    };
  }

  // ---- Feedback Inbox ----
  let fbState = "open";
  async function loadFeedback() {
    try {
      const src = $("#fb-source")?.value || "";
      const params = new URLSearchParams();
      if (fbState) params.set("state", fbState);
      if (src) params.set("source", src);
      const data = await api("feedback?" + params.toString());
      tally("feedback", data.openCount, "open feedback");
      rows(
        $("#feedback-table tbody"),
        data.entries,
        "No feedback items match this filter.",
        (entry) => {
          const tr = el("tr");
          const msgTd = cell(entry.message, "said");
          const ctx = entry.context
            ? Object.entries(entry.context)
                .filter(([, v]) => v)
                .map(([k, v]) => `${k}: ${v}`)
                .join(" · ")
            : "";
          if (entry.email) msgTd.append(el("small", `Email: ${entry.email}`));
          if (ctx) msgTd.append(el("small", ctx));
          if (entry.note) msgTd.append(el("small", `Note: ${entry.note}`));

          const mediaTd = el("td");
          const thumbs = el("div", null, "thumb-row");
          for (const [srcData, lbl] of [
            [entry.screenshotData, "Auto screenshot"],
            [entry.imageData, "Attachment"],
          ]) {
            if (!srcData) continue;
            const b = el(
              "button",
              lbl === "Auto screenshot" ? "Shot" : "Img",
              "chip-btn",
            );
            b.type = "button";
            b.onclick = () =>
              previewImage(srcData, `${entry.id} · ${lbl}`, openModal);
            thumbs.append(b);
          }
          if (!thumbs.children.length) thumbs.textContent = "—";
          mediaTd.append(thumbs);

          const stKind =
            entry.state === "resolved"
              ? "verified"
              : entry.state === "reviewed"
                ? "on"
                : "pending";
          tr.append(
            cell(entry.id, "mono"),
            moment(entry.at),
            cell(`${entry.source.toUpperCase()} · ${entry.category}`),
            cell(entry.name || entry.username || "Anonymous"),
            msgTd,
            mediaTd,
            badge(entry.state, stKind),
            actions(
              entry.state !== "resolved"
                ? action(
                    "Resolve",
                    async () => {
                      await api(`feedback/${entry.id}`, { state: "resolved" });
                      toast(`${entry.id} resolved.`);
                      loadFeedback();
                    },
                    "primary",
                  )
                : action("Reopen", async () => {
                    await api(`feedback/${entry.id}`, { state: "open" });
                    loadFeedback();
                  }),
              action("Delete", () =>
                confirmBox({
                  title: `Delete ${entry.id}?`,
                  text: "This permanently removes this feedback entry and any attached screenshot.",
                  label: "Delete",
                  danger: true,
                  submit: async () => {
                    await api(`feedback/${entry.id}`, { delete: true });
                    await loadFeedback();
                    return null;
                  },
                  said: `${entry.id} deleted.`,
                }),
              ),
            ),
          );
          return tr;
        },
      );
    } catch (err) {
      fail(err);
    }
  }

  for (const btn of document.querySelectorAll("#fb-filter button")) {
    btn.onclick = () => {
      fbState = btn.dataset.state;
      for (const b of document.querySelectorAll("#fb-filter button"))
        b.setAttribute("aria-pressed", String(b === btn));
      loadFeedback();
    };
  }
  if ($("#fb-source")) $("#fb-source").onchange = loadFeedback;
  if ($("#fb-refresh")) $("#fb-refresh").onclick = loadFeedback;

  // ---- Library / Wiki Moderation ----
  let wikiState = "pending";
  async function loadWiki() {
    try {
      const kind = $("#wiki-kind")?.value || "";
      const params = new URLSearchParams();
      if (wikiState) params.set("status", wikiState);
      if (kind) params.set("kind", kind);
      const data = await api("wiki?" + params.toString());
      const [artRes, feedRes, grpRes] = await Promise.all([
        fetch("/api/social/articles", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { articles: [] }))
          .catch(() => ({ articles: [] })),
        fetch("/api/social/feed?kind=post", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { entries: [] }))
          .catch(() => ({ entries: [] })),
        fetch("/api/social/groups", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { groups: [] }))
          .catch(() => ({ groups: [] })),
      ]);
      const pendingArts = (artRes.articles ?? []).filter(
        (a) => a.status === "pending",
      ).length;
      tally(
        "wiki",
        data.pendingCount + pendingArts,
        "pending library and article submissions",
      );
      const artBody = $("#adm-articles-table tbody");
      if (artBody) {
        $("#adm-articles-count").textContent =
          `${artRes.articles?.length ?? 0} total · ${pendingArts} pending`;
        rows(artBody, artRes.articles ?? [], "No articles yet.", (a) => {
          const tr = el("tr");
          const link = document.createElement("a");
          link.href = `/articles/${encodeURIComponent(a.slug)}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = a.title;
          const tTd = el("td");
          tTd.append(link);
          const stTone =
            a.status === "published"
              ? "verified"
              : a.status === "rejected"
                ? "rejected"
                : "pending";
          tr.append(
            tTd,
            cell(a.author),
            badge(a.status, stTone),
            moment(a.updatedAt || a.at),
            actions(
              ...[
                a.status !== "published"
                  ? action(
                      "Publish",
                      async () => {
                        await fetch(
                          `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "approve" }),
                          },
                        );
                        toast(`${a.title} published.`);
                        loadWiki();
                      },
                      "primary",
                    )
                  : null,
                a.status !== "rejected"
                  ? action("Reject", async () => {
                      await fetch(
                        `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "reject" }),
                        },
                      );
                      loadWiki();
                    })
                  : null,
                action("Delete", () =>
                  confirmBox({
                    title: `Delete "${a.title}"?`,
                    text: "Removes this article permanently.",
                    label: "Delete",
                    danger: true,
                    submit: async () => {
                      await fetch(
                        `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "delete" }),
                        },
                      );
                      await loadWiki();
                      return null;
                    },
                    said: "Article deleted.",
                  }),
                ),
              ].filter(Boolean),
            ),
          );
          return tr;
        });
      }
      const socBody = $("#adm-social-table tbody");
      if (socBody) {
        const items = [
          ...(feedRes.entries ?? []).map((p) => ({
            kind: "POST",
            who: p.author,
            text: p.body,
            at: p.at,
            del: () =>
              fetch(`/api/social/posts/${encodeURIComponent(p.id)}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "delete" }),
              }),
          })),
          ...(grpRes.groups ?? []).map((g) => ({
            kind: "GROUP",
            who: g.owner,
            text: `${g.name} (${g.members?.length ?? 0} members) — ${g.description}`,
            at: g.createdAt,
            del: () =>
              fetch(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "delete" }),
              }),
          })),
        ];
        $("#adm-social-count").textContent = `${items.length} items`;
        rows(socBody, items, "No community posts or groups yet.", (item) => {
          const tr = el("tr");
          tr.append(
            cell(item.kind, "mono"),
            cell(item.who),
            cell(item.text, "said"),
            moment(item.at),
            actions(
              action("Delete", () =>
                confirmBox({
                  title: `Delete ${item.kind.toLowerCase()}?`,
                  text: "Removes this community item permanently.",
                  label: "Delete",
                  danger: true,
                  submit: async () => {
                    await item.del();
                    await loadWiki();
                    return null;
                  },
                  said: `${item.kind} deleted.`,
                }),
              ),
            ),
          );
          return tr;
        });
      }
      rows(
        $("#wiki-table tbody"),
        data.entries,
        "No library submissions match this filter.",
        (entry) => {
          const tr = el("tr");
          const bodyTd = cell(
            entry.title ? `${entry.title}: ${entry.body}` : entry.body,
            "said",
          );
          if (entry.proposedChanges) {
            bodyTd.append(
              el(
                "small",
                "Edit: " +
                  Object.entries(entry.proposedChanges)
                    .map(([k, v]) => `${k} → ${v}`)
                    .join(", "),
              ),
            );
          }
          if (entry.mediaData) {
            const imgBtn = el("button", "Preview image", "chip-btn");
            imgBtn.type = "button";
            imgBtn.onclick = () =>
              previewImage(
                entry.mediaData,
                `${entry.id} · ${entry.mediaCaption || "Media"}`,
                openModal,
              );
            bodyTd.append(document.createElement("br"), imgBtn);
          }
          const targetLink = document.createElement("a");
          targetLink.href = `/library/${entry.entityType}/${encodeURIComponent(entry.entityId)}`;
          targetLink.target = "_blank";
          targetLink.rel = "noopener noreferrer";
          targetLink.textContent = `${entry.entityType}: ${entry.entityId}`;
          const targetTd = el("td");
          targetTd.append(targetLink);

          const stKind =
            entry.status === "approved"
              ? "verified"
              : entry.status === "rejected"
                ? "rejected"
                : "pending";
          tr.append(
            cell(entry.id, "mono"),
            moment(entry.at),
            cell(entry.kind.toUpperCase()),
            targetTd,
            cell(entry.author),
            bodyTd,
            badge(entry.status, stKind),
            actions(
              ...[
                entry.status !== "approved"
                  ? action(
                      "Approve",
                      async () => {
                        await api(`wiki/${entry.id}`, { status: "approved" });
                        toast(`${entry.id} approved.`);
                        loadWiki();
                      },
                      "primary",
                    )
                  : null,
                entry.status !== "rejected"
                  ? action("Reject", async () => {
                      await api(`wiki/${entry.id}`, { status: "rejected" });
                      toast(`${entry.id} rejected.`);
                      loadWiki();
                    })
                  : null,
                action("Delete", () =>
                  confirmBox({
                    title: `Delete ${entry.id}?`,
                    text: "Removes this wiki contribution permanently.",
                    label: "Delete",
                    danger: true,
                    submit: async () => {
                      await api(`wiki/${entry.id}`, { delete: true });
                      await loadWiki();
                      return null;
                    },
                    said: `${entry.id} deleted.`,
                  }),
                ),
              ].filter(Boolean),
            ),
          );
          return tr;
        },
      );
    } catch (err) {
      fail(err);
    }
  }

  for (const btn of document.querySelectorAll("#wiki-filter button")) {
    btn.onclick = () => {
      wikiState = btn.dataset.state;
      for (const b of document.querySelectorAll("#wiki-filter button"))
        b.setAttribute("aria-pressed", String(b === btn));
      loadWiki();
    };
  }
  if ($("#wiki-kind")) $("#wiki-kind").onchange = loadWiki;
  if ($("#wiki-refresh")) $("#wiki-refresh").onclick = loadWiki;

  // ---- System Health ----
  async function loadHealth() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) throw new Error("Health endpoint unreachable.");
      const h = await res.json();
      const upMin = Math.round(h.uptimeSeconds / 60);
      const memUsed = h.resources.memoryMb - h.resources.freeMemoryMb;
      const pct = h.resources.memoryMb
        ? Math.round((memUsed / h.resources.memoryMb) * 100)
        : 0;
      $("#health-stats").replaceChildren(
        ...Object.entries({
          Status: h.ok ? "ONLINE" : "DOWN",
          Uptime: upMin >= 60 ? `${(upMin / 60).toFixed(1)} h` : `${upMin} min`,
          "Live sessions": String(h.sessions),
          Clusters: "1",
          Campuses: String(h.campuses),
          Floors: String(h.floors),
          "CPU cores": String(h.resources.processors),
          "Park RSS": `${h.resources.usedByParkMb} MB`,
          "Host RAM": `${memUsed}/${h.resources.memoryMb} MB (${pct}%)`,
        }).map(([k, v]) => {
          const card = el("div", null, "stat");
          card.append(el("b", v), el("span", k));
          return card;
        }),
      );
      const matrix = $("#health-features");
      matrix.replaceChildren();
      for (const [key, on] of Object.entries(h.features || {})) {
        const title = featureRegistry.has(key)
          ? featureRegistry.get(key).title
          : key;
        const chip = el("div", null, "feat-chip " + (on ? "on" : "off"));
        chip.title = key;
        chip.append(el("span", title), el("b", on ? "ON" : "OFF"));
        matrix.append(chip);
      }
    } catch (err) {
      fail(err);
    }
  }
  if ($("#health-refresh")) $("#health-refresh").onclick = loadHealth;

  return {
    probe() {
      loadFeedback().catch(() => {});
      loadWiki().catch(() => {});
    },
    loadSupport,
    clearAi,
    loadFeedback,
    loadWiki,
    loadHealth,
  };
}
