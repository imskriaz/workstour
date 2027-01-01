// Compact redesigned Live Support chat widget with quick-topic chips,
// image/file attachment support (routed to /api/feedback when attached),
// dark thin scrollbar, WhatsApp handoff and optional embedded trigger.
import "./support-widget.css";

function svgIcon(pathMarkup, viewBox = "0 0 24 24") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = pathMarkup;
  return svg;
}

const CHAT_PATH =
  '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 8.5h7M8.5 11.8h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
const CLIP_PATH =
  '<path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 1 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>';
const SEND_PATH =
  '<path d="M3.4 20.4 21 12 3.4 3.6v6.53L15.6 12 3.4 13.87v6.53Z" fill="currentColor"/>';
const WA_PATH =
  '<path d="M12 2.5a9.4 9.4 0 0 0-8.1 14.1L2.6 21.5l5-1.3A9.4 9.4 0 1 0 12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>';

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 1_500_000)
      return reject(new Error("Image must be 1.5 MB or smaller."));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("Could not read file."));
    r.readAsDataURL(file);
  });
}

export function mountSupportWidget({ platform, onFeedback } = {}) {
  document.querySelector(".wt-support")?.remove();
  let activeCfg = null;
  let humanOpen = false;
  let pendingFile = null;
  const history = [];

  const root = document.createElement("aside");
  root.className = "wt-support";
  root.setAttribute("aria-label", "Live support");
  root.hidden = true;

  const card = document.createElement("div");
  card.className = "wt-support-card";
  card.id = "wt-support-popover";
  card.hidden = true;

  const head = document.createElement("div");
  head.className = "wt-support-head";
  const heading = document.createElement("strong");
  const headDot = document.createElement("span");
  headDot.className = "wt-support-dot";
  const titleSpan = document.createElement("span");
  titleSpan.textContent = "Live Support";
  const hours = document.createElement("small");
  hours.className = "wt-support-hours";
  heading.append(headDot, titleSpan);
  const headLeft = document.createElement("div");
  headLeft.className = "wt-support-head-left";
  headLeft.append(heading, hours);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "wt-support-close";
  closeBtn.setAttribute("aria-label", "Close live support");
  closeBtn.textContent = "×";
  head.append(headLeft, closeBtn);

  const topics = document.createElement("div");
  topics.className = "wt-support-topics";
  for (const [label, q] of [
    ["Passes", "How do passes work?"],
    ["3D View", "How do I use X-ray and Split in 3D?"],
    ["Library", "How do I edit and contribute to the Library?"],
    ["Report bug", "I found a bug and want to report it with a screenshot."],
  ]) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "wt-support-chip";
    chip.textContent = label;
    chip.onclick = () => {
      input.value = q;
      form.requestSubmit?.();
    };
    topics.append(chip);
  }

  const log = document.createElement("div");
  log.className = "wt-support-log";
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");

  const handoffBox = document.createElement("div");
  handoffBox.className = "wt-support-actions";
  handoffBox.hidden = true;

  const fileChip = document.createElement("button");
  fileChip.type = "button";
  fileChip.className = "wt-support-file-chip";
  fileChip.hidden = true;
  fileChip.onclick = () => {
    pendingFile = null;
    fileIn.value = "";
    fileChip.hidden = true;
  };

  const form = document.createElement("form");
  form.className = "wt-support-form";
  const fileIn = document.createElement("input");
  fileIn.type = "file";
  fileIn.accept = "image/png,image/jpeg,image/webp,image/gif";
  fileIn.className = "wt-sup-sr";
  const attachBtn = document.createElement("button");
  attachBtn.type = "button";
  attachBtn.className = "wt-support-icon-btn";
  attachBtn.title = "Attach screenshot (max 1.5 MB)";
  attachBtn.setAttribute("aria-label", "Attach screenshot");
  attachBtn.append(svgIcon(CLIP_PATH));
  attachBtn.onclick = () => fileIn.click();
  fileIn.onchange = async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await readImageFile(f);
      pendingFile = { name: f.name, dataUrl };
      fileChip.textContent = `📎 ${f.name.slice(0, 26)} ×`;
      fileChip.hidden = false;
    } catch (err) {
      pushMsg("bot", err.message);
    }
  };

  const input = document.createElement("input");
  input.type = "text";
  input.name = "message";
  input.maxLength = 600;
  input.placeholder = "Ask or attach screenshot…";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Ask live support");

  const sendBtn = document.createElement("button");
  sendBtn.type = "submit";
  sendBtn.className = "wt-support-send";
  sendBtn.title = "Send message";
  sendBtn.setAttribute("aria-label", "Send message");
  sendBtn.append(svgIcon(SEND_PATH));

  form.append(attachBtn, fileIn, input, sendBtn);

  const foot = document.createElement("div");
  foot.className = "wt-support-foot";
  const feedbackLink = document.createElement("button");
  feedbackLink.type = "button";
  feedbackLink.className = "wt-support-human";
  feedbackLink.textContent = "Feedback form";
  feedbackLink.onclick = () => {
    setOpen(false);
    onFeedback?.();
  };
  const humanBtn = document.createElement("button");
  humanBtn.type = "button";
  humanBtn.className = "wt-support-human";
  humanBtn.textContent = "Need a human?";
  foot.append(feedbackLink, humanBtn);

  card.append(head, topics, log, handoffBox, fileChip, form, foot);

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "wt-support-fab";
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", card.id);
  const fabLabel = document.createElement("span");
  fabLabel.className = "wt-support-label";
  fabLabel.textContent = "Support";
  fab.append(svgIcon(CHAT_PATH), fabLabel);
  root.append(card, fab);
  document.body.append(root);

  const pushMsg = (role, text, imgUrl = "") => {
    const bubble = document.createElement("div");
    bubble.className = `wt-support-msg is-${role}`;
    if (text) bubble.append(document.createTextNode(text));
    if (imgUrl) {
      const img = document.createElement("img");
      img.src = imgUrl;
      img.alt = "Attached screenshot";
      img.className = "wt-support-thumb";
      bubble.append(img);
    }
    log.append(bubble);
    // Asking for the height of a closed chat would lay out the whole page.
    if (!card.hidden) log.scrollTop = log.scrollHeight;
    return bubble;
  };
  pushMsg(
    "bot",
    "Ask anything about clusters, passes, 3D controls or attach a screenshot.",
  );

  const renderHandoff = () => {
    handoffBox.replaceChildren();
    if (!humanOpen || !activeCfg) {
      handoffBox.hidden = true;
      return;
    }
    const digits = String(activeCfg.whatsappNumber || "").replace(/[^\d]/g, "");
    if (digits) {
      const link = document.createElement("a");
      link.className = "wt-support-wa";
      const text = encodeURIComponent(
        activeCfg.whatsappMessage || "Hello Works Tour support.",
      );
      link.href = `https://wa.me/${digits}?text=${text}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(svgIcon(WA_PATH), document.createTextNode("WhatsApp"));
      handoffBox.append(link);
    }
    if (onFeedback && activeCfg.feedbackEnabled !== false) {
      const fbBtn = document.createElement("button");
      fbBtn.type = "button";
      fbBtn.className = "wt-support-fb";
      fbBtn.textContent = "Feedback form";
      fbBtn.onclick = () => {
        setOpen(false);
        onFeedback();
      };
      handoffBox.append(fbBtn);
    }
    handoffBox.hidden = !handoffBox.childElementCount;
  };

  humanBtn.onclick = () => {
    humanOpen = true;
    renderHandoff();
  };

  const setOpen = (open) => {
    card.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    root.classList.toggle("is-open-inline", open);
    if (open) input.focus();
  };
  fab.onclick = () => setOpen(card.hidden);
  closeBtn.onclick = () => {
    setOpen(false);
    fab.focus();
  };
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !card.hidden) {
      setOpen(false);
      fab.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!card.hidden && !root.contains(event.target)) setOpen(false);
  });

  form.onsubmit = async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text && !pendingFile) return;
    const attached = pendingFile;
    pendingFile = null;
    fileIn.value = "";
    fileChip.hidden = true;
    input.value = "";
    sendBtn.disabled = true;
    pushMsg("user", text || "Attached screenshot", attached?.dataUrl || "");
    const pending = pushMsg("bot", attached ? "Uploading…" : "Thinking…");
    try {
      if (attached) {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: location.pathname.startsWith("/library")
              ? "library"
              : "website",
            category: "bug",
            message: text || `Screenshot attached: ${attached.name}`,
            context: { page: location.pathname, title: document.title },
            imageData: attached.dataUrl,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Upload failed.");
        pending.textContent = `Received (${json.id}). Our team will review your attachment.`;
      } else {
        const res = await fetch("/api/support/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history: history.slice(-6) }),
        });
        const json = await res.json();
        if (!res.ok)
          throw new Error(json.error || "Could not reply right now.");
        pending.textContent = json.reply;
        history.push(
          { role: "user", text },
          { role: "assistant", text: json.reply },
        );
        if (json.handoff) {
          humanOpen = true;
          renderHandoff();
        }
      }
    } catch (err) {
      pending.textContent = err.message;
      humanOpen = true;
      renderHandoff();
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  };

  function apply(cfg) {
    activeCfg = cfg;
    if (!cfg || cfg.supportEnabled === false) {
      root.hidden = true;
      return;
    }
    const label = cfg.supportLabel || "Live Support";
    titleSpan.textContent = label;
    fab.setAttribute("aria-label", label);
    hours.textContent = cfg.supportHours || "AI assistant online";
    feedbackLink.hidden = !(onFeedback && cfg.feedbackEnabled !== false);
    renderHandoff();
    root.hidden = false;
  }

  if (platform) apply(platform);
  else if (platform === undefined) {
    fetch("/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => apply(data?.platform))
      .catch(() => {});
  }
  return {
    update: apply,
    open: () => setOpen(true),
  };
}
