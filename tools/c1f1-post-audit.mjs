import assert from "node:assert/strict";
import { resolve } from "node:path";
import { audit, origin, results } from "./kit.mjs";

const floorCode = "C1F1";
const prefix = `${floorCode}-floor-security-`;
const subjects = [
  [
    "machine-door-access-card-reader",
    "Door access card reader",
    "C1F1 · Reader (design)",
  ],
  ["machine-two-way-radio-handset", "Two-way radio handset", "C1F1E904"],
  [
    "equipment-guard-desk-and-stool-at-the-floor-entrance",
    "Guard desk and stool at the floor entrance",
    "C1F1E901 + C1F1E902",
  ],
  ["equipment-floor-entry-register", "Floor entry register", "C1F1E903"],
  [
    "equipment-hand-held-metal-detector-floor",
    "Hand-held metal detector, floor",
    "C1F1E905",
  ],
  ["equipment-torch-and-whistle", "Torch and whistle", "C1F1E906 + C1F1E907"],
  ["equipment-emergency-exit-key-box", "Emergency exit key box", "C1F1E908"],
  ["role-floor-security-guard", "Floor security guard", "C1F1-GUARD"],
  ["record-floor-entry-and-exit-log", "Floor entry and exit log", "C1F1E909"],
  [
    "record-material-movement-gate-pass-floor-copy",
    "Material movement gate pass, floor copy",
    "C1F1E910",
  ],
  [
    "record-exit-and-aisle-check-sheet",
    "Exit and aisle check sheet",
    "C1F1E911",
  ],
  ["record-incident-note", "Incident note", "C1F1E912"],
];

async function modelPixels(page, frame) {
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const sample = document.createElement("canvas");
    sample.width = image.width;
    sample.height = image.height;
    const context = sample.getContext("2d");
    context.drawImage(image, 0, 0);
    const x = Math.floor(sample.width * 0.15);
    const y = Math.floor(sample.height * 0.15);
    const { data } = context.getImageData(
      x,
      y,
      sample.width - 2 * x,
      sample.height - 2 * y,
    );
    let pixels = 0;
    // Count dark model surfaces and warm paper outside the pale grid palette.
    for (let i = 0; i < data.length; i += 4) {
      const [red, green, blue] = data.subarray(i, i + 3);
      if (Math.max(red, green, blue) < 150 || red - blue > 10) pixels++;
    }
    return pixels;
  }, frame.toString("base64"));
}

await audit("c1f1-post", async ({ page, mark, report }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6500);
  const statusResponse = page.waitForResponse(`${origin}/api/status`);
  await page.goto(`${origin}/status#campuses`);
  const status = await (await statusResponse).json();
  const floor = status.inventory.campuses
    .find(({ slug }) => slug === "spinning")
    .floors.find(({ code }) => code === floorCode);
  assert.deepEqual(
    floor.objects
      .filter(({ id }) => id.startsWith(prefix))
      .map(({ id }) => id)
      .sort(),
    subjects.map(([key]) => prefix + key).sort(),
  );
  await page.locator('[data-campus-select="spinning"]').click();
  await page.locator(`[data-campus-floor="${floorCode}"]`).click();
  report.subjects = [];

  for (const surface of ["status", "library"]) {
    for (const [key, title, installation] of subjects) {
      const objectId = prefix + key;
      const path = `/library/object/${objectId}`;
      let viewer;
      if (surface === "status") {
        await page.locator("#status-global-search").fill(title);
        await page.locator(`[data-object-id="${objectId}"]`).click();
        viewer = page.locator("#status-detail[open]");
        assert.equal(
          await viewer.locator("#status-detail-title").innerText(),
          title,
        );
        assert.ok(await viewer.locator(`a[href="${path}"]`).isVisible());
      } else {
        await page.goto(`${origin}${path}`);
        assert.equal(await page.locator(".lib-hero h1").innerText(), title);
        viewer = page.locator(".lib-viewer-box");
      }

      const canvas = viewer.locator("canvas");
      const pending = viewer.getByText(
        /pending a measured installation model|could not be displayed/,
      );
      if (await pending.count()) {
        await pending.first().waitFor();
        mark(`${surface} ${title} is honestly pending a measured model.`);
        if (surface === "status") {
          await viewer
            .getByRole("button", { name: "Close", exact: true })
            .click();
          await viewer.waitFor({ state: "hidden" });
        }
        continue;
      }
      if (!(await canvas.count())) {
        await pending.waitFor();
        mark(`${surface} ${title} is honestly pending a measured model.`);
        if (surface === "status") {
          await viewer
            .getByRole("button", { name: "Close", exact: true })
            .click();
          await viewer.waitFor({ state: "hidden" });
        }
        continue;
      }
      await canvas.waitFor();
      assert.equal(
        await canvas.getAttribute("aria-label"),
        `${title} · ${installation}`,
      );
      const frame = await canvas.screenshot({
        animations: "disabled",
        path: resolve(results, `c1f1-post-${surface}-${key}.png`),
      });
      const pixels = await modelPixels(page, frame);
      assert.ok(
        pixels >= 30,
        `${surface} ${title} only rendered ${pixels} model pixels`,
      );
      report.subjects.push({ surface, objectId, installation, pixels });
      mark(`${surface} ${title} rendered ${installation}.`);

      if (surface === "status") {
        await viewer
          .getByRole("button", { name: "Close", exact: true })
          .click();
        await viewer.waitFor({ state: "hidden" });
      }
    }
  }
});
