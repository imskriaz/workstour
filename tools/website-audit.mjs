// The website at its own address, in a real browser: the way into the park
// shows only while the park itself says it is open. The park's answers are
// played here, the website's files are the real ones. The page is also read as
// a visitor would: every section by one press or by the keyboard, every link
// large enough and in sight, every word readable. Add --finger for phones and
// a tablet.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, resolve } from "node:path";
import { offerOf } from "../server/park-routes.js";
import { loadConfig } from "../server/config.js";
import { buildWebsite } from "./build-website.mjs";
import { audit, checkReleaseFooter, results } from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "website-touch" : "website",
  site = "https://www.workstour.com",
  // As it goes online, with the files it shares with the park.
  root = await mkdtemp(resolve(tmpdir(), "website-audit-")),
  types = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".png": "image/png",
  };

await buildWebsite({
  env: { WEBSITE_URL: site, WEBSITE_EMAIL: "hello@example.com" },
  out: root,
});
const offer = offerOf(loadConfig({ PARK_BKASH: "01700000000" }).access, {
  features: { signup: true },
});

const // Every size the page is read at: upright and sideways phones and a tablet,
  // or a computer's window, down to one narrower than the line of sections.
  SIZES = touch
    ? [
        [320, 640],
        [360, 740],
        [390, 844],
        [667, 375],
        [844, 390],
        [768, 1024],
      ]
    : [
        [1440, 900],
        [1280, 800],
        [1024, 768],
        [800, 600],
      ],
  // Up to this width the sections have a line of their own under the name.
  NARROW = 820,
  // The least a finger needs, and what a reader's eye does (WCAG 2.2 AA).
  FINGER = 44,
  TEXT = 4.5,
  LARGE = 3;

// In the page: every word whose colour is too close to what is behind it.
// Pictures here carry no words, so a plain colour is always behind them.
function faintWords({ text, large }) {
  const numbers = (colour) => colour.match(/[\d.]+/g).map(Number),
    light = (rgb) =>
      rgb
        .slice(0, 3)
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0),
    behind = (node) => {
      for (let at = node; at; at = at.parentElement) {
        const colour = numbers(getComputedStyle(at).backgroundColor);
        if ((colour[3] ?? 1) === 1) return colour;
      }
      return [255, 255, 255];
    },
    faint = [];
  for (const node of document.querySelectorAll("body *")) {
    const own = [...node.childNodes].some(
      (part) => part.nodeType === 3 && part.data.trim(),
    );
    if (!own || !node.checkVisibility({ visibilityProperty: true })) continue;
    const style = getComputedStyle(node),
      size = parseFloat(style.fontSize),
      big = size >= 24 || (size >= 18.66 && style.fontWeight >= 700),
      [a, b] = [light(numbers(style.color)), light(behind(node))],
      ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < (big ? large : text))
      faint.push(
        `${node.textContent.trim().slice(0, 30)}: ${ratio.toFixed(2)}`,
      );
  }
  return faint;
}

// In the page: what the keyboard is on, whether all of it can be seen, and how
// far its ring stands out from what is behind it.
function keyboardOn() {
  const on = document.activeElement;
  if (!on || on === document.body) return null;
  const box = on.getBoundingClientRect(),
    // A press at its middle would land on it: nothing lies over it.
    top = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    ),
    style = getComputedStyle(on);
  return {
    name: on.textContent.replace(/\s+/g, " ").trim(),
    href: on.getAttribute("href"),
    seen:
      box.top >= 0 &&
      box.left >= 0 &&
      box.bottom <= innerHeight + 1 &&
      box.right <= innerWidth + 1 &&
      on.contains(top),
    box: {
      top: Math.round(box.top),
      left: Math.round(box.left),
      right: Math.round(box.right),
      bottom: Math.round(box.bottom),
      hit: top?.tagName,
    },
    ring: style.outlineStyle === "solid" && parseFloat(style.outlineWidth) >= 2,
    gold: style.outlineColor === "rgb(242, 180, 95)",
    onTeal: Boolean(on.closest("header, .hero, .reel, footer, .skip")),
  };
}

const NOWHERE = "/old/page";
await audit(
  name,
  async ({ page, mark }) => {
    const park = /name="park" content="([^"]+)"/.exec(
      await readFile(resolve(root, "index.html"), "utf8"),
    )[1];
    let answer = "open",
      // Whether the park reports making an account switched on.
      signup = true,
      // Set to hold the park's answer back.
      slow = null;
    const missing = [];
    const siteAnswers = async (route) => {
      const { pathname } = new URL(route.request().url()),
        file = pathname === "/" ? "/index.html" : pathname;
      try {
        await route.fulfill({
          contentType: types[extname(file)],
          body: await readFile(root + file),
        });
      } catch {
        // An address that never was gets the site's own page for it.
        if (pathname === NOWHERE)
          return route.fulfill({
            status: 404,
            contentType: types[".html"],
            body: await readFile(resolve(root, "404.html")),
          });
        missing.push(file);
        await route.fulfill({ status: 404, body: "" });
      }
    };
    await page.route(site + "/**", siteAnswers);
    await page.route(park + "/**", async (route) => {
      if (slow) await slow;
      const { pathname } = new URL(route.request().url()),
        headers =
          pathname === "/api/health"
            ? { "Access-Control-Allow-Origin": "*" }
            : {
                "Access-Control-Allow-Origin": site,
                "Access-Control-Allow-Credentials": "true",
              };
      if (answer === "off") return route.abort();
      // What Cloudflare itself answers while nothing is behind it.
      if (answer === "tunnel down")
        return route.fulfill({
          status: 530,
          headers,
          body: "error code: 1033",
        });
      if (answer === "some other page")
        return route.fulfill({ headers, body: "<h1>Hello</h1>" });
      if (pathname === "/api/config")
        return route.fulfill({
          headers,
          json: { access: offer, features: { signup: true, payments: true } },
        });
      if (pathname === "/api/session")
        return route.fulfill({
          status: 401,
          headers,
          json: { error: "Sign in first." },
        });
      return route.fulfill({
        headers,
        json: { ok: true, features: { signup } },
      });
    });
    const ways = page.locator("[data-way-in]"),
      state = (value) =>
        page.locator(`body[data-park="${value}"]`).waitFor({ timeout: 12000 }),
      seen = async () => {
        let count = 0;
        for (const way of await ways.all()) count += await way.isVisible();
        return count;
      },
      shot = (file, options) =>
        page.screenshot({
          path: resolve(results, `${name}-${file}.png`),
          ...options,
        }),
      fits = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      // A press away from the middle, as a hand's is.
      press = (link) =>
        touch
          ? link.tap({ position: { x: 9, y: 12 } })
          : link.click({ position: { x: 9, y: 12 } }),
      // The page has come to rest: the same place for some frames.
      rest = (on = page) =>
        on.evaluate(async () => {
          for (let last = NaN, same = 0; same < 8; ) {
            await new Promise((done) => requestAnimationFrame(done));
            same = scrollY === last ? same + 1 : 0;
            last = scrollY;
          }
        }),
      // The section's heading is in sight, under the line that stays.
      arrived = async (id, on = page) => {
        await rest(on);
        const heading = await on.locator(`#${id} h2`).boundingBox(),
          bar = await on.locator("header").boundingBox(),
          { height } = on.viewportSize(),
          under = heading.y - (bar.y + bar.height);
        assert.ok(under >= 8, `#${id}: the bar covers its heading`);
        assert.ok(
          heading.y + heading.height <= height,
          `#${id}: its heading is not on the screen`,
        );
      };

    for (answer of ["off", "tunnel down", "some other page"]) {
      await page.goto(site + "/");
      await state("closed");
      await checkReleaseFooter(page);
      assert.equal(await seen(), 0, answer);
      assert.match(
        await page.locator(".hero .state").first().innerText(),
        /The app is offline at the moment\. This page keeps checking/,
      );
      assert.equal(
        await page.locator('footer [data-state="short"]').innerText(),
        "App offline",
      );
    }
    await shot("closed");
    mark(
      "With the park off, its tunnel down, or another page at its address, no link into the park was shown.",
    );

    // The park opens while the page is being read.
    answer = "open";
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await state("open");
    assert.equal(await seen(), await ways.count());
    assert.deepEqual(
      await ways.evaluateAll((all) => [...new Set(all.map((a) => a.href))]),
      [park + "/", park + "/#signin", park + "/#join"],
    );
    // The company is reached only in the ways the site has been told.
    assert.equal(
      await page.locator("#contact-email").getAttribute("href"),
      "mailto:hello@example.com",
    );
    assert.equal(await page.locator("#contact-email").isVisible(), true);
    assert.equal(await page.locator("#contact-phone").isVisible(), false);
    for (const way of await ways.all()) {
      const { width, height } = await way.boundingBox();
      assert.ok(
        Math.min(width, height) >= FINGER,
        "a link is large enough for a finger",
      );
    }
    await shot("open");
    // Sign up goes while the park has making an account switched off, and
    // Log in stays.
    const join = page.locator(`footer a[href="${park}/#join"]`);
    signup = false;
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await join.waitFor({ state: "hidden" });
    assert.ok(
      await page.locator(`footer a[href="${park}/#signin"]`).isVisible(),
    );
    signup = true;
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await join.waitFor({ state: "visible" });
    mark(
      "Sign up showed only while the park had making an account switched on.",
    );
    answer = "off";
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await state("closed");
    assert.equal(await seen(), 0);
    mark(
      "The links to the app came when the park opened and went when it closed.",
    );

    // While the park has not answered the page says so, and the answer does
    // not move a button from under a finger.
    answer = "open";
    let reply;
    slow = new Promise((done) => (reply = done));
    await page.goto(site + "/");
    const more = page.locator('.hero a[href="#work"]');
    await page.getByText("Checking whether the app is online").waitFor();
    assert.equal(await seen(), 0, "no way in before the park answers");
    await page.evaluate(() => document.fonts.ready);
    const before = await more.boundingBox();
    reply();
    slow = null;
    await state("open");
    assert.deepEqual(await more.boundingBox(), before, "What we do moved");
    mark("The page said it was checking, and the answer moved no button.");

    for (const [width, height] of SIZES) {
      const at = `${width} × ${height}`,
        narrow = width <= NARROW;
      // The page glides to a section at the first size; the others go at once,
      // which reaches the same places sooner.
      await page.emulateMedia({
        reducedMotion: width === SIZES[0][0] ? "no-preference" : "reduce",
      });
      await page.setViewportSize({ width, height });
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await rest();
      await checkReleaseFooter(page);
      assert.ok(await fits(), `${at}: the page is wider than the screen`);
      const bar = await page.locator("header").boundingBox();
      assert.ok(
        bar.height <= (narrow ? 108 : 64),
        `${at}: the top bar is ${bar.height} px high`,
      );
      // The name, the way in and the sections stand clear of one another.
      const parts = [];
      for (const part of await page.locator("header a").all())
        if (await part.isVisible())
          parts.push([await part.innerText(), await part.boundingBox()]);
      assert.equal(parts.length, 6, `${at}: the name, 4 sections, the way in`);
      for (const [i, [one, a]] of parts.entries()) {
        assert.ok(a.x >= 0 && a.x + a.width <= width, `${at}: ${one} is cut`);
        for (const [other, b] of parts.slice(i + 1))
          assert.ok(
            a.x + a.width <= b.x + 0.5 ||
              b.x + b.width <= a.x + 0.5 ||
              a.y + a.height <= b.y + 0.5 ||
              b.y + b.height <= a.y + 0.5,
            `${at}: ${one} and ${other} overlap`,
          );
      }
      // The way in is on the first screen, whole.
      const way = await page.locator(".hero [data-way-in]").boundingBox();
      assert.ok(way.y + way.height <= height, `${at}: Open the app is below`);
      for (const link of await page.locator("a:visible:not(.skip)").all()) {
        const box = await link.boundingBox();
        assert.ok(
          Math.min(box.width, box.height) >= FINGER - 0.01,
          `${at}: ${await link.innerText()} is ${box.width} × ${box.height}`,
        );
      }
      assert.deepEqual(
        await page.evaluate(faintWords, { text: TEXT, large: LARGE }),
        [],
        `${at}: words too faint to read`,
      );
      // Every visible picture is loaded when it is reached.
      for (const picture of await page.locator("img:visible").all()) {
        await picture.scrollIntoViewIfNeeded();
        await picture.evaluate((img) => img.decode());
      }
      // From the foot of the page one press reaches any section.
      for (const id of ["work", "for", "how", "contact"]) {
        await page.evaluate(() =>
          scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
        );
        await rest();
        const stays = await page.locator("header").boundingBox();
        assert.ok(
          stays.y + stays.height <= (narrow ? 48 : 64),
          `${at}: the bar takes ${stays.y + stays.height} px while reading`,
        );
        await press(page.locator(`nav a[href="#${id}"]`));
        await arrived(id);
      }
      await page.evaluate(() => {
        scrollTo({ top: 0, behavior: "instant" });
        const scroller = document.getElementById("reel-scroller");
        if (scroller) scroller.scrollLeft = 0;
      });
      await rest();
      await shot(`page-${width}`, { fullPage: true });
    }
    mark(
      `At ${SIZES.map((size) => size.join(" × ")).join(", ")} nothing overlapped or was cut, every link was at least ${FINGER} px, every word was readable, and one press reached each section from the foot of the page.`,
    );

    await page.emulateMedia({ reducedMotion: "no-preference" });

    // The keyboard goes over every link in order, each in sight with a ring
    // that stands out from what is behind it: gold on teal, teal on paper.
    for (const [width, height] of [SIZES[0], SIZES.at(-1)]) {
      await page.setViewportSize({ width, height });
      await page.goto(site + "/");
      await state("open");
      const order = [];
      for (;;) {
        await page.keyboard.press("Tab");
        await rest();
        const on = await page.evaluate(keyboardOn);
        if (!on || order.length > 30 || (order.length && on.href === "#main"))
          break;
        assert.ok(
          on.seen,
          `${width} px: ${on.name} is not in sight (${JSON.stringify(on.box)})`,
        );
        assert.ok(on.ring, `${width} px: ${on.name} has no ring`);
        assert.equal(on.gold, on.onTeal, `${width} px: the ring of ${on.name}`);
        order.push(on.name);
      }
      const expectedOrder = [
        "Skip to the page",
        "Works Tour",
        "What we do",
        "Who it is for",
        "How we work",
        "Contact",
        "Open the app",
        "Open the app",
        "What we do",
        ...(width < 1200 ? ["›"] : []),
        "01 Gate & reception",
        "02 Campus shuttle",
        "03 Bale grading",
        "04 Ring spinning",
        "05 Circular knitting",
        "06 Wet dyeing",
        "07 Garment sewing",
        "hello@example.com",
        "Open the app",
        "Log in",
        "Sign up",
      ];
      assert.deepEqual(order, expectedOrder);
      // Compact floor-preview modal opens, cycles with Next/Prev and arrows,
      // and restores focus when dismissed with Escape.
      const firstReel = page.locator(".reel-open").first();
      await press(firstReel);
      const preview = page.locator("#preview-dialog[open]");
      await preview.waitFor({ state: "visible" });
      assert.equal(
        await preview.locator("#preview-count").innerText(),
        "1 / 7",
      );
      await press(preview.locator("#preview-next"));
      assert.equal(
        await preview.locator("#preview-count").innerText(),
        "2 / 7",
      );
      await page.keyboard.press("ArrowRight");
      assert.equal(
        await preview.locator("#preview-count").innerText(),
        "3 / 7",
      );
      const pbox = await preview.boundingBox();
      assert.ok(
        pbox.x >= 0 &&
          pbox.y >= 0 &&
          pbox.x + pbox.width <= width &&
          pbox.y + pbox.height <= height,
        `${width} px: preview modal fits viewport`,
      );
      await shot(`preview-${width}`);
      await page.keyboard.press("Escape");
      await preview.waitFor({ state: "hidden" });
      assert.ok(
        await firstReel.evaluate((n) => n === document.activeElement),
        `${width} px: preview restores focus`,
      );
      // Reached from further down, the name comes back with its line.
      await page.locator("#contact-email").focus();
      await page.locator("nav a").first().focus();
      await page.keyboard.press("Shift+Tab");
      await rest();
      const name = await page.evaluate(keyboardOn);
      assert.equal(name.name, "Works Tour");
      assert.ok(name.seen, `${width} px: the name is not in sight`);
      await page.locator('nav a[href="#how"]').focus();
      await page.keyboard.press("Enter");
      await arrived("how");
    }
    mark("The keyboard reached every link in order, each in sight and ringed.");

    // A press shows on the button, and with a mouse so does pointing at it.
    if (!touch) {
      const button = page.locator(".hero [data-way-in]"),
        colour = () =>
          button.evaluate(async (node) => {
            await Promise.all(node.getAnimations().map((one) => one.finished));
            return getComputedStyle(node).backgroundColor;
          });
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await rest();
      await page.mouse.move(2, 400);
      const plain = await colour();
      await button.hover();
      const pointed = await colour();
      await page.mouse.down();
      const pressed = await colour();
      // Let go elsewhere: the press itself is not wanted.
      await page.mouse.move(2, 400);
      await page.mouse.up();
      assert.equal(new Set([plain, pointed, pressed]).size, 3);
      mark("A button showed being pointed at and being pressed.");
    }

    // A visitor who asks for less movement gets none.
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.deepEqual(
      await page.evaluate(() => [
        getComputedStyle(document.documentElement).scrollBehavior,
        getComputedStyle(document.querySelector(".button")).transitionDuration,
      ]),
      ["auto", "0s"],
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // The pictures are the app's own and say so; the one a shared link shows
    // is there, at the size the page states.
    assert.match(
      await page.locator("figcaption").innerText(),
      /Every picture on this page was taken inside it/,
    );
    const tag = (property) =>
        page.locator(`meta[property="og:${property}"]`).getAttribute("content"),
      picture = await tag("image");
    assert.ok(picture.startsWith(site + "/"), picture);
    const png = await readFile(root + new URL(picture).pathname);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)].map(String), [
      await tag("image:width"),
      await tag("image:height"),
    ]);
    assert.ok(await tag("image:alt"));
    mark(
      "Less movement was respected, the pictures were said to be from the app, and the link picture was there at its stated size.",
    );

    // With no script the sections are still one press away, and the page says
    // where the app is.
    const [width, height] = SIZES[0],
      plain = await page.context().browser().newContext({
        javaScriptEnabled: false,
        viewport: { width, height },
        hasTouch: touch,
        isMobile: touch,
      }),
      bare = await plain.newPage();
    await bare.route(site + "/**", siteAnswers);
    await bare.goto(site + "/");
    // A search by words passes over noscript, so it is found by its place.
    const told = bare.locator("noscript .state");
    assert.ok(await told.isVisible());
    assert.match(await told.innerText(), /The app is at.*It needs JavaScript/s);
    await bare.screenshot({ path: resolve(results, `${name}-no-script.png`) });
    const link = bare.locator('nav a[href="#how"]');
    await (touch ? link.tap() : link.click());
    // Its script is off, so the page is only looked at from outside.
    await bare.waitForTimeout(1200);
    const landed = await bare.locator("#how h2").boundingBox();
    assert.ok(landed.y > 44 && landed.y < height, "no script: How we work");
    await plain.close();
    mark("With no script the sections still opened with one press.");

    await page.goto(site + NOWHERE);
    assert.equal(await page.locator("h1").innerText(), "This page is not here");
    const home = page.locator("main a.button"),
      box = await home.boundingBox();
    assert.ok(box.height >= 44 && box.y + box.height <= height);
    await page.screenshot({ path: resolve(results, `${name}-nowhere.png`) });
    await (touch ? home.tap() : home.click());
    await page.waitForURL(site + "/");
    mark("An address that is not there said so and led to the front page.");

    await state("open");
    assert.deepEqual(missing, []);
    // Logging in, making an account and the visitor's own page are in the
    // app (request 220): the footer leads to the app's log-in.
    const login = page.locator(`footer a[href="${park}/#signin"]`),
      signupLink = page.locator(`footer a[href="${park}/#join"]`);
    assert.equal(await login.innerText(), "Log in");
    // Sign up follows it and opens the app's Create account form (request
    // 223); the park this audit runs has sign-up switched on.
    assert.equal(await signupLink.innerText(), "Sign up");
    assert.ok(
      await signupLink.isVisible(),
      "Sign up shows while sign-up is on",
    );
    assert.equal(await page.locator('a[href$="account.html"]').count(), 0);
    mark(
      "Every file the page asked for was there; its only way to log in is the link into the app.",
    );
  },
  { touch },
);
await rm(root, { recursive: true, force: true });
