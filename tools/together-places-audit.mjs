// Visiting together beyond the grounds, in two browsers signed in as two
// visitors. --floor: both go through C0F1's door and meet inside; one mutes,
// unmutes and reports the other. --road: one calls a car to another campus,
// offers the other a seat before it comes, and they ride the road together
// and arrive in the same car. Add --finger to select by direct touch.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  enterFloor,
  openBrowser,
  openPage,
  origin,
  results,
  screenPoint,
  signIn,
  telemetry,
  turnTo,
  waitFor,
  logOutFromLanding,
  enterPark,
} from "./kit.mjs";
import { juteCamera as aimWithPointer } from "./jute-camera.mjs";
import { WORLD } from "../core/world.js";
import { siteOf } from "../shared/site.js";
import { parkDesk } from "./park-desk.mjs";

const touch = process.argv.includes("--finger"),
  road = process.argv.includes("--road"),
  name = `together-${road ? "road" : "floor"}${touch ? "-touch" : ""}`;

const press = (locator) => (touch ? locator.tap() : locator.click());
const shot = (page, file) =>
  page.screenshot({ path: resolve(results, `${name}-${file}.png`) });
async function point(page, x, y, z) {
  const [sx, sy] = await screenPoint(page, x, y, z);
  if (touch) await page.touchscreen.tap(sx, sy);
  else await page.mouse.click(sx, sy);
}
async function select(page, x, y, z) {
  await turnTo(page, x, z);
  await point(page, x, y, z);
}
const heard = (page, text, timeout = 15000) =>
  page.waitForFunction(
    (text) =>
      [...document.querySelectorAll("#visitor-talk .talk-history p")].some(
        (p) => p.textContent.includes(text),
      ),
    text,
    { timeout },
  );
const talk = (page) => page.locator("#visitor-talk");
const button = (page, label) =>
  talk(page).getByRole("button", { name: label, exact: true });
async function send(page, text) {
  await talk(page).locator("input").fill(text);
  await press(button(page, "Send"));
}
// Select the other visitor's figure, wherever they stand.
async function meet(page, other) {
  const [x, y, z] = (await telemetry(other)).position;
  await select(page, x, y + 1.15, z);
  await talk(page).waitFor({ state: "visible" });
}

// Walk to a point of open floor by selecting it.
async function goTo(page, x, z) {
  const y = (await telemetry(page)).position[1];
  await point(page, x, y + 0.01, z);
  await waitFor(
    page,
    (t, [x, z]) =>
      t.walkingSpeed === 0 &&
      Math.hypot(t.position[0] - x, t.position[2] - z) < 0.45,
    [x, z],
    20000,
  );
}

async function onFloor({ host, guest, mark, report }) {
  await signIn(host, "visitor", "loom-pass", { touch });
  await signIn(guest, "weaver", "shuttle-pass", { touch });
  const floor = siteOf("park").floors[0];
  const stand = await enterFloor(host, floor, { touch });
  // Each walks to clear floor inside by selecting it: the host 5.2 m in,
  // the guest 3.4 m in on the other side of the aisle, clear of the door
  // leaf. Off the threshold, since in
  // the host's park that door is shut and stands between them.
  const [x, , z] = (await telemetry(host)).position;
  await goTo(host, x + 0.6, z - 5.2);
  // From the people list the guest goes to the host, who is inside C0F1:
  // the walk ends at that floor's door, where the pass is read as always.
  await press(guest.locator("#open-people"));
  const row = guest.locator('#people-panel [data-person="visitor"]');
  await row.waitFor();
  assert.match(await row.innerText(), /This campus, inside a floor/);
  await press(row);
  await press(button(guest, "Go to them"));
  await heard(guest, "Walking to the door of visitor's floor.");
  await waitFor(
    guest,
    (t, [x, z]) =>
      t.walkingSpeed === 0 &&
      Math.hypot(t.position[0] - x, t.position[2] - z) < 0.8,
    [stand[0], stand[2]],
    90000,
  );
  await shot(guest, "at-door");
  await press(button(guest, "Close the panel"));
  mark(
    "The guest chose the host in the people list and Go to them: the guest walked from the gate to C0F1's door, where the pass is read.",
  );
  await enterFloor(guest, floor);
  await goTo(guest, x - 1.2, z - 3.4);
  await waitFor(host, (t) => t.together.near.includes("weaver"));
  await waitFor(guest, (t) => t.together.near.includes("visitor"));
  mark(
    `Both visitors went through C0F1's door, the reader selected by ${touch ? "touch" : "an off-center click"} and the arrow key; inside, each saw the other.`,
  );

  const [gx, , gz] = (await telemetry(guest)).position;
  await turnTo(host, gx, gz);
  await shot(host, "before-meeting");
  await meet(host, guest);
  await send(host, "Hello on C0F1");
  await heard(guest, "visitor: Hello on C0F1");
  await shot(host, "met");
  mark("On the floor the host selected the guest and their message arrived.");

  // Muted, the guest hears nothing more from the host; unmuted, they do.
  await press(button(guest, "More"));
  await press(button(guest, "Mute"));
  await heard(guest, "You muted them.");
  const before = (await telemetry(guest)).together.received;
  await send(host, "Can you hear me?");
  await heard(host, "You: Can you hear me?");
  await guest.waitForTimeout(2500);
  const muted = await telemetry(guest);
  assert.equal(muted.together.received, before, "a muted message arrived");
  assert.equal(
    await talk(guest).getByText("Can you hear me?").count(),
    0,
    "a muted message was shown",
  );
  await press(button(guest, "More"));
  await press(button(guest, "Unmute"));
  await send(host, "Back again");
  await heard(guest, "visitor: Back again");
  mark(
    "Muted, the guest received nothing of the host's next message; unmuted, the following one arrived.",
  );

  // A report is kept for the administrator, and mutes the visitor.
  await press(button(guest, "More"));
  await press(button(guest, "Report"));
  await heard(guest, "Reported to the park, and muted.");
  await shot(guest, "reported");
  const park = await parkDesk(origin, process.env.PARK_AUDIT_DESK),
    reports = await park.reports();
  assert.ok(
    reports.some((r) => r.from === "weaver" && r.who === "visitor"),
    "the report was not logged",
  );
  await send(host, "Still there?");
  await heard(host, "You: Still there?");
  await guest.waitForTimeout(2500);
  assert.equal(await talk(guest).getByText("Still there?").count(), 0);
  report.reports = reports.length;
  mark(
    "The guest reported the host: the report was logged for the administrator and the host was muted.",
  );
  // The next audit brings the same two accounts to the same park.
  await guest.evaluate(() =>
    fetch("/api/presence/mute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ who: "visitor", on: false }),
    }),
  );
}

async function onRoad({ host, guest, mark, report }) {
  // Both sign in at the public entrance, so both start at the visitor centre.
  const source = siteOf(WORLD.arrival.slug),
    destination = siteOf("jute-mill");
  for (const [page, user, pass] of [
    [host, "visitor", "loom-pass"],
    [guest, "weaver", "shuttle-pass"],
  ]) {
    await page.goto(origin);
    await logOutFromLanding(page);
    await press(page.locator("#open-signin"));
    await page.locator("#username").fill(user);
    await page.locator("#password").fill(pass);
    await press(page.locator("#enter"));
    await enterPark(page, { touch });
    await waitFor(page, (t) => t.position.length === 3, null, 45000);
  }
  // Both start at the pedestrian approach. The guest goes ahead through the
  // people's lane and stands aside; the host follows, so neither is in the
  // lane, between the other and the place they press, when the car comes.
  const lane = [source.entryApproach.x, source.gate.z + 1.1];
  await goTo(guest, ...lane);
  await goTo(guest, lane[0] - 1.2, source.gate.z - 3);
  await goTo(host, ...lane);
  await waitFor(host, (t) => t.together.near.includes("weaver"));

  // The host calls the car to the Jute mill from the atlas.
  await press(host.locator("#open-minimap"));
  await press(host.locator("#atlas [data-map-directory-toggle]"));
  await host.locator("#atlas [data-map-search]").fill(destination.slug);
  await press(
    host.locator(
      `#atlas [data-map-directory] [data-pick-campus="${destination.slug}"]`,
    ),
  );
  await press(host.locator("#atlas [data-map-visit]"));
  await waitFor(
    host,
    (t, slug) =>
      t.regional?.phase === "pickup" && t.regional.destination === slug,
    destination.slug,
  );

  // While the car comes, the host offers the guest the other seat.
  await meet(host, guest);
  await press(button(host, "Offer a seat"));
  await heard(guest, "visitor offers you a seat in their car.");
  await press(button(guest, "Ride along"));
  await waitFor(guest, (t) => t.together.guestOf === "visitor");
  await waitFor(host, (t) => t.together.offers.length === 0);
  await press(button(host, "Close the panel"));
  mark(
    "While the car came, the host offered the guest a seat and the guest took it; the guest walks with the host until the host is in the car.",
  );

  // The host walks to the curb; the guest goes with them.
  const near = source.carts.pickupPoint(0);
  await waitFor(host, (t) => t.shuttle.stop === 0, null, 60000);
  await point(host, near.curbX, 0, near.curbZ);
  await waitFor(
    host,
    (t, [x, z]) =>
      t.walkingSpeed === 0 &&
      Math.hypot(t.position[0] - x, t.position[2] - z) < 0.4,
    [near.curbX, near.curbZ],
    60000,
  );
  const [hx, , hz] = (await telemetry(host)).position;
  await waitFor(
    guest,
    (t, [x, z]) => Math.hypot(t.position[0] - x, t.position[2] - z) < 4.5,
    [hx, hz],
    30000,
  );
  mark("The guest followed the host to the curb.");

  const marker = [
    near.bayX - 0.596 * Math.cos(near.heading) + 0.1 * Math.sin(near.heading),
    0.8,
    near.bayZ + 0.596 * Math.sin(near.heading) + 0.1 * Math.cos(near.heading),
  ];
  await (
    await aimWithPointer(host, touch)
  )(...marker);
  await point(host, ...marker);
  await waitFor(host, (t) => t.shuttle.riding);
  await waitFor(guest, (t) => t.together.aboard, null, 15000);
  await waitFor(host, (t) => t.regional?.phase === "road", null, 60000);
  await waitFor(guest, (t) => t.together.road, null, 15000);
  mark(
    "The host boarded; the guest took the seat beside them and the car left the gate for the road.",
  );

  // Halfway, the guest is in the host's car on the same road.
  await waitFor(
    host,
    (t) => t.regional.distance > t.regional.total / 2,
    null,
    400000,
  );
  const [h, g] = await Promise.all([telemetry(host), telemetry(guest)]);
  const seen = g.together.shown.find((o) => o.name === "visitor");
  assert.equal(g.together.guestOf, "visitor");
  assert.ok(seen?.car, "the guest does not see the host's car");
  const seat = Math.hypot(
    g.position[0] - seen.car.x,
    g.position[2] - seen.car.z,
  );
  assert.ok(seat < 0.6, `the guest is ${seat} m from the car they see`);
  // The guest looks the way the car is going, as a passenger does.
  const facing = Math.abs(
    Math.atan2(
      Math.sin(g.heading - h.shuttle.heading),
      Math.cos(g.heading - h.shuttle.heading),
    ),
  );
  assert.ok(facing < 0.5, `the guest faces ${facing} rad off the road`);
  report.halfway = { host: h.regional, seat, facing };
  await shot(guest, "guest-road");
  await shot(host, "host-road");
  mark(
    `Halfway along ${Math.round(h.regional.total)} m, the guest sat in the host's car and saw the same road.`,
  );

  // Arriving, both are at the Jute mill gate, the guest in the host's car.
  await waitFor(
    host,
    (t, slug) => t.campus === slug && t.shuttle.riding,
    destination.slug,
    400000,
  );
  await waitFor(
    guest,
    (t, slug) =>
      t.campus === slug &&
      t.together.guestOf === "visitor" &&
      t.together.aboard,
    destination.slug,
    60000,
  );
  const [ah, ag] = await Promise.all([telemetry(host), telemetry(guest)]);
  assert.equal(
    ag.shuttle.riding,
    false,
    "the guest boarded a car of their own",
  );
  assert.ok(
    Math.hypot(ag.position[0] - ah.shuttle.x, ag.position[2] - ah.shuttle.z) <
      1.2,
    "the guest is not in the host's car at the gate",
  );
  await heard(host, "weaver is riding in your car.", 20000).catch(() => {});
  await shot(guest, "arrived");
  mark(
    "Both arrived at the Jute mill gate: the host aboard the car, the guest beside them in it, not in a car of their own.",
  );
}

await audit(
  name,
  async ({ page: host, mark, report }) => {
    const other = await openBrowser();
    try {
      const { page: guest, errors } = await openPage(other, { touch });
      await (road ? onRoad : onFloor)({ host, guest, mark, report }).catch(
        async (error) => {
          await shot(guest, "failure-guest").catch(() => {});
          report.guest = (await telemetry(guest).catch(() => null))?.together;
          throw error;
        },
      );
      if (errors.length) throw Error("Guest page errors: " + errors.join("; "));
    } finally {
      await other.close();
    }
  },
  { touch },
);
