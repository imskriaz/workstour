// The company's page: live park availability, interactive Three.js hero,
// slideable floor reel, compact preview modal and scroll reveals.
import { watchPark } from "./park.js";
import "./scene.js";

const told = (name) =>
    document.querySelector(`meta[name="contact-${name}"]`).content,
  reach = (name, scheme) => {
    const link = document.querySelector("#contact-" + name),
      text = told(name);
    link.textContent = text;
    link.href = scheme + text.replace(/\s+/g, "");
    link.hidden = !text;
    return Boolean(text);
  },
  reached = [reach("email", "mailto:"), reach("phone", "tel:")];
for (const part of document.querySelectorAll("[data-contact]"))
  part.hidden = !reached.includes(true);

// Progressive scroll reveals (disabled under reduced motion).
if (
  "IntersectionObserver" in window &&
  matchMedia("(prefers-reduced-motion: no-preference)").matches
) {
  const nodes = [...document.querySelectorAll("[data-reveal]")];
  document.documentElement.classList.add("reveal-ready");
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-shown");
        io.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
  );
  for (const node of nodes) io.observe(node);
}

// Horizontal slide controls for the floor reel.
const scroller = document.getElementById("reel-scroller");
const reelPrev = document.getElementById("reel-prev");
const reelNext = document.getElementById("reel-next");
if (scroller && reelPrev && reelNext) {
  const syncButtons = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    reelPrev.disabled = max <= 2 || scroller.scrollLeft <= 2;
    reelNext.disabled = max <= 2 || scroller.scrollLeft >= max - 2;
  };
  const slide = (dir) => {
    const step = Math.max(180, scroller.clientWidth * 0.65);
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    scroller.scrollBy({ left: dir * step, behavior });
  };
  reelPrev.addEventListener("click", () => slide(-1));
  reelNext.addEventListener("click", () => slide(1));
  scroller.addEventListener("scroll", syncButtons, { passive: true });
  new ResizeObserver(syncButtons).observe(scroller);
  syncButtons();
}

// Compact floor-stage preview modal with keyboard arrows and light dismiss.
const items = [...document.querySelectorAll(".reel-open")],
  dialog = document.getElementById("preview-dialog"),
  previewImg = document.getElementById("preview-img"),
  previewTitle = document.getElementById("preview-title"),
  previewDesc = document.getElementById("preview-desc"),
  previewCount = document.getElementById("preview-count"),
  previewClose = document.getElementById("preview-close"),
  previewPrev = document.getElementById("preview-prev"),
  previewNext = document.getElementById("preview-next");

if (dialog && items.length) {
  let index = 0;
  let lastTrigger = null;

  const show = (next) => {
    index = (next + items.length) % items.length;
    const item = items[index];
    const thumb = item.querySelector("img");
    previewImg.src = item.dataset.preview;
    previewImg.alt = thumb?.alt ?? "";
    previewTitle.textContent = item.dataset.previewTitle;
    previewDesc.textContent = item.dataset.previewText;
    previewCount.textContent = `${index + 1} / ${items.length}`;
  };

  for (const [i, item] of items.entries()) {
    item.addEventListener("focus", () => {
      item.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
    });
    item.addEventListener("click", () => {
      lastTrigger = item;
      show(i);
      if (!dialog.open) dialog.showModal();
      previewClose.focus();
    });
  }

  previewClose.addEventListener("click", () => dialog.close());
  previewPrev.addEventListener("click", () => show(index - 1));
  previewNext.addEventListener("click", () => show(index + 1));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
    }
  });
  dialog.addEventListener("close", () => {
    lastTrigger?.focus();
    lastTrigger = null;
  });
}

watchPark(() => {});
