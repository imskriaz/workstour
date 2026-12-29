// Checks the "return to nearest landing" recovery through ordinary input.
// Needs the app running: npm run dev, then node tools/unstuck-audit.mjs
import assert from "node:assert/strict";
import { audit, signIn, telemetry, waitFor, openMore } from "./kit.mjs";

await audit("unstuck", async ({ page, mark }) => {
  await signIn(page);
  assert.equal(
    await page.locator("#unstuck").isVisible(),
    false,
    "no offer while standing still",
  );

  // Walk straight at the building until the closed door stops the visitor.
  await page.locator("#world canvas").focus();
  await page.keyboard.down("ArrowUp");
  await waitFor(page, (t) => t.stuck, null, 60000);
  await page.locator("#unstuck").waitFor({ state: "visible", timeout: 3000 });
  const blocked = (await telemetry(page)).position;
  mark(
    `Held forward into a closed door at ${blocked.map((n) => n.toFixed(1))}; the offer appeared.`,
  );
  await page.keyboard.up("ArrowUp");

  await page.locator("#unstuck").click();
  await waitFor(page, (t) => !t.stuck, null, 5000);
  const freed = await telemetry(page);
  assert.ok(
    [
      [-90, 96],
      [-90, 77],
    ].some(
      ([x, z]) =>
        Math.hypot(freed.position[0] - x, freed.position[2] - z) < 0.6,
    ),
    "landed on the gate or the D01 landing, got " + freed.position,
  );
  assert.equal(await page.locator("#unstuck").isVisible(), false);
  mark(
    `One click moved the visitor to ${freed.position.map((n) => n.toFixed(1))} and withdrew the offer.`,
  );

  // The same action is always available from the atlas, and the visitor can walk on afterwards.
  await page.keyboard.press("KeyM");
  await openMore(page);
  await page.locator("#return-landing").click();
  await page.locator("#atlas").waitFor({ state: "hidden" });
  const before = (await telemetry(page)).position;
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout(1500);
  await page.keyboard.up("ArrowDown");
  const after = await telemetry(page);
  assert.ok(
    Math.hypot(after.position[0] - before[0], after.position[2] - before[2]) >
      0.8,
    "can walk away after returning",
  );
  mark(
    "The atlas button returns to the landing and closes the map; walking works afterwards.",
  );

  // The park announced each of these, so a feature could have listened for them.
  for (const event of [
    "stuck:offered",
    "visitor:returned",
    "map:opened",
    "map:closed",
  ])
    assert.ok(after.events?.[event] >= 1, "the park announced " + event);
  mark(
    "The park announced the offer, the return and the map opening and closing.",
  );
});
