// Visiting together as multiplayer games have it, in two browsers signed in
// as two visitors at the same gate: the people list, a group formed by
// invitation with its own channel, the Nearby channel with a speech bubble
// over the speaker, an emote, an offer arriving as a notice while another
// tab shows, leaving the group, do not disturb, block and unblock, and the
// window and list at phone size. Add --finger to do it all by direct touch.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  audit,
  openBrowser,
  origin,
  openPage,
  results,
  signIn,
  telemetry,
  turnTo,
  waitFor,
} from "./kit.mjs";

const touch = process.argv.includes("--finger"),
  name = `together-social${touch ? "-touch" : ""}`;

const press = (locator) => (touch ? locator.tap() : locator.click());
const shot = (page, file) =>
  page.screenshot({ path: resolve(results, `${name}-${file}.png`) });
const talk = (page) => page.locator("#visitor-talk");
const people = (page) => page.locator("#people-panel");
const inTalk = (page, label) =>
  talk(page).getByRole("button", { name: label, exact: true });
const tab = (page, label) =>
  press(talk(page).getByRole("tab", { name: label }));
const heard = (page, text, timeout = 15000) =>
  page.waitForFunction(
    (text) =>
      [...document.querySelectorAll("#visitor-talk .talk-history p")].some(
        (p) => p.textContent.includes(text),
      ),
    text,
    { timeout },
  );
async function send(page, text) {
  await talk(page).locator("input").fill(text);
  await press(inTalk(page, "Send"));
}
async function face(page, other) {
  const [x, , z] = (await telemetry(other)).position;
  await turnTo(page, x, z);
}

async function together({ host, guest, mark, report }) {
  await signIn(host, "visitor", "loom-pass", { touch });
  await signIn(guest, "weaver", "shuttle-pass", { touch });
  await waitFor(host, (t) => t.together?.near.includes("weaver"));
  await waitFor(guest, (t) => t.together?.near.includes("visitor"));
  // The guest steps away from the gate with the arrow key, so the two do
  // not stand on one spot.
  await guest.locator("#world canvas").focus();
  await guest.keyboard.down("ArrowUp");
  await guest.waitForTimeout(1500);
  await guest.keyboard.up("ArrowUp");
  await waitFor(guest, (t) => t.walkingSpeed === 0);

  // The people list: who is near, how far, the connection, the count.
  await waitFor(host, () =>
    document.querySelector("#open-people .count:not([hidden])"),
  ).catch(() => {});
  assert.equal(await host.locator("#open-people .count").innerText(), "1");
  await press(host.locator("#open-people"));
  await people(host).waitFor({ state: "visible" });
  const row = people(host).locator('[data-person="weaver"]');
  await row.waitFor();
  assert.match(await row.innerText(), /weaver[\s\S]*\d+ m away/);
  assert.match(
    await people(host).locator(".people-link").innerText(),
    /^Connected · \d+ ms · Available$/,
  );
  await shot(host, "people");
  mark(
    "The people button counted one visitor nearby; its list showed them with their distance and the connection.",
  );

  // From their row to a private conversation, and an invitation.
  await press(row);
  await talk(host).waitFor({ state: "visible" });
  assert.equal(await talk(host).locator("strong").innerText(), "weaver");
  await press(inTalk(host, "Invite to group"));
  await heard(guest, "visitor invites you to their group.");
  await shot(guest, "invited");
  await press(inTalk(guest, "Accept"));
  await waitFor(host, (t) => t.together.group?.members.includes("weaver"));
  await waitFor(guest, (t) => t.together.group?.leader === "visitor");
  await heard(guest, "You joined their group.");
  // While the host types, the guest sees it; sent, the line goes.
  await talk(host).locator("input").fill("Shall we meet");
  await waitFor(
    guest,
    (t) => t.together.panel.typingShown === "visitor is typing…",
  );
  await shot(guest, "typing");
  await press(inTalk(host, "Send"));
  await heard(guest, "visitor: Shall we meet");
  await waitFor(guest, (t) => t.together.panel.typingShown === null);
  mark(
    'From the list the host opened a conversation and invited the guest; the guest accepted and both were in one group, the host leading. As the host typed, the guest saw "visitor is typing…", gone once it was sent.',
  );

  // The group's own channel.
  await tab(host, "Group");
  await send(host, "Group hello");
  await waitFor(guest, (t) =>
    t.together.panel.tabs.some((k) => k.key === "group" && k.unread > 0),
  );
  await tab(guest, "Group");
  await heard(guest, "visitor: Group hello");
  mark(
    "The host wrote in the Group tab; the guest saw it counted unread on their Group tab, then read it there.",
  );

  // Nearby: words in the window and a bubble over the speaker; an emote.
  await face(guest, host);
  await tab(host, "Nearby");
  await send(host, "Hello everyone");
  await waitFor(
    guest,
    (t) => t.together.shown.find((o) => o.name === "visitor")?.bubble,
  );
  await shot(guest, "bubble");
  await tab(guest, "Nearby");
  await heard(guest, "visitor: Hello everyone");
  await face(host, guest);
  await press(inTalk(guest, "Clap"));
  await heard(host, "weaver claps.");
  await waitFor(
    host,
    (t) => t.together.shown.find((o) => o.name === "weaver")?.bubble,
  );
  await shot(host, "emote");
  mark(
    "In the Nearby tab the host's words showed in a bubble over the host's figure and in the guest's window; the guest's clap showed over the guest.",
  );

  // An offer while the guest's window shows another tab comes as a notice.
  await tab(guest, "Group");
  await tab(host, "weaver");
  await press(inTalk(host, "Follow me"));
  const notice = guest
    .locator("#together-toasts")
    .getByRole("button", { name: "Follow", exact: true });
  await notice.waitFor();
  await shot(guest, "notice");
  await press(notice);
  await waitFor(guest, (t) => t.together.following === "visitor");
  assert.equal((await telemetry(guest)).together.panel.toasts, 0);
  mark(
    "The host asked the guest to follow while the guest read the Group tab; it came as a notice, and its Follow button started following.",
  );

  // Leaving the group tells the other member, and the group is gone.
  await press(guest.locator("#open-people"));
  await press(
    people(guest).getByRole("button", { name: "Leave group", exact: true }),
  );
  await waitFor(host, (t) => t.together.group === null);
  await tab(host, "Group");
  await heard(host, "weaver left the group.");
  mark(
    "The guest left the group from the people list; the host was told and the group of one ended.",
  );

  // Do not disturb holds back messages from outside the group.
  await people(guest).locator('select[name="status"]').selectOption("busy");
  await waitFor(guest, (t) => t.together.status === "busy");
  await guest.waitForTimeout(600);
  await tab(host, "weaver");
  await send(host, "Are you there?");
  await heard(host, "That visitor is not available.");
  await people(guest)
    .locator('select[name="status"]')
    .selectOption("available");
  await guest.waitForTimeout(600);
  await send(host, "Now?");
  await heard(guest, "visitor: Now?");
  mark(
    "Set to do not disturb, the guest received nothing from the host, who was told; available again, the next message arrived.",
  );

  // A block hides each from the other; unblocking brings them back.
  await press(inTalk(host, "More"));
  await press(inTalk(host, "Block"));
  await heard(host, "You blocked them.");
  await waitFor(guest, (t) => !t.together.near.includes("visitor"));
  await waitFor(host, (t) => !t.together.near.includes("weaver"));
  await press(host.locator("#open-people"));
  const unblock = people(host).getByRole("button", {
    name: "Unblock weaver",
  });
  await unblock.waitFor();
  await shot(host, "blocked");
  await press(unblock);
  await waitFor(guest, (t) => t.together.near.includes("visitor"));
  mark(
    "The host blocked the guest: each vanished from the other's park; the people list's Unblock brought them back.",
  );

  // At phone size the chat and the list take turns, clear of the controls.
  await guest.setViewportSize({ width: 390, height: 844 });
  await guest.waitForTimeout(400);
  if (await talk(guest).isVisible())
    await press(guest.getByRole("button", { name: "Close the panel" }));
  await press(guest.locator("#open-chat"));
  await talk(guest).waitFor({ state: "visible" });
  await shot(guest, "phone-chat");
  await press(guest.locator("#open-people"));
  await waitFor(guest, (t) => t.together.people.open && !t.together.panel.open);
  await shot(guest, "phone-people");
  const box = await people(guest).boundingBox();
  assert.ok(
    box.x >= 0 && box.x + box.width <= 390,
    "the list leaves the screen",
  );
  // A visitor on another campus is reached by road, as the atlas sends one.
  await guest.goto(`${origin}/?campus=jute-mill&visit=continue`);
  await waitFor(guest, (t) => t.campus === "jute-mill", null, 60000);
  if (!(await people(host).isVisible()))
    await press(host.locator("#open-people"));
  const far = people(host).locator('[data-person="weaver"]');
  await host.waitForFunction(
    () =>
      /Jute mill, on the grounds/.test(
        document.querySelector('#people-panel [data-person="weaver"]')
          ?.textContent ?? "",
      ),
    null,
    { timeout: 20000 },
  );
  await press(far);
  await press(inTalk(host, "Travel to them"));
  await heard(
    host,
    "A car is coming to take you by road to Jute mill, where weaver is.",
  );
  await waitFor(host, (t) => t.regional?.destination === "jute-mill");
  await shot(host, "travel");
  mark(
    "The guest moved to the Jute mill; the host's list showed them there, and Travel to them called the car for the road to that campus.",
  );
  report.end = (await telemetry(host)).together;
  mark(
    "At 390 × 844 the chat filled the width above the controls, and opening the people list closed it.",
  );
}

await audit(
  name,
  async ({ page: host, mark, report }) => {
    const other = await openBrowser();
    try {
      const { page: guest, errors } = await openPage(other, { touch });
      await together({ host, guest, mark, report });
      if (errors.length) throw Error("Guest page errors: " + errors.join("; "));
    } finally {
      await other.close();
    }
  },
  { touch },
);
