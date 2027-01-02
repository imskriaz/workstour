// The first page, in a real browser: it explains the park and shows the
// passes with the server's prices before asking for anything; the sign-in
// form is out of sight until a Sign in button is used; and signing in from it
// enters the park. Add --finger to do it by touch. Needs the app served, or
// run it through `npm run audits landing landing-touch`.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { SECTORS } from "../core/visit-clusters.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import {
  audit,
  backToCampus,
  checkReleaseFooter,
  origin,
  results,
  waitFor,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  offerOnly = process.argv.includes("--offer-only"),
  name = offerOnly ? "landing-offer" : touch ? "landing-touch" : "landing";

const sizes = touch
  ? [
      [320, 740],
      [360, 800],
      [390, 844],
      [844, 390],
      [390, 844],
    ]
  : [
      [1897, 962],
      [1280, 800],
      [768, 900],
      [1920, 960],
    ];

async function measureLanding(page) {
  return page.evaluate(() => {
    const rails = [...document.querySelectorAll(".landing-rail")],
      selector =
        ".hero-text, .cap-head, #landing-sectors, #how, #landing-free, #landing-terms, #landing-passes, .faq, .closing h2, .foot-inner > :first-child",
      edges = (node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect();
        return { left, right, top, bottom };
      };
    return {
      viewport: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hero: edges(document.querySelector(".hero-text")),
      map: edges(document.querySelector(".hero-map-frame")),
      rails: Object.fromEntries(
        rails.map((rail) => {
          const section = rail.closest("section");
          return [
            section?.id ||
              section?.classList.value ||
              rail.parentElement.tagName,
            edges(rail),
          ];
        }),
      ),
      content: Object.fromEntries(
        [...document.querySelectorAll(selector)].map((node) => [
          node.id ||
            node.className ||
            node.parentElement.className ||
            node.tagName,
          edges(node),
        ]),
      ),
    };
  });
}

const liveMap = (map) => map.locator("canvas[data-map-aerial]");
const mapReady = (page, renderer) =>
  page
    .locator(`#home-map .campus-explorer[data-renderer="${renderer}"]`)
    .waitFor();
const settled = (map) =>
  map.locator('[data-map-drawing]:not([data-moving="true"])').waitFor();

async function expectAnotherFrame(page, map) {
  // A map whose canvas was just made again has drawn nothing yet.
  await liveMap(map).and(page.locator("[data-frame]")).waitFor();
  const frame = Number(await liveMap(map).getAttribute("data-frame"));
  assert.ok(Number.isInteger(frame) && frame > 0);
  await page.waitForFunction(
    (previous) =>
      Number(
        document.querySelector("#home-map canvas[data-map-aerial]")?.dataset
          .frame,
      ) > previous,
    frame,
  );
}

async function aerialEvidence(page, map, report, prefix) {
  const drawing = map.locator("[data-map-drawing]"),
    canvas = liveMap(map),
    view = () =>
      drawing.evaluate((svg) => {
        const { x, y, width, height } = svg.viewBox.baseVal;
        return [x, y, width, height];
      }),
    capture = async (stage) => {
      const image = `${prefix}-${stage}.png`;
      await map.screenshot({ path: resolve(results, image) });
      report.aerial.frames.push(image);
    };
  // The map opens in live 3D.
  await mapReady(page, "webgl");
  await canvas.waitFor();
  assert.equal(
    await map.locator("[data-map-mode]").getAttribute("aria-pressed"),
    "true",
  );
  // It tours the campuses by itself; asking for the whole park stops it there.
  const whole = map.locator("[data-map-overview]");
  if (touch) await whole.tap();
  else await whole.click();
  await settled(map);
  const overviewWidth = (await view())[2];
  const startingCampus = map.locator(
    '[data-campus="spinning"] .map-campus-hit',
  );
  if (touch) await startingCampus.tap();
  else await startingCampus.click();
  await settled(map);
  const viewport = page.viewportSize(),
    quality = await canvas.getAttribute("data-quality"),
    initial = await view(),
    // The campus pressed above is the one the map must frame.
    { origin, bounds } = PUBLIC_CAMPUSES.find((c) => c.slug === "spinning");
  assert.ok(["low", "medium", "high"].includes(quality));
  // The place panel can cover part of the map, so the campus is framed in
  // the uncovered part: its centre must be in view, not at the view's centre.
  const [x, z, width, height] = initial,
    cx = origin.x + (bounds.x0 + bounds.x1) / 2,
    cz = origin.z + (bounds.z0 + bounds.z1) / 2;
  assert.ok(cx >= x && cx <= x + width);
  assert.ok(cz >= z && cz <= z + height);
  assert.ok(initial[2] < overviewWidth / 3);
  report.aerial ??= { runs: [], frames: [] };
  report.aerial.runs.push({ quality, viewport });
  await capture("default-campus");
  await expectAnotherFrame(page, map);
  assert.deepEqual(await view(), initial, "an idle scene keeps its camera");
  await capture("default-campus-steady");
  // The map leaves view and comes back within one frame, as when a phone is
  // turned: it goes on drawing, at the size of its frame.
  await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done)),
      part = document.querySelector("[data-map-drawing]").parentElement;
    for (let i = 0; i < 6; i++) {
      part.style.display = "none";
      await frame();
      part.style.display = "";
      await frame();
    }
  });
  await page.screenshot({ fullPage: true });
  await expectAnotherFrame(page, map);
  await page.waitForFunction(() => {
    const drawn = document.querySelector("canvas[data-map-aerial]"),
      ratio = drawn.width / drawn.height;
    return Math.abs(ratio - drawn.clientWidth / drawn.clientHeight) < 0.02;
  });
  const overview = map.locator("[data-map-overview]");
  if (touch) await overview.tap();
  else await overview.click();
  await settled(map);
  assert.ok((await view())[2] > initial[2] * 3);
  return { capture, quality };
}

async function checkAerialFallback(page, mark) {
  const fallback = await page.context().browser().newPage();
  try {
    const errors = [];
    fallback.on("pageerror", (error) => errors.push(String(error)));
    await fallback.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        if (["webgl2", "webgl", "experimental-webgl"].includes(type)) {
          window.testWebglUnavailable = true;
          return null;
        }
        return get.call(this, type, ...options);
      };
    });
    await fallback.goto(origin);
    const map = fallback.locator("#home-map .campus-explorer");
    // It tries 3D first and falls back to Layout, with 3D switched off.
    await fallback.waitForFunction(() => window.testWebglUnavailable === true);
    await mapReady(fallback, "layout");
    assert.equal(await map.locator("[data-map-mode]").isDisabled(), true);
    assert.equal(await liveMap(map).isVisible(), false);
    await map.locator("[data-map-overview]").click();
    await settled(map);
    await map.locator('[data-campus="jute-mill"] .map-campus-hit').click();
    await map.getByRole("heading", { name: /jute mill/i }).waitFor();
    await map.locator("[data-pick-building]").first().click();
    const listed = map.locator("[data-floor-id]").first();
    if (await listed.count()) await listed.click();
    assert.equal(
      await map.locator("[data-map-visit]:visible").count(),
      0,
      "The public home map has no direct campus or floor link",
    );
    assert.equal(
      await map.locator("[data-floor-cutaway], [data-section]").count(),
      0,
    );
    assert.equal(await fallback.locator(".campus-explorer").count(), 1);
    assert.deepEqual(errors, []);
    mark(
      "When WebGL was unavailable, the same map still selected a campus, building and public floor reference.",
    );
  } finally {
    await fallback.close();
  }
}

await audit(
  name,
  async ({ page, mark, report }) => {
    const press = (selector, position) =>
        touch
          ? page.locator(selector).tap({ position })
          : page.locator(selector).click({ position }),
      dialog = page.locator("#signin-dialog"),
      config = await (await fetch(origin + "/api/config")).json(),
      { access, features, render } = config;
    report.quality = render.quality;

    if (touch && render.quality === "auto")
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "deviceMemory", { value: 2 });
      });
    await page.goto(offerOnly ? origin + "/?campus=park" : origin);
    await page.waitForFunction(() =>
      Boolean(document.querySelector("#landing-terms")?.textContent),
    );
    const homeMap = page.locator("#home-map .campus-explorer");
    assert.equal(
      await homeMap.isVisible(),
      features["campus-map"],
      "the public map follows its feature switch",
    );
    assert.equal(
      await page.locator("#public-campus-count").textContent(),
      String(PUBLIC_CAMPUSES.length),
    );
    assert.equal(
      await page.locator('[data-fact="campuses"]').textContent(),
      String(PUBLIC_CAMPUSES.length),
    );
    assert.match(
      await page.locator('[data-fact="floors"]').textContent(),
      /^\d[\d,]*$/,
    );
    // No stage categories on the opening or the map (owner, 9 December).
    assert.equal(await page.locator(".flow, .map-legend").count(), 0);
    if (features["campus-map"]) {
      // Every campus keeps a visible coded pin at the overview, even where
      // its name gives way to a neighbour's.
      const pins = page.locator("#home-map .map-place-pin");
      await pins.first().waitFor();
      assert.equal(await pins.count(), PUBLIC_CAMPUSES.length);
      assert.equal(
        await pins.evaluateAll(
          (all) =>
            all.filter((pin) => pin.getBoundingClientRect().width > 0).length,
        ),
        PUBLIC_CAMPUSES.length,
      );
      // No campus name is cut off by the side of the map (request 157).
      const cut = await page
        .locator("#home-map [data-map-drawing]")
        .evaluate((svg) => {
          const frame = svg.getBoundingClientRect();
          return [...svg.querySelectorAll(".map-place-name")]
            .filter((name) => name.getBoundingClientRect().width > 0)
            .filter((name) => {
              const box = name.getBoundingClientRect();
              return box.left < frame.left || box.right > frame.right;
            })
            .map((name) => name.textContent);
        });
      assert.deepEqual(cut, [], "every campus name stays inside the map");
    }
    assert.equal(await dialog.isVisible(), false, "no form until asked");
    assert.equal(await page.locator("#username").isVisible(), false);
    assert.match(
      await page.locator(".hero h1").innerText(),
      /Walk a working factory/,
    );
    // The passes on the page are the ones the server sells, at its prices.
    const cards = await page.locator("#landing-passes li").allInnerTexts();
    assert.equal(cards.length, access.plans.length);
    const canBuy =
      features.payments && access.plans.length > 0 && access.wallets.length > 0;
    assert.equal(
      await page
        .locator(".closing .hero-actions a[href='#passes']")
        .textContent(),
      canBuy ? "See passes and buy" : "See passes",
    );
    assert.equal(await page.locator("[data-fact-price]").isVisible(), false);
    assert.equal(
      await page.locator("#landing-passes button").count(),
      canBuy ? cards.length : 0,
    );
    for (const plan of access.plans)
      assert.ok(
        cards.some((text) =>
          text.includes(
            `${access.currency} ${plan.price.toLocaleString("en")}`,
          ),
        ),
        `the ${plan.id} pass shows its price`,
      );
    const duration =
        access.months === 1 ? "one month" : `${access.months} months`,
      atlasFree =
        features.atlas && !access.addons.some((addon) => addon.id === "atlas");
    for (const note of await page
      .locator("#landing-free, [data-free-visit]")
      .allTextContents()) {
      assert.match(note, /grounds/i);
      assert.equal(note.includes("the atlas"), atlasFree);
      assert.equal(note.includes("sample floor"), access.freeFloors.length > 0);
    }
    for (const note of await page
      .locator("[data-pass-duration], .pass-span")
      .allTextContents())
      assert.ok(
        note.toLowerCase().includes(duration),
        `configured duration is shown: ${note}`,
      );
    report.offer = {
      months: access.months,
      atlasFree,
      sampleFloors: access.freeFloors,
    };
    if (offerOnly) {
      assert.ok(access.months > 1, "exercise a different pass duration");
      assert.ok(features.atlas && !atlasFree, "exercise an Atlas on sale");
      assert.ok(
        await page.locator('#landing-passes li[data-plan="atlas"]').isVisible(),
      );
      await page.locator("#landing-passes").scrollIntoViewIfNeeded();
      await page.screenshot({ path: resolve(results, name + ".png") });
      mark(
        "Configured pass duration, a priced Atlas and free sample floor copy agree with the server.",
      );
      return;
    }
    report.layout = [];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const metrics = await measureLanding(page);
      if (features["campus-map"])
        assert.ok(
          await homeMap.locator("[data-map-search]").evaluate((input) => {
            const style = getComputedStyle(input);
            const context = document.createElement("canvas").getContext("2d");
            context.font = style.font;
            return (
              input.placeholder.length > 0 &&
              context.measureText(input.placeholder).width <=
                input.clientWidth -
                  parseFloat(style.paddingLeft) -
                  parseFloat(style.paddingRight)
            );
          }),
          `Map search hint fits at ${width}x${height}`,
        );
      await checkReleaseFooter(page);
      const { left, right } = metrics.rails.HEADER;
      assert.equal(
        Object.keys(metrics.rails).length,
        9,
        "every public section uses the same rail",
      );
      assert.ok(
        Math.abs(left - (metrics.viewport - right)) <= 1,
        `${width}: centered rail`,
      );
      assert.ok(
        metrics.scrollWidth <= metrics.viewport + 1,
        `${width}: no page overflow`,
      );
      for (const [section, edges] of Object.entries(metrics.rails)) {
        if (edges.right - edges.left < 1) continue;
        assert.ok(
          Math.abs(edges.left - left) <= 1 &&
            Math.abs(edges.right - right) <= 1,
          `${width}: ${section} matches header edges`,
        );
      }
      for (const [section, edges] of Object.entries(metrics.content)) {
        if (edges.right - edges.left < 1) continue;
        if (section.startsWith("faq")) {
          assert.ok(
            edges.right <= right + 1,
            `${width}: ${section} stays within the rail`,
          );
          continue;
        }
        assert.ok(
          Math.abs(edges.left - left) <= 1 && edges.right <= right + 1,
          `${width}: ${section} starts at the rail and stays within it`,
        );
      }
      if (features["campus-map"]) {
        assert.ok(
          Math.abs(metrics.map.right - right) <= 1,
          `${width}: map uses the content rail`,
        );
        // Side by side on a wide screen, the map under the title below
        // 1000 px: either way they never overlap.
        assert.ok(
          metrics.hero.right <= metrics.map.left ||
            metrics.hero.bottom <= metrics.map.top,
          `${width}: the title and map do not overlap`,
        );
      }
      report.layout.push({ width, height, left, right });
      await page.screenshot({ path: resolve(results, `${name}-${width}.png`) });
    }
    mark(
      "The masthead, hero, all sections and footer aligned within one CSS pixel at each viewport without overflow.",
    );

    const nav = page.locator("#landing-nav"),
      menu = page.locator("#landing-menu");
    assert.equal(
      await menu.isVisible(),
      touch,
      "phone navigation is a disclosure",
    );
    assert.equal(await nav.isVisible(), !touch);
    const links = await nav
      .locator("a")
      .evaluateAll((links) => links.map((link) => link.hash).filter(Boolean));
    assert.deepEqual(links, [
      "#visit",
      "#clusters",
      "#passes",
      "#contact",
      "#questions",
    ]);
    for (const hash of links) {
      if (!(await page.locator(`#landing-nav a[href="${hash}"]`).isVisible()))
        continue;
      if (touch) await press("#landing-menu", { x: 9, y: 9 });
      await press(`#landing-nav a[href="${hash}"]`, { x: 9, y: 9 });
      await page.waitForURL((url) => url.hash === hash);
      const clearance = await page
        .locator(hash)
        .evaluate(
          (section) =>
            section.getBoundingClientRect().top -
            document.querySelector("#desk .mast").getBoundingClientRect()
              .bottom,
        );
      assert.ok(
        clearance >= -1,
        `${hash}: heading is clear of sticky mast (${clearance}px)`,
      );
      if (touch)
        assert.equal(await menu.getAttribute("aria-expanded"), "false");
    }
    await page.keyboard.press("Home");
    if (touch) {
      await menu.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.activeElement.hash),
        "#visit",
      );
      await page.keyboard.press("Escape");
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "landing-menu",
      );
    }
    const question = page.locator(".faq summary").first();
    if (touch) await question.tap();
    else {
      await question.focus();
      await page.keyboard.press("Enter");
    }
    assert.ok(await question.evaluate((summary) => summary.parentElement.open));
    if (touch) await question.tap();
    else await question.click();
    await press("#desk .brand", { x: 8, y: 8 });
    const clusterPicker = page.locator("#cluster-picker-dialog");
    if (await clusterPicker.isVisible())
      await clusterPicker.locator(".wt-cp-close").click();
    mark(
      "Every navigation link cleared the sticky masthead, and the FAQ and phone menu responded to direct input and keyboard.",
    );
    mark(
      "The first page explained the park and showed the passes at the server's prices, with no form in sight.",
    );

    if (features["campus-map"]) {
      const campus = '#home-map [data-campus="jute-mill"] .map-campus-hit',
        title = homeMap.locator("[data-map-title]"),
        overview = await title.innerText(),
        url = page.url();
      const { capture, quality } = await aerialEvidence(
        page,
        homeMap,
        report,
        name + "-map",
      );
      if (touch && render.quality === "auto") assert.equal(quality, "low");
      assert.equal(
        await homeMap.locator("[data-campus]").count(),
        PUBLIC_CAMPUSES.length,
      );
      assert.equal(
        await homeMap.locator("[data-map-visit]:visible").count(),
        0,
      );
      await capture("overview");
      const hit = await page.locator(campus).boundingBox();
      await press(campus, { x: hit.width * 0.38, y: hit.height * 0.55 });
      assert.match(await title.innerText(), /jute mill/i);
      assert.equal(page.url(), url, "map selection stays on the landing page");
      await settled(homeMap);
      await mapReady(page, "webgl");
      await capture("campus");
      await page.emulateMedia({ reducedMotion: "reduce" });
      const building = homeMap.locator("[data-pick-building]").first();
      await building.focus();
      await page.keyboard.press("Enter");
      await capture("close-building");
      const floor = homeMap.locator("[data-floor-id]").first();
      if (await floor.count()) {
        await floor.focus();
        await page.keyboard.press("Enter");
      }
      const privateFloor = homeMap.locator(
        "[data-floor-cutaway], [data-map-station], .section-register, canvas[data-cutaway]:not([data-cutaway=''])",
      );
      assert.equal(
        await homeMap.locator("[data-map-visit]:visible").count(),
        0,
        "The public home map has no direct campus or floor link",
      );
      await mapReady(page, "webgl");
      await liveMap(homeMap).waitFor();
      assert.equal(await privateFloor.count(), 0);
      await capture("floor-reference-3d");
      await press("#home-map [data-map-mode]");
      await mapReady(page, "layout");
      assert.equal(await privateFloor.count(), 0);
      await capture("floor-reference-layout");
      await press("#home-map [data-map-mode]");
      await mapReady(page, "webgl");
      assert.equal(await privateFloor.count(), 0);
      await backToCampus(homeMap, async (button) => {
        await button.focus();
        await page.keyboard.press("Enter");
      });
      assert.match(await title.innerText(), /jute mill/i);
      const drawing = homeMap.locator("[data-map-drawing]"),
        view = async () =>
          (await drawing.getAttribute("viewBox")).split(" ").map(Number),
        wider = await view();
      await press("#home-map [data-map-in]");
      assert.ok((await view())[2] < wider[2]);
      await press("#home-map [data-map-out]");
      assert.ok(
        (await view()).every((value, i) => Math.abs(value - wider[i]) < 0.01),
      );
      await homeMap.locator("[data-map-overview]").focus();
      await page.keyboard.press("Enter");
      assert.equal(await title.innerText(), overview);
      assert.equal(page.url(), url);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      mark(
        `The ${quality} live map opened over the default campus, showed ${PUBLIC_CAMPUSES.length} campuses, approached Jute mill by ${touch ? "direct touch" : "an off-centre click"} and selected a public floor reference by keyboard.`,
      );
      if (!touch) {
        const high = await page.context().browser().newPage();
        try {
          await high.setViewportSize({ width: 1440, height: 900 });
          await high.route("**/api/config", (route) =>
            route.fulfill({
              json: { ...config, render: { ...render, quality: "high" } },
            }),
          );
          await high.goto(origin);
          const map = high.locator("#home-map .campus-explorer"),
            run = await aerialEvidence(high, map, report, name + "-high-map");
          assert.equal(run.quality, "high");
          await map
            .locator('[data-campus="jute-mill"] .map-campus-hit')
            .click();
          await settled(map);
          await run.capture("campus");
          const frame = await map.locator("[data-map-drawing]").boundingBox(),
            x = frame.x + frame.width * 0.34,
            y = frame.y + frame.height * 0.47;
          await high.mouse.move(x, y);
          await high.mouse.down();
          await high.mouse.move(x + 18, y - 9, { steps: 6 });
          await run.capture("pan-first");
          await high.mouse.move(x + 36, y - 18, { steps: 6 });
          await high.mouse.up();
          await run.capture("pan-second");
          const canLose = await liveMap(map).evaluate((canvas) => {
            const extension = canvas
              .getContext("webgl2")
              ?.getExtension("WEBGL_lose_context");
            extension?.loseContext();
            return Boolean(extension);
          });
          if (canLose) {
            await mapReady(high, "layout");
            await settled(map);
            await map.locator("[data-map-overview]").click();
            assert.equal(
              await map.locator("[data-map-visit]:visible").count(),
              0,
            );
          }
          report.aerial.contextLoss = canLose
            ? "fell back to layout"
            : "extension unavailable";
          mark(
            "Captured the high-quality aerial map before and after approaching Jute mill.",
          );
        } finally {
          await high.close();
        }
        await checkAerialFallback(page, mark);
      }
    }
    // Every industry comes from the shared list, with its own way in or a way
    // to ask for it.
    const sectors = page.locator("#landing-sectors .sector");
    assert.deepEqual(
      await sectors.locator("h3").allTextContents(),
      SECTORS.map(({ title }) => title),
    );
    assert.equal(
      await sectors.locator('a[href^="/visit/"]').count(),
      SECTORS.filter(({ planned }) => !planned).length,
    );
    // A presentation whose feature is switched off has no tab, and the arrow
    // keys pass over it.
    const tabs = page.locator('#capabilities .cap-tabs [role="tab"]:visible'),
      shown = ["watch", "operate", "trace", "crew", "park"].filter(
        (id) =>
          (id !== "crew" || features["crew-talk"]) &&
          (id !== "park" || features["campus-map"]),
      );
    assert.deepEqual(
      await tabs.evaluateAll((all) => all.map(({ id }) => id.slice(8))),
      shown,
    );
    await page.locator("#visit").scrollIntoViewIfNeeded();
    for (const id of shown) {
      await press("#cap-tab-" + id, { x: 9, y: 9 });
      assert.equal(await page.locator("#cap-panel-" + id).isVisible(), true);
      assert.equal(await page.locator(".cap-panel:visible").count(), 1);
    }
    await page.keyboard.press("Home");
    await page.keyboard.press("End");
    assert.equal(
      await tabs.last().getAttribute("aria-selected"),
      "true",
      "the End key reaches the last tab",
    );
    await page.screenshot({ path: resolve(results, name + "-inside.png") });
    await page.locator("#top").scrollIntoViewIfNeeded();
    mark(
      "Every industry came from the shared list, and each presentation opened by its tab and by keyboard.",
    );

    // The button in the masthead shows the form; closing hides it again.
    await press("#open-signin");
    await dialog.waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "username",
      "the form is ready to type in",
    );
    await page.screenshot({ path: resolve(results, name + "-signin.png") });
    await press("#signin-close");
    await dialog.waitFor({ state: "hidden" });
    if (!touch) {
      // By keyboard: Enter on the button opens it, Escape closes it.
      await page.locator("#open-signin").focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor({ state: "visible" });
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
    }
    mark("A Sign in button showed the form and it could be closed again.");

    // A wrong password is answered in the form; the right one enters.
    await press("#open-signin");
    await dialog.waitFor({ state: "visible" });
    await page.locator("#username").fill("visitor");
    await page.locator("#password").fill("not-the-pass");
    await press("#enter");
    await page.locator("#error").waitFor({ state: "visible" });
    assert.equal(await dialog.isVisible(), true);
    await page.locator("#password").fill("loom-pass");
    await press("#enter");
    // Signed in, the same page shows who they are, the passes and the steps.
    await dialog.waitFor({ state: "hidden" });
    await page.locator("#landing-account").waitFor();
    for (const part of ["#hero-enter", "#passes", "#how", "[data-fact-price]"])
      assert.equal(await page.locator(part).isVisible(), true, part);
    const steps = await page
      .locator("#how li")
      .evaluateAll((all) => all.map((li) => li.getBoundingClientRect().top));
    assert.equal(steps.length, 4);
    await page.locator("#passes").scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(results, name + "-passes.png") });
    await page.locator("#top").scrollIntoViewIfNeeded();
    await press("#hero-enter");
    if (await clusterPicker.isVisible())
      await clusterPicker
        .getByRole("link", { name: /^Visit/ })
        .first()
        .click();
    await page.waitForURL(/\/visit\/CL-01/);
    await waitFor(page, (t) => t.avatarReady);
    assert.equal(
      await page.locator("footer [data-release-version]").isVisible(),
      false,
    );
    mark(
      "A wrong password was answered in the form; the right one showed the passes, and Visit park entered the park.",
    );
  },
  { touch },
);
