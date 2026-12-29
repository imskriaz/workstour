import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { accounts, auth } from "../server/auth.js";
import { loadConfig } from "../server/config.js";
import { app } from "../server/http.js";
import { screenPoint, telemetry, waitFor } from "./kit.mjs";

export async function dragOverCounter(page, point, touch) {
  const [x, y] = await screenPoint(page, ...point);
  const before = await telemetry(page);
  if (touch) {
    const session = await page.context().newCDPSession(page);
    const send = (type, touchPoints) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints });
    try {
      await send("touchStart", [{ x, y, id: 1 }]);
      await send("touchMove", [{ x: x + 40, y, id: 1 }]);
      await send("touchMove", [{ x, y, id: 1 }]);
      await send("touchEnd", []);
    } finally {
      await session.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
  }
  await page.waitForTimeout(350);
  const after = await telemetry(page);
  assert.deepEqual(after.visitorJourney, before.visitorJourney);
  for (const event of [
    "visitor:journey",
    "visitor:refused",
    "control:used",
    "ground:chosen",
  ])
    assert.equal(after.events[event], before.events[event], event);
}

// A separate park keeps the refusal scenario out of the runner's normal visits.
export async function refusalPark() {
  const config = loadConfig({ PARK_VISITOR_HOST_REPLY: "refused" });
  const sessions = auth(accounts(), true, config.server);
  const server = app(
    sessions,
    existsSync("dist-audit/index.html") ? "dist-audit" : "dist",
    config,
  );
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    async close() {
      sessions.close();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

// Lose the first call, then hold the actual server reply until a second
// counter selection demonstrates that a pending reply cannot advance the visit.
export async function delayHostReply(page) {
  const gate = Promise.withResolvers();
  let calls = 0;
  await page.route("**/api/visitor-checkin/host", async (route) => {
    if (++calls === 1)
      return route.fulfill({
        status: 503,
        json: { error: "Host unavailable" },
      });
    const response = await route.fetch();
    await gate.promise;
    await route.fulfill({ response });
  });
  return async (use) => {
    try {
      await use("Reception counter", "wait", true, "retry");
      await use("Reception counter", "wait", true, "pending");
      const { visitorJourney: j } = await telemetry(page);
      assert.equal(calls, 2);
      assert.equal(j.hostDecision, "pending");
      assert.equal(j.hostReplyReady, false);
      assert.equal(j.records.length, 2);
    } finally {
      gate.resolve();
    }
    await waitFor(page, (t) => t.visitorJourney.hostReplyReady);
    assert.equal(
      (await telemetry(page)).visitorJourney.hostDecision,
      "pending",
    );
  };
}
