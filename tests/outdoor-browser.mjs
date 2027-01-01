import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { openBrowser, openPage } from "../tools/kit.mjs";
import { createServer } from "../server/services.js";
import { outdoorObjects } from "../core/outdoor-objects.js";
const origin = "http://127.0.0.1:4201";
const directory = "test-results/outdoor";
const sizes = [
  [1152, 720],
  [390, 844],
  [844, 390],
];
const kernel = createServer({
  env: {
    ...process.env,
    PORT: "4201",
    PARK_HOST: "127.0.0.1",
    PARK_DATABASE_URL: "memory",
    PARK_FILES: "dist-env",
    UI_PUBLIC_3D_ENABLED: "true",
  },
});
let browser;
const shots = sizes.map(() => []);
await mkdir(directory, { recursive: true });
await kernel.start();
try {
  browser = await openBrowser();
  const { page, errors } = await openPage(browser);
  page.setDefaultTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  page.on("pageerror", (e) => console.error(e.message));
  await page.addInitScript(() => {
    const events = (window.__THREE_DEVTOOLS__ = new EventTarget());
    events.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const render = r.render.bind(r);
      r.render = (scene, camera) => {
        render(scene, camera);
        if (!r.domElement.closest(".lib-viewer-box, #status-detail")) return;
        window.outdoorCapture = () => {
          // Compare with the same camera and grid, hiding just the subject.
          // Project each mesh box to catch clipped parts even against a similar background.
          const source = r.domElement,
            root = scene.children[0];
          const surface = document.createElement("canvas");
          const w = (surface.width = source.width),
            h = (surface.height = source.height);
          const ctx = surface.getContext("2d", { willReadFrequently: true });
          function pixels() {
            render(scene, camera);
            ctx.drawImage(source, 0, 0);
            return ctx.getImageData(0, 0, w, h).data;
          }
          root.visible = false;
          const blank = pixels();
          root.visible = true;
          const frame = pixels();
          let reach = 0,
            count = 0,
            meshes = 0;
          root.traverseVisible((mesh) => {
            if (!mesh.isMesh) return;
            const geometry = mesh.isInstancedMesh ? mesh : mesh.geometry;
            if (!geometry.boundingBox) geometry.computeBoundingBox();
            const { min, max } = geometry.boundingBox;
            for (const x of [min.x, max.x])
              for (const y of [min.y, max.y])
                for (const z of [min.z, max.z]) {
                  const p = min
                    .clone()
                    .set(x, y, z)
                    .applyMatrix4(mesh.matrixWorld)
                    .project(camera);
                  reach = Math.max(
                    reach,
                    Math.abs(p.x),
                    Math.abs(p.y),
                    Math.abs(p.z) > 1 ? 2 : 0,
                  );
                }
            meshes++;
          });
          for (let i = 0; i < frame.length; i += 4)
            if (
              Math.abs(frame[i] - blank[i]) +
                Math.abs(frame[i + 1] - blank[i + 1]) +
                Math.abs(frame[i + 2] - blank[i + 2]) >
              36
            )
              count++;
          return {
            reach,
            count,
            meshes,
            w,
            h,
            url: surface.toDataURL("image/jpeg", 0.93),
          };
        };
      };
    });
  });
  await page.goto(origin + "/library/commons");
  const select = page.locator(".lib-tool-bar select").first();
  await select.selectOption("grounds");
  const links = page.locator('a.lib-common-card[href*="commons-grounds-"]');
  if ((await links.count()) < outdoorObjects.length)
    await page.locator(".lib-load-more-row").click();
  const hrefs = await links.evaluateAll((items) =>
    items.map((a) => a.getAttribute("href")),
  );
  assert.deepEqual(
    hrefs.slice().sort(),
    outdoorObjects.map((o) => "/library/object/commons-grounds-" + o.id).sort(),
  );
  console.log("Library links", hrefs.length);
  const problems = [];
  for (const [index, href] of hrefs.entries()) {
    const item = outdoorObjects.find((o) => href.endsWith("-" + o.id));
    await page.goto(origin + href, { waitUntil: "domcontentloaded" });
    const canvas = page.locator(".lib-viewer-box canvas").first();
    await canvas.waitFor();
    await page.waitForFunction(() => !!window.outdoorCapture);
    for (const [i, [width, height]] of sizes.entries()) {
      await page.setViewportSize({ width, height });
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const c = document.querySelector(".lib-viewer-box canvas");
        return (
          c?.clientWidth > 0 &&
          Math.abs(c.width - c.clientWidth) <= 1 &&
          Math.abs(c.height - c.clientHeight) <= 1
        );
      });
      const { url, count, reach, meshes, w, h } = await page.evaluate(() =>
        window.outdoorCapture(),
      );
      if (!meshes || count < 25 || !(reach < 1) || !w || !h)
        problems.push({ href, width, count, reach, meshes, w, h });
      shots[i].push([item.name, url]);
    }
    if (index % 10 === 0) console.log(index + 1, item.name, problems.length);
  }
  for (const [i, [width, height]] of sizes.entries()) {
    const image = await page.evaluate(async (rows) => {
      const sheet = document.createElement("canvas"),
        columns = 8;
      sheet.width = columns * 200;
      sheet.height = Math.ceil(rows.length / columns) * 180;
      const ctx = sheet.getContext("2d");
      ctx.fillStyle = "#0e2126";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.font = "14px sans-serif";
      ctx.fillStyle = "#fff";
      for (const [j, [name, url]] of rows.entries()) {
        const tile = new Image();
        tile.src = url;
        await tile.decode();
        const scale = Math.min(196 / tile.width, 150 / tile.height);
        const x = (j % columns) * 200,
          y = Math.floor(j / columns) * 180;
        ctx.drawImage(
          tile,
          x + 100 - (tile.width * scale) / 2,
          y + 75 - (tile.height * scale) / 2,
          tile.width * scale,
          tile.height * scale,
        );
        ctx.fillText(name, x + 6, y + 168, 188);
      }
      return sheet.toDataURL("image/jpeg", 0.93).split(",")[1];
    }, shots[i]);
    await writeFile(
      directory + "/grounds-" + width + "x" + height + ".jpg",
      Buffer.from(image, "base64"),
    );
  }
  console.log("views", shots.flat().length, "failures", problems);
  assert.deepEqual(problems, []);
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.goto(origin + "/status#campuses");
  await page.locator('[data-common-select="grounds"]').first().click();
  assert.equal(
    await page.locator('[data-object-id^="commons-grounds-"]').count(),
    outdoorObjects.length,
  );
  await page.locator('[data-object-id="commons-grounds-launch"]').click();
  await page.locator("#status-detail[open] canvas").first().waitFor();
  await page.waitForFunction(() => !!window.outdoorCapture);
  const sample = await page.evaluate(() => window.outdoorCapture());
  assert.ok(sample.count > 25 && sample.reach < 1);
  console.log("Status launch", sample.count);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await kernel.stop();
}
