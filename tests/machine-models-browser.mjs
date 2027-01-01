// Run manually after the isolated dist-3d build with its server on 4199.
// Actual catalogue checks and the direct viewer fixture stay separate.
import { openBrowser, openPage } from "../tools/kit.mjs";
import { readdirSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { frameTitle } from "../core/machine-models/ring-data.js";
const base = "http://127.0.0.1:4199",
  out = "test-results/machines-3d";
const id = "C1F5-ring-spinning-machine-ring-frame-1-200-spindles";
const assets = readdirSync("dist-3d/assets");
const file = (ext) =>
  "/assets/" +
  assets.find((f) => f.startsWith("status-viewer-") && f.endsWith(ext));
mkdirSync(out, { recursive: true });
const browser = await openBrowser({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
    [844, 390],
  ]) {
    if (process.argv.includes("--status-only")) break;
    const touch = width !== 1152;
    const { page, errors } = await openPage(browser, {
      touch,
      viewport: { width, height },
    });
    page.setDefaultTimeout(25000);
    try {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(base + "/library/object/" + id, {
        waitUntil: "domcontentloaded",
      });
      const view = page.locator(".lib-viewer-box");
      await view.waitFor();
      await view.scrollIntoViewIfNeeded();
      if (!touch) {
        console.log("Library entry", await view.innerText());
        await page.screenshot({ path: out + "/library-entry.png" });
      }
      // Exercise the real shared viewer in a fixture, without changing the
      // catalogue, floor access rules or any shipped file.
      await page.addStyleTag({ url: base + file(".css") });
      await page.evaluate(
        async ({ module, title }) => {
          const viewer = Object.values(await import(module)).find(
            (v) =>
              typeof v === "function" && v.toString().includes("viewer-body"),
          );
          if (!viewer) throw Error("Check the viewer bundle exports");
          const wrapper = document.createElement("main");
          wrapper.style.cssText =
            "position:fixed;inset:0;z-index:10000;background:#0b171c;display:flex;flex-direction:column";
          const header = document.createElement("div");
          header.style.cssText =
            "font:600 14px system-ui;padding:7px;color:#fff";
          header.textContent =
            "G 38 reference  ·  Head + 48 of 1,200 spindles  ·  Test view";
          const host = document.createElement("div");
          host.className = "lib-viewer-box";
          host.style.cssText =
            "width:100%;min-height:0;flex:1;height:100%;display:flex;flex-direction:column";
          wrapper.append(header, host);
          document.body.append(wrapper);
          window.framesSeen = [];
          const render = WebGL2RenderingContext.prototype.drawElementsInstanced;
          WebGL2RenderingContext.prototype.drawElementsInstanced = function (
            ...args
          ) {
            if (!window.deviceName) {
              const ext = this.getExtension("WEBGL_debug_renderer_info");
              window.deviceName = ext
                ? this.getParameter(ext.UNMASKED_RENDERER_WEBGL)
                : "unknown";
            }
            const now = performance.now();
            if (
              !window.framesSeen.length ||
              now - window.framesSeen.at(-1).time > 6
            )
              window.framesSeen.push({ time: now, calls: 0, triangles: 0 });
            const stats = window.framesSeen.at(-1);
            stats.calls++;
            stats.triangles += (args[1] * args[4]) / 3;
            return render.apply(this, args);
          };
          viewer(
            host,
            {
              object: { title },
              models: [
                {
                  reference: "online",
                  code: "G 38",
                  group: { name: title },
                  item: { x: 0, z: 0, along: "x" },
                  hall: {},
                },
              ],
            },
            { enforceAccess: false, guarded: true, page: true },
          );
        },
        { module: file(".js"), title: frameTitle },
      );
      const stage = page.locator("main").last();
      const btn = (key) => stage.locator('[data-control="' + key + '"]');
      const press = async (key) =>
        touch ? btn(key).tap() : btn(key).click({ position: { x: 8, y: 10 } });
      const shot = async (state) =>
        page.screenshot({
          path: out + "/ring-" + width + "x" + height + "-" + state + ".png",
        });
      await stage.locator("canvas").waitFor();
      await page.waitForTimeout(550);
      console.log(
        width,
        await stage.innerText(),
        await stage.locator("canvas").boundingBox(),
        errors,
      );
      await shot("closed");
      await stage.locator("canvas").press("ArrowLeft");
      await press("run");
      assert.equal(await btn("run").getAttribute("aria-pressed"), "true");
      assert.ok(await btn("apart").isDisabled());
      await page.waitForTimeout(1200);
      await shot("running");
      await press("xray");
      await page.waitForTimeout(800);
      await shot("xray");
      console.log(
        await page.evaluate(() => [
          window.deviceName,
          window.framesSeen.length,
          window.framesSeen.slice(-3),
        ]),
      );
      await press("run");
      await press("xray");
      await press("apart");
      const input = stage.locator('[data-range="apart"]');
      await page.waitForFunction(
        () =>
          document.querySelector("main:last-child [data-range=apart]")
            ?.value === "100",
      );
      await shot("apart");
      await press("apart");
      await page.waitForFunction(
        () =>
          document.querySelector("main:last-child [data-range=apart]")
            ?.value === "0",
      );
      assert.equal(await input.inputValue(), "0");
      assert.equal(await btn("run").getAttribute("aria-pressed"), "false");
      assert.deepEqual(errors, []);
    } finally {
      await page.context().close();
    }
  }
  const { page } = await openPage(browser, {
    viewport: { width: 1152, height: 720 },
  });
  page.setDefaultTimeout(60000);
  await page.goto(base + "/status#campuses", { waitUntil: "domcontentloaded" });
  await page.locator('[data-campus-select="spinning"]').click();
  await page.locator('[data-building-select^="D05"]').click();
  await page.locator('[data-campus-floor="C1F5"]').click();
  await page.locator("#status-global-search").fill("Ring frame");
  const card = page.locator('[data-object-id="' + id + '"]').first();
  console.log("Has model", await card.getAttribute("data-has-model"));
  await card.click();
  const detail = page.locator("#status-detail[open]");
  await detail.waitFor();
  await page.waitForTimeout(800);
  console.log("Status", (await detail.innerText()).slice(0, 450));
  await page.screenshot({ path: out + "/status-entry.png" });
} finally {
  await browser.close();
}
