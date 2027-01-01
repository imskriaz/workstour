// Shared right-middle compact feedback icon + slide-out flyout matching the
// Library Discussion composer layout (half-and-half Name/Email remembered in
// localStorage + inline pill bar with paperclip inside left and send inside
// right). Admin can toggle ON/OFF live via platform.feedbackEnabled.
import "./feedback-flyout.css";
import { readSavedCommenter, saveCommenter } from "./commenter-store.js";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function svg(markup) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = markup;
  return s;
}

const CLIP_SVG =
  '<path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 1 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
const SEND_SVG =
  '<path d="M3.4 20.4 21 12 3.4 3.6v6.53L15.6 12 3.4 13.87v6.53Z" fill="currentColor"/>';
const TAB_SVG =
  '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 9h7M8.5 12h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';

export function createFeedbackFlyout({
  source = "app",
  className = "",
  showTab: initialShowTab = true,
  getContext = () => ({}),
  captureScreenshot = () => null,
  onTrigger,
  onSupport,
} = {}) {
  let isPublic = source !== "app";
  const dock = el(
    "aside",
    className ? `wt-fb-dock ${className}` : "wt-fb-dock",
  );
  dock.setAttribute("aria-label", "Feedback");
  dock.hidden = true;

  const flyout = el("div", "wt-fb-flyout");
  flyout.id = `wt-fb-flyout-${source}`;
  flyout.hidden = true;

  const head = el("div", "wt-fb-head");
  head.append(el("strong", "", "Quick Feedback"));
  const headActs = el("div");
  headActs.style.cssText = "display:inline-flex;align-items:center;gap:4px;";
  if (onSupport) {
    const supBtn = el("button", "wt-fb-close");
    supBtn.type = "button";
    supBtn.title = "Live support chat";
    supBtn.setAttribute("aria-label", "Open live support chat");
    supBtn.append(svg(TAB_SVG));
    supBtn.onclick = () => {
      flyout.hidden = true;
      tab?.setAttribute("aria-expanded", "false");
      onSupport();
    };
    headActs.append(supBtn);
  }
  const close = el("button", "wt-fb-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close feedback");
  headActs.append(close);
  head.append(headActs);

  const form = el("form", "wt-fb-form");
  const cat = el("select");
  cat.name = "category";
  cat.setAttribute("aria-label", "Category");
  for (const [val, text] of [
    ["bug", "Bug / defect"],
    ["ui", "Layout / UI issue"],
    ["accuracy", "Factory accuracy"],
    ["feature", "Suggestion"],
    ["general", "General"],
  ])
    cat.add(new Option(text, val));

  const saved = isPublic ? readSavedCommenter() : { name: "", email: "" };
  const idRow = el("div", "wt-fb-id-row");
  const nameIn = el("input");
  Object.assign(nameIn, {
    name: "name",
    maxLength: 60,
    required: isPublic,
    autocomplete: "name",
    placeholder: "Name *",
    value: saved.name,
  });
  nameIn.setAttribute("aria-label", "Your name (required)");
  const emailIn = el("input");
  Object.assign(emailIn, {
    name: "email",
    type: "email",
    maxLength: 160,
    required: isPublic,
    autocomplete: "email",
    placeholder: "Email * (private)",
    value: saved.email,
  });
  emailIn.setAttribute("aria-label", "Your email (required, kept private)");
  idRow.append(nameIn, emailIn);
  if (isPublic) {
    void fetch("/api/me/access", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.signedIn && !d?.isAdmin) return;
        isPublic = false;
        idRow.hidden = true;
        nameIn.required = false;
        emailIn.required = false;
      })
      .catch(() => {});
  }

  const shotWrap = el("div", "wt-fb-shot");
  shotWrap.hidden = true;
  const shotBar = el("div", "wt-fb-shot-bar");
  const shotInfo = el("span", "", "Auto screenshot attached");
  const shotToggle = el("button", "", "Remove");
  shotToggle.type = "button";
  shotBar.append(shotInfo, shotToggle);
  const shotImg = document.createElement("img");
  shotImg.alt = "Auto-captured park view";
  shotWrap.append(shotBar, shotImg);

  const fileIn = el("input", "wt-fb-sr");
  fileIn.type = "file";
  fileIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  const attachBtn = el("button", "wt-fb-icon wt-fb-clip");
  attachBtn.type = "button";
  attachBtn.title = "Attach image";
  attachBtn.setAttribute("aria-label", "Attach image");
  attachBtn.append(svg(CLIP_SVG));
  attachBtn.onclick = () => fileIn.click();

  const msgBox = el("textarea");
  Object.assign(msgBox, {
    name: "message",
    rows: 1,
    required: true,
    maxLength: 3000,
    placeholder: "Write a message…",
  });
  msgBox.setAttribute("aria-label", "Message");
  msgBox.addEventListener("input", () => {
    msgBox.style.height = "auto";
    msgBox.style.height = Math.min(msgBox.scrollHeight, 120) + "px";
  });
  msgBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit?.();
    }
  });

  const send = el("button", "wt-fb-icon wt-fb-send");
  send.type = "submit";
  send.title = "Send feedback";
  send.setAttribute("aria-label", "Send feedback");
  send.append(svg(SEND_SVG), el("span", "", "Send"));

  const composeRow = el("div", "wt-fb-compose");
  composeRow.append(attachBtn, fileIn, msgBox, send);

  const fileChip = el("button", "wt-fb-chip");
  fileChip.type = "button";
  fileChip.hidden = true;
  fileChip.onclick = () => {
    fileIn.value = "";
    attachedImage = null;
    fileChip.hidden = true;
    attachBtn.classList.remove("has-file");
  };

  const status = el("p", "wt-fb-status");
  status.setAttribute("role", "status");

  form.append(cat, shotWrap);
  if (isPublic) form.append(idRow);
  form.append(composeRow, fileChip, status);
  flyout.append(head, form);

  const tab = el("button", "wt-fb-tab");
  tab.type = "button";
  tab.title = "Send feedback";
  tab.setAttribute("aria-label", "Send feedback");
  tab.setAttribute("aria-expanded", "false");
  tab.setAttribute("aria-controls", flyout.id);
  tab.append(svg(TAB_SVG));

  dock.append(flyout, tab);
  document.body.append(dock);

  let enabled = false;
  let inWorld = false;
  let showTab = Boolean(initialShowTab);
  let autoShot = null;
  let attachedImage = null;

  const syncVisible = () => {
    tab.hidden = !showTab;
    dock.hidden = !(enabled && inWorld && (showTab || !flyout.hidden));
  };
  function capture() {
    autoShot = captureScreenshot();
    if (autoShot) {
      shotImg.src = autoShot;
      shotWrap.hidden = false;
      shotImg.hidden = false;
      shotInfo.textContent = "Auto screenshot attached";
      shotToggle.textContent = "Remove";
    } else shotWrap.hidden = true;
  }
  function setOpen(open) {
    flyout.hidden = !open;
    tab.setAttribute("aria-expanded", String(open));
    syncVisible();
    status.textContent = "";
    status.classList.remove("err");
    if (open) {
      capture();
      if (isPublic && (!nameIn.value.trim() || !emailIn.value.trim())) {
        const s = readSavedCommenter();
        if (!nameIn.value.trim()) nameIn.value = s.name;
        if (!emailIn.value.trim()) emailIn.value = s.email;
      }
      (isPublic && !nameIn.value.trim() ? nameIn : msgBox).focus();
    }
  }

  tab.onclick = () => {
    if (onTrigger?.()) return setOpen(false);
    setOpen(flyout.hidden);
  };
  document.addEventListener("click", (e) => {
    if (!flyout.hidden && !dock.contains(e.target)) setOpen(false);
  });
  close.onclick = () => {
    setOpen(false);
    tab.focus();
  };
  shotToggle.onclick = () => {
    if (autoShot) {
      autoShot = null;
      shotImg.hidden = true;
      shotInfo.textContent = "Screenshot removed";
      shotToggle.textContent = "Retake";
    } else capture();
  };
  fileIn.onchange = () => {
    const f = fileIn.files?.[0];
    if (!f) {
      attachedImage = null;
      fileChip.hidden = true;
      attachBtn.classList.remove("has-file");
      return;
    }
    if (f.size > 1_500_000) {
      status.classList.add("err");
      status.textContent = "Image must be 1.5 MB or smaller.";
      fileIn.value = "";
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      attachedImage = typeof r.result === "string" ? r.result : null;
      fileChip.textContent = `${f.name.slice(0, 26)} ×`;
      fileChip.hidden = false;
      attachBtn.classList.add("has-file");
    };
    r.readAsDataURL(f);
  };
  dock.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !flyout.hidden) {
      setOpen(false);
      tab.focus();
    }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const message = msgBox.value.trim();
    if (message.length < 3) {
      status.classList.add("err");
      status.textContent = "Write at least 3 characters.";
      return;
    }
    const postedName = nameIn.value.trim();
    const postedEmail = emailIn.value.trim();
    if (isPublic) {
      if (postedName.length < 2) {
        status.classList.add("err");
        status.textContent = "Please enter your name.";
        return nameIn.focus();
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(postedEmail)) {
        status.classList.add("err");
        status.textContent = "Please enter a valid email.";
        return emailIn.focus();
      }
    }
    send.disabled = true;
    status.classList.remove("err");
    status.textContent = "Sending…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          category: cat.value,
          name: isPublic ? postedName : undefined,
          email: isPublic ? postedEmail : undefined,
          message,
          context: {
            url: location.pathname,
            viewport: `${innerWidth}x${innerHeight}`,
            ...getContext(),
          },
          screenshotData: autoShot,
          imageData: attachedImage,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not send feedback.");
      if (isPublic) saveCommenter(postedName, postedEmail);
      msgBox.value = "";
      msgBox.style.height = "";
      fileIn.value = "";
      attachedImage = null;
      fileChip.hidden = true;
      attachBtn.classList.remove("has-file");
      status.textContent = `Sent (${json.id}). Thank you!`;
    } catch (err) {
      status.classList.add("err");
      status.textContent = err.message;
    } finally {
      send.disabled = false;
    }
  };

  return {
    open() {
      if (onTrigger?.()) return;
      if (enabled && inWorld) setOpen(true);
    },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) flyout.hidden = true;
      syncVisible();
    },
    setInWorld(flag) {
      inWorld = Boolean(flag);
      if (!inWorld) flyout.hidden = true;
      syncVisible();
    },
    setShowTab(flag) {
      showTab = Boolean(flag);
      syncVisible();
    },
  };
}
