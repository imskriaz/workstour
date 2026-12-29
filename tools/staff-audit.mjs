import { browserPath } from "./kit.mjs";
import { chromium } from "playwright";
import { build } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const origin = process.env.PARK_URL || "http://127.0.0.1:4183",
  output = resolve("test-results");
mkdirSync(output, { recursive: true });
const bundled = await build({
  configFile: false,
  logLevel: "silent",
  build: {
    write: false,
    minify: true,
    lib: {
      entry: resolve("tools/staff-probe.js"),
      formats: ["iife"],
      name: "StaffProbe",
    },
  },
});
const code = (Array.isArray(bundled) ? bundled[0] : bundled).output.find(
  (f) => f.type === "chunk",
).code;
const executablePath = browserPath();
const browser = await chromium.launch({ executablePath, headless: true });
const report = {
  method:
    "Production floor, staff and machine modules with authenticated floor requests in Chromium. Floors seeded for animation and visual inspection.",
  errors: [],
};
try {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 700 },
  });
  page.on("pageerror", (error) => report.errors.push(error.message));
  await page.route("**/__staff__", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<html><link rel="icon" href="data:,"><body style="margin:0"><canvas></canvas><script src="/__staff.js"></script></body></html>',
    }),
  );
  await page.route("**/__staff.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: code }),
  );
  const login = await page.request.post(origin + "/api/login", {
    data: { username: "visitor", password: "loom-pass" },
  });
  if (!login.ok()) throw Error("Login failed");
  await page.goto(origin + "/__staff__");
  const { results, photos } = await page.evaluate(() => StaffProbe.inspect());
  report.floors = results;
  for (const photo of photos)
    writeFileSync(
      resolve(output, photo.name + ".jpg"),
      Buffer.from(photo.image.split(",")[1], "base64"),
    );
  if (report.errors.length) throw Error(report.errors.join("\n"));
  report.result = "passed";
  console.log(
    results.map((f) => ({
      floor: f.floor,
      stations: f.installed,
      workers: f.workers.length,
      calls: f.calls,
    })),
  );
} catch (error) {
  report.result = "failed";
  report.failure = String(error);
  process.exitCode = 1;
  console.error(error);
} finally {
  writeFileSync(
    resolve(output, "staff-motion.json"),
    JSON.stringify(report, null, 2),
  );
  await browser.close();
}
