// Inspect decoded reference footage without executing the source site's scripts.
import { chromium } from "playwright";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const source =
  process.argv[2] ||
  "https://collectivestudioltd.com/assets/video/sewing-floor-narayanganj.mp4";
const name = process.argv[3] || "sewing-narayanganj";
const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw Error("Reference returned " + response.status);
const footage = Buffer.from(await response.arrayBuffer());
const executablePath = [
  process.env.PARK_BROWSER,
  chromium.executablePath(),
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1180 },
  });
  await page.route("https://reference.invalid/film.mp4", (route) =>
    route.fulfill({ contentType: "video/mp4", body: footage }),
  );
  await page.route("https://reference.invalid/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0;background:#e7e9e4;font:16px sans-serif"><video muted preload="auto" src="/film.mp4" style="display:none"></video><main style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px"></main></body>',
    }),
  );
  await page.goto("https://reference.invalid/");
  await page.waitForFunction(
    () => document.querySelector("video").readyState >= 2,
  );
  const observed = await page.evaluate(async () => {
    const video = document.querySelector("video"),
      frames = [];
    video.style.display = "block";
    video.style.width = "1px";
    video.style.height = "1px";
    await video.play();
    for (const fraction of [0.05, 0.2, 0.35, 0.5, 0.65, 0.78, 0.88, 0.97]) {
      const seconds = fraction * video.duration;
      while (video.currentTime < seconds && !video.ended)
        await new Promise((resolve) => setTimeout(resolve, 25));
      const decodedTime = video.currentTime;
      const figure = document.createElement("figure");
      figure.style.margin = "0";
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = Math.round((300 * video.videoHeight) / video.videoWidth);
      canvas
        .getContext("2d")
        .drawImage(video, 0, 0, canvas.width, canvas.height);
      const caption = document.createElement("figcaption");
      caption.textContent = seconds.toFixed(2) + " s";
      figure.append(canvas, caption);
      document.querySelector("main").append(figure);
      frames.push({ requested: seconds, decoded: decodedTime });
    }
    video.pause();
    return {
      duration: video.duration,
      width: video.videoWidth,
      height: video.videoHeight,
      frames,
    };
  });
  const directory = resolve("test-results/reference-motion");
  mkdirSync(directory, { recursive: true });
  await page
    .locator("main")
    .screenshot({ path: resolve(directory, name + ".png") });
  writeFileSync(
    resolve(directory, name + ".json"),
    JSON.stringify({ source, ...observed }, null, 2),
  );
  console.log(JSON.stringify({ source, ...observed }));
} finally {
  await browser.close();
}
