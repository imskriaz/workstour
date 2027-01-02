// Draws the installed app's icons from the site's own mark. Run it again after
// the mark changes: node tools/app-icons.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { openBrowser } from "./kit.mjs";

const mark = readFileSync("assets/src/logo/mark.svg", "utf8"),
  ground = "#123a46";
mkdirSync("public/icons", { recursive: true });
const browser = await openBrowser();
try {
  const page = await browser.newPage();
  // A phone cuts a maskable icon to its own shape, so the mark stands inside
  // the middle four fifths on a full ground. Apple fills in its own corners.
  for (const [name, size, fill, full] of [
    ["app-192", 192, 1, false],
    ["app-512", 512, 1, false],
    ["app-maskable-512", 512, 0.74, true],
    ["apple-touch-icon", 180, 0.9, true],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<body style="margin:0;display:grid;place-items:center;height:100vh;background:${full ? ground : "transparent"}"><div style="width:${size * fill}px;height:${size * fill}px">${mark.replace("<svg ", '<svg style="display:block;width:100%;height:100%" ')}</div>`,
    );
    await page.screenshot({
      path: `public/icons/${name}.png`,
      omitBackground: !full,
    });
  }
} finally {
  await browser.close();
}
