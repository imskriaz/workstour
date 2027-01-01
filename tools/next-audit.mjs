// What to do now and what comes next, in a real browser. A new visitor does
// only what the Next button tells them and gets through the first floor and
// on to the second; the map says the same; a product they follow changes what
// comes next; and after signing in again the park remembers where they were.
// The visitor walks every metre of the way, lift included (?walk), and each
// step's button does what it says. Add --finger to do it by touch.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import {
  audit,
  origin,
  parkUrl,
  PERSON,
  results,
  signIn,
  telemetry,
  waitFor,
  openMore,
} from "./kit.mjs";
import { PACE } from "../core/movement.js";
import { ITINERARIES } from "../shared/itineraries.js";
import { siteOf } from "../shared/site.js";

// The panel may take less than half of a tall screen, and no more than the
// campus list with its next floor needs on a low one.
const innerLimit = (screen) => Math.max(400, screen * 0.47);
// The longest walk here crosses the campus, in milliseconds.
const LONGEST_WALK = 300000;
const touch = process.argv.includes("--finger"),
  name = touch ? "next-touch" : "next",
  username = "nila" + randomBytes(3).toString("hex"),
  password = randomBytes(8).toString("hex"),
  [first] = siteOf("park").floors;

await audit(
  name,
  async ({ page, mark }) => {
    const press = (where) =>
        touch ? page.locator(where).tap() : page.locator(where).click(),
      shot = (file) =>
        page.screenshot({ path: resolve(results, `${name}-${file}.png`) }),
      button = page.locator("#next-step"),
      panel = page.locator("#next-panel"),
      says = (pattern, timeout = 30000) =>
        page.waitForFunction(
          (source) =>
            new RegExp(source).test(
              document.querySelector("#next-step").textContent,
            ),
          pattern.source,
          { timeout },
        ),
      openMap = async () => {
        await press("#open-minimap");
        await page.locator("#map-home").waitFor({ state: "visible" });
      },
      open = async () => {
        await press("#next-step");
        await panel.waitFor({ state: "visible" });
        const box = await panel.boundingBox(),
          view = page.viewportSize();
        assert.ok(
          box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= view.width &&
            box.y + box.height <= view.height,
          "the panel stays on the screen",
        );
        return (await panel.innerText()).replace(/\s+/g, " ");
      },
      // The buttons alone: the card, the door, and in.
      byButtons = async (id, opened) => {
        await press("#next-step");
        await waitFor(page, (t, n) => t.events["door:opened"] >= n, opened);
        await says(/Walk in/);
        await press("#next-step");
        await waitFor(page, (t, id) => t.floor === id, id, 20000);
      },
      // On foot all the way: no step is longer than a stride.
      arrives = async (count) => {
        let last = (await telemetry(page)).position,
          at = Date.now();
        for (const end = at + LONGEST_WALK; Date.now() < end; ) {
          const t = await telemetry(page),
            now = Date.now(),
            moved = Math.hypot(
              t.position[0] - last[0],
              t.position[2] - last[2],
            );
          assert.ok(
            moved <= PACE.run * ((now - at) / 1000 + 0.5),
            `${moved.toFixed(1)} m in ${now - at} ms is a jump`,
          );
          if (t.events["door:arrived"] === count) return;
          last = t.position;
          at = now;
          await page.waitForTimeout(200);
        }
        assert.fail("the visitor did not reach the door");
      },
      // The card reader is ahead of a visitor who has just arrived.
      throughDoor = async (id, opened) => {
        const { width, height } = page.viewportSize(),
          at = [width / 2 + 9, height / 2 + 5];
        if (touch) await page.touchscreen.tap(...at);
        else await page.mouse.click(...at);
        await waitFor(page, (t, n) => t.events["door:opened"] >= n, opened);
        await page.waitForTimeout(850);
        await page.locator("#world canvas").focus();
        await page.keyboard.down("ArrowUp");
        try {
          await waitFor(page, (t, id) => t.floor === id, id, 8000);
        } finally {
          await page.keyboard.up("ArrowUp");
        }
      };
    await page.goto(origin);
    assert.equal(
      await page.evaluate(
        async (account) =>
          (
            await fetch("/api/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(account),
            })
          ).status,
        { username, password, ...PERSON },
      ),
      200,
    );
    await signIn(page, username, password, {
      touch,
      url: parkUrl + "&walk",
    });
    await waitFor(page, (t) => t.avatarReady);

    await says(new RegExp(first.code));
    let text = await open();
    assert.match(text, new RegExp(`${first.code} · ${first.name}`));
    assert.match(text, /The process starts here\./);
    assert.match(text, /0 of 64 floors seen/);
    assert.match(
      await panel.locator('[aria-current="step"]').innerText(),
      /Go to the door, on foot or by car/,
    );
    await shot("start");
    if (!touch) {
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "hidden" });
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "next-step",
      );
      await page.keyboard.press("Enter");
      await panel.waitFor({ state: "visible" });
    }
    mark(
      "At the gate the Next button named the first floor, said why, and listed the three steps with the present one marked.",
    );

    await press("#next-panel .go-next");
    await says(/Stop walking/);
    await arrives(1);
    await panel.waitFor({ state: "hidden" });
    await says(/Scan card/);
    await shot("door");
    // Walking off, the visitor is no longer told to show a card.
    await page.keyboard.down("ArrowDown");
    try {
      await says(new RegExp(first.code));
    } finally {
      await page.keyboard.up("ArrowDown");
    }
    assert.match(await open(), /The process starts here\./);
    await press("#next-panel .go-next");
    await arrives(2);
    await says(/Scan card/);
    await throughDoor(first.id, 1);
    const second = siteOf("park").floors[1];
    await says(new RegExp(second.code));
    text = await open();
    assert.match(text, new RegExp(`You are on ${first.code} · ${first.name}`));
    assert.match(text, new RegExp(`What leaves ${first.name} goes here next`));
    assert.match(text, /1 of 64 floors seen/);
    await shot("floor");
    mark(
      "Going to the door, showing the card and walking in each moved the guidance on; inside, it named the floor the material goes to next.",
    );

    await press("#next-panel .go-next");
    await arrives(3);
    await byButtons(second.id, 2);
    await page.waitForTimeout(300);
    assert.match(await open(), /2 of 64 floors seen/);
    await press("#next-panel footer button:last-child");
    await page.locator("#map-home").waitFor({ state: "visible" });
    assert.match(await page.locator("#map-next").innerText(), /Next floor/i);
    await shot("map");
    mark(
      "The next floor was reached the same way, and the map opened on this campus with the same advice.",
    );

    // Following a product changes what comes next.
    const jute = ITINERARIES.find(({ id }) => id === "jute");
    // The panel stays small: the seldom used tools are behind the map's
    // options (request 310).
    const compact = await page
      .locator("#atlas .map-index")
      .evaluate((panel) => ({ height: panel.offsetHeight }));
    assert.equal(await page.locator("#map-more").isVisible(), false);
    assert.ok(
      compact.height <= innerLimit(await page.evaluate(() => innerHeight)),
      `The campus panel is ${compact.height} px high`,
    );
    await openMore(page, { touch });
    await page.locator("#itinerary").selectOption("jute");
    assert.match(
      await page.locator("#map-next").innerText(),
      /C0F7[\s\S]*Stop 1 of 4: Jute bale to packed hessian/,
    );
    assert.equal(
      await page.locator("#trace-stops button").count(),
      jute.floors.length,
    );
    await shot("product");
    // A trip that cannot be made says why, where it was asked for.
    await page.route("**/api/session", (route) => route.abort());
    await press("#map-next .go-next");
    await page
      .locator("#map-next [role=status]")
      .filter({ hasText: "could not check your pass" })
      .waitFor();
    await page.unroute("**/api/session");
    await press("#map-next .go-next");
    await arrives(4);
    assert.equal(await page.locator("#atlas").isHidden(), true);
    await says(/Scan card/);
    mark(
      "Following jute from bale to hessian made its first floor the next one, and the map took the visitor to that door.",
    );

    // By car: called, boarded and ridden; it lets the visitor out at the
    // floor, and they walk on to its door.
    await press("#next-step");
    await waitFor(page, (t) => t.events["door:opened"] >= 3);
    await says(/Walk in/);
    await press("#next-step");
    await waitFor(page, (t) => t.floor === 7, null, 20000);
    await openMap();
    await openMore(page, { touch });
    await page.locator("#itinerary").selectOption("cotton");
    await press("#closemap");
    await open();
    await press("#next-panel footer button:has-text('Take the car')");
    await says(/Cancel car/);
    await says(/Board car/, LONGEST_WALK);
    await shot("car");
    await press("#next-step");
    await waitFor(page, (t) => t.shuttle.riding);
    await waitFor(page, (t) => !t.shuttle.riding, null, LONGEST_WALK);
    await waitFor(
      page,
      (t) => t.events["door:arrived"] === 5,
      null,
      LONGEST_WALK,
    );
    await says(/Scan card/);
    mark(
      "The guide called the car, said when to board it, and the car let the visitor out near the next floor's door by itself.",
    );

    // Signed out and in again: the floors seen are remembered.
    await press("#id-card");
    await press("#menu-signout");
    await page.locator("#open-signin").waitFor({ state: "visible" });
    await signIn(page, username, password, { touch });
    await waitFor(page, (t) => t.avatarReady);
    await says(/C0F3/);
    assert.match(await open(), /3 of 64 floors seen/);
    assert.equal((await telemetry(page)).floor, null);
    assert.equal(await button.isVisible(), true);
    mark(
      "Signed in again, the visitor was sent to the first floor they had not seen.",
    );
  },
  { touch },
);
