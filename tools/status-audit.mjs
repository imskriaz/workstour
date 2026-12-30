import assert from "node:assert/strict";
import { audit, origin } from "./kit.mjs";

await audit("status", async ({ page, mark }) => {
  const feed = page.waitForResponse(origin + "/api/status");
  await page.goto(origin + "/status");
  const snapshot = await (await feed).json();
  assert.equal(snapshot.sourceState, "current", snapshot.errors?.join("\n"));
  assert.ok(snapshot.tasks.length > 0, "Status has current tasks");
  assert.ok(snapshot.checks.length > 0, "Status has current checks");
  for (const tab of [
    "overview",
    "tasks",
    "campuses",
    "processes",
    "teaching",
  ]) {
    await page.locator("#tab-" + tab).click();
    await page.locator("#view-" + tab).waitFor();
  }
  assert.ok(
    (await page.locator("#latest-progress-title").innerText()).length > 0,
  );
  mark(`Status source ${snapshot.revision} and five tabs passed`);
});
