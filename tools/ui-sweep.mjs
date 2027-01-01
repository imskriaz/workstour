// Every page of the site at the three agreed sizes, signed out and signed in:
// a screenshot of each and a list of layout faults. It holds the pages to the
// compactness rules: no sideways scroll, no text under 12px, no touch target
// under 44px high, nothing pinned over a control, and no page errors.
//
// Usage: PARK_URL=http://127.0.0.1:4193 node tools/ui-sweep.mjs [name-part ...]
//   --strict  exit 1 when any fault is found
// The screenshots and report.json land in test-results/ui-sweep/.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openBrowser, origin, results } from "./kit.mjs";
import { parkDesk } from "./park-desk.mjs";

const strict = process.argv.includes("--strict"),
  wanted = process.argv.slice(2).filter((word) => !word.startsWith("--")),
  out = resolve(results, "ui-sweep");
mkdirSync(out, { recursive: true });

const PAGES_AT_ONCE = 2;
const SIZES = [
  { name: "desktop", width: 1152, height: 720, touch: false },
  { name: "portrait", width: 390, height: 844, touch: true },
  { name: "landscape", width: 844, height: 390, touch: true },
];

const get = async (path) => {
  const response = await fetch(origin + path);
  return response.ok ? response.json() : null;
};

// One real entry of each library kind, taken from the library's own index, so
// the sweep follows the content instead of naming records that may be renamed.
async function libraryPages() {
  const pages = [],
    add = (name, path) => path && pages.push({ name, path });
  const index = (await get("/api/library/index")) ?? {},
    first = (...keys) => {
      for (const key of keys)
        if (Array.isArray(index[key]) && index[key].length)
          return index[key][0];
    };
  add("library-campus", "/library/campus/jute");
  const campus = first("campuses", "clusters");
  if (campus?.slug) pages[0].path = "/library/campus/" + campus.slug;
  add("library-floor", "/library/floor/C1F1");
  const floor = await get("/api/library/floor/C1F1"),
    objects = floor?.item?.objects ?? floor?.objects ?? [];
  for (const category of ["machine", "equipment", "role", "record"]) {
    const object = objects.find((o) => o.category === category);
    if (object)
      add(
        "library-" + category,
        "/library/object/" + encodeURIComponent(object.id),
      );
  }
  for (const [name, type, ...keys] of [
    ["library-lesson", "lesson", "lessons"],
    ["library-process", "process", "processes"],
    ["library-module", "curriculum", "curriculum", "modules"],
    ["library-formula", "formula", "formulas"],
  ]) {
    const entry = first(...keys);
    if (entry) add(name, `/library/${type}/${encodeURIComponent(entry.id)}`);
  }
  return pages;
}

const PAGES = [
  { name: "home", path: "/" },
  { name: "status", path: "/status" },
  ...["tasks", "campuses", "processes", "teaching"].map((view) => ({
    name: "status-" + view,
    path: "/status#" + view,
  })),
  { name: "library", path: "/library" },
  ...[
    "campuses",
    "modules",
    "lessons",
    "processes",
    "formulas",
    "tools",
    "commons",
    "objects",
  ].map((list) => ({ name: "library-list-" + list, path: "/library/" + list })),
  { name: "library-cluster", path: "/library/cluster/textile-garment" },
  { name: "products", path: "/products" },
  { name: "docs", path: "/docs" },
  ...(await libraryPages()),
  { name: "feed", path: "/feed" },
  { name: "people", path: "/people" },
  { name: "groups", path: "/groups" },
  { name: "articles", path: "/articles" },
  { name: "journal", path: "/journal" },
  { name: "admin-login", path: "/admin" },
  { name: "home-in", path: "/", as: "visitor" },
  { name: "library-in", path: "/library", as: "visitor" },
  { name: "profile-in", path: "/profile", as: "visitor" },
  { name: "messages-in", path: "/messages", as: "visitor" },
  { name: "feed-in", path: "/feed", as: "visitor" },
  { name: "article-new-in", path: "/articles/new", as: "visitor" },
].filter(
  (page) => !wanted.length || wanted.some((word) => page.name.includes(word)),
);

// Runs in the page.
function inspect({ touch }) {
  const faults = [],
    wide = document.documentElement.clientWidth,
    high = innerHeight,
    name = (node) =>
      (
        node.tagName.toLowerCase() +
        (node.id ? "#" + node.id : "") +
        (typeof node.className === "string" && node.className.trim()
          ? "." + node.className.trim().split(/\s+/).slice(0, 2).join(".")
          : "") +
        ` "${(node.getAttribute("aria-label") || node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32)}"`
      ).trim(),
    shown = (node) =>
      node.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    // Something wider than its own scrolling box is meant to scroll there.
    scrolls = (node) => {
      for (
        let n = node.parentElement;
        n && n !== document.body;
        n = n.parentElement
      ) {
        const x = getComputedStyle(n).overflowX;
        if (x === "auto" || x === "scroll" || x === "hidden" || x === "clip")
          return true;
      }
      return false;
    },
    add = (kind, node, detail) =>
      faults.push({ kind, what: name(node), detail });
  const scroll = document.documentElement.scrollWidth;
  if (scroll > wide + 1)
    faults.push({
      kind: "sideways",
      what: "page",
      detail: scroll + " of " + wide,
    });
  for (const node of document.body.querySelectorAll("*")) {
    if (node.closest("svg, canvas, script, style, template") || !shown(node))
      continue;
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const style = getComputedStyle(node);
    if (
      (box.right > wide + 1 || box.left < -1) &&
      !scrolls(node) &&
      box.right > 0
    )
      add("outside", node, Math.round(box.left) + "–" + Math.round(box.right));
    const words = [...node.childNodes].some(
      (n) => n.nodeType === 3 && n.data.trim(),
    );
    if (words && box.width > 2) {
      const size = parseFloat(style.fontSize);
      if (size < 11.95) add("small-text", node, size + "px");
      if (
        node.scrollWidth > node.clientWidth + 1 &&
        node.clientWidth &&
        style.overflowX !== "visible" &&
        style.overflowX !== "auto" &&
        style.overflowX !== "scroll"
      )
        add("cut-text", node, node.scrollWidth + " of " + node.clientWidth);
    }
    if (
      touch &&
      node.matches(
        "button, a[href], select, summary, input:not([type=hidden]), textarea, [role=tab], [role=button]",
      )
    ) {
      // A link inside a sentence is read, not aimed at.
      const inline =
        node.matches("a") &&
        style.display === "inline" &&
        node.parentElement.textContent.trim().length >
          node.textContent.trim().length + 3;
      const label = node.matches("input") ? node.closest("label") : null,
        tall = Math.max(box.height, label?.getBoundingClientRect().height ?? 0);
      if (!inline && tall < 43.5)
        add(
          "small-target",
          node,
          Math.round(box.width) + "×" + Math.round(tall),
        );
    }
  }
  // Whatever is pinned to the window and lies over a control behind it.
  const pinned = [...document.body.querySelectorAll("*")].filter((node) => {
    const style = getComputedStyle(node);
    return style.position === "fixed" && shown(node) && !node.closest("dialog");
  });
  for (const node of document.querySelectorAll(
    "button, a[href], input, select",
  )) {
    if (!shown(node) || node.closest("dialog")) continue;
    const box = node.getBoundingClientRect(),
      x = box.left + box.width / 2,
      y = box.top + box.height / 2;
    if (x < 0 || y < 0 || x > wide || y > high) continue;
    const top = document.elementFromPoint(x, y),
      over = pinned.find((p) => p.contains(top) && !p.contains(node));
    if (over) add("covered", node, "by " + name(over));
  }
  for (const image of document.images)
    if (shown(image) && image.complete && !image.naturalWidth)
      add("broken-image", image, image.src);
  return {
    faults,
    height: document.documentElement.scrollHeight,
    title: document.title,
  };
}

const session = async (context, who) => {
  if (!who) return;
  const response = await context.request.post(origin + "/api/login", {
    data: { username: "visitor", password: "loom-pass" },
  });
  if (!response.ok()) throw Error("The visitor could not sign in.");
  // The mark the sign-in form leaves, which spares a stranger a refused request.
  await context.addInitScript(() =>
    localStorage.setItem("tourfactory.signed-in", "1"),
  );
};

const browser = await openBrowser(),
  report = [];

async function look(context, size, { name, path }) {
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(origin + path, { waitUntil: "load", timeout: 60000 });
  // Status asks again every few seconds, so a silent network never comes: wait
  // until nothing says it is loading and the page has stopped growing instead.
  let loaded = true;
  await page
    .waitForFunction(
      () => {
        const waiting = [...document.querySelectorAll("p, div, span")].some(
          (node) =>
            !node.childElementCount &&
            /^(Loading|Waiting for|Opening) .*(\u2026|\.{3}|feed\.)$/.test(
              node.textContent.trim(),
            ) &&
            node.checkVisibility(),
        );
        if (waiting) return ((window.sweepSame = 0), false);
        const now = document.body.innerHTML.length,
          same = window.sweepSize === now;
        window.sweepSize = now;
        window.sweepSame = same ? (window.sweepSame ?? 0) + 1 : 0;
        return window.sweepSame >= 4;
      },
      null,
      { polling: 300, timeout: 30000 },
    )
    .catch(() => (loaded = false));
  const seen = await page.evaluate(inspect, { touch: size.touch });
  // A page judged before its content came would pass for nothing.
  if (!loaded)
    seen.faults.push({ kind: "never-loaded", what: path, detail: "30 s" });
  for (const error of errors)
    seen.faults.push({ kind: "page-error", what: path, detail: error });
  await page.screenshot({ path: resolve(out, `${name}-${size.name}.png`) });
  report.push({ name, path, size: size.name, ...seen });
  const counts = {};
  for (const { kind } of seen.faults) counts[kind] = (counts[kind] ?? 0) + 1;
  console.log(
    name.padEnd(24),
    size.name.padEnd(10),
    String(seen.height).padStart(6) + "px ",
    Object.entries(counts)
      .map(([kind, n]) => `${kind} ${n}`)
      .join(", ") || "clean",
  );
  await page.close();
}
try {
  // The administration page, when the server under test gave us its password.
  if (process.env.PARK_AUDIT_DESK)
    await parkDesk(origin, process.env.PARK_AUDIT_DESK).catch(() => {});
  // Every size and account has a context of its own, and each keeps a few
  // pages open at once: the sweep takes a minute and not ten.
  await Promise.all(
    SIZES.flatMap((size) =>
      [undefined, "visitor"].map(async (as) => {
        const pages = PAGES.filter((page) => page.as === as);
        if (!pages.length) return;
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          hasTouch: size.touch,
          isMobile: size.touch,
        });
        await session(context, as);
        const next = pages[Symbol.iterator]();
        await Promise.all(
          Array.from({ length: PAGES_AT_ONCE }, async () => {
            for (const page of next) await look(context, size, page);
          }),
        );
        await context.close();
      }),
    ),
  );
} finally {
  await browser.close();
  writeFileSync(resolve(out, "report.json"), JSON.stringify(report, null, 1));
}
const faults = report.reduce((sum, page) => sum + page.faults.length, 0);
console.log(`${report.length} views, ${faults} faults`);
if (strict && faults) process.exit(1);
