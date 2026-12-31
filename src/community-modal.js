// Shared native <dialog> modal helper for all Community Hub create/edit/reply actions.
export function openCommunityModal({ title, wide = false, build }) {
  const opener = document.activeElement;
  const dlg = document.createElement("dialog");
  dlg.className = "ppl-modal" + (wide ? " is-wide" : "");

  const head = document.createElement("div");
  head.className = "ppl-modal-head";
  const h2 = document.createElement("h2");
  h2.textContent = title;
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "ppl-modal-close";
  closeBtn.setAttribute("aria-label", "Close dialog");
  closeBtn.textContent = "×";
  head.append(h2, closeBtn);

  const body = document.createElement("div");
  body.className = "ppl-modal-body";
  dlg.append(head, body);
  document.body.append(dlg);

  const close = () => {
    if (dlg.open) dlg.close();
  };
  closeBtn.onclick = close;
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) close();
  });
  dlg.addEventListener("close", () => {
    dlg.remove();
    if (opener?.focus) opener.focus({ preventScroll: true });
  });

  build(body, close);
  dlg.showModal();
  return close;
}

export function openTextPromptModal({
  title,
  label,
  initial = "",
  submitLabel = "Save",
  onSubmit,
}) {
  return openCommunityModal({
    title,
    build: (body, close) => {
      const form = document.createElement("form");
      form.className = "ppl-form";
      const area = document.createElement("textarea");
      area.placeholder = label;
      area.value = initial;
      area.required = true;
      const msg = document.createElement("small");
      msg.className = "lib-muted";
      const row = document.createElement("div");
      row.className = "ppl-row-actions";
      const ok = document.createElement("button");
      ok.type = "submit";
      ok.className = "lib-btn";
      ok.textContent = submitLabel;
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "lib-btn quiet";
      cancel.textContent = "Cancel";
      cancel.onclick = close;
      row.append(ok, cancel, msg);
      form.append(area, row);
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const val = area.value.trim();
        if (val.length < 2) {
          msg.textContent = "Enter at least 2 characters.";
          return;
        }
        try {
          ok.disabled = true;
          await onSubmit(val);
          close();
        } catch (err) {
          ok.disabled = false;
          msg.textContent = err.message;
        }
      };
      body.append(form);
      area.focus();
    },
  });
}

export const REACTION_EMOJIS = ["👍", "❤️", "🔥", "💡"];
const REACTION_META = {
  "👍": "Like",
  "❤️": "Love",
  "🔥": "Celebrate",
  "💡": "Insightful",
};

const LIKE_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 4.2-7.2A2 2 0 0 1 14.8 5v4h4.7a2 2 0 0 1 2 2.3l-1.1 7A2 2 0 0 1 18.4 20H7"/></svg>';

function summarizeReactions(map = {}) {
  const entries = [];
  let total = 0;
  for (const emoji of REACTION_EMOJIS) {
    const users = Array.isArray(map[emoji]) ? map[emoji] : [];
    if (users.length) {
      total += users.length;
      entries.push({ emoji, users });
    }
  }
  return { entries, total };
}

export function buildReactionSummary(map = {}) {
  const { entries, total } = summarizeReactions(map);
  if (!total) return null;
  const sum = document.createElement("span");
  sum.className = "wt-react-summary";
  const icons = document.createElement("span");
  icons.className = "wt-react-stack";
  icons.textContent = entries.map((x) => x.emoji).join("");
  const num = document.createElement("span");
  num.textContent = String(total);
  sum.title = entries
    .map((x) => `${x.emoji} ${x.users.slice(0, 6).join(", ")}`)
    .join(" · ");
  sum.append(icons, num);
  return sum;
}

export function buildReactionBar({
  comment,
  index,
  access,
  onReact,
  onRequireLogin,
  compact = false,
  showSummary = true,
}) {
  const wrap = document.createElement("div");
  wrap.className = `wt-react-wrap${compact ? " is-compact" : ""}`;
  const map = comment?.reactions || {};
  const { total } = summarizeReactions(map);
  const myEmoji =
    REACTION_EMOJIS.find(
      (e) =>
        access?.username &&
        Array.isArray(map[e]) &&
        map[e].includes(access.username),
    ) || "";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = `wt-react-trigger${myEmoji ? " is-mine" : ""}`;
  trigger.setAttribute("aria-pressed", String(Boolean(myEmoji)));
  trigger.title = myEmoji
    ? `Remove ${REACTION_META[myEmoji]} (hover or use arrow for other reactions)`
    : "Like (hover or use arrow for more reactions)";

  const setTriggerLabel = () => {
    trigger.replaceChildren();
    if (myEmoji) {
      const em = document.createElement("span");
      em.textContent = myEmoji;
      trigger.append(em);
      if (!compact) {
        const lbl = document.createElement("span");
        lbl.textContent = REACTION_META[myEmoji];
        trigger.append(lbl);
      }
    } else {
      const ico = document.createElement("span");
      ico.className = "wt-react-ico";
      ico.innerHTML = LIKE_ICON_SVG;
      trigger.append(ico);
      const lbl = document.createElement("span");
      lbl.textContent = "Like";
      trigger.append(lbl);
    }
    if (showSummary && compact && total > 0) {
      const c = document.createElement("span");
      c.className = "wt-react-inline-count";
      c.textContent = String(total);
      trigger.append(c);
    }
  };
  setTriggerLabel();

  const send = async (emoji) => {
    if (!access?.signedIn) return onRequireLogin?.();
    wrap.classList.remove("is-open");
    trigger.disabled = true;
    try {
      await onReact({ commentId: comment?.id || "", index, emoji });
    } finally {
      trigger.disabled = false;
    }
  };

  trigger.onclick = () => send(myEmoji || "👍");

  // Explicit touch-friendly toggle chevron so reactions never rely solely on hover.
  const pickerBtn = document.createElement("button");
  pickerBtn.type = "button";
  pickerBtn.className = "wt-react-more";
  pickerBtn.setAttribute("aria-label", "Choose reaction");
  pickerBtn.setAttribute("aria-expanded", "false");
  pickerBtn.textContent = "▾";

  const tray = document.createElement("div");
  tray.className = "wt-react-tray";
  tray.setAttribute("role", "group");
  tray.setAttribute("aria-label", "Reactions");
  for (const emoji of REACTION_EMOJIS) {
    const users = Array.isArray(map[emoji]) ? map[emoji] : [];
    const mine = emoji === myEmoji;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `wt-react-opt${mine ? " is-mine" : ""}`;
    btn.textContent = emoji;
    btn.title = users.length
      ? `${REACTION_META[emoji]} (${users.length})`
      : REACTION_META[emoji];
    btn.setAttribute("aria-label", `${REACTION_META[emoji]} (${users.length})`);
    btn.setAttribute("aria-pressed", String(mine));
    btn.onclick = (e) => {
      e.stopPropagation();
      send(emoji);
    };
    tray.append(btn);
  }

  const closeTray = () => {
    wrap.classList.remove("is-open");
    pickerBtn.setAttribute("aria-expanded", "false");
  };
  pickerBtn.onclick = (e) => {
    e.stopPropagation();
    const open = !wrap.classList.contains("is-open");
    wrap.classList.toggle("is-open", open);
    pickerBtn.setAttribute("aria-expanded", String(open));
  };
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) closeTray();
  });
  wrap.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeTray();
  });

  const join = document.createElement("div");
  join.className = "wt-react-join";
  join.append(trigger, pickerBtn);
  wrap.append(join, tray);
  if (showSummary && !compact) {
    const sum = buildReactionSummary(map);
    if (sum) wrap.append(sum);
  }
  return wrap;
}

export function createMoreMenu(items = [], ariaLabel = "More actions") {
  const activeItems = items.filter(Boolean);
  if (!activeItems.length) return document.createDocumentFragment();
  const wrap = document.createElement("div");
  wrap.className = "ppl-more-wrap";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ppl-more-btn";
  btn.title = ariaLabel;
  btn.setAttribute("aria-label", ariaLabel);
  btn.setAttribute("aria-haspopup", "menu");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>';
  const menu = document.createElement("div");
  menu.className = "ppl-more-menu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  const close = () => {
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };
  for (const item of activeItems) {
    const elItem = item.href
      ? document.createElement("a")
      : document.createElement("button");
    elItem.setAttribute("role", "menuitem");
    if (item.danger) elItem.className = "is-danger";
    elItem.textContent = item.label;
    if (item.href) elItem.href = item.href;
    else {
      elItem.type = "button";
      elItem.onclick = () => {
        close();
        item.onClick?.();
      };
    }
    menu.append(elItem);
  }
  btn.onclick = (e) => {
    e.stopPropagation();
    const open = !menu.hidden;
    menu.hidden = open;
    btn.setAttribute("aria-expanded", String(!open));
  };
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  wrap.append(btn, menu);
  return wrap;
}
