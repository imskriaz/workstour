// Community Feed, Groups, Journal Articles & Direct/Group Chat views.
import { el } from "./library-home.js";
import { renderArticleBlocks } from "./library-dossier.js";
import { createShareBar, makeFramedImage } from "./share-bar.js";
import { openAuthModal } from "./auth-modal.js";

const fmtDate = (iso) => {
  if (!iso) return "";
  const ms = Date.parse(iso);
  return Number.isFinite(ms)
    ? new Date(ms).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
};

const readImg = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (file.size > 1_500_000)
      return reject(new Error("Max image size is 1.5 MB."));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("Could not read image."));
    r.readAsDataURL(file);
  });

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

export async function renderFeedView(main, access, groupFilter = "") {
  document.title = groupFilter
    ? `Group Feed — Works Tour`
    : "Activity Feed — Works Tour";
  const hero = el("section", "ppl-hero");
  const row = el("div", "ppl-hero-row");
  const left = el("div");
  left.append(
    el(
      "h1",
      "",
      groupFilter ? `Group Feed · ${groupFilter}` : "Activity & Social Feed",
    ),
    el(
      "p",
      "",
      "System updates, approved Library edits, journal articles, groups and member posts.",
    ),
  );
  row.append(
    left,
    createShareBar({ url: location.href, title: "Works Tour Community Feed" }),
  );
  hero.append(row);

  const filterBar = el("div", "lib-list-toolbar");
  const kindSel = el("select");
  for (const [v, l] of [
    ["", "All activity"],
    ["post", "Posts"],
    ["article", "Journal articles"],
    ["wiki", "Library updates"],
    ["group", "Groups"],
  ])
    kindSel.add(new Option(l, v));
  filterBar.append(kindSel);

  const composer = el("form", "ppl-form");
  const textIn = el("textarea");
  textIn.placeholder = access.signedIn
    ? "Share a factory note, question, milestone or photo…"
    : "Log in to post updates to the feed…";
  textIn.disabled = !access.signedIn;
  const tagsIn = el("input");
  tagsIn.placeholder = "Tags (comma-separated, e.g. spinning, quality)";
  tagsIn.disabled = !access.signedIn;
  const imgIn = el("input");
  imgIn.type = "file";
  imgIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  imgIn.disabled = !access.signedIn;
  const postBtn = el(
    "button",
    "lib-btn",
    access.signedIn ? "Post update" : "Log in to post",
  );
  postBtn.type = access.signedIn ? "submit" : "button";
  if (!access.signedIn)
    postBtn.onclick = () =>
      openAuthModal({ mode: "login", onSignedIn: () => location.reload() });
  const msg = el("small", "lib-muted");
  const actRow = el("div", "ppl-row-actions");
  actRow.append(imgIn, postBtn, msg);
  composer.append(textIn, tagsIn, actRow);

  const list = el("div", "ppl-feed-list");
  const load = async () => {
    list.replaceChildren(el("p", "lib-muted", "Loading feed…"));
    try {
      const qs = new URLSearchParams();
      if (groupFilter) qs.set("group", groupFilter);
      if (kindSel.value) qs.set("kind", kindSel.value);
      const { entries } = await apiJson(`/api/social/feed?${qs}`);
      list.replaceChildren();
      if (!entries.length)
        return list.append(el("p", "lib-muted", "No feed activity yet."));
      for (const e of entries) {
        const card = el("article", "ppl-card");
        const meta = el("div", "ppl-post-meta");
        const authLink = el("a", "lib-wiki-link", e.author);
        authLink.href = `/people/${encodeURIComponent(String(e.author).toLowerCase())}`;
        meta.append(
          el("span", "lib-code-tag", e.eventType.toUpperCase()),
          authLink,
          el("span", "", fmtDate(e.at)),
        );
        if (e.status && e.status !== "published" && e.status !== "approved")
          meta.append(el("span", "lib-status-tag", e.status));
        card.append(meta);
        if (e.title) {
          const h = e.href
            ? el("a", "lib-cl-title", e.title)
            : el("h3", "", e.title);
          if (e.href) h.href = e.href;
          card.append(h);
        }
        if (e.body) card.append(el("p", "", e.body));
        if (e.imageData)
          card.append(
            makeFramedImage(e.imageData, e.imageCaption || e.title || ""),
          );
        if (e.tags?.length) {
          const tags = el("div", "ppl-tags");
          e.tags.forEach((t) => tags.append(el("span", "ppl-tag", `#${t}`)));
          card.append(tags);
        }
        const actions = el("div", "lib-inline-mod");
        if (e.eventType === "post") {
          const likeBtn = el("button", "", `♥ ${e.likes?.length ?? 0}`);
          likeBtn.type = "button";
          likeBtn.onclick = async () => {
            if (!access.signedIn)
              return openAuthModal({
                mode: "login",
                onSignedIn: () => location.reload(),
              });
            await apiJson(`/api/social/posts/${encodeURIComponent(e.id)}`, {
              action: "like",
            });
            load();
          };
          actions.append(likeBtn);
          const repBtn = el("button", "", `Reply (${e.comments?.length ?? 0})`);
          repBtn.type = "button";
          repBtn.onclick = async () => {
            if (!access.signedIn)
              return openAuthModal({
                mode: "login",
                onSignedIn: () => location.reload(),
              });
            const txt = window.prompt("Reply:");
            if (!txt) return;
            await apiJson(`/api/social/posts/${encodeURIComponent(e.id)}`, {
              action: "comment",
              text: txt,
            });
            load();
          };
          actions.append(repBtn);
          if (
            access.isAdmin ||
            access.canModerate ||
            e.author === access.username
          ) {
            const editBtn = el("button", "", "Edit");
            editBtn.type = "button";
            editBtn.onclick = async () => {
              const nextText = window.prompt("Update post:", e.body || "");
              if (!nextText || nextText.trim().length < 2) return;
              try {
                await apiJson(`/api/social/posts/${encodeURIComponent(e.id)}`, {
                  action: "edit",
                  text: nextText.trim(),
                });
                load();
              } catch (err) {
                window.alert(err.message);
              }
            };
            const del = el("button", "is-delete", "Delete");
            del.type = "button";
            del.onclick = async () => {
              if (!window.confirm("Delete this post?")) return;
              try {
                await apiJson(`/api/social/posts/${encodeURIComponent(e.id)}`, {
                  action: "delete",
                });
                load();
              } catch (err) {
                window.alert(err.message);
              }
            };
            actions.append(editBtn, del);
          }
        }
        if (
          e.eventType === "wiki" &&
          e.wikiId &&
          (access.isAdmin || access.canModerate) &&
          e.status !== "approved"
        ) {
          const app = el("button", "is-approve", "Approve");
          app.type = "button";
          app.onclick = async () => {
            await apiJson(
              `/api/library/moderate/${encodeURIComponent(e.wikiId)}`,
              { action: "approve" },
            );
            load();
          };
          actions.append(app);
        }
        if (
          e.eventType === "article" &&
          e.slug &&
          (access.isAdmin || access.canModerate) &&
          e.status !== "published"
        ) {
          const app = el("button", "is-approve", "Publish");
          app.type = "button";
          app.onclick = async () => {
            await apiJson(
              `/api/social/articles/${encodeURIComponent(e.slug)}/action`,
              { action: "approve" },
            );
            load();
          };
          actions.append(app);
        }
        actions.append(
          createShareBar({
            url: e.href || `/feed`,
            title: e.title || e.body.slice(0, 60),
          }),
        );
        card.append(actions);
        if (e.comments?.length) {
          const cm = el("div", "ppl-comments");
          for (const c of e.comments.slice(-5)) {
            const line = el("div", "ppl-comment");
            line.append(
              el("strong", "", `${c.author}: `),
              document.createTextNode(c.text),
            );
            cm.append(line);
          }
          card.append(cm);
        }
        list.append(card);
      }
    } catch (err) {
      list.replaceChildren(el("p", "lib-muted", err.message));
    }
  };
  composer.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const imageData = await readImg(imgIn.files?.[0]);
      await apiJson("/api/social/posts", {
        text: textIn.value,
        tags: tagsIn.value,
        groupSlug: groupFilter,
        imageData,
        imageCaption: imgIn.files?.[0]?.name || "",
      });
      textIn.value = "";
      tagsIn.value = "";
      imgIn.value = "";
      msg.textContent = "Posted.";
      load();
    } catch (err) {
      msg.textContent = err.message;
    }
  };
  kindSel.onchange = load;
  main.replaceChildren(hero, filterBar, composer, list);
  await load();
}

export async function renderGroupsView(main, access, slug = "") {
  if (slug) {
    const { groups } = await apiJson("/api/social/groups");
    const g = groups.find((x) => x.slug === slug);
    if (!g) {
      main.replaceChildren(el("p", "lib-muted", "Group not found."));
      return;
    }
    const isMember =
      access.username && (g.members ?? []).includes(access.username);
    const bar = el("div", "ppl-hero");
    const row = el("div", "ppl-hero-row");
    const info = el("div");
    info.append(
      el("h1", "", g.name),
      el(
        "p",
        "",
        `${g.category} · ${g.members?.length ?? 0} members · ${g.description}`,
      ),
    );
    const btns = el("div", "ppl-row-actions");
    const joinBtn = el(
      "button",
      "lib-btn",
      isMember ? "Leave group" : "Join group",
    );
    joinBtn.type = "button";
    joinBtn.onclick = async () => {
      if (!access.signedIn)
        return openAuthModal({
          mode: "login",
          onSignedIn: () => location.reload(),
        });
      await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
        action: isMember ? "leave" : "join",
      });
      location.reload();
    };
    const chatLink = el("a", "lib-btn quiet", "Group chat");
    chatLink.href = `/messages?group=${encodeURIComponent(g.slug)}`;
    btns.append(joinBtn, chatLink);
    if (access.isAdmin || access.canModerate || g.owner === access.username) {
      const editGrp = el("button", "lib-btn quiet", "Edit");
      editGrp.type = "button";
      editGrp.onclick = async () => {
        const nextDesc = window.prompt(
          "Group description:",
          g.description || "",
        );
        if (nextDesc === null) return;
        try {
          await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
            action: "update",
            description: nextDesc.trim(),
          });
          location.reload();
        } catch (err) {
          window.alert(err.message);
        }
      };
      const delGrp = el("button", "lib-btn quiet", "Delete");
      delGrp.type = "button";
      delGrp.onclick = async () => {
        if (!window.confirm(`Delete group "${g.name}"?`)) return;
        try {
          await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
            action: "delete",
          });
          location.href = "/groups";
        } catch (err) {
          window.alert(err.message);
        }
      };
      btns.append(editGrp, delGrp);
    }
    btns.append(createShareBar({ url: location.href, title: g.name }));
    row.append(info, btns);
    bar.append(row);
    const canManageGrp = Boolean(
      access.isAdmin || access.canModerate || g.owner === access.username,
    );
    const membersCard = el("section", "ppl-card");
    membersCard.style.marginBottom = "10px";
    membersCard.append(el("h3", "", `Members (${g.members?.length ?? 0})`));
    const mRow = el("div", "ppl-row-actions");
    const modSet = new Set(g.moderators ?? []);
    for (const m of g.members ?? []) {
      const chip = el("span", "lib-status-tag");
      const roleTag = m === g.owner ? "OWNER" : modSet.has(m) ? "MOD" : "";
      const a = el("a", "lib-wiki-link", roleTag ? `${m} (${roleTag})` : m);
      a.href = `/people/${encodeURIComponent(m.toLowerCase())}`;
      chip.append(a);
      if (canManageGrp && m !== g.owner) {
        const isGrpMod = modSet.has(m);
        const toggleMod = el(
          "button",
          "ppl-chat-acts-btn",
          isGrpMod ? "↓" : "↑",
        );
        toggleMod.type = "button";
        toggleMod.title = isGrpMod
          ? "Demote moderator"
          : "Promote to moderator";
        toggleMod.onclick = async () => {
          await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
            action: isGrpMod ? "demote" : "promote",
            username: m,
          });
          location.reload();
        };
        const kick = el("button", "ppl-chat-acts-btn", "×");
        kick.type = "button";
        kick.title = `Remove ${m}`;
        kick.onclick = async () => {
          if (!window.confirm(`Remove ${m} from ${g.name}?`)) return;
          await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
            action: "kick",
            username: m,
          });
          location.reload();
        };
        chip.append(document.createTextNode(" "), toggleMod, kick);
      }
      mRow.append(chip);
    }
    membersCard.append(mRow);
    const feedHost = el("div");
    main.replaceChildren(bar, membersCard, feedHost);
    await renderFeedView(feedHost, access, g.slug);
    return;
  }

  document.title = "Groups — Works Tour";
  const hero = el("section", "jrn-hero");
  const hRow = el("div", "ppl-hero-row");
  const hLeft = el("div");
  hLeft.append(
    el("span", "lib-kicker", "INTERNAL WORKSPACES"),
    el("h1", "", "Interest & Campus Groups"),
    el(
      "p",
      "",
      "Private or open engineering spaces for floor notes, linked articles and group chat.",
    ),
  );
  const newBtn = el(
    "button",
    "lib-btn",
    access.signedIn ? "+ Create group" : "Log in to create",
  );
  newBtn.type = "button";
  const msgLink = el("a", "lib-btn quiet", "Messages");
  msgLink.href = "/messages";
  const hActs = el("div", "ppl-row-actions");
  hActs.append(msgLink, newBtn);
  hRow.append(hLeft, hActs);
  hero.append(hRow);

  const form = el("form", "ppl-form");
  form.hidden = true;
  const nameIn = el("input");
  nameIn.placeholder = "New group name";
  nameIn.required = true;
  const catIn = el("input");
  catIn.placeholder = "Category (e.g. Spinning, Dyeing, Compliance)";
  const descIn = el("textarea");
  descIn.placeholder = "Short description of what members collaborate on…";
  const btn = el("button", "lib-btn", "Create group");
  btn.type = "submit";
  const cancelBtn = el("button", "lib-btn quiet", "Cancel");
  cancelBtn.type = "button";
  cancelBtn.onclick = () => (form.hidden = true);
  const msg = el("small", "lib-muted");
  const fRow = el("div", "ppl-row-actions");
  fRow.append(btn, cancelBtn, msg);
  form.append(nameIn, catIn, descIn, fRow);
  newBtn.onclick = () => {
    if (!access.signedIn)
      return openAuthModal({
        mode: "login",
        onSignedIn: () => location.reload(),
      });
    form.hidden = !form.hidden;
    if (!form.hidden) nameIn.focus();
  };

  const toolbar = el("div", "lib-list-toolbar");
  const qIn = el("input");
  qIn.type = "search";
  qIn.placeholder = "Search groups by name or category…";
  toolbar.append(qIn);

  const grid = el("div", "ppl-grid");
  let allGroups = [];
  const paint = () => {
    const q = qIn.value.trim().toLowerCase();
    const shown = allGroups.filter(
      (g) =>
        !q ||
        `${g.name} ${g.category} ${g.description}`.toLowerCase().includes(q),
    );
    grid.replaceChildren();
    if (!shown.length) {
      const empty = el("div", "jrn-empty");
      empty.style.gridColumn = "1 / -1";
      empty.append(
        el(
          "h3",
          "",
          allGroups.length ? "No matching groups" : "Start a domain group",
        ),
        el(
          "p",
          "lib-muted",
          allGroups.length
            ? "Clear your filter to see all groups."
            : "Pick a suggested workspace below to launch a group in 1 click.",
        ),
      );
      if (!allGroups.length) {
        const tpls = el("div", "ppl-grid");
        for (const [name, cat, desc] of [
          [
            "Spinning Engineers",
            "Spinning",
            "Ring, rotor, air-jet counts, TM & carding QA.",
          ],
          [
            "Dyeing & ETP Ops",
            "Wet Processing",
            "Shade matching, recipe notes & ETP compliance.",
          ],
          [
            "Garment IE & Lean",
            "Apparel",
            "SAM, line balancing, SMV & floor ergonomics.",
          ],
        ]) {
          const card = el("button", "jrn-tpl-card");
          card.type = "button";
          card.append(
            el("span", "lib-code-tag", cat.toUpperCase()),
            el("strong", "", name),
            el("small", "lib-muted", desc),
          );
          card.onclick = () => {
            if (!access.signedIn)
              return openAuthModal({
                mode: "login",
                onSignedIn: () => location.reload(),
              });
            nameIn.value = name;
            catIn.value = cat;
            descIn.value = desc;
            form.hidden = false;
            nameIn.focus();
          };
          tpls.append(card);
        }
        empty.append(tpls);
      }
      grid.append(empty);
      return;
    }
    for (const g of shown) {
      const card = el("article", "ppl-card");
      const a = el("a", "lib-cl-title", g.name);
      a.href = `/groups/${encodeURIComponent(g.slug)}`;
      const cFoot = el("div", "ppl-row-actions");
      const open = el("a", "lib-btn quiet", "Open");
      open.href = `/groups/${encodeURIComponent(g.slug)}`;
      const chat = el("a", "lib-btn quiet", "Chat");
      chat.href = `/messages?group=${encodeURIComponent(g.slug)}`;
      cFoot.append(open, chat);
      card.append(
        el("span", "lib-code-tag", g.category || "GROUP"),
        a,
        el("p", "", g.description || "Collaborative engineering group."),
        el(
          "small",
          "lib-muted",
          `${g.members?.length ?? 0} members · Owner: ${g.owner}`,
        ),
        cFoot,
      );
      grid.append(card);
    }
  };
  const load = async () => {
    const { groups } = await apiJson("/api/social/groups");
    allGroups = groups || [];
    paint();
  };
  qIn.oninput = paint;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await apiJson("/api/social/groups", {
        name: nameIn.value,
        category: catIn.value,
        description: descIn.value,
      });
      nameIn.value = catIn.value = descIn.value = "";
      form.hidden = true;
      msg.textContent = "";
      load();
    } catch (err) {
      msg.textContent = err.message;
    }
  };
  main.replaceChildren(hero, form, toolbar, grid);
  await load();
}

export async function renderJournalView(main, access, slug = "") {
  if (slug) {
    const { article } = await apiJson(
      `/api/social/articles/${encodeURIComponent(slug)}`,
    );
    document.title = `${article.title} — Works Tour Journal`;
    const hero = el("section", "ppl-hero");
    const row = el("div", "ppl-hero-row");
    const left = el("div");
    const by = el("a", "lib-wiki-link", article.author);
    by.href = `/people/${encodeURIComponent(article.author.toLowerCase())}`;
    const meta = el("p", "");
    meta.append(
      el("span", "lib-status-tag", article.status),
      document.createTextNode(" · By "),
      by,
      document.createTextNode(` · ${fmtDate(article.updatedAt || article.at)}`),
    );
    left.append(el("h1", "", article.title), meta);
    row.append(
      left,
      createShareBar({ url: location.href, title: article.title }),
    );
    hero.append(row);
    const bodyCard = el("article", "lib-mat-article");
    if (article.coverData)
      bodyCard.append(makeFramedImage(article.coverData, article.title));
    const prose = el("div");
    renderArticleBlocks(prose, article.body);
    bodyCard.append(prose);
    const mod = el("div", "lib-inline-mod");
    const isMod = Boolean(access.isAdmin || access.canModerate);
    const isArtAuthor = Boolean(
      access.username && article.author === access.username,
    );
    const canAuthorEdit = isArtAuthor && article.status !== "published";
    if (isMod) {
      if (article.status !== "published") {
        const app = el("button", "is-approve", "Approve & Publish");
        app.type = "button";
        app.onclick = async () => {
          try {
            await apiJson(
              `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
              { action: "approve" },
            );
            location.reload();
          } catch (err) {
            window.alert(err.message);
          }
        };
        mod.append(app);
      }
      if (article.status !== "rejected") {
        const rej = el("button", "is-reject", "Reject");
        rej.type = "button";
        rej.onclick = async () => {
          try {
            await apiJson(
              `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
              { action: "reject" },
            );
            location.reload();
          } catch (err) {
            window.alert(err.message);
          }
        };
        mod.append(rej);
      }
    }
    if (isMod || canAuthorEdit) {
      const editArt = el("button", "", "Edit");
      editArt.type = "button";
      editArt.onclick = async () => {
        const nextTitle = window.prompt("Article title:", article.title || "");
        if (nextTitle === null || nextTitle.trim().length < 4) return;
        const nextSum = window.prompt("Summary:", article.summary || "");
        if (nextSum === null) return;
        try {
          await apiJson("/api/social/articles", {
            slug: article.slug,
            title: nextTitle.trim(),
            summary: nextSum.trim(),
            body: article.body,
            tags: article.tags,
            status: article.status === "draft" ? "draft" : "pending",
          });
          location.reload();
        } catch (err) {
          window.alert(err.message);
        }
      };
      const del = el("button", "is-delete", "Delete");
      del.type = "button";
      del.onclick = async () => {
        if (!window.confirm("Delete this article?")) return;
        try {
          await apiJson(
            `/api/social/articles/${encodeURIComponent(article.slug)}/action`,
            { action: "delete" },
          );
          location.href = "/journal";
        } catch (err) {
          window.alert(err.message);
        }
      };
      mod.append(editArt, del);
    }
    const back = el("a", "lib-btn quiet", "← All articles");
    back.href = "/journal";
    main.replaceChildren(hero, bodyCard, mod, back);
    return;
  }

  document.title = "Engineering Journal — Works Tour";
  const hero = el("section", "ppl-hero");
  hero.append(
    el("h1", "", "Engineering Journal & Articles"),
    el(
      "p",
      "",
      "Publish rich wiki-markup articles with :::callout, :::kpis, :::steps, :::formula and tables.",
    ),
  );
  const form = el("form", "ppl-form");
  const titleIn = el("input");
  titleIn.placeholder = "Article title";
  titleIn.required = true;
  const sumIn = el("input");
  sumIn.placeholder = "One-line summary";
  const tagsIn = el("input");
  tagsIn.placeholder = "Tags (comma-separated)";
  const bodyIn = el("textarea");
  bodyIn.rows = 8;
  bodyIn.placeholder =
    "Write with wiki syntax (# Heading, **bold**, :::callout, :::kpis, :::steps, :::formula)…";
  const btn = el(
    "button",
    "lib-btn",
    access.signedIn ? "Publish / Submit" : "Log in to write",
  );
  btn.type = access.signedIn ? "submit" : "button";
  if (!access.signedIn)
    btn.onclick = () =>
      openAuthModal({ mode: "login", onSignedIn: () => location.reload() });
  const msg = el("small", "lib-muted");
  const ar = el("div", "ppl-row-actions");
  ar.append(btn, msg);
  form.append(titleIn, sumIn, tagsIn, bodyIn, ar);

  const grid = el("div", "ppl-grid");
  grid.style.marginTop = "12px";
  const load = async () => {
    const { articles } = await apiJson("/api/social/articles");
    grid.replaceChildren();
    if (!articles.length)
      return grid.append(
        el("p", "lib-muted", "No journal articles published yet."),
      );
    for (const a of articles) {
      const card = el("article", "ppl-card");
      const link = el("a", "lib-cl-title", a.title);
      link.href = `/journal/${encodeURIComponent(a.slug)}`;
      card.append(
        el("span", "lib-status-tag", a.status),
        link,
        el("p", "", a.summary || ""),
        el(
          "small",
          "lib-muted",
          `By ${a.author} · ${fmtDate(a.updatedAt || a.at)}`,
        ),
      );
      if ((access.isAdmin || access.canModerate) && a.status !== "published") {
        const mod = el("div", "lib-inline-mod");
        const app = el("button", "is-approve", "Approve");
        app.type = "button";
        app.onclick = async () => {
          await apiJson(
            `/api/social/articles/${encodeURIComponent(a.slug)}/action`,
            { action: "approve" },
          );
          load();
        };
        mod.append(app);
        card.append(mod);
      }
      grid.append(card);
    }
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const res = await apiJson("/api/social/articles", {
        title: titleIn.value,
        summary: sumIn.value,
        tags: tagsIn.value,
        body: bodyIn.value,
      });
      titleIn.value = sumIn.value = tagsIn.value = bodyIn.value = "";
      msg.textContent =
        res.article.status === "published"
          ? "Published!"
          : "Submitted for moderator approval.";
      load();
    } catch (err) {
      msg.textContent = err.message;
    }
  };
  main.replaceChildren(hero, form, grid);
  await load();
}

export async function renderMessagesView(main, access) {
  document.title = "Messages & Group Chat — Works Tour";
  if (!access.signedIn) {
    const card = el("div", "ppl-card");
    const btn = el("button", "lib-btn", "Log in to message");
    btn.type = "button";
    btn.onclick = () =>
      openAuthModal({ mode: "login", onSignedIn: () => location.reload() });
    card.append(
      el("h2", "", "Direct Messages & Group Chat"),
      el("p", "", "Sign in to chat with members and join group rooms."),
      btn,
    );
    main.replaceChildren(card);
    return;
  }
  const params = new URLSearchParams(location.search);
  let activeGroup = params.get("group") || "";
  let activePeer = params.get("with") || "";
  let filterText = "";
  let attachedImg = null;
  let lastSig = "";

  const shell = el("div", "ppl-chat-shell");
  const side = el("aside", "ppl-chat-side");
  const chatMain = el("section", "ppl-chat-main");
  const head = el("div", "ppl-chat-head");
  const roomTitle = el("strong", "", "Select a conversation");
  const searchIn = el("input", "ppl-chat-search");
  searchIn.type = "search";
  searchIn.placeholder = "Filter messages…";
  head.append(roomTitle, searchIn);

  const log = el("div", "ppl-chat-log");
  const fileChip = el("button", "wt-support-file-chip");
  fileChip.type = "button";
  fileChip.hidden = true;
  const form = el("form", "ppl-chat-form is-rich");
  const fileIn = el("input", "wt-sup-sr");
  fileIn.type = "file";
  fileIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  const clipBtn = el("button", "lib-btn quiet ppl-chat-clip", "Attach");
  clipBtn.type = "button";
  clipBtn.onclick = () => fileIn.click();
  fileChip.onclick = () => {
    attachedImg = null;
    fileIn.value = "";
    fileChip.hidden = true;
  };
  fileIn.onchange = async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await readImg(f);
      attachedImg = { name: f.name, dataUrl };
      fileChip.textContent = `${f.name.slice(0, 24)} ×`;
      fileChip.hidden = false;
    } catch (err) {
      window.alert(err.message);
    }
  };
  const msgIn = el("input");
  msgIn.placeholder = "Write a message…";
  const sendBtn = el("button", "lib-btn", "Send");
  sendBtn.type = "submit";
  form.append(clipBtn, fileIn, msgIn, sendBtn);
  chatMain.append(head, log, fileChip, form);
  shell.append(side, chatMain);

  const load = async (force = false) => {
    const qs = new URLSearchParams();
    if (activeGroup) qs.set("group", activeGroup);
    else if (activePeer) qs.set("with", activePeer);
    const [{ messages, conversations }, { groups }, peopleData] =
      await Promise.all([
        apiJson(`/api/social/messages?${qs}`),
        apiJson("/api/social/groups"),
        apiJson("/api/people").catch(() => ({ people: [] })),
      ]);
    const sig = JSON.stringify([
      activeGroup,
      activePeer,
      filterText,
      conversations.length,
      groups.length,
      messages.map((m) => [m.id, m.text, m.editedAt]),
    ]);
    if (!force && sig === lastSig) return;
    lastSig = sig;
    roomTitle.textContent = activeGroup
      ? `#${activeGroup}`
      : activePeer
        ? `@${activePeer}`
        : "Messages";

    side.replaceChildren(el("strong", "lib-kicker", "DIRECT & GROUPS"));
    const newPeerBtn = el("button", "ppl-chat-peer", "+ New direct message");
    newPeerBtn.type = "button";
    newPeerBtn.onclick = () => {
      const u = window.prompt("Username to message:");
      if (!u) return;
      activePeer = u.trim().toLowerCase();
      activeGroup = "";
      load(true);
    };
    side.append(newPeerBtn);
    for (const u of conversations) {
      const b = el(
        "button",
        `ppl-chat-peer${activePeer === u && !activeGroup ? " is-active" : ""}`,
        `@${u}`,
      );
      b.type = "button";
      b.onclick = () => {
        activePeer = u;
        activeGroup = "";
        load(true);
      };
      side.append(b);
    }
    for (const g of groups) {
      const b = el(
        "button",
        `ppl-chat-peer${activeGroup === g.slug ? " is-active" : ""}`,
        `#${g.name}`,
      );
      b.type = "button";
      b.onclick = () => {
        activeGroup = g.slug;
        activePeer = "";
        load(true);
      };
      side.append(b);
    }
    const others = (peopleData?.people || [])
      .map((p) => p.username)
      .filter((u) => u !== access.username && !conversations.includes(u))
      .slice(0, 8);
    if (others.length) {
      side.append(el("strong", "lib-kicker", "MEMBERS"));
      for (const u of others) {
        const b = el(
          "button",
          `ppl-chat-peer${activePeer === u && !activeGroup ? " is-active" : ""}`,
          `@${u}`,
        );
        b.type = "button";
        b.onclick = () => {
          activePeer = u;
          activeGroup = "";
          load(true);
        };
        side.append(b);
      }
    }

    const q = filterText.trim().toLowerCase();
    const shown = q
      ? messages.filter((m) =>
          `${m.from} ${m.text || ""}`.toLowerCase().includes(q),
        )
      : messages;
    log.replaceChildren();
    if (!activeGroup && !activePeer) {
      log.append(
        el("p", "lib-muted", "Pick a conversation or start a direct message."),
      );
    } else if (!shown.length) {
      log.append(
        el(
          "p",
          "lib-muted",
          q ? "No matching messages." : "No messages yet — say hello!",
        ),
      );
    } else {
      for (const m of shown) {
        const mine = m.from === access.username;
        const b = el("div", `ppl-chat-msg${mine ? " is-mine" : ""}`);
        const meta = el("div", "ppl-chat-meta");
        meta.append(
          el(
            "small",
            "lib-muted",
            `${m.from} · ${fmtDate(m.at)}${m.editedAt ? " (edited)" : ""}`,
          ),
        );
        if (mine || access.isAdmin || access.canModerate) {
          const acts = el("span", "ppl-chat-acts");
          if (mine) {
            const ed = el("button", "", "Edit");
            ed.type = "button";
            ed.onclick = async () => {
              const next = window.prompt("Edit message:", m.text || "");
              if (!next || !next.trim()) return;
              await apiJson(
                `/api/social/messages/${encodeURIComponent(m.id)}`,
                {
                  action: "edit",
                  text: next.trim(),
                },
              );
              load(true);
            };
            acts.append(ed);
          }
          const del = el("button", "", "×");
          del.type = "button";
          del.title = "Delete message";
          del.onclick = async () => {
            if (!window.confirm("Delete this message?")) return;
            await apiJson(`/api/social/messages/${encodeURIComponent(m.id)}`, {
              action: "delete",
            });
            load(true);
          };
          acts.append(del);
          meta.append(acts);
        }
        b.append(meta);
        if (m.text) b.append(el("div", "", m.text));
        if (m.imageData)
          b.append(makeFramedImage(m.imageData, m.imageCaption || ""));
        log.append(b);
      }
      log.scrollTop = log.scrollHeight;
    }
    apiJson("/api/social/messages/read", {}).catch(() => {});
  };

  searchIn.oninput = () => {
    filterText = searchIn.value;
    load(true);
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!activeGroup && !activePeer) {
      const u = window.prompt("Recipient username:");
      if (!u) return;
      activePeer = u.trim().toLowerCase();
    }
    if (!msgIn.value.trim() && !attachedImg) return;
    try {
      await apiJson("/api/social/messages", {
        to: activeGroup ? "" : activePeer,
        groupSlug: activeGroup,
        text: msgIn.value.trim(),
        imageData: attachedImg?.dataUrl || null,
        imageCaption: attachedImg?.name || "",
      });
      msgIn.value = "";
      attachedImg = null;
      fileIn.value = "";
      fileChip.hidden = true;
      load(true);
    } catch (err) {
      window.alert(err.message);
    }
  };
  main.replaceChildren(shell);
  await load(true);
  const poll = setInterval(() => {
    if (!document.hidden && location.pathname.startsWith("/messages"))
      load(false).catch(() => {});
    else if (!location.pathname.startsWith("/messages")) clearInterval(poll);
  }, 5000);
  window.addEventListener("pagehide", () => clearInterval(poll), {
    once: true,
  });
}
