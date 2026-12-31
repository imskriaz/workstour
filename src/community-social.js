// Community Feed, Groups, Journal Articles & Direct/Group Chat views.
import { el } from "./library-home.js";
import { renderArticleBlocks } from "./library-dossier.js";
import { createShareBar, makeFramedImage } from "./share-bar.js";
import { openAuthModal } from "./auth-modal.js";
import {
  buildReactionBar,
  createMoreMenu,
  openCommunityModal,
  openTextPromptModal,
} from "./community-modal.js";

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
    el("span", "lib-kicker", groupFilter ? "GROUP WORKSPACE" : "LIVE STREAM"),
    el(
      "h1",
      "",
      groupFilter ? `Group Feed · ${groupFilter}` : "Activity & Social Feed",
    ),
    el(
      "p",
      "",
      "System checks, Library edits, articles, groups and member posts.",
    ),
  );
  const newPostBtn = el(
    "button",
    "lib-btn",
    access.signedIn ? "+ Post update" : "Log in to post",
  );
  newPostBtn.type = "button";
  const heroActs = el("div", "ppl-row-actions");
  heroActs.append(
    createShareBar({ url: location.href, title: "Works Tour Community Feed" }),
    newPostBtn,
  );
  row.append(left, heroActs);
  hero.append(row);

  let activeKind = "";
  const filterBar = el("div", "ppl-feed-bar");
  const pills = el("div", "ppl-filter-pills");
  pills.setAttribute("role", "tablist");
  for (const [v, l] of [
    ["", "All"],
    ["post", "Posts"],
    ["article", "Articles"],
    ["wiki", "Library"],
    ["status", "Status"],
    ["group", "Groups"],
  ]) {
    const b = el("button", "ppl-pill", l);
    b.type = "button";
    b.dataset.kind = v;
    b.setAttribute("aria-pressed", String(v === activeKind));
    b.onclick = () => {
      activeKind = v;
      for (const p of pills.children)
        p.setAttribute("aria-pressed", String(p.dataset.kind === activeKind));
      load();
    };
    pills.append(b);
  }
  const searchIn = el("input", "ppl-feed-search");
  searchIn.type = "search";
  searchIn.placeholder = "Filter feed…";
  const countEl = el("span", "lib-code-tag", "0");
  filterBar.append(pills, searchIn, countEl);
  if (groupFilter) filterBar.append(newPostBtn);

  const openPostModal = () => {
    if (!access.signedIn)
      return openAuthModal({
        mode: "login",
        onSignedIn: () => location.reload(),
      });
    openCommunityModal({
      title: groupFilter ? `Post to ${groupFilter}` : "Post update",
      build: (body, close) => {
        const modeRow = el("div", "ppl-seg ppl-composer-modes");
        const quickMode = el("button", "", "Quick post");
        quickMode.type = "button";
        quickMode.setAttribute("aria-pressed", "true");
        const artLink = el("a", "", "Write article ↗");
        artLink.href = groupFilter
          ? `/articles/new?group=${encodeURIComponent(groupFilter)}`
          : "/articles/new";
        artLink.title = "Open full-page focused article editor";
        modeRow.append(quickMode, artLink);

        const composer = el("form", "ppl-composer");
        const who = el("div", "ppl-composer-who");
        who.append(
          el(
            "span",
            "ppl-avatar-sm is-post",
            String(access.username || "?")
              .charAt(0)
              .toUpperCase(),
          ),
          el("strong", "", access.username || "Member"),
          el(
            "span",
            "lib-code-tag",
            groupFilter ? `GROUP · ${groupFilter}` : "PUBLIC FEED",
          ),
        );
        const charCount = el("small", "ppl-feed-time", "0 / 2400");
        who.append(charCount);

        const textIn = el("textarea", "ppl-composer-area");
        textIn.maxLength = 2400;
        textIn.placeholder =
          "Share a factory note, inspection finding, question or photo…";
        textIn.required = true;
        textIn.oninput = () => {
          charCount.textContent = `${textIn.value.length} / 2400`;
        };

        const previewWrap = el("div", "ppl-composer-preview");
        previewWrap.hidden = true;
        const previewImg = el("img");
        previewImg.alt = "Attached preview";
        const previewName = el("small", "lib-muted");
        const clearImg = el("button", "ppl-modal-close", "×");
        clearImg.type = "button";
        clearImg.title = "Remove image";
        previewWrap.append(previewImg, previewName, clearImg);

        const tagsIn = el("input", "ppl-composer-tags");
        tagsIn.placeholder = "Tags (comma-separated, e.g. spinning, quality)";
        const suggest = el("div", "ppl-tags");
        for (const t of ["spinning", "dyeing", "quality", "safety", "qa"]) {
          const chip = el("button", "ppl-tag-btn", `#${t}`);
          chip.type = "button";
          chip.onclick = () => {
            const cur = tagsIn.value
              .split(",")
              .map((x) => x.trim().toLowerCase())
              .filter(Boolean);
            if (!cur.includes(t)) {
              cur.push(t);
              tagsIn.value = cur.join(", ");
            }
          };
          suggest.append(chip);
        }

        const fileLabel = el("label", "lib-btn quiet ppl-file-btn");
        fileLabel.textContent = "Attach image";
        const imgIn = el("input", "wt-sup-sr");
        imgIn.type = "file";
        imgIn.accept = "image/png,image/jpeg,image/webp,image/gif";
        imgIn.onchange = async () => {
          const f = imgIn.files?.[0];
          if (!f) return;
          try {
            const src = await readImg(f);
            previewImg.src = src;
            previewName.textContent = f.name;
            previewWrap.hidden = false;
          } catch (err) {
            msg.textContent = err.message;
            imgIn.value = "";
          }
        };
        clearImg.onclick = () => {
          imgIn.value = "";
          previewImg.removeAttribute("src");
          previewWrap.hidden = true;
        };
        fileLabel.append(imgIn);

        const msg = el("small", "lib-muted");
        const foot = el("div", "ppl-composer-foot");
        const leftActs = el("div", "ppl-row-actions");
        leftActs.append(fileLabel, msg);
        const rightActs = el("div", "ppl-row-actions");
        const cancelBtn = el("button", "lib-btn quiet", "Cancel");
        cancelBtn.type = "button";
        cancelBtn.onclick = close;
        const postBtn = el("button", "lib-btn", "Post update");
        postBtn.type = "submit";
        rightActs.append(cancelBtn, postBtn);
        foot.append(leftActs, rightActs);

        composer.append(
          modeRow,
          who,
          textIn,
          previewWrap,
          tagsIn,
          suggest,
          foot,
        );
        composer.onsubmit = async (ev) => {
          ev.preventDefault();
          try {
            postBtn.disabled = true;
            const imageData = await readImg(imgIn.files?.[0]);
            await apiJson("/api/social/posts", {
              text: textIn.value,
              tags: tagsIn.value,
              groupSlug: groupFilter,
              imageData,
              imageCaption: imgIn.files?.[0]?.name || "",
            });
            close();
            load();
          } catch (err) {
            postBtn.disabled = false;
            msg.textContent = err.message;
          }
        };
        body.append(composer);
        textIn.focus();
      },
    });
  };
  newPostBtn.onclick = openPostModal;

  const list = el("div", "ppl-feed-list");
  const rail = el("aside", "ppl-feed-rail");
  let cachedEntries = [];
  const paintRail = (entries) => {
    const counts = { post: 0, article: 0, wiki: 0, status: 0, group: 0 };
    for (const e of entries)
      if (e.eventType in counts) counts[e.eventType] += 1;
    const pulse = el("div", "ppl-rail-card");
    pulse.append(el("span", "lib-kicker", "PULSE"));
    const grid = el("div", "ppl-pulse-grid");
    for (const [k, lbl] of [
      ["status", "Status"],
      ["wiki", "Library"],
      ["article", "Articles"],
      ["post", "Posts"],
    ]) {
      const cell = el("div", "ppl-pulse-cell");
      cell.append(
        el("strong", "", String(counts[k])),
        el("small", "lib-muted", lbl),
      );
      grid.append(cell);
    }
    pulse.append(grid);
    const links = el("div", "ppl-rail-card");
    links.append(el("span", "lib-kicker", "EXPLORE"));
    for (const [href, lbl] of [
      ["/articles", "Articles →"],
      ["/people#groups", "Groups & Teams →"],
      ["/people", "Leaderboard & People →"],
      ["/library", "Library Wiki →"],
      ["/status", "Live Status Ops →"],
    ]) {
      const a = el("a", "ppl-rail-link", lbl);
      a.href = href;
      links.append(a);
    }
    rail.replaceChildren(pulse, links);
  };
  const paintList = () => {
    const q = searchIn.value.trim().toLowerCase();
    const entries = cachedEntries.filter(
      (e) =>
        !q ||
        `${e.eventType} ${e.author} ${e.title || ""} ${e.body || ""} ${(e.tags || []).join(" ")}`
          .toLowerCase()
          .includes(q),
    );
    countEl.textContent = `${entries.length}`;
    list.replaceChildren();
    if (!entries.length)
      return list.append(
        el("p", "lib-muted ppl-empty-card", "No matching feed activity yet."),
      );
    for (const e of entries) {
      const card = el("article", `ppl-card ppl-feed-card is-${e.eventType}`);
      const meta = el("div", "ppl-post-meta");
      const av = el(
        "span",
        `ppl-avatar-sm is-${e.eventType}`,
        String(e.author || "S")
          .charAt(0)
          .toUpperCase(),
      );
      const authEl = e.system
        ? el("span", "ppl-author-sys", e.author)
        : Object.assign(el("a", "lib-wiki-link", e.author), {
            href: `/people/${encodeURIComponent(String(e.author).toLowerCase())}`,
          });
      meta.append(
        av,
        authEl,
        el("span", "lib-code-tag", e.eventType.toUpperCase()),
        el("span", "ppl-feed-time", fmtDate(e.at)),
      );
      if (e.status && e.status !== "published" && e.status !== "approved")
        meta.append(el("span", "lib-status-tag", e.status));
      card.append(meta);
      if (e.title) {
        const h = e.href
          ? el("a", "ppl-feed-title", e.title)
          : el("h3", "ppl-feed-title", e.title);
        if (e.href) h.href = e.href;
        card.append(h);
      }
      if (e.body) card.append(el("p", "ppl-feed-body", e.body));
      if (e.imageData)
        card.append(
          makeFramedImage(e.imageData, e.imageCaption || e.title || ""),
        );
      if (e.tags?.length) {
        const tags = el("div", "ppl-tags");
        e.tags.forEach((t) => tags.append(el("span", "ppl-tag", `#${t}`)));
        card.append(tags);
      }
      const foot = el("div", "ppl-feed-foot");
      const actions = el("div", "lib-inline-mod");
      const engageUrl = `/api/social/feed/${encodeURIComponent(e.id)}/engage`;
      const needLogin = () =>
        openAuthModal({
          mode: "login",
          onSignedIn: () => location.reload(),
        });
      // Universal item reaction bar on EVERY feed activity type
      actions.append(
        buildReactionBar({
          comment: { reactions: e.reactions || {} },
          index: 0,
          access,
          onRequireLogin: needLogin,
          onReact: async ({ emoji }) => {
            await apiJson(engageUrl, { action: "react", emoji });
            load();
          },
        }),
      );
      const cmtBtn = el("button", "", `Comment (${e.comments?.length ?? 0})`);
      cmtBtn.type = "button";
      cmtBtn.onclick = () => {
        if (!access.signedIn) return needLogin();
        openTextPromptModal({
          title: e.title ? `Comment on ${e.title}` : "Add a comment",
          label: "Write your comment…",
          submitLabel: "Post comment",
          onSubmit: async (txt) => {
            await apiJson(engageUrl, { action: "comment", text: txt });
            load();
          },
        });
      };
      actions.append(cmtBtn);
      if (e.eventType === "post") {
        if (
          access.isAdmin ||
          access.canModerate ||
          e.author === access.username
        ) {
          const editBtn = el("button", "", "Edit");
          editBtn.type = "button";
          editBtn.onclick = () =>
            openTextPromptModal({
              title: "Edit post",
              label: "Update your post…",
              initial: e.body || "",
              submitLabel: "Save changes",
              onSubmit: async (nextText) => {
                await apiJson(`/api/social/posts/${encodeURIComponent(e.id)}`, {
                  action: "edit",
                  text: nextText,
                });
                load();
              },
            });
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
      foot.append(
        actions,
        createShareBar({
          url: e.href || `/feed`,
          title: e.title || e.body.slice(0, 60),
        }),
      );
      card.append(foot);
      if (e.comments?.length) {
        const cm = el("div", "ppl-comments");
        const all = e.comments;
        const roots = all.filter((c) => !c.parentId);
        const byParent = new Map();
        for (const c of all) {
          if (!c.parentId) continue;
          const bucket = byParent.get(c.parentId) ?? [];
          bucket.push(c);
          byParent.set(c.parentId, bucket);
        }
        const renderCommentNode = (c, isReply = false) => {
          const line = el("div", `ppl-comment${isReply ? " is-reply" : ""}`);
          const bodyLine = el("div", "ppl-comment-text");
          bodyLine.append(
            el("strong", "", `${c.author}: `),
            document.createTextNode(c.text),
          );
          const cFoot = el("div", "ppl-comment-foot");
          cFoot.append(
            buildReactionBar({
              comment: c,
              index: all.indexOf(c),
              access,
              onRequireLogin: needLogin,
              onReact: async ({ commentId, index, emoji }) => {
                const targetUrl =
                  e.eventType === "post" && !String(commentId).startsWith("CM-")
                    ? `/api/social/posts/${encodeURIComponent(e.id)}`
                    : engageUrl;
                const action =
                  targetUrl === engageUrl ? "react-comment" : "react";
                await apiJson(targetUrl, {
                  action,
                  commentId,
                  index,
                  emoji,
                });
                load();
              },
            }),
          );
          if (!isReply && c.id) {
            const replyBtn = el("button", "ppl-reply-link", "Reply");
            replyBtn.type = "button";
            replyBtn.onclick = () => {
              if (!access.signedIn) return needLogin();
              openTextPromptModal({
                title: `Reply to ${c.author}`,
                label: "Write a reply…",
                submitLabel: "Post reply",
                onSubmit: async (txt) => {
                  await apiJson(engageUrl, {
                    action: "reply",
                    parentId: c.id,
                    text: txt,
                  });
                  load();
                },
              });
            };
            cFoot.append(replyBtn);
          }
          line.append(bodyLine, cFoot);
          const kids = c.id ? byParent.get(c.id) || [] : [];
          if (kids.length) {
            const nest = el("div", "ppl-comment-replies");
            kids.forEach((k) => nest.append(renderCommentNode(k, true)));
            line.append(nest);
          }
          return line;
        };
        roots.slice(-10).forEach((c) => cm.append(renderCommentNode(c, false)));
        card.append(cm);
      }
      list.append(card);
    }
  };
  const load = async () => {
    list.replaceChildren(el("p", "lib-muted", "Loading feed…"));
    try {
      const qs = new URLSearchParams();
      if (groupFilter) qs.set("group", groupFilter);
      if (activeKind) qs.set("kind", activeKind);
      const { entries } = await apiJson(`/api/social/feed?${qs}`);
      cachedEntries = entries || [];
      if (!activeKind) paintRail(cachedEntries);
      paintList();
    } catch (err) {
      list.replaceChildren(el("p", "lib-muted", err.message));
    }
  };
  searchIn.oninput = paintList;
  const layout = el("div", groupFilter ? "ppl-feed-main" : "ppl-feed-layout");
  const mainCol = el("div", "ppl-feed-main");
  mainCol.append(filterBar, list);
  layout.append(mainCol);
  if (!groupFilter) layout.append(rail);
  if (groupFilter) main.replaceChildren(layout);
  else main.replaceChildren(hero, layout);
  await load();
}

export async function renderGroupsView(main, access, slug = "", opts = {}) {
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
    const chatLink = el("a", "lib-btn quiet ppl-btn-sm", "Chat");
    chatLink.href = `/messages?group=${encodeURIComponent(g.slug)}`;
    if (!isMember) {
      const joinBtn = el("button", "lib-btn ppl-btn-sm", "Join");
      joinBtn.type = "button";
      joinBtn.onclick = async () => {
        if (!access.signedIn)
          return openAuthModal({
            mode: "login",
            onSignedIn: () => location.reload(),
          });
        await apiJson(`/api/social/groups/${encodeURIComponent(g.slug)}`, {
          action: "join",
        });
        location.reload();
      };
      btns.append(joinBtn);
    }
    const isGrpManager =
      access.isAdmin || access.canModerate || g.owner === access.username;
    const moreItems = [
      isMember
        ? {
            label: "Leave group",
            onClick: async () => {
              await apiJson(
                `/api/social/groups/${encodeURIComponent(g.slug)}`,
                { action: "leave" },
              );
              location.reload();
            },
          }
        : null,
      isGrpManager
        ? {
            label: "Edit group description",
            onClick: () =>
              openTextPromptModal({
                title: `Edit ${g.name}`,
                label: "Group description…",
                initial: g.description || "",
                submitLabel: "Save",
                onSubmit: async (nextDesc) => {
                  await apiJson(
                    `/api/social/groups/${encodeURIComponent(g.slug)}`,
                    { action: "update", description: nextDesc },
                  );
                  location.reload();
                },
              }),
          }
        : null,
      isGrpManager
        ? {
            label: "Delete group",
            danger: true,
            onClick: async () => {
              if (!window.confirm(`Delete group "${g.name}"?`)) return;
              await apiJson(
                `/api/social/groups/${encodeURIComponent(g.slug)}`,
                { action: "delete" },
              );
              location.href = "/people#groups";
            },
          }
        : null,
    ];
    btns.append(
      chatLink,
      createShareBar({ url: location.href, title: g.name }),
      createMoreMenu(moreItems, "Group actions"),
    );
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

  const openGroupModal = (preset = null) => {
    if (!access.signedIn)
      return openAuthModal({
        mode: "login",
        onSignedIn: () => location.reload(),
      });
    openCommunityModal({
      title: preset ? `Create group · ${preset.name}` : "Create group",
      build: (body, close) => {
        const form = el("form", "ppl-form");
        const nameIn = el("input");
        nameIn.placeholder = "New group name";
        nameIn.required = true;
        nameIn.value = preset?.name || "";
        const catIn = el("input");
        catIn.placeholder = "Category (e.g. Spinning, Dyeing, Compliance)";
        catIn.value = preset?.cat || "";
        const descIn = el("textarea");
        descIn.placeholder =
          "Short description of what members collaborate on…";
        descIn.value = preset?.desc || "";
        const btn = el("button", "lib-btn", "Create group");
        btn.type = "submit";
        const cancelBtn = el("button", "lib-btn quiet", "Cancel");
        cancelBtn.type = "button";
        cancelBtn.onclick = close;
        const msg = el("small", "lib-muted");
        const fRow = el("div", "ppl-row-actions");
        fRow.append(btn, cancelBtn, msg);
        form.append(nameIn, catIn, descIn, fRow);
        form.onsubmit = async (ev) => {
          ev.preventDefault();
          try {
            btn.disabled = true;
            await apiJson("/api/social/groups", {
              name: nameIn.value,
              category: catIn.value,
              description: descIn.value,
            });
            close();
            load();
          } catch (err) {
            btn.disabled = false;
            msg.textContent = err.message;
          }
        };
        body.append(form);
        nameIn.focus();
      },
    });
  };
  newBtn.onclick = () => openGroupModal(null);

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
          card.onclick = () => openGroupModal({ name, cat, desc });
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
  if (opts.embedded) {
    toolbar.append(msgLink, newBtn);
    main.replaceChildren(toolbar, grid);
  } else {
    main.replaceChildren(hero, toolbar, grid);
  }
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
  const form = el("form", "ppl-chat-form is-pro");
  const composeWrap = el("div", "ppl-chat-compose-wrap");
  const fileIn = el("input", "wt-sup-sr");
  fileIn.type = "file";
  fileIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  const clipBtn = el("button", "ppl-chat-icon-btn");
  clipBtn.type = "button";
  clipBtn.title = "Attach image";
  clipBtn.setAttribute("aria-label", "Attach image");
  clipBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 1 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
  const msgIn = el("input", "ppl-chat-input");
  msgIn.placeholder = "Select a member or group to message…";
  const sendBtn = el("button", "lib-btn ppl-chat-send");
  sendBtn.type = "submit";
  sendBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6v6.53L15.6 12 3.4 13.87v6.53Z" fill="currentColor"/></svg><span>Send</span>';
  composeWrap.append(clipBtn, fileIn, msgIn, sendBtn);
  form.append(composeWrap);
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
    const allMembers = (peopleData?.people || []).filter(
      (p) => p.username && p.username !== access.username,
    );
    const memberByUser = new Map(allMembers.map((p) => [p.username, p]));
    const activeMember = activePeer ? memberByUser.get(activePeer) : null;
    const activeGrpObj = activeGroup
      ? groups.find((g) => g.slug === activeGroup)
      : null;
    roomTitle.textContent = activeGrpObj
      ? `# ${activeGrpObj.name}`
      : activeMember
        ? activeMember.name || activeMember.username
        : activePeer
          ? `@${activePeer}`
          : "Messages";

    const hasTarget = Boolean(activeGroup || activePeer);
    msgIn.disabled = !hasTarget;
    sendBtn.disabled = !hasTarget;
    clipBtn.disabled = !hasTarget;
    msgIn.placeholder = hasTarget
      ? `Message ${activeGrpObj ? `#${activeGrpObj.name}` : activeMember?.name || `@${activePeer}`}…`
      : "Select a member or group to message…";

    const openMemberPicker = () => {
      openCommunityModal({
        title: "Start a direct message",
        build: (body, close) => {
          const box = el("div", "ppl-picker");
          const q = el("input");
          q.type = "search";
          q.placeholder = "Search registered members…";
          const listEl = el("div", "ppl-picker-list");
          const draw = () => {
            const needle = q.value.trim().toLowerCase();
            listEl.replaceChildren();
            const hits = allMembers.filter(
              (p) =>
                !needle ||
                `${p.username} ${p.name || ""} ${p.role || ""}`
                  .toLowerCase()
                  .includes(needle),
            );
            if (!hits.length) {
              listEl.append(
                el("p", "lib-muted", "No matching registered members."),
              );
              return;
            }
            for (const p of hits) {
              const row = el("button", "ppl-picker-row");
              row.type = "button";
              const ini = el(
                "span",
                "ppl-side-ini",
                String(p.name || p.username)
                  .charAt(0)
                  .toUpperCase(),
              );
              const meta = el("span", "ppl-picker-meta");
              meta.append(
                el("strong", "", p.name || p.username),
                el("small", "lib-muted", `@${p.username}`),
              );
              row.append(ini, meta);
              row.onclick = () => {
                activePeer = p.username;
                activeGroup = "";
                close();
                load(true);
              };
              listEl.append(row);
            }
          };
          q.oninput = draw;
          draw();
          box.append(q, listEl);
          body.append(box);
          q.focus();
        },
      });
    };

    side.replaceChildren();
    const sHead = el("div", "ppl-chat-shead");
    sHead.append(el("strong", "lib-kicker", "MESSAGES"));
    const newPeerBtn = el("button", "lib-btn", "+ New");
    newPeerBtn.type = "button";
    newPeerBtn.onclick = openMemberPicker;
    sHead.append(newPeerBtn);
    side.append(sHead);

    const drawMemberRow = (u, isActive) => {
      const p = memberByUser.get(u);
      const b = el("button", `ppl-chat-peer${isActive ? " is-active" : ""}`);
      b.type = "button";
      const ini = el(
        "span",
        "ppl-side-ini",
        String(p?.name || u)
          .charAt(0)
          .toUpperCase(),
      );
      const txt = el("span", "ppl-peer-meta");
      txt.append(el("strong", "", p?.name || u), el("small", "", `@${u}`));
      b.append(ini, txt);
      b.onclick = () => {
        activePeer = u;
        activeGroup = "";
        load(true);
      };
      return b;
    };

    const recentPeers = conversations.filter(
      (u) => u && u !== access.username && memberByUser.has(u),
    );
    if (recentPeers.length) {
      side.append(el("span", "ppl-chat-lbl", "RECENT"));
      for (const u of recentPeers)
        side.append(drawMemberRow(u, activePeer === u && !activeGroup));
    }
    if (groups.length) {
      side.append(el("span", "ppl-chat-lbl", "GROUPS"));
      for (const g of groups) {
        const b = el(
          "button",
          `ppl-chat-peer${activeGroup === g.slug ? " is-active" : ""}`,
        );
        b.type = "button";
        b.append(
          el("span", "ppl-side-ini", "#"),
          el("span", "ppl-peer-name", g.name),
        );
        b.onclick = () => {
          activeGroup = g.slug;
          activePeer = "";
          load(true);
        };
        side.append(b);
      }
    }
    const others = allMembers
      .map((p) => p.username)
      .filter((u) => !conversations.includes(u))
      .slice(0, 10);
    if (others.length) {
      side.append(el("span", "ppl-chat-lbl", "MEMBERS"));
      for (const u of others)
        side.append(drawMemberRow(u, activePeer === u && !activeGroup));
    }

    const q = filterText.trim().toLowerCase();
    const shown = q
      ? messages.filter((m) =>
          `${m.from} ${m.text || ""}`.toLowerCase().includes(q),
        )
      : messages;
    log.replaceChildren();
    if (!activeGroup && !activePeer) {
      const emp = el("div", "ppl-chat-empty");
      emp.append(
        el("span", "ppl-chat-empty-ico", "✉"),
        el("h3", "", "Start a conversation"),
        el(
          "p",
          "lib-muted",
          "Choose a registered member or group room to exchange notes and images.",
        ),
      );
      const qRow = el("div", "ppl-row-actions");
      for (const p of allMembers.slice(0, 3)) {
        const btn = el(
          "button",
          "lib-btn quiet",
          `Message ${p.name || p.username}`,
        );
        btn.type = "button";
        btn.onclick = () => {
          activePeer = p.username;
          activeGroup = "";
          load(true);
        };
        qRow.append(btn);
      }
      const grpLink = el("a", "lib-btn quiet", "Browse groups");
      grpLink.href = "/people#groups";
      qRow.append(grpLink);
      emp.append(qRow);
      log.append(emp);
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
