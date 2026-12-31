// Reusable social sharing bar & framed image lightbox helper across
// Library, Journal, Feed, Certificates and People pages.

function makeEl(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function createShareBar({
  url = location.href,
  title = document.title,
  text = "",
  compact = true,
} = {}) {
  const wrap = makeEl("div", "lib-share-row");
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-label", "Share link");

  const fullUrl = new URL(url, location.origin).href;
  const msg = text || title;

  const copyBtn = makeEl(
    "button",
    "lib-share-btn",
    compact ? "Copy" : "Copy link",
  );
  copyBtn.type = "button";
  copyBtn.title = "Copy link to clipboard";
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      copyBtn.textContent = "Copied";
    } catch {
      const inp = document.createElement("input");
      inp.value = fullUrl;
      document.body.append(inp);
      inp.select();
      document.execCommand?.("copy");
      inp.remove();
      copyBtn.textContent = "Copied";
    }
    setTimeout(() => {
      copyBtn.textContent = compact ? "Copy" : "Copy link";
    }, 1800);
  };
  wrap.append(copyBtn);

  const targets = [
    [
      "in",
      "Share on LinkedIn",
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullUrl)}`,
    ],
    [
      "X",
      "Share on X",
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(fullUrl)}`,
    ],
    [
      "WA",
      "Share on WhatsApp",
      `https://wa.me/?text=${encodeURIComponent(`${msg} ${fullUrl}`)}`,
    ],
  ];
  for (const [label, tip, href] of targets) {
    const a = makeEl("a", "lib-share-btn", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = tip;
    a.setAttribute("aria-label", tip);
    wrap.append(a);
  }

  if (typeof navigator.share === "function") {
    const nativeBtn = makeEl("button", "lib-share-btn", "Share");
    nativeBtn.type = "button";
    nativeBtn.title = "Share using device menu";
    nativeBtn.onclick = () =>
      navigator.share({ title, text: msg, url: fullUrl }).catch(() => {});
    wrap.append(nativeBtn);
  }
  return wrap;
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
