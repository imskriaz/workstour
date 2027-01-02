// Lists the empty strips of every page, so that "make it tighter" becomes a
// list of places with their sizes:
//
//   node tools/gap-meter.mjs                    phone, every page
//   node tools/gap-meter.mjs wide /library      one size, one page
//
// A strip is a run of rows in which nothing is drawn inside a block: no text,
// control, picture or frame. Strips over LOOSE pixels are named with what
// stands above and below. It needs a server at PARK_URL.
import { openBrowser } from "./kit.mjs";

const LOOSE = 12,
  origin = process.env.PARK_URL ?? "http://127.0.0.1:4193",
  SIZES = {
    phone: [390, 844, true],
    low: [844, 390, true],
    wide: [1152, 720, false],
  },
  PAGES = [
    "/",
    "/library",
    "/library/campus/knit-composite",
    "/library/floor/C8F31",
    "/library/object/commons-grounds-pump",
    "/library/object/C8F31-sewing-lines-machine-overlock-3-thread",
    "/library/process/P0958",
    "/library/lesson/pattern-cad-marker",
    "/library/modules",
    "/library/tools",
    "/library/formulas",
    "/docs",
    "/products",
    "/status",
    "/people",
    "/feed",
    "/articles",
    "/groups",
  ];

// Runs in the page.
function measure(LOOSE) {
  const seen = (element) => {
      const style = getComputedStyle(element);
      return (
        style.visibility !== "hidden" &&
        Number(style.opacity) > 0.05 &&
        element.getClientRects().length
      );
    },
    name = (element) =>
      (element.id ? "#" + element.id : element.localName) +
      [...element.classList]
        .slice(0, 2)
        .map((c) => "." + c)
        .join(""),
    // The lines of text and the solid things, each with its own box.
    marks = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ALL);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const owner = node.nodeType === 3 ? node.parentElement : node;
    if (
      !owner?.closest ||
      owner.closest("script, style, #opening, dialog:not([open])")
    )
      continue;
    if (node.nodeType === 3) {
      if (!node.data.trim() || !seen(owner)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects())
        if (box.width > 1 && box.height > 1) marks.push({ box, owner });
    } else if (
      /^(img|svg|canvas|input|select|textarea|button|video|progress)$/.test(
        node.localName,
      ) &&
      seen(node)
    )
      marks.push({ box: node.getBoundingClientRect(), owner: node });
  }
  const main =
      document.querySelector("main:not(#desk), #lib-main, #desk") ??
      document.body,
    area = main.getBoundingClientRect(),
    // Only the main column: a side tree has rows of its own.
    column = marks
      .filter(
        ({ box, owner }) =>
          main.contains(owner) &&
          box.width &&
          box.right > area.left &&
          box.left < area.right &&
          getComputedStyle(owner).position !== "fixed",
      )
      .sort((a, b) => a.box.top - b.box.top);
  const gaps = [];
  let end = column[0]?.box.bottom ?? 0,
    last = column[0];
  for (const mark of column.slice(1)) {
    const empty = mark.box.top - end;
    if (empty > LOOSE)
      gaps.push({
        empty: Math.round(empty),
        at: Math.round(end + scrollY),
        above: name(last.owner),
        below: name(mark.owner),
        words: (mark.owner.textContent ?? "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 28),
      });
    if (mark.box.bottom > end) {
      end = mark.box.bottom;
      last = mark;
    }
  }
  return {
    gaps,
    height: Math.round(end - (column[0]?.box.top ?? 0)),
    small: column.filter(
      ({ owner }) => parseFloat(getComputedStyle(owner).fontSize) < 12,
    ).length,
    wider: document.documentElement.scrollWidth - innerWidth,
  };
}

const args = process.argv.slice(2),
  size = args.find((arg) => SIZES[arg]) ?? "phone",
  paths = args.filter((arg) => arg.startsWith("/")),
  [width, height, touch] = SIZES[size],
  browser = await openBrowser();
try {
  const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      serviceWorkers: "block",
      reducedMotion: "reduce",
    }),
    look = async (path) => {
      const page = await context.newPage();
      await page.goto(origin + path, { waitUntil: "load" });
      await page.waitForFunction(() => !document.querySelector("#opening"));
      await page.waitForTimeout(900);
      const found = await page.evaluate(measure, LOOSE);
      await page.close();
      return found;
    };
  for (const path of paths.length ? paths : PAGES) {
    const { gaps, height: tall, small, wider } = await look(path),
      empty = gaps.reduce((sum, gap) => sum + gap.empty, 0);
    console.log(
      `\n${size} ${path}  ${tall} px, ${empty} px empty in ${gaps.length} strips` +
        (small ? `, ${small} texts under 12 px` : "") +
        (wider > 0 ? `, ${wider} px too wide` : ""),
    );
    // The same strip between the same two things is one fault.
    const kinds = Map.groupBy(gaps, (gap) => `${gap.above} > ${gap.below}`);
    for (const [where, all] of [...kinds]
      .sort(([, a], [, b]) => b.length * b[0].empty - a.length * a[0].empty)
      .slice(0, 9))
      console.log(
        `  ${all[0].empty} px${all.length > 1 ? ` x${all.length}` : ""}  ${where}  "${all[0].words}"`,
      );
  }
} finally {
  await browser.close();
}
