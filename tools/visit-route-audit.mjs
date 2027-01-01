import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { openPage, openBrowser, origin, results } from "./kit.mjs";
import { visitPath } from "../core/visit-clusters.js";

const tour = origin + visitPath();
const publicOnly = process.argv.includes("--public");
if (!publicOnly)
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(origin).hostname));
mkdirSync(results, { recursive: true });
const browser = await openBrowser();
try {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    const touch = width < 1152;
    const { page, errors } = await openPage(browser, {
      viewport: { width, height },
      touch,
    });
    const press = (selector) =>
      touch
        ? page.locator(selector).tap()
        : page.locator(selector).click({ position: { x: 13, y: 12 } });
    const form = page.locator("#signin-dialog[open]");
    const enter = async () => {
      await page.fill("#username", "visitor");
      await page.fill("#password", "loom-pass");
      await press("#enter");
    };
    const checkTour = async () => {
      await page.waitForURL(tour);
      await page.locator("#world canvas").first().waitFor();
      await page.locator("#id-card").waitFor();
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        tour,
      );
    };
    try {
      assert.equal(
        (await page.request.get(origin + "/visit/CL-02")).status(),
        404,
      );
      const alias = await page.request.head(
        origin + "/visit/textile-garment/?test=1",
        { maxRedirects: 0 },
      );
      assert.equal(alias.status(), 308);
      assert.equal(
        new URL(alias.headers().location, origin).href,
        tour + "?test=1",
      );
      await page.goto(tour);
      await form.waitFor();
      await press("#signin-close");
      await page.waitForURL(origin + "/");
      await page.locator("#open-signin").waitFor();
      if (!publicOnly) {
        await press("#open-signin");
        await enter();
        await press("#account-open");
        await press("#account-enter");
        const link = "#cluster-picker-dialog[open] .wt-cp-btn.is-primary";
        assert.equal(
          await page.locator(link).getAttribute("href"),
          visitPath(),
        );
        await press(link);
        await checkTour();
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(750);
        await page.screenshot({ path: resolve(results, `visit-${width}.png`) });
        await page.goBack();
        await page.waitForURL(origin + "/");
        await page.locator("#account-open").waitFor();
        await page.goForward();
        await checkTour();
        await page.reload();
        await checkTour();
        await press("#id-card");
        await press("#menu-signout");
        await page.locator("#open-signin").waitFor();
        assert.equal(page.url(), origin + "/");
      }
      for (const legacy of ["/app", "/#enter"]) {
        await page.goto(origin + legacy);
        await form.waitFor();
        assert.equal(page.url(), tour);
      }
      if (!publicOnly) {
        await enter();
        await checkTour();
      }
      assert.deepEqual(errors, []);
      console.log(width, height, "passed", tour);
    } catch (error) {
      console.error(page.url(), errors);
      await page.screenshot({ path: resolve(results, "visit-error.png") });
      throw error;
    } finally {
      await page.context().close();
    }
  }
} finally {
  await browser.close();
}
