// Reusable social sharing bar & framed image lightbox helper across
// Library, Journal, Feed, Certificates and People pages.

function makeEl(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

const SVG_NS = "http://www.w3.org/2000/svg";
function makeIcon(
  pathData,
  { fill = "none", stroke = "currentColor", sw = 1.8 } = {},
) {
  const s = document.createElementNS(SVG_NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("width", "14");
  s.setAttribute("height", "14");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(SVG_NS, "path");
  p.setAttribute("d", pathData);
  p.setAttribute("fill", fill);
  if (stroke !== "none") {
    p.setAttribute("stroke", stroke);
    p.setAttribute("stroke-width", String(sw));
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
  }
  s.append(p);
  return s;
}

const ICONS = {
  copy: () => makeIcon("M9 9h10v11H9zM5 15H4V4h11v1"),
  check: () => makeIcon("M5 13l4 4L19 7", { sw: 2.2 }),
  fb: () =>
    makeIcon(
      "M14 9h3V5h-3a4 4 0 0 0-4 4v2H7v4h3v5h4v-5h3l1-4h-4V9a1 1 0 0 1 1-1z",
      { fill: "currentColor", stroke: "none" },
    ),
  in: () =>
    makeIcon(
      "M6.5 9.5H3.5V20h3V9.5zM5 4.2a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5zM20.5 20h-3v-5.6c0-1.6-.6-2.5-1.9-2.5-1.1 0-1.7.7-2 1.4-.1.2-.1.6-.1 1V20h-3s.04-9.6 0-10.5h3v1.5c.4-.6 1.2-1.7 2.9-1.7 2.2 0 4.1 1.4 4.1 4.6V20z",
      { fill: "currentColor", stroke: "none" },
    ),
  x: () =>
    makeIcon(
      "M18.2 3h3l-6.6 7.5L22.3 21h-6l-4.7-6.2L6.2 21h-3l7-8L2.8 3H9l4.3 5.7L18.2 3zm-1 16.2h1.7L7.9 4.7H6.1l11.1 14.5z",
      { fill: "currentColor", stroke: "none" },
    ),
  wa: () =>
    makeIcon(
      "M12 2.5a9.3 9.3 0 0 0-8 14l-1.1 4.8 4.9-1.1A9.3 9.3 0 1 0 12 2.5zm0 16.9a7.6 7.6 0 0 1-3.9-1.1l-.3-.2-2.9.7.7-2.8-.2-.3a7.6 7.6 0 1 1 6.6 3.7zm4.2-5.7c-.2-.1-1.3-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.1-.3.2-.5.1-.2-.1-1-.4-1.9-1.2a7 7 0 0 1-1.3-1.6c-.1-.2 0-.4.1-.5l.4-.5.2-.4c.1-.1 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3a2.6 2.6 0 0 0-.8 1.9c0 1.1.8 2.2.9 2.3.1.2 1.6 2.4 3.8 3.3 1.4.6 2 .6 2.7.5.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3z",
      { fill: "currentColor", stroke: "none" },
    ),
  share: () =>
    makeIcon(
      "M18 8a3 3 0 1 0-2.8-4 3 3 0 0 0 .1 1L8.9 9.1a3 3 0 1 0 0 5.8l6.4 4.1a3 3 0 1 0 .9-1.6l-6.4-4.1c.1-.4.1-.8 0-1.2l6.4-4.1c.5.5 1.1.8 1.8.8z",
    ),
};

export function createShareBar({
  url = location.href,
  title = document.title,
  text = "",
  popover = true,
} = {}) {
  const wrap = makeEl("div", "lib-share-row is-icons");
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-label", "Share link");

  const fullUrl = new URL(url, location.origin).href;
  const msg = text || title;

  const copyBtn = makeEl("button", "lib-share-btn is-icon");
  copyBtn.type = "button";
  copyBtn.title = "Copy link";
  copyBtn.setAttribute("aria-label", "Copy link");
  copyBtn.append(ICONS.copy());
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      const inp = document.createElement("input");
      inp.value = fullUrl;
      document.body.append(inp);
      inp.select();
      document.execCommand?.("copy");
      inp.remove();
    }
    copyBtn.classList.add("is-copied");
    copyBtn.replaceChildren(ICONS.check());
    copyBtn.title = "Copied!";
    setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      copyBtn.replaceChildren(ICONS.copy());
      copyBtn.title = "Copy link";
    }, 1600);
  };
  wrap.append(copyBtn);

  const targets = [
    [
      ICONS.fb,
      "Share on Facebook",
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`,
    ],
    [
      ICONS.in,
      "Share on LinkedIn",
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullUrl)}`,
    ],
    [
      ICONS.x,
      "Share on X",
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(fullUrl)}`,
    ],
    [
      ICONS.wa,
      "Share on WhatsApp",
      `https://wa.me/?text=${encodeURIComponent(`${msg} ${fullUrl}`)}`,
    ],
  ];
  for (const [iconFn, tip, href] of targets) {
    const a = makeEl("a", "lib-share-btn is-icon");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = tip;
    a.setAttribute("aria-label", tip);
    a.append(iconFn());
    wrap.append(a);
  }

  if (typeof navigator.share === "function") {
    const nativeBtn = makeEl("button", "lib-share-btn is-icon");
    nativeBtn.type = "button";
    nativeBtn.title = "Share";
    nativeBtn.setAttribute("aria-label", "Share using device menu");
    nativeBtn.append(ICONS.share());
    nativeBtn.onclick = () =>
      navigator.share({ title, text: msg, url: fullUrl }).catch(() => {});
    wrap.append(nativeBtn);
  }
  if (!popover) return wrap;

  const pop = makeEl("div", "wt-share-wrap");
  const trigger = makeEl("button", "wt-share-trigger");
  trigger.type = "button";
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", "Share activity");
  trigger.title = `Share ${fullUrl}`;
  const lbl = makeEl("span", "", "Share");
  const chev = makeEl("span", "wt-share-chev", "▾");
  trigger.append(ICONS.share(), lbl, chev);

  const tray = makeEl("div", "wt-share-tray");
  tray.append(wrap);

  // Listens outside only while it is open, so a bar that the page has thrown
  // away is not kept alive.
  const outside = (e) => {
    if (!pop.contains(e.target)) close();
  };
  const close = () => {
    document.removeEventListener("click", outside);
    pop.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  };
  trigger.onclick = (e) => {
    e.stopPropagation();
    if (pop.classList.contains("is-open")) return close();
    pop.classList.add("is-open");
    trigger.setAttribute("aria-expanded", "true");
    document.addEventListener("click", outside);
  };
  pop.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  pop.append(trigger, tray);
  return pop;
}

export function openImageLightbox(src, caption = "Image preview") {
  let dlg = document.querySelector("#wt-img-lightbox");
  if (!dlg) {
    dlg = makeEl("dialog", "lib-lightbox");
    dlg.id = "wt-img-lightbox";
    const head = makeEl("div", "lib-lightbox-head");
    const ttl = makeEl("strong", "", "");
    const close = makeEl("button", "lib-share-btn", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close preview");
    close.onclick = () => dlg.close();
    head.append(ttl, close);
    const img = document.createElement("img");
    dlg.append(head, img);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    document.body.append(dlg);
  }
  dlg.querySelector("strong").textContent = caption || "Image preview";
  const img = dlg.querySelector("img");
  img.src = src;
  img.alt = caption || "Image preview";
  if (!dlg.open) dlg.showModal();
}

export function makeFramedImage(src, caption = "") {
  const btn = makeEl("button", "lib-img-frame");
  btn.type = "button";
  btn.title = caption ? `Expand ${caption}` : "Expand image";
  const img = document.createElement("img");
  img.src = src;
  img.alt = caption || "Attachment";
  img.loading = "lazy";
  btn.append(img);
  if (caption) btn.append(makeEl("figcaption", "", caption));
  btn.onclick = () => openImageLightbox(src, caption || "Attachment");
  return btn;
}
