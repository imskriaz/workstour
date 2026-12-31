// Client entrypoint for /profile, /people, /people/:username, /feed,
// /groups, /groups/:slug, /journal, /journal/:slug, /messages, /certificate/:id.
import {
  renderCertificateView,
  renderDirectoryView,
  renderPublicProfileView,
  renderSelfProfileView,
} from "./profile-page.js";
import {
  renderFeedView,
  renderGroupsView,
  renderMessagesView,
} from "./community-social.js";
import { renderJournalView } from "./community-journal.js";

const main = document.querySelector("#ppl-main");
const loginEl = document.querySelector("#ppl-login");
const accountWrap = document.querySelector("#ppl-account-wrap");
const avatarBtn = document.querySelector("#ppl-avatar-btn");
const avatarMenu = document.querySelector("#ppl-avatar-menu");
const searchInput = document.querySelector("#ppl-search");
const searchResults = document.querySelector("#ppl-search-results");
const brandText = document.querySelector("#ppl-brand-text");

const BRAND_BY_ROOT = {
  feed: "Feed",
  journal: "Journal",
  people: "People",
  profile: "Profile",
  groups: "Groups",
  messages: "Messages",
  certificate: "Certificate",
};

function setupAvatarMenu(access) {
  if (!avatarBtn || !avatarMenu) return;
  const close = () => {
    avatarMenu.hidden = true;
    avatarBtn.setAttribute("aria-expanded", "false");
  };
  avatarBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !avatarMenu.hidden;
    avatarMenu.hidden = open;
    avatarBtn.setAttribute("aria-expanded", String(!open));
  });
  document.addEventListener("click", (e) => {
    if (!accountWrap?.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  const pubLink = document.querySelector("#ppl-menu-public");
  if (pubLink && access.username) {
    pubLink.href = `/people/${encodeURIComponent(access.username.toLowerCase())}`;
  }
  const modLink = document.querySelector("#ppl-menu-mod");
  if (modLink) modLink.hidden = !(access.isAdmin || access.canModerate);
  const logoutBtn = document.querySelector("#ppl-menu-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      close();
      await fetch("/api/logout", { method: "POST" }).catch(() => {});
      location.href = "/";
    });
  }
}

function setupSearch() {
  if (!searchInput || !searchResults) return;
  let cache = null;
  let timer = null;
  const hide = () => {
    searchResults.hidden = true;
    searchResults.replaceChildren();
  };
  const loadIndex = async () => {
    if (cache) return cache;
    const [people, articles, groups, feed] = await Promise.all([
      fetch("/api/people")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
      fetch("/api/social/articles")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
      fetch("/api/social/groups")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
      fetch("/api/social/feed")
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    ]);
    const items = [];
    for (const p of people.people || people.leaderboard || []) {
      items.push({
        kind: "PERSON",
        title: p.name || p.username,
        sub: `@${p.username} · ${p.rank?.label || p.role || "Member"}`,
        href: `/people/${encodeURIComponent(String(p.username).toLowerCase())}`,
      });
    }
    for (const a of articles.articles || []) {
      items.push({
        kind: "JOURNAL",
        title: a.title,
        sub: a.summary || a.author || "",
        href: `/journal/${encodeURIComponent(a.slug)}`,
      });
    }
    for (const g of groups.groups || []) {
      items.push({
        kind: "GROUP",
        title: g.name,
        sub: g.category || g.description || "",
        href: `/groups/${encodeURIComponent(g.slug)}`,
      });
    }
    for (const e of (feed.entries || []).slice(0, 40)) {
      if (!e.title) continue;
      items.push({
        kind: String(e.eventType || "FEED").toUpperCase(),
        title: e.title,
        sub: String(e.body || "").slice(0, 80),
        href: e.href || "/feed",
      });
    }
    cache = items;
    return items;
  };
  const render = async () => {
    const q = searchInput.value.trim().toLowerCase();
    if (q.length < 2) return hide();
    const items = await loadIndex();
    const hits = items
      .filter((it) =>
        `${it.kind} ${it.title} ${it.sub}`.toLowerCase().includes(q),
      )
      .slice(0, 12);
    searchResults.replaceChildren();
    if (!hits.length) {
      const empty = document.createElement("p");
      empty.className = "lib-muted";
      empty.style.padding = "8px 10px";
      empty.style.margin = "0";
      empty.textContent = "No matching people, articles or updates.";
      searchResults.append(empty);
    } else {
      for (const h of hits) {
        const a = document.createElement("a");
        a.href = h.href;
        const k = document.createElement("small");
        k.textContent = h.kind;
        const t = document.createElement("strong");
        t.textContent = h.title;
        a.append(k, t);
        if (h.sub) {
          const s = document.createElement("span");
          s.textContent = h.sub;
          a.append(s);
        }
        searchResults.append(a);
      }
    }
    searchResults.hidden = false;
  };
  searchInput.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(render, 140);
  });
  searchInput.addEventListener("focus", () => {
    if (searchInput.value.trim().length >= 2) render();
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      searchInput.value = "";
      hide();
    }
  });
  document.addEventListener("click", (e) => {
    if (!searchInput.parentElement?.contains(e.target)) hide();
  });
}

async function boot() {
  const access = await fetch("/api/me/access", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const signedIn = Boolean(access.signedIn && access.username);
  if (loginEl) loginEl.hidden = signedIn;
  if (accountWrap) accountWrap.hidden = !signedIn;
  if (signedIn) {
    const init = document.querySelector("#ppl-avatar-initial");
    const name = document.querySelector("#ppl-avatar-name");
    if (init) init.textContent = access.username.charAt(0).toUpperCase();
    if (name) name.textContent = access.username;
    setupAvatarMenu(access);
    fetch("/api/social/unread", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => {
        if (!u || !avatarBtn) return;
        const total = (u.unreadMessages || 0) + (u.unreadPending || 0);
        if (total > 0) {
          const mb = document.createElement("span");
          mb.className = "ppl-nav-badge";
          mb.title = `${u.unreadMessages || 0} unread messages · ${u.unreadPending || 0} pending reviews`;
          mb.textContent = String(total);
          avatarBtn.append(mb);
          const msgSide = document.querySelector("#ppl-side-msg");
          if (msgSide && (u.unreadMessages || 0) > 0) {
            const sb = document.createElement("span");
            sb.className = "ppl-nav-badge";
            sb.textContent = String(u.unreadMessages);
            msgSide.append(sb);
          }
        }
      })
      .catch(() => {});
  }

  setupSearch();

  // Sidebar drawer toggle (matches /library mobile behavior)
  const sidebar = document.querySelector("#ppl-sidebar");
  const sideToggle = document.querySelector("#ppl-side-toggle");
  const sideClose = document.querySelector("#ppl-side-close");
  const setSide = (open) => {
    if (!sidebar) return;
    sidebar.classList.toggle("is-open", open);
    sideToggle?.setAttribute("aria-expanded", String(open));
  };
  sideToggle?.addEventListener("click", () =>
    setSide(!sidebar?.classList.contains("is-open")),
  );
  sideClose?.addEventListener("click", () => setSide(false));
  sidebar?.addEventListener("click", (e) => {
    if (e.target.closest("a")) setSide(false);
  });

  const parts = location.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);
  const root = parts[0] || "people";
  const sub = decodeURIComponent(parts.slice(1).join("/"));
  if (brandText) brandText.textContent = BRAND_BY_ROOT[root] || "Community";
  for (const a of document.querySelectorAll(".ppl-nav a[data-nav]")) {
    if (a.dataset.nav === root) a.setAttribute("aria-current", "page");
  }
  const syncSideActive = () => {
    const h = location.hash.replace(/^#/, "");
    const activeSide = root === "people" && h === "groups" ? "groups" : root;
    for (const a of document.querySelectorAll("#ppl-sidebar a[data-side]")) {
      if (a.dataset.side === activeSide) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    for (const a of document.querySelectorAll(
      "#ppl-sidebar a[data-side-tab]",
    )) {
      if (root === "profile" && a.dataset.sideTab === (h || "overview"))
        a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
  };
  syncSideActive();
  window.addEventListener("hashchange", syncSideActive);

  // Account & role sidebar entries
  const sideAcc = document.querySelector("#ppl-side-account");
  if (sideAcc) sideAcc.hidden = !signedIn;
  const sideMod = document.querySelector("#ppl-side-mod");
  if (sideMod) sideMod.hidden = !(access.isAdmin || access.canModerate);
  const sideAdmin = document.querySelector("#ppl-side-admin");
  if (sideAdmin) sideAdmin.hidden = !access.isAdmin;

  // Populate live sidebar summary stats without blocking view render
  Promise.all([
    fetch("/api/people")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
    fetch("/api/social/articles")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
    fetch("/api/social/groups")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
    fetch("/api/social/feed")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
  ])
    .then(([ppl, art, grp, fd]) => {
      const mCount = (ppl.people || ppl.leaderboard || []).length;
      const aCount = (art.articles || []).length;
      const gCount = (grp.groups || []).length;
      const fCount = (fd.entries || []).length;
      const sideCount = document.querySelector("#ppl-side-count");
      if (sideCount) sideCount.textContent = `${mCount}M · ${aCount}A`;
      const statsBox = document.querySelector("#ppl-side-stats");
      if (!statsBox) return;
      statsBox.replaceChildren();
      for (const [val, lbl] of [
        [String(mCount), "Members"],
        [String(aCount), "Articles"],
        [String(gCount), "Groups"],
        [String(fCount), "Updates"],
      ]) {
        const cell = document.createElement("div");
        cell.className = "ppl-side-stat";
        const s = document.createElement("strong");
        s.textContent = val;
        const sm = document.createElement("small");
        sm.textContent = lbl;
        cell.append(s, sm);
        statsBox.append(cell);
      }
    })
    .catch(() => {});

  if (root === "profile") return renderSelfProfileView(main, access);
  if (root === "certificate" && sub) return renderCertificateView(main, sub);
  if (root === "feed") return renderFeedView(main, access);
  if (root === "groups") return renderGroupsView(main, access, sub);
  if (root === "journal") return renderJournalView(main, access, sub);
  if (root === "messages") return renderMessagesView(main, access);
  if (root === "people" && sub) return renderPublicProfileView(main, sub);
  return renderDirectoryView(main, access);
}

boot();
