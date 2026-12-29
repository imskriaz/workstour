// Visiting together, in two browsers signed in as two visitors: each sees
// the other walk, they talk, one waves and asks the other to follow, and one
// offers a seat in their cart and the other rides in it and gets out again.
// Add --finger to select people and buttons by direct touch.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  openBrowser,
  openPage,
  results,
  screenPoint,
  signIn,
  telemetry,
  turnTo,
  levelView,
  faceCarMap,
  pressCarMap,
  waitFor,
  openMore,
} from "./kit.mjs";
import { TOGETHER } from "../shared/presence.js";
import { DIVISIONS } from "../shared/campus.js";

const touch = process.argv.includes("--finger"),
  name = touch ? "together-touch" : "together";

await audit(
  name,
  async ({ page: host, mark, report }) => {
    const other = await openBrowser();
    let opened = null;
    try {
      const { page: guest, errors } = (opened = await openPage(other, {
        touch,
      }));
      const shot = (page, file) =>
        page.screenshot({ path: resolve(results, `${name}-${file}.png`) });
      const press = (page, locator) =>
        touch ? locator.tap() : locator.click();
      const select = async (page, x, y, z) => {
        await turnTo(page, x, z);
        await levelView(page);
        const [sx, sy] = await screenPoint(page, x, y, z);
        if (touch) await page.touchscreen.tap(sx, sy);
        else await page.mouse.click(sx, sy);
      };
      const walk = async (page, key, ms) => {
        await page.locator("#world canvas").focus();
        await page.keyboard.down(key);
        await page.waitForTimeout(ms);
        await page.keyboard.up(key);
      };
      const lines = (page) =>
        page.evaluate(() =>
          [...document.querySelectorAll("#visitor-talk .talk-history p")].map(
            (p) => p.textContent,
          ),
        );
      const heard = (page, text) =>
        page.waitForFunction(
          (text) =>
            [
              ...document.querySelectorAll("#visitor-talk .talk-history p"),
            ].some((p) => p.textContent.includes(text)),
          text,
          { timeout: 15000 },
        );

      await signIn(host, "visitor", "loom-pass", { touch });
      await signIn(guest, "weaver", "shuttle-pass", { touch });
      await waitFor(host, (t) => t.together?.near.includes("weaver"));
      await waitFor(guest, (t) => t.together?.near.includes("visitor"));
      mark("Two visitors signed in at the same gate each saw the other.");

      // The guest walks; the host sees the same figure where the guest is.
      await walk(guest, "ArrowUp", 1400);
      await waitFor(guest, (t) => t.walkingSpeed === 0);
      const moved = (await telemetry(guest)).position;
      await waitFor(
        host,
        (t, [x, , z]) => {
          const seen = t.together.shown.find((o) => o.name === "weaver");
          return seen && Math.hypot(seen.x - x, seen.z - z) < 0.3;
        },
        moved,
      );
      await shot(host, "seen");
      mark(
        "The guest walked with the arrow keys; the host saw the guest's figure, with its name, arrive where the guest stood.",
      );

      // Selecting the guest's figure opens a conversation with them.
      await select(host, moved[0], moved[1] + 1.15, moved[2]);
      const talk = host.locator("#visitor-talk");
      await talk.waitFor({ state: "visible" });
      assert.equal(await talk.locator("strong").innerText(), "weaver");
      await talk.locator("input").fill("Meet at the carding line");
      await press(
        host,
        talk.getByRole("button", { name: "Send", exact: true }),
      );
      await heard(guest, "visitor: Meet at the carding line");
      assert.equal(await guest.locator("#visitor-talk").isVisible(), true);
      await guest
        .locator("#visitor-talk input")
        .fill("On my way, shit traffic");
      await press(
        guest,
        guest.getByRole("button", { name: "Send", exact: true }),
      );
      await heard(host, "weaver: On my way, **** traffic");
      await heard(guest, "You: On my way, **** traffic");
      await press(host, talk.getByRole("button", { name: "Wave" }));
      await heard(guest, "visitor waves at you.");
      await shot(guest, "heard");
      mark(
        `The host ${touch ? "tapped" : "clicked"} the guest's figure, they exchanged messages (the filtered word starred), and the host waved.`,
      );

      // Follow me: the guest follows the host as the host walks away.
      await press(host, talk.getByRole("button", { name: "Follow me" }));
      await heard(guest, "visitor asks you to follow them.");
      await press(
        guest,
        guest
          .locator("#visitor-talk")
          .getByRole("button", { name: "Follow", exact: true }),
      );
      await waitFor(guest, (t) => t.together.following === "visitor");
      await press(host, host.getByRole("button", { name: "Close the panel" }));
      await walk(host, "ArrowDown", 2600);
      const led = (await telemetry(host)).position;
      await waitFor(
        guest,
        (t, { led, gap }) =>
          Math.hypot(t.position[0] - led[0], t.position[2] - led[2]) <
          gap + 1.2,
        { led, gap: TOGETHER.followGap },
        20000,
      );
      mark("Asked to follow, the guest walked after the host and kept close.");

      // The host calls the cart and boards it; the guest is offered a seat.
      await host.locator("#open-minimap").click();
      await openMore(host, { touch });
      await press(host, host.locator("#call-cart"));
      await press(host, host.locator("#closemap"));
      // The guest stops following and steps aside, out of the host's way.
      await walk(guest, "KeyA", 900);
      await waitFor(guest, (t) => t.together.following === null);
      // The cart drives to the pickup nearest the host and parks there.
      await waitFor(
        host,
        (t) =>
          t.shuttle.phase === "parked" &&
          Math.hypot(t.shuttle.x - t.position[0], t.shuttle.z - t.position[2]) <
            14,
        null,
        120000,
      );
      const cart = (await telemetry(host)).shuttle;
      const at = (x, y, z) => [
        cart.x + x * Math.cos(cart.heading) + z * Math.sin(cart.heading),
        cart.y + y,
        cart.z - x * Math.sin(cart.heading) + z * Math.cos(cart.heading),
      ];
      const sign = at(-0.596, 0.78, 0.1);
      await select(host, ...sign);
      await waitFor(host, (t) => t.shuttle.riding, null, 20000);
      const g = (await telemetry(guest)).position;
      await select(host, g[0], g[1] + 1.1, g[2]);
      await talk.waitFor({ state: "visible" });
      await press(host, talk.getByRole("button", { name: "Offer a seat" }));
      await heard(guest, "visitor offers you a seat in their car.");
      await press(
        guest,
        guest
          .locator("#visitor-talk")
          .getByRole("button", { name: "Ride along" }),
      );
      await waitFor(guest, (t) => t.together.guestOf === "visitor");
      await heard(host, "weaver is riding in your car.").catch(() => {});
      const seated = await telemetry(guest),
        car = (await telemetry(host)).shuttle;
      assert.ok(
        Math.hypot(seated.position[0] - car.x, seated.position[2] - car.z) <
          1.2,
        "the guest sits in the host's car",
      );
      await shot(guest, "riding");
      await shot(host, "passenger");
      report.ride = { guest: seated.position, car };
      mark(
        "Seated in the cart, the host selected the guest and offered a seat; the guest took it and sat in the host's car.",
      );
      // The host drives off from the cart's own console; the guest rides.
      await press(host, host.getByRole("button", { name: "Close the panel" }));
      const consoleKey = async (key) => {
        // The host looks at the car's map by pressing it, as a visitor does.
        if ((await telemetry(host)).fieldOfView > 53) {
          await pressCarMap(host, key, { touch });
          // The view starts closing in a frame or two after the press: aim
          // only once it has, or the wide view is mistaken for a settled one.
          await waitFor(host, (t) => t.fieldOfView < 53, null, 10000);
        }
        await pressCarMap(host, key, { touch });
        await host.waitForTimeout(300);
      };
      const division = DIVISIONS[1];
      await faceCarMap(host);
      await consoleKey("dept/" + division.id);
      await waitFor(host, (t) => t.shuttle.destination !== null, null, 10000);
      await waitFor(
        host,
        (t, c) => Math.hypot(t.shuttle.x - c.x, t.shuttle.z - c.z) > 6,
        car,
        60000,
      );
      // At one moment: the host's car in the host's park, the same car as
      // the guest's park shows it, and where the guest sits.
      const [{ shuttle: away }, aboard] = await Promise.all([
          telemetry(host),
          telemetry(guest),
        ]),
        seen = aboard.together.shown.find((o) => o.name === "visitor").car,
        seat = Math.hypot(
          aboard.position[0] - seen.x,
          aboard.position[2] - seen.z,
        ),
        lag = Math.hypot(seen.x - away.x, seen.z - away.z);
      report.moving = { car: away, seen, guest: aboard.position, seat, lag };
      assert.equal(aboard.together.guestOf, "visitor");
      assert.ok(seat < 0.6, `the guest sits in the car they see (${seat} m)`);
      assert.ok(
        lag < 2,
        `the guest's park shows the host's car (${lag} m off)`,
      );
      await shot(guest, "moving");
      mark(
        "The host chose a floor on the cart's console and drove off; the guest went with the car.",
      );
      await waitFor(host, (t) => t.shuttle.phase === "parked", null, 120000);
      await host.waitForTimeout(800);
      await press(
        guest,
        guest.locator("#visitor-talk").getByRole("button", { name: "Get out" }),
      );
      await waitFor(guest, (t) => !t.together.guestOf);
      // A status line does not open the host's chat; its button shows it
      // unread, and opening the chat shows the line.
      await waitFor(host, (t) => !t.together.panel.open);
      await press(host, host.locator("#open-chat"));
      await heard(host, "weaver got out of your car.");
      mark(
        "Where the car parked, the guest got out beside it; the host was told.",
      );
      report.guestLines = await lines(guest);
      report.hostLines = await lines(host);
      if (errors.length) throw Error("Guest page errors: " + errors.join("; "));
    } catch (error) {
      // What the guest saw when it went wrong, beside the host's frame.
      if (opened) {
        await opened.page
          .screenshot({ path: resolve(results, `${name}-failure-guest.png`) })
          .catch(() => {});
        report.guest = (
          await telemetry(opened.page).catch(() => null)
        )?.together;
        report.guestErrors = opened.errors;
      }
      throw error;
    } finally {
      await other.close();
    }
  },
  { touch },
);
