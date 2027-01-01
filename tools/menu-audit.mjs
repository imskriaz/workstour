// The right-click menu, in a real browser: it opens on a person, on open
// ground and on a door, names the thing, offers first what a click would do,
// does nothing until an entry is chosen, and closes on Escape or a press
// elsewhere without acting. The menu key opens it for what is ahead. Needs
// the app served, or run it through `npm run audits menu`.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  results,
  screenPoint,
  signIn,
  telemetry,
  turnTo,
  waitFor,
} from "./kit.mjs";
import { siteOf } from "../shared/site.js";
import { readerFace } from "../core/door-reader.js";

const site = siteOf(),
  gate = site.gate,
  d = site.building(1);

await audit(
  "menu",
  async ({ page, mark }) => {
    const menu = page.locator("#object-menu"),
      entries = () => menu.locator("button").allInnerTexts(),
      rightClick = async (x, y, z, tolerance = 0.04, debug = false) => {
        await turnTo(page, x, z, tolerance);
        let [sx, sy] = await screenPoint(page, x, y, z);
        if (debug) {
          let found = false;
          for (const [dx, dy] of [
            [0, 0],
            [4, 0],
            [-4, 0],
            [0, 4],
            [0, -4],
          ]) {
            await page.mouse.move(sx + dx, sy + dy, { steps: 2 });
            try {
              await page.waitForFunction(
                () =>
                  JSON.parse(
                    document.querySelector("#world canvas").dataset.telemetry,
                  ).hover?.title === "Card reader · C0F1",
                null,
                { timeout: 800 },
              );
              sx += dx;
              sy += dy;
              found = true;
              break;
            } catch {}
          }
          if (!found)
            throw Error("The visible C0F1 reader did not receive hover");
        }
        // Rest the mouse there first, as a visitor would, until the park shows
        // what a click would do: just after a conversation it is not yet ready.
        await page.mouse.move(sx, sy, { steps: 4 });
        await waitFor(page, (t) => t.hover !== null);
        await page.mouse.click(sx, sy, { button: "right" });
        await menu.waitFor({ state: "visible" });
        return [sx, sy];
      },
      stood = async () => (await telemetry(page)).position;

    await signIn(page);
    await waitFor(page, (t) => t.avatarReady);
    const start = await stood();

    // A person: who they are, talk first, and nothing happens until chosen.
    const liaison = [gate.x - 2.4, 1.31, gate.z + 0.6];
    await rightClick(...liaison);
    assert.equal(
      await menu.locator(".menu-title").innerText(),
      "Visitor liaison",
    );
    assert.equal(
      await menu.locator(".menu-about").innerText(),
      "Reception card",
    );
    assert.deepEqual(await entries(), [
      "Talk to the visitor liaison",
      "Walk to them",
      "Zoom in",
    ]);
    await page.screenshot({ path: resolve(results, "menu-person.png") });
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.equal(await page.locator("#crew-radio").isVisible(), false);
    assert.deepEqual(await stood(), start, "opening the menu moved nobody");
    mark(
      "A right click on a person named them and their card, and did nothing.",
    );

    await rightClick(...liaison);
    await menu.locator("button").first().click();
    await page.locator("#crew-radio").waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await page.locator("#crew-radio").waitFor({ state: "hidden" });
    mark("Choosing the first entry started the conversation a click would.");

    // Open ground: one entry, and a press elsewhere closes it without walking.
    const ground = [gate.x, 0.01, gate.z - 7];
    const [gx, gy] = await rightClick(...ground);
    assert.deepEqual(await entries(), ["Walk here", "Zoom in"]);
    await page.mouse.click(gx - 220, gy - 40);
    await menu.waitFor({ state: "hidden" });
    await page.waitForTimeout(700);
    assert.deepEqual(
      await stood(),
      start,
      "dismissing the menu walked nowhere",
    );
    await rightClick(...ground);
    await menu.locator("button").first().click();
    await waitFor(page, (t, z) => t.position[2] < z, gate.z - 4);
    mark("On open ground the menu offered to walk there, and did when chosen.");

    // A door: its name, the click's action first, then walking up to it.
    const [readerX, readerY, readerZ] = readerFace();
    const door = [d.x + readerX, readerY, d.z + readerZ];
    await rightClick(...door, 0.01, true);
    assert.equal(
      await menu.locator(".menu-title").innerText(),
      "Card reader · C0F1",
    );
    assert.deepEqual(await entries(), [
      "Scan card · Enter C0F1",
      "Walk to it",
      "Zoom in",
    ]);
    await page.screenshot({ path: resolve(results, "menu-door.png") });
    await menu.locator("button").nth(1).click();
    await waitFor(page, (t, z) => t.position[2] < z, d.z + 17);
    await page.waitForTimeout(600);
    assert.equal(
      (await telemetry(page)).card.taps,
      0,
      "walking up taps nothing",
    );
    mark("On a door the menu named the floor and walked the visitor up to it.");

    // The menu key, for what is ahead; arrow keys move, Enter chooses.
    // After walking to the reader, use the door leaf for the keyboard-menu
    // regression. The first menu above already verified the visible reader.
    await turnTo(page, d.x, d.z + 13.14);
    await page.locator("#world canvas").focus();
    await page.keyboard.press("ContextMenu");
    await menu.waitFor({ state: "visible" });
    assert.deepEqual(await entries(), [
      "Scan card · Enter C0F1",
      "Walk to it",
      "Zoom in",
    ]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await menu.waitFor({ state: "hidden" });
    await waitFor(page, (t) => t.card.taps === 1 && t.card.last === "granted");
    mark("The menu key opened the same menu and Enter presented the card.");
  },
  { asTyped: true },
);
