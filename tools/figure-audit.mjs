// Choosing your figure, in a real browser: the log-in form asks nothing about
// it, the dialog opens from the ID card inside, the figure on the stage follows
// every choice at once, turns and walks, and only "Use this figure" keeps it. Add
// --finger to do it by touch. Needs the app served, or run it through
// `npm run audits figure figure-touch`.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  origin,
  results,
  signIn,
  telemetry,
  waitFor,
  logOutFromLanding,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "figure-touch" : "figure";
const KEY = "tourfactory.avatar";

await audit(
  name,
  async ({ page, mark }) => {
    const press = (selector) =>
        touch ? page.locator(selector).tap() : page.locator(selector).click(),
      choose = (group, label) =>
        press(`#figure-${group} label:has-text("${label}")`),
      dialog = page.locator("#figure-dialog"),
      stage = () =>
        page.evaluate(() => {
          const raw = document.querySelector("#figure-stage canvas")?.dataset
            .figure;
          return raw ? JSON.parse(raw) : null;
        }),
      // The stage shows exactly this figure, with its model loaded.
      shows = (want) =>
        page.waitForFunction(
          (want) => {
            const raw = document.querySelector("#figure-stage canvas")?.dataset
              .figure;
            if (!raw) return false;
            const seen = JSON.parse(raw);
            return (
              seen.ready && Object.keys(want).every((k) => seen[k] === want[k])
            );
          },
          want,
          { timeout: 30000 },
        ),
      saved = () =>
        page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY),
      // The dialog acts on its close event, a moment after it disappears:
      // wait for the stage to be cleared before reading what it kept.
      closed = async () => {
        await dialog.waitFor({ state: "hidden" });
        await page.waitForFunction(
          () => !document.querySelector("#figure-stage canvas"),
        );
      },
      shot = (file) =>
        page.screenshot({ path: resolve(results, `${name}-${file}.png`) });

    // Logging in and making an account ask nothing about the figure (request
    // 223): it is chosen inside, from the visitor's own ID card.
    await page.goto(origin);
    await logOutFromLanding(page, { touch });
    await press("#open-signin");
    assert.equal(
      await page.locator("#signin-dialog [id^=figure]").count(),
      0,
      "the log-in form offers no figure",
    );
    await signIn(page, "visitor", "loom-pass", { touch });
    await waitFor(page, (t) => t.avatarReady);
    const issued = (await telemetry(page)).avatar,
      kept = await saved(),
      // The ID chip opens the account menu; the figure is its first entry.
      fromCard = async () => {
        await press("#id-card");
        await press("#menu-figure");
        await dialog.waitFor({ state: "visible" });
      };
    await fromCard();
    await shows({ body: 0, headwear: "hardhat", colour: 0 });
    if (touch) {
      const originalViewport = page.viewportSize();
      await page.setViewportSize({ width: 320, height: 720 });
      await choose("colour", "As issued");
      const bounds = await dialog.boundingBox();
      for (const id of ["figure-title", "figure-right", "figure-use"]) {
        const box = await page.locator("#" + id).boundingBox();
        assert.ok(
          box &&
            box.x >= bounds.x &&
            box.x + box.width <= bounds.x + bounds.width &&
            box.y >= bounds.y &&
            box.y + box.height <= bounds.y + bounds.height,
          id + " stays inside the portrait figure dialog",
        );
      }
      await shot("portrait");
      await page.setViewportSize(originalViewport);
      mark(
        "At 320 px, choosing a swatch kept the heading, turn control and confirmation in view.",
      );
    }
    await shot("opened");
    mark(
      "The log-in form had no figure; the ID card opened the dialog with the visitor's figure on the stage.",
    );

    await choose("body", "Figure three");
    await shows({ body: 2 });
    await choose("headwear", "Cap");
    await shows({ body: 2, headwear: "cap" });
    await choose("colour", "Green");
    await shows({ body: 2, headwear: "cap", colour: 3 });
    await shot("changed");
    mark("Each choice changed the figure on the stage at once.");

    const before = (await stage()).yaw;
    await press("#figure-right");
    await page.waitForFunction(
      (yaw) =>
        JSON.parse(
          document.querySelector("#figure-stage canvas").dataset.figure,
        ).yaw > yaw,
      before,
    );
    await press("#figure-left");
    await press("#figure-left");
    await page.waitForFunction(
      (yaw) =>
        JSON.parse(
          document.querySelector("#figure-stage canvas").dataset.figure,
        ).yaw < yaw,
      before,
    );
    mark("The turn buttons turned the figure both ways.");
    if (!touch) {
      const box = await page.locator("#figure-stage canvas").boundingBox(),
        from = (await stage()).yaw;
      await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.4);
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width * 0.75,
        box.y + box.height * 0.45,
        {
          steps: 8,
        },
      );
      await page.mouse.up();
      assert.ok((await stage()).yaw > from + 0.5, "a drag turns the figure");
      await page.locator("#figure-stage canvas").focus();
      const held = (await stage()).yaw;
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(
        (yaw) =>
          JSON.parse(
            document.querySelector("#figure-stage canvas").dataset.figure,
          ).yaw < yaw,
        held,
      );
      mark("A drag and the arrow keys turned the figure.");
    }
    await press("#figure-walk");
    await shows({ walking: true });
    assert.equal(await page.locator("#figure-walk").innerText(), "Stand");
    await shot("walking");
    mark("The figure walked on the spot.");

    // Cancel keeps nothing.
    await press("#figure-cancel");
    await closed();
    assert.deepEqual(await saved(), kept, "Cancel must not save the choice");
    assert.deepEqual((await telemetry(page)).avatar, issued);
    mark("Cancel left the figure as it was and cleared the stage.");

    // Use this figure keeps it, and it is the figure that enters the park.
    const chosen = { body: 1, headwear: "none", colour: 5 };
    await fromCard();
    await shows({ body: 0, walking: false });
    await choose("body", "Figure two");
    await choose("headwear", "None");
    await choose("colour", "Sky");
    await shows(chosen);
    await press("#figure-use");
    await closed();
    assert.deepEqual(await saved(), chosen);
    await waitFor(
      page,
      (t, want) =>
        t.avatarReady &&
        t.avatar.body === want.body &&
        t.avatar.headwear === want.headwear &&
        t.avatar.colour === want.colour,
      chosen,
    );
    mark(
      "The chosen figure was saved and the visitor wore it where they stood.",
    );

    // The dialog holds the visitor still and Escape keeps nothing.
    const stood = (await telemetry(page)).position;
    await fromCard();
    await shows(chosen);
    if (!touch) {
      // Keys typed in the dialog must not walk the visitor away behind it.
      await page.keyboard.down("KeyW");
      await page.waitForTimeout(700);
      await page.keyboard.up("KeyW");
      const now = (await telemetry(page)).position;
      assert.ok(
        Math.hypot(now[0] - stood[0], now[2] - stood[2]) < 0.05,
        "the visitor stands still while choosing",
      );
      // Escape closes without keeping the change.
      await choose("colour", "Rose");
      await shows({ colour: 2 });
      await page.keyboard.press("Escape");
      await closed();
      assert.deepEqual((await telemetry(page)).avatar, chosen);
      assert.deepEqual(await saved(), chosen);
      await fromCard();
      await shows(chosen);
    }
    await choose("body", "Figure one");
    await choose("headwear", "Hard hat");
    await shows({ body: 0, headwear: "hardhat" });
    await shot("inside");
    await press("#figure-use");
    await closed();
    const worn = { body: 0, headwear: "hardhat", colour: 5 };
    await waitFor(
      page,
      (t, want) =>
        t.avatarReady &&
        t.avatar.body === want.body &&
        t.avatar.headwear === want.headwear &&
        t.avatar.colour === want.colour,
      worn,
    );
    assert.deepEqual(await saved(), worn);
    await shot("worn");
    mark(
      "Inside the park the ID card opened the dialog and the visitor's figure changed where it stood.",
    );

    if (touch) {
      await press("#id-card");
      await press("#menu-signout");
      await page.locator("#world").waitFor({ state: "hidden" });
      const tablet = { width: 768, height: 1024 };
      await page.setViewportSize(tablet);
      await page.goto(origin + "/?campus=park");
      assert.deepEqual(
        await page.evaluate(() => ({
          width: innerWidth,
          height: innerHeight,
        })),
        tablet,
      );
      // The figure worn last enters with the visitor at the next log-in.
      await signIn(page, "visitor", "loom-pass", { touch });
      await waitFor(page, (t) => t.avatarReady);
      assert.deepEqual((await telemetry(page)).avatar, worn);
      await fromCard();
      await shows(worn);
      const tabletFigure = { body: 2, headwear: "cap", colour: 3 };
      await choose("body", "Figure three");
      await choose("headwear", "Cap");
      await choose("colour", "Green");
      await shows(tabletFigure);
      const confirm = await page.locator("#figure-use").boundingBox();
      assert.ok(
        confirm &&
          confirm.x >= 0 &&
          confirm.y >= 0 &&
          confirm.x + confirm.width <= tablet.width &&
          confirm.y + confirm.height <= tablet.height,
        "Use this figure stays visible at 768 × 1024",
      );
      await shot("tablet-confirm");
      await page.touchscreen.tap(
        confirm.x + confirm.width / 2,
        confirm.y + confirm.height / 2,
      );
      await closed();
      assert.deepEqual(await saved(), tabletFigure);
      await signIn(page, "visitor", "loom-pass", { touch });
      await waitFor(page, (t) => t.avatarReady);
      assert.deepEqual((await telemetry(page)).avatar, tabletFigure);
      mark(
        "At 768 × 1024, a direct tap confirmed the figure and the saved choice entered the park after a fresh page load.",
      );
    }
  },
  { touch, asTyped: true },
);
