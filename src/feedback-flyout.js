// In-app right-middle compact feedback icon + flyout with auto screenshot.
// Admin can toggle ON/OFF live via platform.feedbackEnabled (/api/config).
import "./feedback-flyout.css";

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function createFeedbackFlyout({
  getContext = () => ({}),
  captureScreenshot = () => null,
} = {}) {
  const dock = el("aside", "wt-fb-dock");
  dock.setAttribute("aria-label", "In-app feedback");
  dock.hidden = true;

  const flyout = el("div", "wt-fb-flyout");
  flyout.id = "wt-fb-flyout";
  flyout.hidden = true;

  const head = el("div", "wt-fb-head");
  head.append(el("strong", "", "Quick Feedback"));
  const close = el("button", "wt-fb-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Close feedback");
  head.append(close);

  const form = el("form");
  form.style.cssText = "display:grid;gap:7px;";
  const cat = el("select");
  cat.name = "category";
  for (const [val, text] of [
    ["bug", "Bug / defect"],
    ["ui", "Layout / UI issue"],
    ["accuracy", "Factory accuracy"],
    ["feature", "Suggestion"],
    ["general", "General"],
  ])
    cat.add(new Option(text, val));
  const catL = el("label", "", "Category");
  catL.append(cat);

  const msgBox = el("textarea");
  msgBox.name = "message";
  msgBox.required = true;
  msgBox.maxLength = 3000;
  msgBox.placeholder = "Describe what happened or could be better…";
  const msgL = el("label", "", "Message");
  msgL.append(msgBox);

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

  const fileNote = el("span", "", "");
  fileNote.style.cssText =
    "font-size:0.7rem;color:#48b8d0;font-family:ui-monospace,monospace;";
  const fileIn = el("input");
  fileIn.type = "file";
  fileIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  const fileLbl = el("label", "wt-fb-file", "+ Attach image");
  fileLbl.append(fileIn);

  const send = el("button", "wt-fb-send", "Send");
  send.type = "submit";
  const actions = el("div", "wt-fb-actions");
  actions.append(fileLbl, send);

  const status = el("p", "wt-fb-status");
  status.setAttribute("role", "status");

  form.append(catL, msgL, shotWrap, fileNote, actions, status);
  flyout.append(head, form);

  const tab = el("button", "wt-fb-tab");
  tab.type = "button";
  tab.title = "Send feedback";
  tab.setAttribute("aria-label", "Send feedback");
  tab.setAttribute("aria-expanded", "false");
  tab.setAttribute("aria-controls", flyout.id);
  tab.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 9h7M8.5 12h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  dock.append(flyout, tab);
  document.body.append(dock);

  let enabled = false;
  let inWorld = false;
  let autoShot = null;
  let attachedImage = null;

  const syncVisible = () => {
    dock.hidden = !(enabled && inWorld);
    if (dock.hidden) setOpen(false);
  };

  function capture() {
    autoShot = captureScreenshot();
    if (autoShot) {
      shotImg.src = autoShot;
      shotWrap.hidden = false;
      shotInfo.textContent = "Auto screenshot attached";
      shotToggle.textContent = "Remove";
    } else {
      shotWrap.hidden = true;
    }
  }

  function setOpen(open) {
    flyout.hidden = !open;
    tab.setAttribute("aria-expanded", String(open));
    status.textContent = "";
    status.classList.remove("err");
    if (open) {
      capture();
      msgBox.focus();
    }
  }

  tab.onclick = () => setOpen(flyout.hidden);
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
    } else {
      shotImg.hidden = false;
      capture();
    }
  };
  fileIn.onchange = () => {
    const f = fileIn.files?.[0];
    if (!f) {
      attachedImage = null;
      fileNote.textContent = "";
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
      fileNote.textContent = `Attached: ${f.name}`;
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
    send.disabled = true;
    status.classList.remove("err");
    status.textContent = "Sending…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "app",
          category: cat.value,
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
      status.textContent = `Sent (${json.id}). Thank you!`;
      form.reset();
      attachedImage = null;
      fileNote.textContent = "";
    } catch (err) {
      status.classList.add("err");
      status.textContent = err.message;
    } finally {
      send.disabled = false;
    }
  };

  return {
    setEnabled(flag) {
      enabled = Boolean(flag);
      syncVisible();
    },
    setInWorld(flag) {
      inWorld = Boolean(flag);
      syncVisible();
    },
  };
}
