// Works Tour as an app of its own on a phone or computer. The browser's offer
// becomes one entry in the page's own menu, and only where it can be taken up.
let offer = null;
const installed = () =>
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
// Safari on an iPhone or iPad makes no offer: the visitor adds it by hand.
const byHand = () =>
  "standalone" in navigator && navigator.maxTouchPoints > 1 && !installed();

function entry() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "install-app";
  button.dataset.installApp = "";
  button.textContent = "Install app";
  button.addEventListener("click", async (event) => {
    event.stopPropagation();
    if (!offer) {
      button.textContent = "Tap Share, then Add to Home Screen";
      return;
    }
    const asked = offer;
    offer = null;
    asked.prompt();
    const { outcome } = await asked.userChoice;
    if (outcome === "accepted") button.remove();
    else offer = asked;
  });
  return button;
}

// The browser's own copy, kept in the background. What a first visit loaded
// before the copy took over is named to it; later it sees everything itself.
const SETTLED = 3000;
async function keepCopies() {
  const copies = navigator.serviceWorker,
    first = !copies.controller;
  const taken =
    first &&
    new Promise((done) =>
      copies.addEventListener("controllerchange", done, { once: true }),
    );
  await copies.register("/sw.js");
  await taken;
  // Files still on their way at that moment are named only once they arrive.
  await new Promise((done) => setTimeout(done, SETTLED));
  copies.controller?.postMessage({
    type: "keep",
    loaded: first
      ? performance.getEntriesByType("resource").map(({ name }) => name)
      : [],
    // Someone saving data keeps only what they opened.
    frames: !navigator.connection?.saveData,
  });
}

export function offerInstall() {
  // The development server builds files as they are asked for: nothing to keep.
  if (import.meta.env.DEV) return;
  const show = () => {
    for (const menu of document.querySelectorAll(
      "#landing-nav, .lib-mobile-nav",
    ))
      if (!menu.querySelector("[data-install-app]")) menu.append(entry());
  };
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event;
    show();
  });
  addEventListener("appinstalled", () => {
    offer = null;
    for (const button of document.querySelectorAll("[data-install-app]"))
      button.remove();
  });
  if (!("serviceWorker" in navigator)) return;
  const start = () => {
    if (byHand()) show();
    // After the page itself, so that keeping copies never slows its arrival.
    keepCopies().catch(() => {});
  };
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
