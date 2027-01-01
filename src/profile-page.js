// /profile, /people, /people/:username and /certificate/:id renderers.
import { el, kpiStrip, pctBar } from "./library-home.js";
import { createShareBar, makeFramedImage } from "./share-bar.js";
import { openAuthModal } from "./auth-modal.js";
import { runModerationAction } from "./library-history.js";
import { renderGroupsView } from "./community-social.js";
import { openCommunityModal } from "./community-modal.js";

const fmtDate = (iso) => {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  return Number.isFinite(ms)
    ? new Date(ms).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : String(iso);
};

const apiJson = async (url, body) => {
  const res = await fetch(
    url,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Request failed.");
  return json;
};

function certCard(cert, showActions = true) {
  const card = el("article", "ppl-cert");
  card.append(
    el("div", "ppl-cert-id", cert.verifyId),
    el("div", "lib-kicker", `${cert.category} Certificate`),
    el("h2", "", cert.title),
    el("div", "lib-muted", "Awarded to"),
    el("div", "ppl-cert-recipient", cert.recipient || cert.username),
    el("p", "lib-muted", cert.criteria),
  );
  const meta = el("div", "ppl-cert-meta");
  meta.append(
    el("span", "", `Issuer: ${cert.issuer || "Works Tour"}`),
    el("span", "", `Issued: ${fmtDate(cert.issuedAt)}`),
  );
  card.append(meta);
  if (showActions) {
    const acts = el("div", "ppl-row-actions ppl-no-print");
    acts.style.justifyContent = "center";
    const verify = el("a", "lib-btn quiet", "Verify");
    verify.href = `/certificate/${encodeURIComponent(cert.verifyId)}`;
    const print = el("button", "lib-btn quiet", "Print / PDF");
    print.type = "button";
    print.onclick = () => {
      location.href = `/certificate/${encodeURIComponent(cert.verifyId)}`;
    };
    acts.append(
      verify,
      print,
      createShareBar({
        url: `/certificate/${encodeURIComponent(cert.verifyId)}`,
        title: `${cert.recipient} earned ${cert.title} on Works Tour`,
      }),
    );
    card.append(acts);
  }
  return card;
}

const roleBadge = (role = "visitor") => el("span", `ppl-role is-${role}`, role);

export async function renderCertificateView(main, certId) {
  document.title = `Certificate ${certId} — Works Tour`;
  try {
    const { certificate, rank } = await apiJson(
      `/api/certificates/${encodeURIComponent(certId)}`,
    );
    const card = certCard(certificate, false);
    const bar = el("div", "ppl-row-actions ppl-no-print");
    bar.style.marginTop = "12px";
    bar.style.justifyContent = "center";
    const print = el("button", "lib-btn", "Print / Save PDF");
    print.type = "button";
    print.onclick = () => window.print();
    const who = el("a", "lib-btn quiet", `View ${certificate.username}`);
    who.href = `/people/${encodeURIComponent(certificate.username)}`;
    bar.append(
      el("span", "lib-status-tag", `Verified · ${rank?.label || "Explorer"}`),
      print,
      who,
      createShareBar({
        url: location.href,
        title: `${certificate.recipient} earned ${certificate.title} on Works Tour`,
      }),
    );
    main.replaceChildren(card, bar);
  } catch (err) {
    const card = el("div", "ppl-card");
    card.append(
      el("h3", "", "Certificate not found"),
      el("p", "", err.message),
      Object.assign(el("a", "lib-btn quiet", "Browse leaderboard"), {
        href: "/people",
      }),
    );
    main.replaceChildren(card);
  }
}

export async function renderDirectoryView(main, access = {}) {
  document.title = "People & Leaderboard — Works Tour";
  const { people, rules } = await apiJson("/api/people");
  const hero = el("section", "ppl-hero");
  const row = el("div", "ppl-hero-row");
  const left = el("div");
  left.append(
    el("h1", "", "Community Directory & Leaderboard"),
    el(
      "p",
      "",
      "Ranks, points, certificates, approved Library contributions and challenges.",
    ),
  );
  row.append(
    left,
    createShareBar({ url: location.href, title: "Works Tour Leaderboard" }),
  );
  hero.append(row);

  const tabs = el("div", "ppl-tabs");
  tabs.setAttribute("role", "tablist");
  const panel = el("div");
  let tab =
    location.hash.replace(/^#/, "") === "groups" ? "groups" : "leaderboard";
  const defs = [
    ["leaderboard", `Leaderboard (${people.length})`],
    ["directory", "Directory"],
    ["groups", "Groups"],
    ["targets", "Points & Targets"],
  ];

  const draw = () => {
    tabs.replaceChildren();
    for (const [k, label] of defs) {
      const b = el("button", "", label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(tab === k));
      b.onclick = () => {
        tab = k;
        if (k === "groups") history.replaceState(null, "", "#groups");
        else if (location.hash)
          history.replaceState(null, "", location.pathname);
        draw();
      };
      tabs.append(b);
    }
    if (tab === "leaderboard") {
      const wrap = el("div", "ppl-table-wrap");
      const table = el("table", "ppl-table");
      table.innerHTML =
        "<thead><tr><th>#</th><th>Member</th><th>Role</th><th>Rank</th><th class='num'>Points</th><th class='num'>Certs</th><th class='num'>Edits</th><th class='num'>Floors</th></tr></thead>";
      const tbody = document.createElement("tbody");
      for (const p of people) {
        const tr = document.createElement("tr");
        const nameLink = el("a", "lib-wiki-link", p.name || p.username);
        nameLink.href = `/people/${encodeURIComponent(p.username)}`;
        const who = document.createElement("td");
        who.append(nameLink);
        const rTd = document.createElement("td");
        rTd.append(roleBadge(p.role));
        tr.append(
          el("td", "num", String(p.position)),
          who,
          rTd,
          el("td", "", p.rank?.label || "Explorer"),
          el("td", "num", String(p.points)),
          el("td", "num", String(p.certificatesCount)),
          el("td", "num", String(p.approvedContributions)),
          el("td", "num", String(p.floorsSeen)),
        );
        tbody.append(tr);
      }
      table.append(tbody);
      wrap.append(table);
      panel.replaceChildren(wrap);
    } else if (tab === "directory") {
      const bar = el("div", "lib-list-toolbar");
      const q = el("input");
      q.type = "search";
      q.placeholder = "Search members…";
      bar.append(q);
      const grid = el("div", "ppl-grid");
      const paint = () => {
        const n = q.value.trim().toLowerCase();
        grid.replaceChildren();
        for (const p of people) {
          if (
            n &&
            !`${p.username} ${p.name} ${p.headline} ${p.location}`
              .toLowerCase()
              .includes(n)
          )
            continue;
          const card = el("article", "ppl-card");
          const link = el("a", "lib-cl-title", p.name || p.username);
          link.href = `/people/${encodeURIComponent(p.username)}`;
          const top = el("div", "ppl-hero-row");
          top.append(link, roleBadge(p.role));
          card.append(
            top,
            el(
              "p",
              "",
              p.headline || `${p.rank?.label || "Explorer"} · ${p.points} pts`,
            ),
            el(
              "small",
              "lib-muted",
              `${p.certificatesCount} certs · ${p.approvedContributions} approved edits · ${p.floorsSeen} floors`,
            ),
          );
          grid.append(card);
        }
      };
      q.oninput = paint;
      paint();
      panel.replaceChildren(bar, grid);
    } else if (tab === "groups") {
      const host = el("div");
      panel.replaceChildren(host);
      renderGroupsView(host, access, "", { embedded: true });
    } else {
      const ptsGrid = el("div", "ppl-grid");
      for (const [k, v] of Object.entries(rules.points || {})) {
        const c = el("div", "ppl-card");
        c.append(el("span", "lib-code-tag", `+${v} PTS`), el("h3", "", k));
        ptsGrid.append(c);
      }
      const targetsGrid = el("div", "ppl-grid");
      targetsGrid.style.marginTop = "8px";
      for (const t of rules.targets || []) {
        const c = el("div", "ppl-card");
        c.append(
          el("span", "lib-code-tag", `${t.badge} · +${t.rewardPts} PTS`),
          el("h3", "", t.title),
          el("p", "", t.description),
        );
        targetsGrid.append(c);
      }
      const certGrid = el("div", "ppl-grid");
      certGrid.style.marginTop = "8px";
      for (const ct of rules.certificates || []) {
        const c = el("div", "ppl-card");
        c.append(
          el("span", "lib-status-tag", ct.category),
          el("h3", "", ct.title),
          el("p", "", ct.criteria),
        );
        certGrid.append(c);
      }
      panel.replaceChildren(
        el("h2", "lib-section-title", "Points system"),
        ptsGrid,
        el("h2", "lib-section-title", "Badges & Targets"),
        targetsGrid,
        el("h2", "lib-section-title", "Certificates"),
        certGrid,
      );
    }
  };
  main.replaceChildren(hero, tabs, panel);
  draw();
}

export async function renderPublicProfileView(main, username) {
  try {
    const p = await apiJson(`/api/people/${encodeURIComponent(username)}`);
    if (p.private) {
      const card = el("div", "ppl-card");
      card.append(
        el("h2", "", p.name || p.username),
        el("p", "", "This member profile is set to private."),
      );
      main.replaceChildren(card);
      return;
    }
    document.title = `${p.name || p.username} — Works Tour`;
    const hero = el("section", "ppl-hero");
    const row = el("div", "ppl-hero-row");
    const idBox = el("div", "ppl-id");
    idBox.append(
      el(
        "span",
        "ppl-avatar-lg",
        (p.name || p.username).charAt(0).toUpperCase(),
      ),
    );
    const titleBox = el("div");
    const nameRow = el("div", "ppl-row-actions");
    nameRow.append(
      el("h1", "", p.name || p.username),
      roleBadge(p.role),
      el("span", "lib-status-tag", `${p.rank.label} · ${p.points} pts`),
    );
    const subParts = [p.headline || p.bio || "Works Tour community member"];
    if (p.location) subParts.push(p.location);
    titleBox.append(nameRow, el("p", "", subParts.join(" · ")));
    idBox.append(titleBox);
    const acts = el("div", "ppl-row-actions");
    const dm = el("a", "lib-btn quiet", "Message");
    dm.href = `/messages?with=${encodeURIComponent(p.username)}`;
    acts.append(
      dm,
      createShareBar({
        url: location.href,
        title: `${p.name || p.username} on Works Tour`,
      }),
    );
    row.append(idBox, acts);
    const pubStats = kpiStrip([
      [p.points ?? 0, "Points"],
      [p.certificatesCount ?? 0, "Certs"],
      [p.approvedContributions ?? 0, "Edits"],
      [p.metrics?.floorsSeen ?? 0, "Floors"],
      [p.articles?.length ?? 0, "Articles"],
      [p.groups?.length ?? 0, "Groups"],
    ]);
    hero.append(row, pubStats, pctBar(p.rank.progressPct, 100));

    const certGrid = el("div", "ppl-grid-2");
    if (p.certificates?.length)
      p.certificates.forEach((c) => certGrid.append(certCard(c, true)));
    else
      certGrid.append(
        el("p", "lib-muted ppl-empty-card", "No certificates earned yet."),
      );

    const artGrid = el("div", "ppl-grid");
    if (p.articles?.length) {
      for (const a of p.articles) {
        const card = el("a", "lib-card");
        card.href = `/articles/${encodeURIComponent(a.slug)}`;
        card.append(
          el("span", "lib-code-tag", "ARTICLE"),
          el("h3", "", a.title),
          el("small", "lib-muted", fmtDate(a.at)),
        );
        artGrid.append(card);
      }
    } else {
      artGrid.append(
        el("p", "lib-muted ppl-empty-card", "No published articles yet."),
      );
    }

    const contribGrid = el("div", "ppl-grid");
    if (p.contributions?.length) {
      for (const c of p.contributions) {
        const card = el("a", "lib-card");
        card.href = c.href;
        card.append(
          el("span", "lib-code-tag", c.kind.toUpperCase()),
          el("h3", "", c.title),
          el("small", "lib-muted", fmtDate(c.at)),
        );
        contribGrid.append(card);
      }
    } else {
      contribGrid.append(
        el(
          "p",
          "lib-muted ppl-empty-card",
          "No approved Library contributions yet.",
        ),
      );
    }

    const grpGrid = el("div", "ppl-grid");
    if (p.groups?.length) {
      for (const g of p.groups) {
        const card = el("a", "lib-card");
        card.href = `/groups/${encodeURIComponent(g.slug)}`;
        card.append(
          el("span", "lib-code-tag", g.category || "GROUP"),
          el("h3", "", g.name),
          el("small", "lib-muted", `${g.membersCount} members`),
        );
        grpGrid.append(card);
      }
    } else {
      grpGrid.append(el("p", "lib-muted ppl-empty-card", "No groups yet."));
    }

    const earnedBadges = Array.isArray(p.badges)
      ? p.badges
      : (p.targets || []).filter(
          (t) => Number(t.goal) > 0 && Number(t.current) >= Number(t.goal),
        );
    const badgesGrid = el("div", "ppl-badge-strip");
    if (earnedBadges.length) {
      for (const b of earnedBadges) {
        const chip = el("span", "lib-rel-tag ppl-earned-badge");
        chip.append(el("small", "", b.badge), el("span", "", b.title));
        badgesGrid.append(chip);
      }
    } else {
      badgesGrid.append(
        el("p", "lib-muted ppl-empty-card", "No badges earned yet."),
      );
    }

    // Compact tabbed public profile (always includes Articles; hides internal target counters)
    let pubTab = "overview";
    const pubTabs = el("div", "ppl-tabs");
    pubTabs.setAttribute("role", "tablist");
    const pubBody = el("div");
    const defs = [
      ["overview", "Overview"],
      ["articles", `Articles (${p.articles?.length ?? 0})`],
      ["certs", `Certificates (${p.certificates?.length ?? 0})`],
      ["edits", `Contributions (${p.contributions?.length ?? 0})`],
      ["groups", `Groups (${p.groups?.length ?? 0})`],
      ["badges", `Badges (${earnedBadges.length})`],
    ];
    const paintPub = () => {
      pubTabs.replaceChildren();
      for (const [k, label] of defs) {
        const b = el("button", "", label);
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", String(pubTab === k));
        b.onclick = () => {
          pubTab = k;
          paintPub();
        };
        pubTabs.append(b);
      }
      if (pubTab === "articles") pubBody.replaceChildren(artGrid);
      else if (pubTab === "certs") pubBody.replaceChildren(certGrid);
      else if (pubTab === "edits") pubBody.replaceChildren(contribGrid);
      else if (pubTab === "groups") pubBody.replaceChildren(grpGrid);
      else if (pubTab === "badges") pubBody.replaceChildren(badgesGrid);
      else {
        const topRow = el("div", "ppl-grid-2");
        const c1 = el("div", "ppl-card");
        c1.append(
          el("span", "lib-kicker", `ARTICLES (${p.articles?.length ?? 0})`),
          artGrid.cloneNode(true),
        );
        const c2 = el("div", "ppl-card");
        c2.append(
          el("span", "lib-kicker", `GROUPS (${p.groups?.length ?? 0})`),
          grpGrid.cloneNode(true),
        );
        topRow.append(c1, c2);
        const tWrap = el("div");
        tWrap.style.marginTop = "8px";
        tWrap.append(
          el(
            "h2",
            "lib-section-title",
            `Earned Badges (${earnedBadges.length})`,
          ),
          badgesGrid.cloneNode(true),
        );
        pubBody.replaceChildren(topRow, tWrap);
      }
    };
    paintPub();
    main.replaceChildren(hero, pubTabs, pubBody);
  } catch (err) {
    main.replaceChildren(el("p", "lib-muted", err.message));
  }
}

export async function renderSelfProfileView(main, access) {
  document.title = "My Profile & Settings — Works Tour";
  if (!access.signedIn) {
    const card = el("div", "ppl-card");
    const btn = el("button", "lib-btn", "Log in to view profile");
    btn.type = "button";
    btn.onclick = () =>
      openAuthModal({ mode: "login", onSignedIn: () => location.reload() });
    card.append(
      el("h2", "", "Your Profile, Certificates & Settings"),
      el(
        "p",
        "",
        "Sign in to manage settings, passes, certificates, posts and moderation.",
      ),
      btn,
    );
    main.replaceChildren(card);
    return;
  }

  let [bundle, priv, logData, feedData, artData] = await Promise.all([
    apiJson(`/api/people/${encodeURIComponent(access.username)}`),
    apiJson("/api/profile").catch(() => ({ passes: [], seen: [] })),
    apiJson("/api/profile/log?limit=40").catch(() => ({ entries: [] })),
    apiJson("/api/social/feed?kind=post").catch(() => ({ entries: [] })),
    apiJson("/api/social/articles").catch(() => ({ articles: [] })),
  ]);
  const myPosts = (feedData.entries || []).filter(
    (p) => p.author === access.username,
  );
  const myArticles = (artData.articles || []).filter(
    (a) => a.author === access.username,
  );
  const isMod = Boolean(access.isAdmin || access.canModerate);

  const hero = el("section", "ppl-hero");
  const panel = el("div");
  const tabs = el("div", "ppl-tabs");
  tabs.setAttribute("role", "tablist");

  const renderHero = () => {
    const row = el("div", "ppl-hero-row");
    const idBox = el("div", "ppl-id");
    idBox.append(
      el(
        "span",
        "ppl-avatar-lg",
        (bundle.name || bundle.username).charAt(0).toUpperCase(),
      ),
    );
    const titleBox = el("div");
    const nr = el("div", "ppl-row-actions");
    nr.append(
      el("h1", "", bundle.name || bundle.username),
      roleBadge(bundle.role),
      el(
        "span",
        "lib-status-tag",
        `${bundle.rank.label} · ${bundle.points} pts`,
      ),
    );
    const nextNote = bundle.rank.nextRank
      ? ` · ${bundle.rank.pointsToNext} pts to ${bundle.rank.nextRank.label}`
      : " · Max rank";
    titleBox.append(
      nr,
      el(
        "p",
        "",
        `${bundle.metrics.floorsSeen} floors · ${bundle.certificatesCount} certs · ${bundle.approvedContributions} approved edits${nextNote}`,
      ),
    );
    idBox.append(titleBox);
    const acts = el("div", "ppl-row-actions");
    const pub = el("a", "lib-btn quiet", "Public profile ↗");
    pub.href = `/people/${encodeURIComponent(bundle.username)}`;
    const out = el("button", "lib-btn quiet", "Log out");
    out.type = "button";
    out.onclick = async () => {
      await fetch("/api/logout", { method: "POST" });
      location.href = "/";
    };
    acts.append(pub, out);
    row.append(idBox, acts);
    hero.replaceChildren(row, pctBar(bundle.rank.progressPct, 100));
  };
  renderHero();

  const defs = [
    ["overview", "Overview"],
    [
      "content",
      `My Content (${myPosts.length + myArticles.length + (bundle.groups?.length ?? 0)})`,
    ],
    ["activity", "Activity"],
    ["certificates", `Certificates (${bundle.certificatesCount})`],
    ["passes", "Plans & Passes"],
    ["settings", "Settings"],
    ...(isMod ? [["moderation", "Moderation"]] : []),
  ];
  let tab = location.hash.slice(1);
  if (!defs.some(([k]) => k === tab)) tab = "overview";

  const reloadBundle = async () => {
    bundle = await apiJson(
      `/api/people/${encodeURIComponent(access.username)}`,
    );
    renderHero();
  };

  const draw = async () => {
    history.replaceState(null, "", `#${tab}`);
    tabs.replaceChildren();
    for (const [k, label] of defs) {
      const b = el("button", "", label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(tab === k));
      b.onclick = () => {
        tab = k;
        draw();
      };
      tabs.append(b);
    }

    if (tab === "overview") {
      const bd = bundle.breakdown || {};
      const stats = kpiStrip([
        [bd.floors ?? 0, "Floor pts"],
        [bd.campuses ?? 0, "Campus pts"],
        [bd.contributions ?? 0, "Edit pts"],
        [bd.discussions ?? 0, "Social pts"],
        [bd.certificates ?? 0, "Cert pts"],
        [bd.targets ?? 0, "Target pts"],
      ]);
      const quick = el("div", "ppl-row-actions");
      quick.style.margin = "8px 0";
      for (const [href, label] of [
        ["/#enter", "Enter 3D park"],
        ["/library", "Browse Library"],
        ["/feed", "Open Feed"],
        ["/articles/new", "Write Article"],
        ["/groups", "Groups"],
        ["/messages", "Messages"],
      ]) {
        const a = el("a", "lib-btn quiet", label);
        a.href = href;
        quick.append(a);
      }
      quick.append(
        createShareBar({
          url: `/people/${encodeURIComponent(bundle.username)}`,
          title: `${bundle.name || bundle.username} on Works Tour`,
        }),
      );
      const tg = el("div", "ppl-grid");
      for (const t of bundle.targets || []) {
        const c = el("div", "ppl-card");
        c.append(
          el("span", "lib-code-tag", `${t.badge} · ${t.current}/${t.goal}`),
          el("h3", "", t.title),
          el("p", "", t.description),
          pctBar(t.current, t.goal),
        );
        tg.append(c);
      }
      panel.replaceChildren(
        stats,
        quick,
        el("h2", "lib-section-title", "Targets & Badges"),
        tg,
      );
    } else if (tab === "content") {
      const postGrid = el("div", "ppl-feed-list");
      for (const p of myPosts) {
        const c = el("article", "ppl-card");
        c.append(el("small", "lib-muted", fmtDate(p.at)), el("p", "", p.body));
        if (p.imageData)
          c.append(makeFramedImage(p.imageData, p.imageCaption || ""));
        const bar = el("div", "lib-inline-mod");
        const del = el("button", "is-delete", "Delete");
        del.type = "button";
        del.onclick = async () => {
          if (!window.confirm("Delete this post?")) return;
          await apiJson(`/api/social/posts/${encodeURIComponent(p.id)}`, {
            action: "delete",
          });
          location.reload();
        };
        bar.append(del);
        c.append(bar);
        postGrid.append(c);
      }
      if (!myPosts.length)
        postGrid.append(el("p", "lib-muted", "No feed posts yet."));

      const artGrid = el("div", "ppl-grid");
      for (const a of myArticles) {
        const c = el("article", "ppl-card");
        const link = el("a", "lib-cl-title", a.title);
        link.href = `/articles/${encodeURIComponent(a.slug)}`;
        c.append(
          el("span", "lib-status-tag", a.status),
          link,
          el("p", "", a.summary || ""),
        );
        artGrid.append(c);
      }
      if (!myArticles.length)
        artGrid.append(el("p", "lib-muted", "No articles yet."));

      const grpGrid = el("div", "ppl-grid");
      for (const g of bundle.groups || []) {
        const c = el("a", "lib-card");
        c.href = `/groups/${encodeURIComponent(g.slug)}`;
        c.append(
          el("span", "lib-code-tag", g.category || "GROUP"),
          el("h3", "", g.name),
          el("small", "lib-muted", `${g.membersCount} members`),
        );
        grpGrid.append(c);
      }
      if (!bundle.groups?.length)
        grpGrid.append(el("p", "lib-muted", "No groups joined yet."));

      panel.replaceChildren(
        el("h2", "lib-section-title", `My Feed Posts (${myPosts.length})`),
        postGrid,
        el("h2", "lib-section-title", `My Articles (${myArticles.length})`),
        artGrid,
        el(
          "h2",
          "lib-section-title",
          `My Groups (${bundle.groups?.length ?? 0})`,
        ),
        grpGrid,
      );
    } else if (tab === "activity") {
      // Unified Feed-style merged timeline combining floor visits, Library
      // contributions (approved & pending) and chronological activity log entries.
      const merged = [];
      for (const s of priv.seen || []) {
        merged.push({
          kind: "visit",
          badge: "VISIT",
          title: s.name || `Floor ${s.floor}`,
          body: s.place ? `Campus: ${s.place}` : "Completed floor visit",
          at: s.at || "",
          href: s.floor ? `/library/floor/${encodeURIComponent(s.floor)}` : "",
        });
      }
      for (const p of [
        ...(bundle.pendingContributions || []),
        ...(bundle.contributions || []),
      ]) {
        merged.push({
          kind: "wiki",
          badge: "LIBRARY",
          status: p.status || "approved",
          title: p.title,
          body: `Library ${p.kind || "contribution"} · ${p.entityId || ""}`,
          at: p.at || "",
          href: p.href || "",
          id: p.id,
        });
      }
      for (const row of (logData.entries || []).slice(0, 40)) {
        merged.push({
          kind: "log",
          badge: String(row.kind || "LOG").toUpperCase(),
          title: row.text || row.detail || row.kind || "Activity",
          body: "",
          at: row.at || "",
          href: "",
        });
      }
      merged.sort((a, b) =>
        String(b.at || "").localeCompare(String(a.at || "")),
      );

      let actFilter = "";
      const bar = el("div", "ppl-feed-bar");
      const pills = el("div", "ppl-filter-pills");
      const countEl = el("span", "lib-code-tag", String(merged.length));
      const feedList = el("div", "ppl-feed-list");

      const paint = () => {
        const shown = merged.filter(
          (item) => !actFilter || item.kind === actFilter,
        );
        countEl.textContent = String(shown.length);
        feedList.replaceChildren();
        if (!shown.length) {
          feedList.append(
            el("p", "lib-muted ppl-empty-card", "No activity entries yet."),
          );
          return;
        }
        for (const item of shown) {
          const card = el("article", `ppl-card ppl-feed-card is-${item.kind}`);
          const meta = el("div", "ppl-post-meta");
          meta.append(
            el("span", `ppl-avatar-sm is-${item.kind}`, item.badge.charAt(0)),
            el("span", "lib-code-tag", item.badge),
          );
          if (item.status && item.status !== "approved")
            meta.append(el("span", "lib-status-tag", item.status));
          if (item.at)
            meta.append(el("span", "ppl-feed-time", fmtDate(item.at)));
          card.append(meta);
          const heading = item.href
            ? Object.assign(el("a", "ppl-feed-title", item.title), {
                href: item.href,
              })
            : el("h3", "ppl-feed-title", item.title);
          card.append(heading);
          if (item.body) card.append(el("p", "ppl-feed-body", item.body));
          if (item.kind === "wiki" && item.status === "pending" && item.id) {
            const foot = el("div", "ppl-feed-foot");
            const modBar = el("div", "lib-inline-mod");
            const del = el("button", "is-delete", "Delete");
            del.type = "button";
            del.onclick = () =>
              runModerationAction(
                item.id,
                { scope: "author", action: "delete" },
                async () => {
                  await reloadBundle();
                  draw();
                },
              );
            modBar.append(del);
            foot.append(modBar);
            card.append(foot);
          }
          feedList.append(card);
        }
      };

      for (const [k, lbl] of [
        ["", `All (${merged.length})`],
        ["visit", "Visits"],
        ["wiki", "Library"],
        ["log", "Log"],
      ]) {
        const b = el("button", "ppl-pill", lbl);
        b.type = "button";
        b.setAttribute("aria-pressed", String(k === actFilter));
        b.onclick = () => {
          actFilter = k;
          for (const p of pills.children)
            p.setAttribute("aria-pressed", String(p === b));
          paint();
        };
        pills.append(b);
      }
      bar.append(pills, countEl);
      paint();
      panel.replaceChildren(bar, feedList);
    } else if (tab === "certificates") {
      const g = el("div", "ppl-grid-2");
      if (bundle.certificates?.length)
        bundle.certificates.forEach((c) => g.append(certCard(c, true)));
      else
        g.append(
          el(
            "p",
            "lib-muted",
            "Complete a floor visit or get a Library edit approved to earn your first certificate.",
          ),
        );
      panel.replaceChildren(g);
    } else if (tab === "passes") {
      panel.replaceChildren(el("p", "lib-muted", "Loading plans & passes…"));
      const cfg = await fetch("/api/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}));
      const offer = cfg.access || {};
      const plans = [
        ...(offer.plans || []),
        ...(offer.addons || []).map((a) => ({ ...a, isAddon: true })),
      ];
      const wallets = offer.wallets || [];
      const currency = offer.currency || "BDT";
      const passes = priv.passes || [];

      const openPlanModal = (presetId = "") => {
        openCommunityModal({
          title: presetId ? "Request / Add Plan" : "Manage & Add Plan",
          build: (body, close) => {
            if (!plans.length) {
              body.append(
                el(
                  "p",
                  "lib-muted",
                  "No plans are currently published by the administrator.",
                ),
              );
              return;
            }
            const form = el("form", "ppl-form");
            const planSel = el("select");
            for (const p of plans) {
              const lbl = `${p.name || p.title || p.id}${p.price != null ? ` · ${p.price} ${currency}` : ""}`;
              planSel.add(new Option(lbl, p.id));
            }
            if (presetId) planSel.value = presetId;
            const couponRow = el("div", "ppl-row-actions");
            const couponIn = el("input");
            couponIn.placeholder = "Coupon code (optional)";
            couponIn.style.flex = "1 1 auto";
            const quoteBtn = el("button", "lib-btn quiet", "Check quote");
            quoteBtn.type = "button";
            couponRow.append(couponIn, quoteBtn);
            const quoteOut = el("small", "lib-muted", "");
            const updateQuote = async () => {
              quoteOut.textContent = "Checking server price…";
              try {
                const q = await apiJson("/api/access/quote", {
                  plan: planSel.value,
                  coupon: couponIn.value.trim() || undefined,
                });
                quoteOut.textContent = `Price: ${q.price} ${q.currency || currency}${q.coupon ? ` (coupon ${q.coupon} applied, list ${q.listPrice})` : ""}`;
              } catch (err) {
                quoteOut.textContent = err.message;
              }
            };
            planSel.onchange = updateQuote;
            quoteBtn.onclick = updateQuote;

            const modeSel = el("select");
            for (const w of wallets)
              modeSel.add(
                new Option(
                  `${w.name}${w.number ? ` · ${w.number}` : ""}`,
                  w.name,
                ),
              );
            const trxIn = el("input");
            trxIn.placeholder = "Payment transaction ID";
            trxIn.required = wallets.length > 0;
            const msg = el("small", "lib-muted", "");
            const acts = el("div", "ppl-row-actions");
            const submit = el(
              "button",
              "lib-btn",
              wallets.length ? "Submit payment request" : "Payments paused",
            );
            submit.type = "submit";
            submit.disabled = !wallets.length;
            const cancel = el("button", "lib-btn quiet", "Close");
            cancel.type = "button";
            cancel.onclick = close;
            acts.append(submit, cancel, msg);

            form.append(
              el("label", "", "Plan / Add-on"),
              planSel,
              el("label", "", "Coupon"),
              couponRow,
              quoteOut,
              el("label", "", "Payment method"),
              wallets.length
                ? modeSel
                : el(
                    "small",
                    "lib-muted",
                    "Online wallets are not configured yet. Ask gate reception.",
                  ),
              el("label", "", "Transaction ID"),
              trxIn,
              acts,
            );
            form.onsubmit = async (ev) => {
              ev.preventDefault();
              try {
                submit.disabled = true;
                const res = await apiJson("/api/access/purchase", {
                  plan: planSel.value,
                  mode: modeSel.value,
                  transaction: trxIn.value.trim(),
                  coupon: couponIn.value.trim() || undefined,
                });
                msg.textContent = res.message || `Request ${res.id} submitted.`;
                await reloadBundle();
                setTimeout(close, 900);
              } catch (err) {
                submit.disabled = false;
                msg.textContent = err.message;
              }
            };
            body.append(form);
            updateQuote();
          },
        });
      };

      const openRequestModal = async (p) => {
        openCommunityModal({
          title: `Pass request · ${p.id}`,
          build: async (body, close) => {
            const dl = el("dl", "status-detail-fields");
            const fill = (rec) => {
              dl.replaceChildren();
              for (const [k, v] of [
                ["Request ID", rec.id || p.id],
                ["Plan", rec.plan || rec.title || p.title || "—"],
                ["State", rec.state || p.state || "—"],
                [
                  "Amount",
                  rec.price != null
                    ? `${rec.price} ${rec.currency || currency}`
                    : "—",
                ],
                ["Method", rec.mode || "—"],
                ["Transaction", rec.transaction || "—"],
              ]) {
                dl.append(el("dt", "", k), el("dd", "", String(v)));
              }
            };
            fill(p);
            const row = el("div", "ppl-row-actions");
            const addBtn = el("button", "lib-btn", "+ Request another plan");
            addBtn.type = "button";
            addBtn.onclick = () => {
              close();
              openPlanModal("");
            };
            const closeB = el("button", "lib-btn quiet", "Close");
            closeB.type = "button";
            closeB.onclick = close;
            row.append(addBtn, closeB);
            body.append(dl, row);
            if (/^P\d{4,}$/.test(String(p.id))) {
              try {
                const live = await apiJson(`/api/access/request/${p.id}`);
                fill(live);
              } catch {
                // Keep snapshot details if live lookup fails.
              }
            }
          },
        });
      };

      const summary = kpiStrip([
        [
          `${priv.pass?.floors ?? 0} / ${priv.pass?.of ?? 489}`,
          "Active floors",
          "",
        ],
        [bundle.package || "visitor", "Package", ""],
        [bundle.card?.label || "Visitor", "ID card", ""],
        [String(passes.length), "Requests", ""],
      ]);

      const head = el("div", "ppl-hero-row");
      head.append(el("h2", "lib-section-title", "Available plans & passes"));
      const addPlanBtn = el("button", "lib-btn", "+ Add / Request plan");
      addPlanBtn.type = "button";
      addPlanBtn.onclick = () => openPlanModal("");
      head.append(addPlanBtn);

      const planGrid = el("div", "ppl-grid");
      for (const p of plans) {
        const c = el("article", "ppl-card");
        const top = el("div", "ppl-hero-row");
        top.append(
          el("span", "lib-code-tag", p.isAddon ? "ADD-ON" : "PLAN"),
          el(
            "strong",
            "",
            p.price != null ? `${p.price} ${currency}` : "Custom",
          ),
        );
        const selBtn = el("button", "lib-btn quiet", "Select / Manage");
        selBtn.type = "button";
        selBtn.onclick = () => openPlanModal(p.id);
        c.append(
          top,
          el("h3", "", p.name || p.title || p.id),
          el(
            "p",
            "lib-muted",
            p.note ||
              p.description ||
              (offer.months
                ? `Valid for ${offer.months} ${offer.months === 1 ? "month" : "months"}.`
                : "Pass"),
          ),
          selBtn,
        );
        planGrid.append(c);
      }
      if (!plans.length)
        planGrid.append(
          el(
            "p",
            "lib-muted ppl-empty-card",
            "No plans published yet. Contact gate reception.",
          ),
        );

      const reqWrap = el("div", "ppl-table-wrap");
      const table = el("table", "ppl-table");
      table.innerHTML =
        "<thead><tr><th>Request ID</th><th>Plan</th><th>State</th><th class='num'>Action</th></tr></thead>";
      const tbody = document.createElement("tbody");
      for (const p of passes) {
        const tr = document.createElement("tr");
        const actTd = document.createElement("td");
        actTd.className = "num";
        const mBtn = el("button", "lib-btn quiet", "Manage");
        mBtn.type = "button";
        mBtn.onclick = () => openRequestModal(p);
        actTd.append(mBtn);
        tr.append(
          el("td", "", p.id),
          el("td", "", p.title || p.plan || "—"),
          el("td", "", p.state || "—"),
          actTd,
        );
        tbody.append(tr);
      }
      if (!passes.length) {
        const tr = document.createElement("tr");
        const td = el("td", "lib-muted", "No payment requests recorded yet.");
        td.colSpan = 4;
        tr.append(td);
        tbody.append(tr);
      }
      table.append(tbody);
      reqWrap.append(table);

      panel.replaceChildren(
        summary,
        head,
        planGrid,
        el("h2", "lib-section-title", "My plan & payment requests"),
        reqWrap,
      );
    } else if (tab === "settings") {
      // Pro tabbed Settings console: Profile | Privacy | Notifications | Account
      const PRIVACY_ITEMS = [
        [
          "activity",
          "Activity & floor visits",
          "Controls who can view your visited floors and activity log.",
        ],
        [
          "contributions",
          "Library contributions",
          "Controls visibility of your approved edits, media and notes.",
        ],
        [
          "articles",
          "Published articles",
          "Controls who sees your Articles list on your public profile.",
        ],
        [
          "groups",
          "Groups & memberships",
          "Controls whether others can see which groups you joined.",
        ],
        [
          "certificates",
          "Earned certificates",
          "Controls public showcase of your verified certificates.",
        ],
        [
          "leaderboard",
          "Leaderboard & directory",
          "Hide yourself from public rankings by setting this to Private.",
        ],
        [
          "messages",
          "Direct messages",
          "Choose who can start a direct message conversation with you.",
        ],
        [
          "onlineStatus",
          "Online status",
          "Controls who sees when you were recently active.",
        ],
      ];
      const NOTIF_ITEMS = [
        ["messages", "Direct messages", "Unread badge alerts for new DMs."],
        ["comments", "Comment replies", "Alerts when someone replies to you."],
        ["reactions", "Comment reactions", "Alerts for 👍 ❤️ 🔥 💡 reactions."],
        [
          "moderation",
          "Moderation updates",
          "Alerts when edits or articles are approved or rejected.",
        ],
        [
          "certificates",
          "Certificates & targets",
          "Alerts when you unlock a new badge or certificate.",
        ],
      ];

      let setTab = "profile";
      const privDraft = {
        activity: "public",
        contributions: "public",
        articles: "public",
        groups: "public",
        certificates: "public",
        leaderboard: "public",
        messages: "members",
        onlineStatus: "members",
        ...(bundle.privacy || {}),
      };
      const notifDraft = {
        messages: true,
        comments: true,
        reactions: true,
        moderation: true,
        certificates: true,
        ...(bundle.notifications || {}),
      };

      const shell = el("div", "ppl-settings-shell");
      const sTabs = el("div", "ppl-settings-tabs");
      sTabs.setAttribute("role", "tablist");
      const sBody = el("div", "ppl-card ppl-settings-body");

      const saveSettings = async (payload, msgEl) => {
        msgEl.textContent = "Saving…";
        try {
          await apiJson("/api/profile/settings", payload);
          msgEl.textContent = "Saved.";
          await reloadBundle();
        } catch (err) {
          msgEl.textContent = err.message;
        }
      };

      const renderSettingsTab = () => {
        sTabs.replaceChildren();
        for (const [k, lbl] of [
          ["profile", "Profile"],
          ["privacy", "Privacy"],
          ["notifications", "Notifications"],
          ["account", "Account"],
        ]) {
          const b = el("button", "ppl-pill", lbl);
          b.type = "button";
          b.setAttribute("role", "tab");
          b.setAttribute("aria-pressed", String(setTab === k));
          b.onclick = () => {
            setTab = k;
            renderSettingsTab();
          };
          sTabs.append(b);
        }

        if (setTab === "profile") {
          const form = el("form", "ppl-form ppl-set-flat");
          const hIn = el("input");
          hIn.value = bundle.headline || "";
          hIn.placeholder = "Headline (e.g. Textile Process Engineer)";
          const lIn = el("input");
          lIn.value = bundle.location || "";
          lIn.placeholder = "Location (e.g. Dhaka, Bangladesh)";
          const bIn = el("textarea");
          bIn.value = bundle.bio || "";
          bIn.placeholder = "Short bio shown on your public profile…";
          const vis = el("input");
          vis.type = "checkbox";
          vis.checked = bundle.publicProfile !== false;
          const sw = el("label", "ppl-switch-row");
          sw.append(
            vis,
            el(
              "span",
              "",
              "List my public profile in the directory & leaderboard",
            ),
          );
          const msg = el("small", "lib-muted");
          const foot = el("div", "ppl-set-foot");
          const save = el("button", "lib-btn", "Save profile");
          save.type = "submit";
          foot.append(msg, save);
          form.append(
            el("label", "lib-kicker", "HEADLINE"),
            hIn,
            el("label", "lib-kicker", "LOCATION"),
            lIn,
            el("label", "lib-kicker", "BIO"),
            bIn,
            sw,
            foot,
          );
          form.onsubmit = (ev) => {
            ev.preventDefault();
            saveSettings(
              {
                headline: hIn.value,
                location: lIn.value,
                bio: bIn.value,
                publicProfile: vis.checked,
              },
              msg,
            );
          };
          sBody.replaceChildren(form);
        } else if (setTab === "privacy") {
          const head = el("div", "ppl-hero-row");
          const left = el("div");
          left.append(
            el("h3", "", "Module privacy controls"),
            el(
              "small",
              "lib-muted",
              "Control who can view each part of your activity and profile.",
            ),
          );
          const presets = el("div", "ppl-row-actions");
          for (const [val, lbl] of [
            ["public", "All public"],
            ["members", "Members only"],
            ["private", "All private"],
          ]) {
            const pBtn = el("button", "lib-btn quiet", lbl);
            pBtn.type = "button";
            pBtn.onclick = () => {
              for (const [k] of PRIVACY_ITEMS) privDraft[k] = val;
              renderSettingsTab();
            };
            presets.append(pBtn);
          }
          head.append(left, presets);

          const rows = el("div", "ppl-set-list");
          for (const [k, title, desc] of PRIVACY_ITEMS) {
            const r = el("div", "ppl-set-row");
            const meta = el("div", "ppl-set-meta");
            meta.append(
              el("strong", "", title),
              el("small", "lib-muted", desc),
            );
            const seg = el("div", "ppl-seg");
            seg.setAttribute("role", "group");
            seg.setAttribute("aria-label", title);
            for (const [v, lbl] of [
              ["public", "Public"],
              ["members", "Members"],
              ["private", "Private"],
            ]) {
              const sb = el("button", "", lbl);
              sb.type = "button";
              sb.setAttribute("aria-pressed", String(privDraft[k] === v));
              sb.onclick = () => {
                privDraft[k] = v;
                for (const c of seg.children)
                  c.setAttribute("aria-pressed", String(c === sb));
              };
              seg.append(sb);
            }
            r.append(meta, seg);
            rows.append(r);
          }
          const msg = el("small", "lib-muted");
          const foot = el("div", "ppl-set-foot");
          const save = el("button", "lib-btn", "Save privacy settings");
          save.type = "button";
          save.onclick = () =>
            saveSettings(
              {
                privacy: { ...privDraft },
                publicProfile: privDraft.leaderboard !== "private",
              },
              msg,
            );
          foot.append(msg, save);
          sBody.replaceChildren(head, rows, foot);
        } else if (setTab === "notifications") {
          const rows = el("div", "ppl-set-list");
          for (const [k, title, desc] of NOTIF_ITEMS) {
            const r = el("label", "ppl-set-row ppl-set-click");
            const meta = el("div", "ppl-set-meta");
            meta.append(
              el("strong", "", title),
              el("small", "lib-muted", desc),
            );
            const chk = el("input", "ppl-toggle-input");
            chk.type = "checkbox";
            chk.checked = Boolean(notifDraft[k]);
            chk.onchange = () => {
              notifDraft[k] = chk.checked;
            };
            r.append(meta, chk);
            rows.append(r);
          }
          const msg = el("small", "lib-muted");
          const foot = el("div", "ppl-set-foot");
          const save = el("button", "lib-btn", "Save notifications");
          save.type = "button";
          save.onclick = () =>
            saveSettings({ notifications: { ...notifDraft } }, msg);
          foot.append(msg, save);
          sBody.replaceChildren(
            el("h3", "", "Notification preferences"),
            rows,
            foot,
          );
        } else {
          const dl = el("dl", "status-detail-fields");
          for (const [k, v] of [
            ["Username", bundle.username],
            ["Role", bundle.role],
            ["Email (private)", priv.email || "Not set / shared demo"],
            ["Phone (private)", priv.phone || "Not set / shared demo"],
            ["Member since", fmtDate(bundle.made)],
          ]) {
            dl.append(el("dt", "", k), el("dd", "", String(v)));
          }
          const foot = el("div", "ppl-set-foot");
          const out = el("button", "lib-btn quiet", "Log out");
          out.type = "button";
          out.onclick = async () => {
            await fetch("/api/logout", { method: "POST" }).catch(() => {});
            location.href = "/";
          };
          foot.append(
            el(
              "small",
              "lib-muted",
              "Email and phone are never exposed on public profiles.",
            ),
            out,
          );
          sBody.replaceChildren(el("h3", "", "Account & session"), dl, foot);
        }
      };

      renderSettingsTab();
      shell.append(sTabs, sBody);
      panel.replaceChildren(shell);
    } else if (tab === "moderation" && isMod) {
      const { entries = [], articles = [] } = await apiJson(
        "/api/library/pending",
      );
      const list = el("div", "ppl-feed-list");
      for (const e of entries) {
        const card = el("div", "ppl-card");
        const link = el("a", "lib-cl-title", `${e.entityType}: ${e.entityId}`);
        link.href = e.href;
        card.append(
          el("span", "lib-code-tag", `${e.kind.toUpperCase()} · ${e.status}`),
          link,
          el("p", "", e.title ? `${e.title} — ${e.body}` : e.body),
          el("small", "lib-muted", `By ${e.author} · ${fmtDate(e.at)}`),
        );
        const noteIn = el("input");
        noteIn.placeholder = "Optional moderator note";
        const bar = el("div", "lib-inline-mod");
        const app = el("button", "is-approve", "Approve");
        app.type = "button";
        app.onclick = () =>
          runModerationAction(
            e.id,
            { action: "approve", moderatorNote: noteIn.value },
            draw,
          );
        const rej = el("button", "is-reject", "Reject");
        rej.type = "button";
        rej.onclick = () =>
          runModerationAction(
            e.id,
            { action: "reject", moderatorNote: noteIn.value },
            draw,
          );
        const del = el("button", "is-delete", "Delete");
        del.type = "button";
        del.onclick = () =>
          runModerationAction(e.id, { action: "delete" }, draw);
        bar.append(noteIn, app, rej, del);
        card.append(bar);
        list.append(card);
      }
      for (const a of articles) {
        const card = el("div", "ppl-card");
        const link = el("a", "lib-cl-title", a.title);
        link.href = `/articles/${encodeURIComponent(a.slug)}`;
        card.append(
          el("span", "lib-code-tag", "JOURNAL · PENDING"),
          link,
          el("p", "", a.summary || ""),
          el("small", "lib-muted", `By ${a.author}`),
        );
        const bar = el("div", "lib-inline-mod");
        const app = el("button", "is-approve", "Publish");
        app.type = "button";
        app.onclick = async () => {
          await apiJson(
            `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
            { action: "approve" },
          );
          draw();
        };
        const rej = el("button", "is-reject", "Reject");
        rej.type = "button";
        rej.onclick = async () => {
          await apiJson(
            `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
            { action: "reject" },
          );
          draw();
        };
        bar.append(app, rej);
        card.append(bar);
        list.append(card);
      }
      if (!list.childElementCount)
        list.append(el("p", "lib-muted", "Moderation queue is empty!"));
      panel.replaceChildren(list);
    }
  };
  main.replaceChildren(hero, tabs, panel);
  const onHash = () => {
    const next = location.hash.slice(1);
    if (defs.some(([k]) => k === next) && next !== tab) {
      tab = next;
      draw();
    }
  };
  window.addEventListener("hashchange", onHash);
  await draw();
}
