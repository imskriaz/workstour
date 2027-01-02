// The logo in the pages: it stands in every header, builds itself again when
// it is pointed at, and opens each page. While a page loads the logo builds
// itself in the middle of the screen; once the page is there it travels to
// its place in the header and the page shows behind it.
import { brandMark } from "../core/brand-mark.js";
import "./brand-mark.css";

const TRAVEL = 560,
  // The first page of a visit lets the logo finish; later ones only wait for
  // their own content.
  BUILD = 2000,
  // A page that cannot finish must still be reachable.
  LIMIT = 4500,
  SEEN = "works-opened";
const still = matchMedia("(prefers-reduced-motion: reduce)");
let count = 0;

// Every `<img data-brand>` becomes the living logo, in its own size and class.
export function mountBrandMarks(root = document) {
  for (const image of root.querySelectorAll("img[data-brand]")) {
    const holder = document.createElement("template");
    holder.innerHTML = brandMark({ play: "loop", id: `wt${++count}` });
    const mark = holder.content.firstElementChild;
    mark.classList.add(...image.classList);
    mark.setAttribute("width", image.getAttribute("width"));
    mark.setAttribute("height", image.getAttribute("height"));
    image.replaceWith(mark);
    const again = () => {
      if (mark.dataset.play === "build") return;
      mark.dataset.play = "build";
    };
    mark.addEventListener("animationend", ({ animationName }) => {
      if (animationName === "wt-drop") mark.dataset.play = "loop";
    });
    const link = mark.closest("a, button") ?? mark;
    link.addEventListener("pointerenter", again);
    link.addEventListener("focus", again);
  }
}

const seen = () => {
  try {
    const before = sessionStorage.getItem(SEEN);
    sessionStorage.setItem(SEEN, "1");
    return Boolean(before);
  } catch {
    return true;
  }
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
// Resolves when no element matches any more, such as a "Loading" line that is
// taken away or hidden.
export const gone = (selector) =>
  new Promise((done) => {
    const look = () => !document.querySelector(selector);
    if (look()) return done();
    const watch = new MutationObserver(() => {
      if (!look()) return;
      watch.disconnect();
      done();
    });
    watch.observe(document.body, {
      attributeFilter: ["hidden"],
      childList: true,
      subtree: true,
    });
  });

// Ends the opening screen that stands in the page's own HTML as `#opening`.
// `ready` is the page's content; a press or a key shows the page at once.
export async function openPage(ready) {
  mountBrandMarks();
  const screen = document.querySelector("#opening");
  if (!screen) return;
  const first = !seen() && import.meta.env.MODE !== "audit",
    skip = new Promise((done) => {
      for (const act of ["pointerdown", "keydown", "wheel"])
        screen.ownerDocument.addEventListener(act, done, {
          once: true,
          passive: true,
        });
    });
  await Promise.race([
    skip,
    wait(LIMIT),
    Promise.all([
      Promise.resolve(ready).catch(() => {}),
      wait(first && !still.matches ? BUILD - performance.now() : 0),
    ]),
  ]);
  screen.classList.add("is-leaving");
  const logo = screen.firstElementChild,
    place = [...document.querySelectorAll("header .wt-mark, .side .wt-mark")]
      .map((mark) => ({ mark, box: mark.getBoundingClientRect() }))
      .find(({ box }) => box.width),
    from = logo.getBoundingClientRect(),
    // A page that was there at once only loses its cover.
    travels = place && !still.matches && performance.now() > 700;
  const timing = {
    duration: travels ? TRAVEL : 160,
    easing: "cubic-bezier(.6, 0, .2, 1)",
    fill: "forwards",
  };
  const moves = [
    screen.animate({ opacity: 0 }, { ...timing, pseudoElement: "::before" }),
  ];
  if (travels) {
    const { mark, box } = place;
    mark.style.visibility = "hidden";
    const x = box.x + box.width / 2 - (from.x + from.width / 2),
      y = box.y + box.height / 2 - (from.y + from.height / 2);
    moves.push(
      logo.animate(
        {
          transform: `translate(${x}px, ${y}px) scale(${box.width / from.width})`,
        },
        timing,
      ),
    );
  } else moves.push(logo.animate({ opacity: 0 }, timing));
  await Promise.race([
    Promise.allSettled(moves.map((move) => move.finished)),
    wait(TRAVEL * 2),
  ]);
  if (place) place.mark.style.visibility = "";
  screen.remove();
}

// The same screen while the park itself is built, with the logo as a solid
// model. Returns what takes it away again.
export function openPark() {
  const screen = document.createElement("div");
  screen.className = "wt-opening is-park";
  screen.setAttribute("role", "status");
  screen.innerHTML =
    '<img src="/logo-3d.webp" width="144" height="144" alt="" /><p>Opening the park</p>';
  document.body.append(screen);
  return async () => {
    screen.classList.add("is-leaving");
    await Promise.race([
      screen.animate({ opacity: 0 }, { duration: 320, fill: "forwards" })
        .finished,
      wait(600),
    ]).catch(() => {});
    screen.remove();
  };
}
