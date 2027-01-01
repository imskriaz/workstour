// Two processes over one Redis, such as the park and its MCP server: what one
// writes, the other has. Set PARK_TEST_REDIS_URL to an empty numbered database
// (redis://127.0.0.1:6379/15); without it there is nothing to test against.
import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "redis";
import { openRedisRecords } from "../server/redis-store.js";

const url = process.env.PARK_TEST_REDIS_URL;

const until = async (test) => {
  for (let i = 0; i < 100; i++) {
    if (await test()) return true;
    await new Promise((done) => setTimeout(done, 20));
  }
  return false;
};

test(
  "what one process writes is seen by the other",
  { skip: !url && "PARK_TEST_REDIS_URL is not set" },
  async (t) => {
    const admin = createClient({ url });
    await admin.connect();
    const opened = [];
    let ours = false;
    t.after(async () => {
      await Promise.all(opened.map((records) => records.close()));
      if (ours) await admin.flushDb();
      await admin.quit();
    });
    // The test clears what it writes, so it must start with nothing there.
    assert.equal(await admin.dbSize(), 0, "the test database must be empty");
    ours = true;
    const open = async () => {
        const records = await openRedisRecords({ url });
        opened.push(records);
        return records;
      },
      park = await open(),
      agent = await open();
    const note = { id: "FB-1", source: "web", message: "Hello", at: "2027" };
    await park.feedback.put(note);
    assert.ok(await until(() => agent.feedback.get("FB-1")));
    await agent.feedback.change("FB-1", (old) => ({
      ...old,
      state: "resolved",
    }));
    assert.ok(
      await until(() => park.feedback.get("FB-1").state === "resolved"),
      "a change comes back",
    );
    await agent.feedback.drop("FB-1");
    assert.ok(await until(() => !park.feedback.get("FB-1")));
    await park.activity.add({
      at: "2027-01-01T00:00:00.000Z",
      username: "visitor",
      kind: "floor",
    });
    assert.ok(
      await until(async () => (await agent.activity.search()).total === 1),
    );
  },
);
