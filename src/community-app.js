// Client entrypoint for /profile, /people, /people/:username, /feed,
// /groups, /groups/:slug, /articles, /articles/new, /articles/:slug,
// /articles/:slug/edit, /journal (alias), /messages, /certificate/:id.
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
import { makeTreeBranch, makeTreeLeaf } from "./library-tree.js";
import { bindAuthLinks } from "./auth-modal.js";
import { SITE_BRAND, mountSharedHeaderNav } from "./site-nav.js";
import { syncFooterYear } from "./site-footer.js";
import { gone, openPage } from "./brand-mark.js";
import { visitPath } from "../core/visit-clusters.js";
import { watchRelease } from "./live-page.js";
import { offerInstall } from "./install-app.js";

const main = document.querySelector("#ppl-main");
const loginEl = document.querySelector("#ppl-login");
const accountWrap = document.querySelector("#ppl-account-wrap");
const avatarBtn = document.querySelector("#ppl-avatar-btn");
const avatarMenu = document.querySelector("#ppl-avatar-menu");
const searchInput = document.querySelector("#ppl-search");
const searchResults = document.querySelector("#ppl-search-results");
const brandText = document.querySelector("#ppl-brand-text");
const navEl = document.querySelector(".ppl-nav");
syncFooterYear();

function markStrips(root) {
  if (!root) return;
  for (const node of root.querySelectorAll(
    ".ppl-tabs, .ppl-settings-tabs, .ppl-filter-pills",
  ))
    node.classList.add("wt-strip");
}
if (main) {
  new MutationObserver(() => markStrips(main)).observe(main, {
    childList: true,
    subtree: true,
  });
}

function setupAvatarMenu(access) {
  if (!avatarBtn || !avatarMenu) return;
  document.querySelector("#ppl-menu-visit").href = visitPath();
  const close = () => {
    avatarMenu.hidden = true;
    avatarBtn.setAttribute("aria-expanded", "false");
  };
  avatarBtn.addEventListener("click", () => {
    const open = !avatarMenu.hidden;
    avatarMenu.hidden = open;
    avatarBtn.setAttribute("aria-expanded", String(!open));
  });
  document.addEventListener("click", (e) => {
    if (!accountWrap?.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !avatarMenu.hidden) {
      close();
      avatarBtn.focus({ preventScroll: true });
    }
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
  return close;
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
        kind: "ARTICLE",
        title: a.title,
        sub: a.summary || a.author || "",
        href: `/articles/${encodeURIComponent(a.slug)}`,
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

function buildCommunityTree({
  treeEl,
  filterInput,
  catSelect,
  countEl,
  root,
  sub,
  signedIn,
  access,
  members,
  articles,
  groups,
  entries,
  unreadMessages = 0,
}) {
  if (!treeEl) return;
  if (countEl)
    countEl.textContent = `${members.length}P · ${articles.length}A · ${groups.length}G`;

  const paint = () => {
    const q = (filterInput?.value || "").trim().toLowerCase();
    const cat = catSelect?.value || "all";
    const hit = (txt) => !q || String(txt).toLowerCase().includes(q);
    const activeHref = (href) =>
      location.pathname === href ||
      (root === "people" && sub && href === `/people/${sub.toLowerCase()}`);

    treeEl.replaceChildren();
    const rootBranch = makeTreeBranch({
      code: "COMM",
      label: "Community",
      countText: String(members.length + articles.length + groups.length),
      open: true,
      href: "/feed",
      active: root === "feed",
    });

    if (cat === "all" || cat === "people") {
      const shown = members.filter((p) =>
        hit(`${p.username} ${p.name || ""} ${p.role || ""}`),
      );
      if (!q || shown.length || cat === "people") {
        const b = makeTreeBranch({
          code: "PPL",
          codeKind: "role",
          label: "People",
          href: "/people",
          countText: `${shown.length}`,
          open: Boolean(q) || root === "people" || cat === "people",
          active: root === "people" && !sub,
        });
        shown.slice(0, 20).forEach((p, idx) => {
          const href = `/people/${encodeURIComponent(String(p.username).toLowerCase())}`;
          const code = p.id || `U${String(idx + 1).padStart(2, "0")}`;
          const leaf = makeTreeLeaf({
            code,
            codeKind: "role",
            label: p.name || p.username,
            href,
            title: `${code} · @${p.username} · ${p.points ?? 0} pts`,
            active: activeHref(href),
          });
          if ((p.points ?? 0) > 0) {
            const ct = document.createElement("span");
            ct.className = "t-count";
            ct.textContent = `${p.points}pt`;
            leaf.append(ct);
          }
          b.kids.append(leaf);
        });
        rootBranch.kids.append(b);
      }
    }

    if (cat === "all" || cat === "articles") {
      const shown = articles.filter((a) =>
        hit(`${a.title} ${a.author} ${(a.tags || []).join(" ")}`),
      );
      if (!q || shown.length || cat === "articles") {
        const b = makeTreeBranch({
          code: "ART",
          codeKind: "teach",
          label: "Articles",
          href: "/articles",
          countText: `${shown.length}`,
          open:
            Boolean(q) ||
            root === "articles" ||
            root === "journal" ||
            cat === "articles",
          active: (root === "articles" || root === "journal") && !sub,
        });
        if (signedIn) {
          b.kids.append(
            makeTreeLeaf({
              code: "NEW",
              codeKind: "teach",
              label: "Write article",
              href: "/articles/new",
              active: location.pathname === "/articles/new",
            }),
          );
        }
        for (const a of shown.slice(0, 18)) {
          const href = `/articles/${encodeURIComponent(a.slug)}`;
          b.kids.append(
            makeTreeLeaf({
              code: a.status === "published" ? "PUB" : "REV",
              codeKind: "teach",
              label: a.title,
              href,
              active: activeHref(href),
            }),
          );
        }
        rootBranch.kids.append(b);
      }
    }

    if (cat === "all" || cat === "groups") {
      const shown = groups.filter((g) =>
        hit(`${g.name} ${g.category || ""} ${g.description || ""}`),
      );
      if (!q || shown.length || cat === "groups") {
        const b = makeTreeBranch({
          code: "GRP",
          codeKind: "camp",
          label: "Groups",
          href: "/people#groups",
          countText: `${shown.length}`,
          open: Boolean(q) || root === "groups" || cat === "groups",
          active: root === "groups" && !sub,
        });
        for (const g of shown.slice(0, 18)) {
          const href = `/groups/${encodeURIComponent(g.slug)}`;
          b.kids.append(
            makeTreeLeaf({
              code: String(g.members?.length ?? 0),
              codeKind: "camp",
              label: g.name,
              href,
              active: activeHref(href),
            }),
          );
        }
        if (!shown.length) {
          b.kids.append(
            makeTreeLeaf({
              code: "ADD",
              codeKind: "camp",
              label: "Start a group",
              href: "/people#groups",
            }),
          );
        }
        rootBranch.kids.append(b);
      }
    }

    if (cat === "all" || cat === "feed") {
      const CODE_MAP = {
        post: "POST",
        article: "ART",
        group: "GRP",
        wiki: "WIKI",
        status: "STAT",
        visit: "VIS",
        log: "LOG",
      };
      const shown = entries.filter((e) =>
        hit(`${e.eventType} ${e.title || ""} ${e.body || ""} ${e.author}`),
      );
      if (!q || shown.length || cat === "feed") {
        const b = makeTreeBranch({
          code: "FEED",
          codeKind: "proc",
          label: "Updates",
          href: "/feed",
          countText: `${shown.length}`,
          open: Boolean(q) || cat === "feed" || root === "feed",
          active: root === "feed",
        });
        for (const e of shown.slice(0, 14)) {
          const ev = String(e.eventType || "sys").toLowerCase();
          b.kids.append(
            makeTreeLeaf({
              code: CODE_MAP[ev] || ev.slice(0, 4).toUpperCase(),
              codeKind: "proc",
              label: e.title || String(e.body || "").slice(0, 44),
              href: e.id
                ? `/feed/${encodeURIComponent(e.id)}`
                : e.href || "/feed",
            }),
          );
        }
        rootBranch.kids.append(b);
      }
    }

    if (cat === "all" && signedIn && !q) {
      const ws = makeTreeBranch({
        code: "INT",
        label: "Internal",
        countText: unreadMessages ? `${unreadMessages}` : "",
        open: root === "messages" || root === "profile",
      });
      ws.kids.append(
        makeTreeLeaf({
          code: unreadMessages ? String(unreadMessages) : "DM",
          label: "Messages",
          href: "/messages",
          active: root === "messages",
        }),
      );
      if (access.isAdmin || access.canModerate) {
        ws.kids.append(
          makeTreeLeaf({
            code: "MOD",
            label: "Moderation queue",
            href: "/profile#moderation",
          }),
        );
      }
      if (access.isAdmin) {
        ws.kids.append(
          makeTreeLeaf({
            code: "ADM",
            label: "Admin console",
            href: "/admin",
          }),
        );
      }
      rootBranch.kids.append(ws);
    }

    treeEl.append(rootBranch);
  };

  if (filterInput) filterInput.oninput = paint;
  if (catSelect) catSelect.onchange = paint;
  paint();
}

async function boot() {
  const access = await fetch("/api/me/access", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const signedIn = Boolean(access.signedIn && access.username);
  bindAuthLinks(() => location.reload());
  if (loginEl) loginEl.hidden = signedIn;
  if (accountWrap) accountWrap.hidden = !signedIn;
  let unreadMessages = 0;
  let closeAccount;
  if (signedIn) {
    const init = document.querySelector("#ppl-avatar-initial");
    const name = document.querySelector("#ppl-avatar-name");
    if (init) init.textContent = access.username.charAt(0).toUpperCase();
    if (name) name.textContent = access.username;
    closeAccount = setupAvatarMenu(access);
    const u = await fetch("/api/social/unread", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (u && avatarBtn) {
      unreadMessages = u.unreadMessages || 0;
      const total = unreadMessages + (u.unreadPending || 0);
      if (total > 0) {
        const mb = document.createElement("span");
        mb.className = "ppl-nav-badge";
        mb.title = `${unreadMessages} unread messages · ${u.unreadPending || 0} pending reviews`;
        mb.textContent = String(total);
        avatarBtn.append(mb);
      }
    }
  }

  setupSearch();

  // Sidebar drawer toggle (matches /library mobile behavior)
  const sidebar = document.querySelector("#ppl-sidebar");
  const sideBackdrop = document.querySelector("#ppl-side-backdrop");
  const sideToggle = document.querySelector("#ppl-side-toggle");
  const sideClose = document.querySelector("#ppl-side-close");
  let sharedNav = null;
  const setSide = (open) => {
    if (!sidebar) return;
    if (open) sharedNav?.closeMenu();
    sidebar.classList.toggle("is-open", open);
    if (sideBackdrop) sideBackdrop.hidden = !open;
    sideToggle?.setAttribute("aria-expanded", String(open));
    if (open) sideClose?.focus({ preventScroll: true });
  };
  sideToggle?.addEventListener("click", () =>
    setSide(!sidebar?.classList.contains("is-open")),
  );
  sideClose?.addEventListener("click", () => {
    setSide(false);
    sideToggle?.focus({ preventScroll: true });
  });
  sideBackdrop?.addEventListener("click", () => setSide(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar?.classList.contains("is-open")) {
      setSide(false);
      sideToggle?.focus({ preventScroll: true });
    }
  });
  sidebar?.addEventListener("click", (e) => {
    if (e.target.closest("a")) setSide(false);
  });

  const parts = location.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);
  const root = parts[0] || "people";
  const sub = decodeURIComponent(parts.slice(1).join("/"));
  sharedNav = mountSharedHeaderNav(navEl, "community", {
    brandEl: brandText,
    onBeforeOpenMenu: () => {
      setSide(false);
      closeAccount?.();
    },
  });
  sharedNav.syncAccess?.(access);
  document.body.dataset.route = root;
  if (brandText) brandText.textContent = SITE_BRAND;

  // Populate reused Library tree widget without blocking main page render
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
    .then(([ppl, art, grp, fd]) =>
      buildCommunityTree({
        treeEl: document.querySelector("#ppl-tree"),
        filterInput: document.querySelector("#ppl-tree-filter"),
        catSelect: document.querySelector("#ppl-tree-cat"),
        countEl: document.querySelector("#ppl-side-count"),
        root,
        sub,
        signedIn,
        access,
        members: ppl.people || ppl.leaderboard || [],
        articles: art.articles || [],
        groups: grp.groups || [],
        entries: fd.entries || [],
        unreadMessages,
      }),
    )
    .catch(() => {});

  if (root === "profile") return renderSelfProfileView(main, access);
  if (root === "certificate" && sub) return renderCertificateView(main, sub);
  if (root === "feed") return renderFeedView(main, access, "", sub);
  if (root === "groups") return renderGroupsView(main, access, sub);
  if (root === "articles" || root === "journal")
    return renderJournalView(main, access, sub);
  if (root === "messages") return renderMessagesView(main, access);
  if (root === "people" && sub) return renderPublicProfileView(main, sub);
  return renderDirectoryView(main, access);
}

boot();
openPage(gone("main > .lib-loading"));
offerInstall();
watchRelease("/people");
