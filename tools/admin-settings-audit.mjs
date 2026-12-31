// The complete administrator settings catalog in a real browser. This stays
// focused on the settings release gate so the older, wider Admin workflow can
// keep its own independent audit history.
import assert from "node:assert/strict";
import { audit, checkReleaseFooter, origin } from "./kit.mjs";

const password = process.env.PARK_AUDIT_DESK;

await audit("admin-settings", async ({ page, mark }) => {
  assert.equal(
    (await page.request.get(origin + "/api/admin/config")).status(),
    401,
  );
  await page.goto(origin + "/admin#ai");
  await page.locator("#signin").waitFor({ state: "visible" });
  await checkReleaseFooter(page);
  await page.locator("#password").fill(password);
  await page.locator("#signin button").click();
  await page.locator("#app").waitFor({ state: "visible" });
  await page.locator("#stab-ai:not([hidden])").waitFor();
  await page.locator("#view-settings:not([hidden])").waitFor();
  assert.equal(
    await page.locator('#support-form [name="public3dEnabled"]').count(),
    1,
  );
  await page.locator('[data-stab="ai"]').click();
  for (const name of ["aiEndpoint", "aiModel", "aiFallback"])
    assert.equal(
      await page.locator(`#support-form [name="${name}"]`).count(),
      1,
    );
  const secret = page.locator('#support-form [name="aiKey"]');
  assert.equal(await secret.getAttribute("type"), "password");
  assert.equal(await secret.inputValue(), "");
  // Only probe a fixture on an isolated audit server. Never submit credentials
  // or modify the configuration of a supplied live address.
  if (
    process.env.PARK_AI_AUDIT_FIXTURE &&
    new URL(origin).hostname === "127.0.0.1"
  ) {
    await page
      .locator('[name="aiEndpoint"]')
      .fill(process.env.PARK_AI_AUDIT_FIXTURE);
    await secret.fill("fixture-only");
    await page.locator("#ai-load-models").click();
    const picker = page.locator("#ai-model-options");
    await picker.selectOption("fixture-chat");
    await page.locator("#ai-test-model").click();
    await page
      .locator("#ai-action-state")
      .filter({ hasText: "Test passed" })
      .waitFor();
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1152, 720],
    ]) {
      await page.setViewportSize({ width, height });
      const panel = page.locator("#stab-ai");
      assert.ok(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await panel.screenshot({
        path: "test-results/admin-ai-" + width + ".png",
      });
    }
    await page.locator("#support-savebar button").click();
    await page.locator("#ai-remove-key").waitFor();
    assert.equal(await secret.inputValue(), "");
    await page.locator("#ai-test-model").click();
    await page
      .locator("#ai-action-state")
      .filter({ hasText: "Test passed" })
      .waitFor();
    await page.locator('[name="clearAiKey"]').check();
    await page.locator("#support-savebar button").click();
    await page.locator("#ai-remove-key").waitFor({ state: "hidden" });
    mark("AI picker, draft and saved credential probes and removal passed");
  }
  await page.locator('[data-stab="pricing"]').click();
  await page.locator("#stab-pricing:not([hidden])").waitFor();
  await page.locator('[data-stab="server"]').click();
  await page.locator("#stab-server:not([hidden])").waitFor();
  await page.waitForFunction(
    () =>
      document.querySelectorAll("#runtime-settings-table tbody tr").length >=
      40,
  );

  const rows = await page
    .locator("#runtime-settings-table tbody tr")
    .allInnerTexts();
  const catalog = rows.join("\n");
  assert.ok(rows.length >= 40, "the complete startup catalog is rendered");
  assert.match(catalog, /PARK_RENDER_QUALITY/);
  assert.match(catalog, /Hidden secret/);
  assert.match(catalog, /On next restart/);
  assert.match(
    await page.locator("#runtime-settings-title").innerText(),
    /All server settings/i,
  );
  assert.match(
    await page.locator(".settings-catalog").innerText(),
    /API key is never returned/i,
  );
  mark(
    `Admin rendered ${rows.length} startup settings, masked private values, marked restart-required values and kept the AI endpoint, model and fallback controls visible.`,
  );
});
