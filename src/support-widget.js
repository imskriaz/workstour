// Reusable AI Support Bot chat widget for public website & /library.
// Starts with AI bot Q&A (/api/support/chat); only reveals the WhatsApp
// human handoff when the visitor clicks "Need a human?" or the bot hands off.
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
const WA_PATH =
  '<path d="M12 2.5a9.4 9.4 0 0 0-8.1 14.1L2.6 21.5l5-1.3A9.4 9.4 0 1 0 12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.1 8.4c.2-.4.5-.4.8-.4h.6c.2 0 .4.1.5.4l.7 1.7c.1.2.1.5-.1.7l-.5.6c-.2.2-.2.4 0 .6.6 1 1.4 1.8 2.4 2.3.2.1.4.1.6-.1l.6-.6c.2-.2.5-.2.7-.1l1.6.8c.2.1.4.3.4.5 0 .4-.2 1.2-.8 1.5-.6.4-1.5.5-2.6.2-1.8-.5-3.9-2.2-5-4.3-.6-1-.9-2.1-.6-2.9.2-.4.5-.8.7-1Z" fill="currentColor"/>';

export function mountSupportWidget({ platform, onFeedback } = {}) {
  document.querySelector(".wt-support")?.remove();
  let activeCfg = null;
  let humanOpen = false;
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
  headDot.setAttribute("aria-hidden", "true");
  const titleSpan = document.createElement("span");
  heading.append(headDot, titleSpan);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "wt-support-close";
  closeBtn.setAttribute("aria-label", "Close live support");
  closeBtn.textContent = "×";
  head.append(heading, closeBtn);

  const hours = document.createElement("p");
  hours.className = "wt-support-hours";

  const log = document.createElement("div");
  log.className = "wt-support-log";
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");

  const handoffBox = document.createElement("div");
  handoffBox.className = "wt-support-actions";
  handoffBox.hidden = true;

  const form = document.createElement("form");
  form.className = "wt-support-form";
  const input = document.createElement("input");
  input.type = "text";
  input.name = "message";
  input.maxLength = 600;
  input.placeholder = "Ask a question…";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Ask the support assistant");
  const sendBtn = document.createElement("button");
  sendBtn.type = "submit";
  sendBtn.className = "wt-support-send";
  sendBtn.textContent = "Send";
  form.append(input, sendBtn);

  const foot = document.createElement("div");
  foot.className = "wt-support-foot";
  const feedbackLink = document.createElement("button");
  feedbackLink.type = "button";
  feedbackLink.className = "wt-support-human wt-support-fb-link";
  feedbackLink.textContent = "Feedback";
  feedbackLink.hidden = true;
  feedbackLink.onclick = () => {
    setOpen(false);
    onFeedback?.();
  };
  const humanBtn = document.createElement("button");
  humanBtn.type = "button";
  humanBtn.className = "wt-support-human";
  humanBtn.textContent = "Need a human?";
  foot.append(feedbackLink, humanBtn);

  card.append(head, hours, log, handoffBox, form, foot);

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "wt-support-fab";
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", card.id);
  const fabLabel = document.createElement("span");
  fabLabel.className = "wt-support-label";
  fab.append(svgIcon(CHAT_PATH), fabLabel);
  root.append(card, fab);
  document.body.append(root);

  const pushMsg = (role, text) => {
    const bubble = document.createElement("div");
    bubble.className = `wt-support-msg is-${role}`;
    bubble.textContent = text;
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
    return bubble;
  };
  pushMsg(
    "bot",
    "Ask about clusters, campuses, floors, processes, passes or the Library.",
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
        activeCfg.whatsappMessage ||
          "Hello Works Tour support, I would like to speak with someone.",
      );
      link.href = `https://wa.me/${digits}?text=${text}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(
        svgIcon(WA_PATH),
        document.createTextNode("Chat on WhatsApp"),
      );
      handoffBox.append(link);
    }
    if (onFeedback && activeCfg.feedbackEnabled !== false) {
      const fbBtn = document.createElement("button");
      fbBtn.type = "button";
      fbBtn.className = "wt-support-fb";
      fbBtn.textContent = "Send feedback form";
      fbBtn.onclick = () => {
        setOpen(false);
        onFeedback();
      };
      handoffBox.append(fbBtn);
    }
    handoffBox.hidden = !handoffBox.childElementCount;
    log.scrollTop = log.scrollHeight;
  };

  humanBtn.onclick = () => {
    humanOpen = true;
    foot.hidden = true;
    const digits = String(activeCfg?.whatsappNumber || "").replace(
      /[^\d]/g,
      "",
    );
    pushMsg(
      "bot",
      digits
        ? "Connect with a human on WhatsApp below."
        : "WhatsApp isn't linked yet — use the feedback form below and our team will follow up.",
    );
    renderHandoff();
  };

  const setOpen = (open) => {
    card.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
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
    if (!text) return;
    input.value = "";
    sendBtn.disabled = true;
    pushMsg("user", text);
    const pending = pushMsg("bot", "Thinking…");
    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-6) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not reply right now.");
      pending.textContent = json.reply;
      history.push(
        { role: "user", text },
        { role: "assistant", text: json.reply },
      );
      if (json.handoff) {
        humanOpen = true;
        foot.hidden = true;
        renderHandoff();
      }
    } catch (err) {
      pending.textContent = err.message;
      humanOpen = true;
      foot.hidden = true;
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
    fabLabel.textContent = "Support";
    fab.setAttribute("aria-label", label);
    hours.textContent = cfg.supportHours
      ? `AI assistant · ${cfg.supportHours}`
      : "AI assistant online";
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
  return { update: apply };
}
