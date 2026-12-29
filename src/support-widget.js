// Reusable Live Support / WhatsApp chat widget for public website & /library.
// Reads `supportEnabled`, `whatsappNumber`, `supportLabel`, `supportHours`, and
// `whatsappMessage` from `/api/config` (`platform`), editable live in /admin.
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
  const existing = document.querySelector(".wt-support");
  existing?.remove();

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

  const note = document.createElement("p");
  note.className = "wt-support-note";

  const actions = document.createElement("div");
  actions.className = "wt-support-actions";

  card.append(head, hours, note, actions);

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

  const setOpen = (open) => {
    card.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) closeBtn.focus();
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

  function apply(cfg) {
    if (!cfg || cfg.supportEnabled === false) {
      root.hidden = true;
      return;
    }
    const label = cfg.supportLabel || "Live Support";
    const digits = String(cfg.whatsappNumber || "").replace(/[^\d]/g, "");
    titleSpan.textContent = label;
    fabLabel.textContent = digits ? "WhatsApp" : "Support";
    fab.setAttribute("aria-label", label);
    hours.textContent = cfg.supportHours || "Support online";
    hours.hidden = !hours.textContent;
    actions.replaceChildren();

    if (digits) {
      note.textContent =
        "Message our support desk directly on WhatsApp for cluster demos, access help or onboarding.";
      const link = document.createElement("a");
      link.className = "wt-support-wa";
      const text = encodeURIComponent(
        cfg.whatsappMessage || "Hello Works Tour support, I have a question.",
      );
      link.href = `https://wa.me/${digits}?text=${text}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(
        svgIcon(WA_PATH),
        document.createTextNode("Chat on WhatsApp"),
      );
      actions.append(link);
    } else {
      note.textContent =
        "Send us a message with screenshots or questions and our team will follow up.";
    }

    if (onFeedback && cfg.feedbackEnabled !== false) {
      const fbBtn = document.createElement("button");
      fbBtn.type = "button";
      fbBtn.className = "wt-support-fb";
      fbBtn.textContent = "Send feedback form";
      fbBtn.onclick = () => {
        setOpen(false);
        onFeedback();
      };
      actions.append(fbBtn);
    }
    root.hidden = false;
  }

  if (platform) apply(platform);
  else {
    fetch("/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => apply(data?.platform))
      .catch(() => {});
  }

  return { update: apply };
}
