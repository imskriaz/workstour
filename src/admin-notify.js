// Reusable Admin Notification Bell mounted across every frontend header when
// the signed-in visitor is an administrator. Pulls live open feedback (from
// floating icon + website/app/library forms), pending wiki items & pending articles.
import "./admin-notify.css";

const BELL_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

let accessPromise = null;
function checkIsAdmin() {
  if (!accessPromise) {
    accessPromise = fetch("/api/me/access", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { isAdmin: false }))
      .then((d) => Boolean(d?.isAdmin))
      .catch(() => false);
  }
  return accessPromise;
}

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

export async function mountAdminBell(
  host,
  { isAdmin, onSelectView = null, before = null } = {},
) {
  if (!host || host.querySelector(".wt-admin-bell-wrap")) return null;
  const adminOk = typeof isAdmin === "boolean" ? isAdmin : await checkIsAdmin();
  if (!adminOk || host.querySelector(".wt-admin-bell-wrap")) return null;

  const wrap = document.createElement("div");
  wrap.className = "wt-admin-bell-wrap";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "wt-admin-bell";
  btn.setAttribute("aria-label", "Admin notifications");
  btn.setAttribute("aria-expanded", "false");
  btn.title = "Admin notifications (feedback & pending items)";
  btn.innerHTML = BELL_SVG;

  const badge = document.createElement("span");
  badge.className = "wt-admin-bell-badge";
  badge.hidden = true;
  btn.append(badge);

  const pop = document.createElement("div");
  pop.className = "wt-admin-pop";
  pop.setAttribute("role", "region");
  pop.setAttribute("aria-label", "Admin notifications");
  pop.hidden = true;

  const head = document.createElement("div");
  head.className = "wt-admin-pop-head";
  const hTitle = document.createElement("strong");
  hTitle.textContent = "Admin notifications";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "wt-admin-pop-btn";
  closeBtn.style.marginLeft = "auto";
  closeBtn.textContent = "×";
  closeBtn.setAttribute("aria-label", "Close notifications");
  head.append(hTitle, closeBtn);

  const counts = document.createElement("div");
  counts.className = "wt-admin-pop-counts";
  const list = document.createElement("div");
  list.className = "wt-admin-pop-list";

  const foot = document.createElement("div");
  foot.className = "wt-admin-pop-foot";
  const refBtn = document.createElement("button");
  refBtn.type = "button";
  refBtn.className = "wt-admin-pop-btn";
  refBtn.textContent = "Refresh";
  const openLink = document.createElement("a");
  openLink.className = "wt-admin-pop-link";
  openLink.href = "/admin#feedback";
  openLink.textContent = "Open Admin Deck →";
  foot.append(refBtn, openLink);

  pop.append(head, counts, list, foot);
  wrap.append(btn);
  document.body.append(pop);

  if (before && before.parentElement === host) host.insertBefore(wrap, before);
  else {
    const menuBtn = host.querySelector(".lib-nav-menu-btn");
    if (menuBtn) host.insertBefore(wrap, menuBtn);
    else host.append(wrap);
  }

  const close = () => {
    pop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };

  async function refresh() {
    try {
      const res = await fetch("/api/admin/notifications", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const d = await res.json();
      const total = Number(d.total) || 0;
      badge.textContent = total > 99 ? "99+" : String(total);
      badge.hidden = total === 0;
      btn.setAttribute(
        "aria-label",
        total
          ? `Admin notifications (${total} pending)`
          : "Admin notifications",
      );
      counts.replaceChildren(
        Object.assign(document.createElement("span"), {
          textContent: `Feedback: ${d.openFeedback || 0}`,
        }),
        Object.assign(document.createElement("span"), {
          textContent: `Wiki: ${d.pendingWiki || 0}`,
        }),
        Object.assign(document.createElement("span"), {
          textContent: `Articles: ${d.pendingArticles || 0}`,
        }),
      );
      const items = Array.isArray(d.items) ? d.items : [];
      if (!items.length) {
        const empty = document.createElement("p");
        empty.className = "wt-admin-pop-empty";
        empty.textContent = "No open feedback or pending moderation items.";
        list.replaceChildren(empty);
        return;
      }
      list.replaceChildren(
        ...items.map((item) => {
          const a = document.createElement("a");
          a.className = "wt-admin-pop-item";
          a.href = item.href || "/admin#feedback";
          a.onclick = (e) => {
            if (onSelectView && item.view) {
              e.preventDefault();
              close();
              onSelectView(item.view);
            }
          };
          const meta = document.createElement("div");
          meta.className = "wt-admin-pop-meta";
          const tag = document.createElement("span");
          tag.className =
            item.kind === "feedback"
              ? "wt-admin-pop-tag"
              : "wt-admin-pop-tag is-wiki";
          tag.textContent = item.source || item.kind.toUpperCase();
          const time = document.createElement("span");
          time.className = "wt-admin-pop-time";
          time.textContent = fmtWhen(item.at);
          meta.append(tag, time);

          const title = document.createElement("div");
          title.className = "wt-admin-pop-title";
          title.textContent = item.title || item.id;
          const snip = document.createElement("div");
          snip.className = "wt-admin-pop-snip";
          snip.textContent = item.snippet || "";
          a.append(meta, title, snip);
          return a;
        }),
      );
    } catch {
      // Quietly ignore transient network hiccups.
    }
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = pop.hidden;
    pop.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) void refresh();
  });
  closeBtn.onclick = close;
  refBtn.onclick = () => void refresh();
  if (onSelectView) {
    openLink.onclick = (e) => {
      e.preventDefault();
      close();
      onSelectView("feedback");
    };
  }
  document.addEventListener("click", (e) => {
    if (!pop.hidden && !pop.contains(e.target) && !wrap.contains(e.target))
      close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !pop.hidden) {
      close();
      btn.focus({ preventScroll: true });
    }
  });

  void refresh();
  const timer = setInterval(() => {
    if (document.visibilityState === "visible") void refresh();
  }, 30_000);
  window.addEventListener("pagehide", () => clearInterval(timer), {
    once: true,
  });
  return { refresh, close };
}
