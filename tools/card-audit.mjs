// The ID card and its reader, in a real browser: the park issues the ribbon
// colour from the account's package, a floor door opens only after the card
// has been carried to the reader and read, and a floor that is not on the
// pass is refused at the reader. Add --finger to select by touch.
//
// It starts a park of its own, on its own port, with two accounts and one
// ribbon colour set by the server, so that it can show what the park controls.
// It serves the audit build when there is one (`npm run audits card
// card-touch` makes it), otherwise `dist/`.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { CARDS } from "../core/identity.js";
import { readerFace } from "../core/door-reader.js";
import { verifier } from "../server/auth.js";
import { siteOf } from "../shared/site.js";
import { deskPassword, parkDesk } from "./park-desk.mjs";

const touch = process.argv.includes("--finger"),
  name = touch ? "card-touch" : "card",
  site = siteOf(),
  port = process.env.PARK_CARD_AUDIT_PORT || "4185",
  // A colour the park's own table does not use, to show the server sets it.
  STUDENT_RIBBON = "#5b3fa0";
assert.notEqual(STUDENT_RIBBON, CARDS.student.colour);

// The made-up numbers visitors are told to send money to, and the password
// of this park's desk.
const PAY_NUMBER = "01700000000",
  NAGAD_NUMBER = "01700000001",
  desk = deskPassword();

// Test accounts for this run only: every floor for one, and for the other a
// pass that does not include C0F1, the door a visitor faces on arrival.
const folder = mkdtempSync(join(tmpdir(), "park-card-")),
  passwords = {
    visitor: randomBytes(12).toString("hex"),
    student: randomBytes(12).toString("hex"),
  };
writeFileSync(
  join(folder, "accounts.json"),
  JSON.stringify([
    {
      username: "visitor",
      ...verifier(passwords.visitor),
      grants: site.floors.map((floor) => floor.id),
      package: "visitor",
      addons: ["cart"],
    },
    {
      username: "student",
      ...verifier(passwords.student),
      grants: [2],
      package: "student",
    },
  ]),
);
const server = spawn(process.execPath, ["server/start.js"], {
  stdio: "ignore",
  env: {
    ...process.env,
    PORT: port,
    PARK_FILES: existsSync("dist-audit/index.html") ? "dist-audit" : "dist",
    PARK_ACCOUNTS: join(folder, "accounts.json"),
    PARK_RIBBONS: "student=" + STUDENT_RIBBON,
    // No free sample floor here, so that C0F1 is not on the student's pass.
    PARK_FREE_FLOORS: "none",
    // The cart is an add-on with a price here: one account has it, one not.
    PARK_CART_PRICE: "30",
    // Where the money is sent, a made-up number. The prices are the park's own: 20, 100 and 500 for a month.
    PARK_BKASH: PAY_NUMBER,
    PARK_NAGAD: NAGAD_NUMBER,
    PARK_ADMIN_PASSWORD: desk,
    // Kept in memory: nothing is left after the run.
    PARK_DATABASE_URL: "memory",
    // The machine's own settings file must not leak into the audit.
    PARK_ENV_FILE: "",
  },
});
// The kit reads where the park is when it is loaded.
process.env.PARK_URL = `http://127.0.0.1:${port}`;
const {
  audit,
  checkCloseIcon,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  turnTo,
  waitFor,
} = await import("./kit.mjs");

// The door of a ground floor, at the height of its sign, in the world.
const doorOf = (building) => {
  const d = site.building(building);
  const [x, y, z] = readerFace();
  return [d.x + x, y, d.z + z];
};
const rgb = (hex) =>
  `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

try {
  for (let i = 0; ; i++) {
    if (
      await fetch(origin + "/api/health").then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (i > 80) throw Error("The card audit's own park did not start");
    await new Promise((done) => setTimeout(done, 250));
  }
  // A coupon the park has given out.
  const park = await parkDesk(origin, desk);
  await park.coupon({
    code: "EID25",
    kind: "percent",
    value: 25,
    plans: ["campus"],
    limit: 0,
    until: null,
  });
  await audit(
    name,
    async ({ page, mark, report }) => {
      const { cards } = await (await fetch(origin + "/api/config")).json(),
        select = async (point) => {
          await turnTo(page, point[0], point[2]);
          const [x, y] = await screenPoint(page, ...point);
          if (!touch) await page.mouse.move(x, y, { steps: 2 });
          if (touch) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
        },
        shot = (file) =>
          page.screenshot({ path: resolve(results, `${name}-${file}.png`) }),
        worn = async (kind) => {
          await waitFor(page, (t) => t.avatarReady);
          assert.equal((await telemetry(page)).card.ribbon, cards[kind].colour);
          assert.equal(
            await page
              .locator("#id-card .id-chip")
              .evaluate((node) => getComputedStyle(node).backgroundColor),
            rgb(cards[kind].colour),
          );
          assert.match(
            await page.locator("#id-card").innerText(),
            new RegExp(cards[kind].label),
          );
        };
      assert.equal(cards.student.colour, STUDENT_RIBBON);
      assert.equal(cards.visitor.colour, CARDS.visitor.colour);
      mark("The server's own ribbon colour for students reached the browser.");

      // A visitor's package: the visitor ribbon, and every floor on the pass.
      await signIn(page, "visitor", passwords.visitor, { touch });
      await worn("visitor");
      if (touch) {
        assert.ok(
          await page.locator("#id-card").evaluate((card) => {
            const pass = card.querySelector("small");
            const label = pass.textContent;
            try {
              pass.textContent = "Every production floor and every campus";
              return card.scrollWidth <= card.clientWidth;
            } finally {
              pass.textContent = label;
            }
          }),
          "the long pass label wraps inside the touch card",
        );
        mark("A long pass label fit the compact touch ID card.");
      }
      const cartHidden = () =>
        page.locator("#call-cart").evaluate((node) => node.hidden);
      assert.equal(await cartHidden(), false, "this account has the cart");
      mark(
        "The visitor was issued the visitor ribbon; it is not theirs to choose.",
      );
      const d = site.building(1);
      await select(doorOf(1));
      // The reader's line goes by itself after a few seconds: take it as said.
      const granted = page
        .locator("#access-note")
        .filter({ hasText: "Access granted" })
        .innerText({ timeout: 60000 });
      await waitFor(page, (t) => t.card.active, null, 60000);
      await page.waitForTimeout(330);
      await shot("tap");
      await waitFor(
        page,
        (t) => t.card.taps === 1 && t.card.last === "granted",
      );
      await shot("granted");
      assert.match(
        await granted,
        /C0F1 · Raw fiber store.*on your pass. Access granted./,
        "the reader's answer is shown without stopping the visitor",
      );
      assert.equal(await page.locator("#access-dialog").isVisible(), false);
      await waitFor(page, (t) => t.doorOpen > 0.9);
      const at = (await telemetry(page)).position;
      assert.ok(
        Math.hypot(at[0] - d.x - 1.32, at[2] - d.z - 13.6) < 0.4,
        "the visitor stands in the doorway, beside the reader, to tap",
      );
      report.granted = (await telemetry(page)).card;
      // The floor's guard stands outside the door and acted on the same tap.
      const letIn = (await telemetry(page)).floorGuard;
      assert.equal(letIn?.code, "C0F1");
      assert.equal(letIn.visible, true);
      assert.equal(letIn.checks, 1);
      assert.equal(letIn.turningAway, false);
      assert.ok(
        Math.hypot(letIn.x - d.x + 2.55, letIn.z - d.z - 13.75) < 0.05,
        "the guard keeps his post beside the door when the pass is good",
      );
      mark(
        "At C0F1 the visitor walked to the reader, presented the card, was read and the door opened.",
      );

      if (!touch) {
        // The same door by keyboard, as a visitor standing before it would:
        // step back until the door has shut behind nobody, then E on the door.
        await page.keyboard.down("KeyS");
        await waitFor(page, (t, z) => t.position[2] > z, d.z + 16.4);
        await page.keyboard.up("KeyS");
        await waitFor(page, (t) => !(t.doorOpen > 0.05), null, 20000);
        await turnTo(page, d.x, d.z + 13.14);
        await page.keyboard.press("KeyE");
        await waitFor(
          page,
          (t) => t.card.taps === 2 && t.card.last === "granted",
        );
        await waitFor(page, (t) => t.doorOpen > 0.9);
        mark(
          "By keyboard, E on the door walked the visitor to the reader, presented the card again and the door opened.",
        );
      }

      // A student's package: the ribbon the server set, and a pass without C0F1.
      await signIn(page, "student", passwords.student, { touch });
      await worn("student");
      mark("The student account was issued the student ribbon the server set.");
      assert.equal(await cartHidden(), true);
      mark(
        "The cart, priced as an add-on, was offered to the account that has it and not to the one without.",
      );
      await select(doorOf(1));
      await waitFor(page, (t) => t.card.active, null, 60000);
      await waitFor(
        page,
        (t) => t.card.taps === 1 && t.card.last === "refused",
      );
      // The refusal opens a dialog: what the door is and what the pass covers.
      const refusal = page.locator("#access-dialog");
      await refusal.waitFor({ state: "visible" });
      await checkCloseIcon(refusal.locator("#access-close"));
      assert.ok(
        await refusal
          .locator("#access-checkout")
          .evaluate(
            (button) =>
              button.clientWidth > 44 &&
              button.scrollWidth <= button.clientWidth,
          ),
      );
      await shot("refused");
      const said = await refusal.innerText();
      assert.match(said, /C0F1 · Raw fiber store/i);
      assert.match(
        said,
        /Not on your pass. The floor guard turns you away and the door stays shut./,
      );
      assert.match(said, /Student card · student/);
      assert.match(said, /Your pass covers 1 of 64 floors./);
      const press = (selector) =>
          touch ? page.locator(selector).tap() : page.locator(selector).click(),
        // Step back from the reader, far enough to select the door again.
        stepBack = async () => {
          await page.keyboard.down("KeyS");
          await waitFor(page, (t, z) => t.position[2] > z, d.z + 16);
          await page.keyboard.up("KeyS");
        };
      const before = await telemetry(page);
      assert.equal(before.doorOpen, null, "a refused door stays shut");
      report.refused = before.card;
      // The guard steps from his post into the doorway, between the visitor
      // and the door, and goes back to his post when he has made his point.
      await waitFor(
        page,
        (t, door) =>
          t.floorGuard?.turningAway &&
          Math.hypot(
            t.floorGuard.x - door[0] + 0.95,
            t.floorGuard.z - door[1] - 13.75,
          ) < 0.05,
        [d.x, d.z],
      );
      await shot("guard-turns-away");
      report.guard = (await telemetry(page)).floorGuard;
      assert.equal(report.guard.code, "C0F1");
      assert.equal(report.guard.checks, 1);
      mark(
        "At C0F1, which is not on that pass, the reader refused the card, the floor guard stepped into the doorway and the door stayed shut.",
      );

      // The checkout is offered there: the item, who it is for, the park's
      // price, and where to send the money.
      assert.match(
        await page.locator("#access-checkout").innerText(),
        /^Get access$/i,
      );
      await press("#access-checkout");
      await page.locator("#access-order").waitFor({ state: "visible" });
      const order = await page.locator("#access-order").innerText();
      assert.match(order, /Access to C0F1 · Raw fiber store/);
      assert.match(order, /student, Student card/);
      // The three passes and their prices; this floor is chosen first.
      assert.deepEqual(
        (await page.locator("#access-plans label").allInnerTexts()).map(
          (text) => text.replace(/\s+/g, " ").trim(),
        ),
        [
          "C0F1 only BDT 20",
          "Every floor of Works Tour park (64 floors) BDT 100",
          "Every campus and floor BDT 500",
        ],
      );
      assert.match(order, /BDT 20 for one month/);
      assert.match(
        order,
        new RegExp(`Send BDT 20 by Send Money to ${PAY_NUMBER} with bKash`),
      );
      // The whole campus instead: the order follows the choice.
      await press('#access-plans label:has-text("Every floor of")');
      assert.match(
        await page.locator("#access-order").innerText(),
        /Access to every floor of Works Tour park[\s\S]*BDT 100 for one month[\s\S]*Send BDT 100 by Send Money/,
      );
      // A coupon that does not exist says so; the park's coupon lowers the
      // price, and the amount to send follows it.
      await page.locator("#access-coupon").fill("nosuch");
      await press("#access-apply");
      await page.waitForFunction(() =>
        /no such coupon/.test(
          document.querySelector("#access-coupon-note").textContent,
        ),
      );
      await page.locator("#access-coupon").fill("eid25");
      await press("#access-apply");
      await page.waitForFunction(
        () =>
          document.querySelector("#access-coupon-note").textContent ===
          "EID25 takes BDT 25 off.",
      );
      assert.match(
        await page.locator("#access-order").innerText(),
        /BDT 75 for one month, down from BDT 100[\s\S]*Send BDT 75 by Send Money to 01700000000 with bKash/,
      );
      // A transaction ID that cannot be one is turned away, with the reason.
      await page.locator("#access-transaction").fill("12");
      await press("#access-pay");
      await page.waitForFunction(() =>
        /6 to 20 letters and digits/.test(
          document.querySelector("#access-answer").textContent,
        ),
      );
      assert.deepEqual(await park.payments(), []);
      // The wallet used and the ID from its message.
      await press('#access-modes label:has-text("Nagad")');
      await page.locator("#access-transaction").fill("7k2m9q4x");
      await shot("checkout");
      await press("#access-pay");
      const waiting = page.locator("#access-waiting");
      await waiting.waitFor({ state: "visible" });
      await checkCloseIcon(waiting.locator("#access-done"));
      assert.match(
        await waiting.innerText(),
        /Waiting for the park to check[\s\S]*Nagad transaction 7K2M9Q4X/,
      );
      await shot("waiting");
      await press("#access-done");
      await refusal.waitFor({ state: "hidden" });
      mark(
        "The checkout told the visitor where to send the money, refused an impossible transaction ID, and took a real-looking one to be checked.",
      );

      // The guard is a person like any other: selecting him starts a
      // conversation, and he says why he cannot let this pass in.
      await waitFor(page, (t) => !t.floorGuard.turningAway, null, 20000);
      const guardAt = [d.x - 2.55, 1.35, d.z + 13.75];
      await turnTo(page, guardAt[0], guardAt[2]);
      await page.waitForTimeout(650);
      await select(guardAt);
      const radio = page.locator("#crew-radio");
      await radio.waitFor({ state: "visible", timeout: 20000 });
      assert.equal(
        await radio.locator("strong").innerText(),
        "Floor security guard",
      );
      await radio.locator("input").fill("Can I go in?");
      const send = radio.getByRole("button", { name: "Send", exact: true });
      await (touch ? send.tap() : send.click());
      await page.waitForFunction(() =>
        /not on your pass, so I cannot let you in/.test(
          document.querySelector(".radio-history").textContent,
        ),
      );
      await shot("guard-answers");
      const end = radio.getByRole("button", { name: "End conversation" });
      await (touch ? end.tap() : end.click());
      await radio.waitFor({ state: "hidden" });
      // Face the door again, as the visitor was before turning to the guard.
      await turnTo(page, d.x, d.z + 13.14);
      mark(
        "Selected at C0F1's door, the floor guard answered that the floor is not on the student's pass.",
      );

      // Waiting is not access: the same card is refused again, and the
      // dialog now says the payment is waiting.
      await stepBack();
      await select(doorOf(1));
      await waitFor(
        page,
        (t) => t.card.taps === 2 && t.card.last === "refused",
        null,
        60000,
      );
      await waiting.waitFor({ state: "visible" });
      assert.equal((await telemetry(page)).doorOpen, null);
      // The park checks its statement and verifies the request.
      const [asked] = await park.payments();
      assert.deepEqual(
        [asked.id, asked.state, asked.username, asked.plan, asked.price],
        ["P0001", "pending", "student", "campus", 75],
      );
      assert.deepEqual([asked.mode, asked.transaction], ["Nagad", "7K2M9Q4X"]);
      await park.verify("P0001");
      await press("#access-check");
      await page.waitForFunction(
        () =>
          document.querySelector("#access-state").textContent ===
          "Paid and verified",
      );
      assert.match(
        await waiting.innerText(),
        /Every floor of Works Tour park \(64 floors\) is on your pass until \d+ \w+ \d{4}/,
      );
      await shot("verified");
      await press("#access-done");
      await refusal.waitFor({ state: "hidden" });
      assert.match(
        await page.locator("#id-card").innerText(),
        /Pass for 64 floors/,
      );
      // And now the card opens the door.
      await stepBack();
      await select(doorOf(1));
      await waitFor(
        page,
        (t) => t.card.taps === 3 && t.card.last === "granted",
        null,
        60000,
      );
      await waitFor(page, (t) => t.doorOpen > 0.9);
      const admitted = (await telemetry(page)).floorGuard;
      assert.equal(admitted.checks, 3);
      assert.equal(admitted.turningAway, false);
      // His entry log: refused, refused again while the payment waited, then
      // let in, each at C0F1.
      assert.deepEqual(
        admitted.log.map((entry) => [entry.floor, entry.granted]),
        [
          ["C0F1", false],
          ["C0F1", false],
          ["C0F1", true],
        ],
      );
      mark(
        "Still refused while the payment waited; once the park verified it with its own tool the floor was on the pass and the door opened.",
      );
    },
    { touch, asTyped: true },
  );
} finally {
  server.kill();
  rmSync(folder, { recursive: true, force: true });
}
