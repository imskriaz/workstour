import { build, preview } from "vite";
import { openBrowser, openPage } from "../tools/kit.mjs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import config from "../vite.config.js";
const stage = process.argv[2];
if (stage) {
  const outDir = "dist-env";
  await build({
    configFile: false,
    plugins: config.plugins.filter((p) => p.name === "installed-map-stations"),
    logLevel: "warn",
    build: {
      outDir,
      rollupOptions: {
        input: resolve("tests/environment-view.js"),
        output: { entryFileNames: "view.js" },
      },
    },
  });
  const server = await preview({
    configFile: false,
    build: { outDir },
    preview: { host: "127.0.0.1", port: 4201, strictPort: true },
  });
  let browser;
  try {
    browser = await openBrowser();
    const { page, errors } = await openPage(browser);
    page.on("console", (m) => {
      if (m.type() !== "warning") console.log(m.text().slice(0, 450));
    });
    page.on("pageerror", console.error);
    page.setDefaultTimeout(120000);
    await page.route("http://127.0.0.1:4201/**", (route) =>
      route.request().isNavigationRequest()
        ? route.fulfill({
            contentType: "text/html",
            body: '<!doctype html><script type="module" src="/view.js"></script>',
          })
        : route.continue(),
    );
    const visit = async (site) => {
      await page.goto("http://127.0.0.1:4201/?site=" + site, {
        timeout: 120000,
      });
      await page.waitForFunction(() => !!window.capture);
    };
    const shot = async (view, width, tier, offset = 0, frames = 0) => {
      const stats = await page.evaluate(
        (args) => window.capture(...args),
        [view, tier, offset, frames],
      );
      if (stats) console.log(width, view, stats);
      await page.screenshot({
        timeout: 90000,
        path:
          "test-results/environment/" +
          stage +
          "-" +
          width +
          "-" +
          view +
          (offset ? "-" + offset : "") +
          ".png",
      });
    };
    await visit("woven-garments-washing");
    const sizes = [
      [1152, 720, "high"],
      [390, 844, "auto"],
      [844, 390, "auto"],
    ];
    if (stage === "benchmark") {
      await page.setViewportSize({ width: 1152, height: 720 });
      const times = [];
      for (let i = 0; i < 5; i++) {
        const { calls, triangles, ms } = await page.evaluate(() =>
          window.capture("road", "high", 0, 30),
        );
        times.push(ms);
        console.log("1152 road", calls, triangles, ms);
      }
      console.log("median ms", times.sort((a, b) => a - b)[2]);
    } else {
      for (const [width, height, tier] of sizes) {
        await page.setViewportSize({ width, height });
        for (const view of ["gate", "road", "entrance"])
          await shot(view, width, tier, 0, view === "road" ? 30 : 0);
        if (stage === "after" && width !== 844) {
          for (const step of [0, 1, 2, 3, 4, 5, 6])
            await shot("approach", width, tier, step);
          for (const step of [0, 1, 2, 3]) await shot("pan", width, tier, step);
          for (const step of [0, 1]) await shot("still", width, tier, step);
        }
      }
      for (const [width, height, tier] of sizes) {
        await page.setViewportSize({ width, height });
        for (const view of ["atlas-near", "atlas-far", "atlas-layout"])
          await shot(view, width, tier);
      }
      await visit("park");
      await page.setViewportSize({ width: 1152, height: 720 });
      await shot("gate", "park", "high");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}
