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

export function buildReactionBar({
  comment,
  index,
  access,
  onReact,
  onRequireLogin,
}) {
  const row = document.createElement("div");
  row.className = "ppl-react-row";
  const map = comment?.reactions || {};
  for (const emoji of REACTION_EMOJIS) {
    const users = Array.isArray(map[emoji]) ? map[emoji] : [];
    const mine = Boolean(access?.username && users.includes(access.username));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ppl-react-btn" + (mine ? " is-mine" : "");
    btn.textContent = users.length ? `${emoji} ${users.length}` : emoji;
    btn.setAttribute("aria-pressed", String(mine));
    btn.title = users.length
      ? `${emoji} by ${users.slice(0, 6).join(", ")}`
      : `React with ${emoji}`;
    btn.onclick = async () => {
      if (!access?.signedIn) return onRequireLogin?.();
      btn.disabled = true;
      try {
        await onReact({ commentId: comment?.id || "", index, emoji });
      } finally {
        btn.disabled = false;
      }
    };
    row.append(btn);
  }
  return row;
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
