import assert from "node:assert/strict";
import { objectCode } from "../core/codes.js";
import { checkCloseIcon, telemetry, waitFor } from "./kit.mjs";

export function runCheckinJourney({
  page,
  floor,
  hall,
  at,
  walkTo,
  select,
  shot,
  alongAisle,
  mark,
  press,
  assertGrants,
  retryHost,
}) {
  const phone = "Intercom and telephone set",
    detector = "Walk-through metal detector",
    printer = "Visitor pass printer",
    rack = "Visitor safety kit rack (vest, cap, ear plugs, mask)";
  const passButton = page.locator("#practice-pass"),
    passDialog = page.locator("#practice-pass-dialog"),
    passRules = passDialog.locator("#practice-pass-rules");
  let issuedPass;
  let briefingRules;
  async function noPass() {
    assert.equal((await telemetry(page)).visitorJourney.pass, null);
    await passButton.waitFor({ state: "hidden" });
    await passDialog.waitFor({ state: "hidden" });
  }
  async function readPass(frame, { open = true } = {}) {
    const before = (await telemetry(page)).visitorJourney;
    if (open) {
      await passButton.waitFor();
      await page
        .getByRole("button", { name: "Practice pass", exact: true })
        .waitFor();
      await press(passButton);
    }
    await page
      .getByRole("dialog", { name: "Practice pass", exact: true })
      .waitFor();
    const box = await passDialog.boundingBox();
    const { width, height } = page.viewportSize();
    assert.ok(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= width &&
        box.y + box.height <= height,
      "The practice pass fits inside the viewport",
    );
    const shown = (field) =>
      passDialog.locator(`#practice-pass-${field}`).innerText();
    assert.equal(await shown("id"), issuedPass.id);
    assert.equal(await shown("visitor"), issuedPass.visitor);
    const destination = await shown("floor");
    assert.ok(destination.includes(issuedPass.floor));
    assert.ok(destination.includes(issuedPass.destination));
    assert.equal(await shown("guide"), issuedPass.guide);
    assert.ok((await shown("date")).trim(), "The issue date is displayed");
    assert.equal(
      await passDialog
        .locator("time#practice-pass-date")
        .getAttribute("datetime"),
      issuedPass.issuedAt,
    );
    if (briefingRules) {
      await passRules.waitFor();
      assert.deepEqual(
        await passRules.getByRole("listitem").allTextContents(),
        briefingRules,
      );
    } else {
      await passRules.waitFor({ state: "hidden" });
    }
    await shot(`practice-${frame}`);
    await checkCloseIcon(passDialog.locator("#practice-pass-close"));
    await press(passDialog.locator("#practice-pass-close"));
    await passDialog.waitFor({ state: "hidden" });
    assert.deepEqual((await telemetry(page)).visitorJourney, before);
    assert.deepEqual(before.pass, issuedPass);
  }
  async function use(name, id, refused = false, frame) {
    const group = hall.groups.find((g) => g.name === name);
    const item = group.items[0];
    const before = await telemetry(page);
    assert.equal(before.visitorJourney.current, id);
    const event = refused ? "visitor:refused" : "visitor:journey";
    const code = objectCode(floor.code, item.n);
    // The opening is walkable space. Approach from the shared aisle and
    // point at the solid crossbar, visible even from an oblique angle.
    if (name === detector) {
      await alongAisle(item.z);
      await walkTo(item.x - group.length / 2 - 1.55, item.z);
    }
    const y =
      name === detector ? group.height * 0.97 : (item.y ?? group.height / 2);
    await select(at(item.x, y, item.z), code + " ·");
    await waitFor(
      page,
      (t, [key, count]) => t.events[key] === count + 1 && t.fieldOfView < 58,
      [event, before.events[event] ?? 0],
      8000,
    ).catch((e) => {
      throw Error("Could not use " + code + " " + name + " for " + id, {
        cause: e,
      });
    });
    const after = await telemetry(page);
    assert.equal(after.card.taps, before.card.taps);
    assert.equal(after.floor, floor.id);
    if (refused) assert.deepEqual(after.visitorJourney, before.visitorJourney);
    else if (name === detector) {
      // Screening adds evidence to the visit. Only the phone can log a call.
      const { screening, records, current } = after.visitorJourney;
      assert.equal(before.visitorJourney.screening, null);
      assert.deepEqual(records, before.visitorJourney.records);
      assert.equal(current, "call");
      assert.equal(screening.visitor, records[0].data.visitor);
      assert.equal(screening.purposeRecorded, records[0].data.purpose);
      assert.ok(Date.parse(screening.time) >= Date.parse(records[0].timestamp));
    } else if (name === "Visitor waiting sofa") {
      assert.equal(after.visitorJourney.current, "wait");
      assert.equal(
        after.visitorJourney.records.length,
        before.visitorJourney.records.length,
      );
      assert.equal(after.visitorJourney.waiting, true);
    } else assert.equal(after.visitorJourney.records.at(-1).id, id);
    await page.waitForTimeout(450);
    const action = refused
      ? "refused-" + code + (before.visitorJourney.waiting ? "-waiting" : "")
      : name === detector
        ? "screening"
        : name === "Visitor waiting sofa"
          ? "waiting"
          : id;
    await shot("practice-" + (frame ?? action));
    mark((refused ? "Refused " + name : "Recorded " + action) + " at " + code);
    return after.visitorJourney;
  }
  const security = async (id) => {
    await alongAisle(10.25);
    await walkTo(-5.45, 10.25);
    await use("Visitor register book", id);
    if (retryHost && id === "departure")
      await use("Visitor register book", "closed", true, "closed");
    await walkTo(0, 10.25);
  };
  const counter = async () => {
    await alongAisle(0.3);
    await walkTo(-4.6, 0.3);
  };
  return {
    async register() {
      await noPass();
      await security("arrival");
      await use(detector, "call");
      const { visitorJourney } = await telemetry(page);
      assert.equal(visitorJourney.screening.identityChecked, true);
      assert.equal(visitorJourney.screening.bagsScreened, true);
      assert.equal(visitorJourney.screening.detector, "passed");
      assert.equal(visitorJourney.screening.belongings, "locker available");
      mark(
        "The detector action recorded identity, purpose, bag screening and locker handling before reception.",
      );
    },
    async receive() {
      await counter();
      await use(phone, "call");
      if (!retryHost)
        await waitFor(page, (t) => t.visitorJourney.hostReplyReady);
      await use("Reception counter", "wait", true);
      await use(printer, "wait", true);
      await noPass();
      await walkTo(0, 0.3);
      await alongAisle(-5.4);
      await walkTo(3.7, -5.4);
      await use("Visitor waiting sofa", "wait");
      await walkTo(0, -5.4);
      await counter();
      await use(printer, "wait", true);
      await noPass();
      if (retryHost) await retryHost(use);
      await use("Reception counter", "wait");
      const { visitorJourney } = await telemetry(page);
      if (retryHost) {
        assert.equal(visitorJourney.hostDecision, "refused");
        assert.equal(
          visitorJourney.records.at(-1).data.hostDecision,
          "refused",
        );
        assert.equal(visitorJourney.current, "departure");
        await use(printer, "departure", true, "blocked-after-refusal");
        await noPass();
        await assertGrants();
        await walkTo(0, 0.3);
        return;
      }
      assert.equal(visitorJourney.records.at(-1).data.hostDecision, "approved");
      await noPass();
      const issued = await use(printer, "pass");
      issuedPass = issued.pass;
      const issue = issued.records.at(-1);
      assert.equal(issue.id, "pass");
      assert.match(issuedPass.id, /^TEMP-[A-F0-9]{16}$/);
      assert.equal(issuedPass.visitor, "demo");
      assert.equal(issuedPass.issuedAt, issue.timestamp);
      assert.ok(Number.isFinite(Date.parse(issuedPass.issuedAt)));
      assert.equal(issuedPass.floor, "C2F1");
      assert.equal(
        issuedPass.destination,
        "Raw jute grading and moisture check",
      );
      assert.equal(issuedPass.guide, "Visitor guide 1");
      assert.equal(issuedPass.simulated, true);
      assert.equal(issuedPass.status, "issued");
      assert.deepEqual(issue.data.pass, issuedPass);
      await passDialog.waitFor({ state: "hidden" });
      await readPass("pass-details");
      await use(printer, "briefing", true, "printer-repeated");
      await assertGrants();
      mark(
        "The practice pass showed the visitor, badge number, issue date, C2F1 and Visitor guide 1. Reusing the printer left it unchanged.",
      );
      await walkTo(0, 0.3);
      await alongAisle(-10.42);
      await walkTo(-5.75, -10.42);
      const briefed = await use("Briefing display screen", "briefing");
      const briefing = briefed.records.at(-1).data;
      briefingRules = briefing.rules;
      assert.equal(briefing.floor, issuedPass.floor);
      assert.equal(briefing.destination, issuedPass.destination);
      assert.equal(briefing.guide, issuedPass.guide);
      assert.equal(briefing.meetingPoint, "Reception waiting area");
      for (const subject of [
        /visit only C2F1/i,
        /stay with Visitor guide 1/i,
        /marked route/i,
        /keep exits clear/i,
        /alarm signal and muster point before entry/i,
        /report to the designated muster point on alarm/i,
      ])
        assert.ok(
          briefingRules.some((rule) => subject.test(rule)),
          `The briefing covers ${subject}`,
        );
      await readPass("pass-emergency-instructions", { open: false });
      // The induction board is 1.8 m wide. Stand on its aisle side so the
      // visitor's collision radius stays outside the board while the plaque
      // remains within reach.
      await walkTo(-6, -10.42);
      await use("Safety induction board", "sign");
      await walkTo(0, -10.42);
      await alongAisle(0.3);
      await walkTo(-6, 0.3);
      await walkTo(-11, 0.3);
      await use(rack, "kit");
      await walkTo(-6, 0.3);
      await walkTo(0, 0.3);
    },
    async dispatched() {
      const t = await telemetry(page);
      assert.equal(t.visitorJourney.current, "return-kit");
      const dispatch = t.visitorJourney.records.at(-1);
      assert.equal(dispatch.id, "dispatch");
      assert.equal(dispatch.data.floor, issuedPass.floor);
      assert.equal(dispatch.data.destination, issuedPass.destination);
      assert.equal(dispatch.data.guide, issuedPass.guide);
      assert.equal(dispatch.data.meetingPoint, "Reception waiting area");
      assert.equal(t.shuttle.riding, false);
      await readPass("pass-reopened");
      mark(
        "The physical briefing opened the emergency instructions. The same rules and badge could be reopened after dispatch.",
      );
    },
    async returnKit() {
      await counter();
      await walkTo(-11, 0.3);
      await use(rack, "return-kit");
      await walkTo(-4.6, 0.3);
      const returning = await use(phone, "notify");
      assert.deepEqual(returning.pass, issuedPass);
      await walkTo(0, 0.3);
    },
    async close() {
      await security("departure");
      const { visitorJourney: j } = await telemetry(page);
      assert.equal(j.done, true);
      await noPass();
      if (retryHost) {
        assert.equal(j.hostDecision, "refused");
        assert.equal(j.total, 4);
        assert.deepEqual(
          j.records.map((r) => r.id),
          ["arrival", "call", "wait", "departure"],
        );
        assert.ok(
          j.records.every((r) => !("pass" in r.data) && !("passId" in r.data)),
        );
        assert.equal(j.records.at(-1).data.time, j.records.at(-1).timestamp);
        assert.ok(Number.isFinite(Date.parse(j.records.at(-1).timestamp)));
        return;
      }
      assert.equal(j.records.length, 11);
      const departure = j.records.at(-1);
      assert.deepEqual(departure.data.pass, {
        ...issuedPass,
        status: "returned",
        returnedAt: departure.timestamp,
      });
      mark(
        "Security recorded the return of the same badge and removed it from the visitor's controls.",
      );
    },
  };
}
