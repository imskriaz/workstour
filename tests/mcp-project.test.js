import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createProjectTools } from "../server/mcp-project.js";

test("Status tool writes update and remove tasks and replace checks in an isolated record", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "mcp-status-"));
  const recordFile = join(folder, "record.json");
  t.after(async () => {
    await rm(recordFile, { force: true });
    await rmdir(folder);
  });
  await writeFile(recordFile, JSON.stringify({ tasks: [], checks: [] }));
  const tools = createProjectTools({ guardWrite: () => {}, recordFile });
  const call = (name, args) =>
    tools.find((tool) => tool.name === name).run(args);
  const read = async () => JSON.parse(await readFile(recordFile, "utf8"));

  const date = "1 January 2027";
  const added = await call("status_task_save", {
    id: "status-mcp-test",
    title: "Review test fixture",
    detail: "Check the Status record tools",
    milestone: "delivery",
    date,
  });
  assert.deepEqual(added, { saved: "mcp-test", status: "queued" });
  const [task] = (await read()).tasks;
  assert.equal(task.detail, "Check the Status record tools");
  const changed = await call("status_task_save", {
    id: "status-mcp-test",
    status: "built",
  });
  assert.equal(changed.status, "built");
  await assert.rejects(
    call("status_task_save", { id: "mcp-test", status: "done" }),
    /status must be one of/,
  );
  const kept = (await read()).tasks;
  assert.equal(kept.length, 1);
  assert.equal(kept[0].status, "built");
  assert.equal(kept[0].title, task.title);

  const first = await call("status_check_save", {
    check: "MCP fixture",
    result: "Needs review",
    report: "test fixture",
    date,
  });
  assert.deepEqual((await read()).checks, [first]);
  const latest = await call("status_check_save", {
    check: first.check,
    result: "Pass",
    report: first.report,
    date,
  });
  const { removed } = await call("status_task_remove", {
    id: "status-mcp-test",
  });
  assert.deepEqual(removed, kept[0]);
  assert.deepEqual(await read(), { tasks: [], checks: [latest] });
  await assert.rejects(
    call("status_task_remove", { id: "mcp-test" }),
    /no Status task/,
  );
});

test("project tools list current audit results and refuse a concurrent audit", async () => {
  const name = "viewer-controls";
  const active = [{ name, at: "2027-01-01T00:00:00.000Z" }];
  const latest = {
    name,
    at: "2026-12-31T00:00:00.000Z",
    passed: false,
    seconds: 25,
  };
  const tools = createProjectTools({
    guardWrite: () => {},
    getSnapshot: async () => ({ live: { checks: { active, runs: [latest] } } }),
  });
  const list = tools.find((tool) => tool.name === "audits_list");
  const results = await list.run();
  assert.deepEqual(results.active, active);
  assert.deepEqual(
    results.audits.find((audit) => audit.name === name),
    { name, latest },
  );
  const audit = tools.find((tool) => tool.name === "audit_run");
  await assert.rejects(
    audit.run({ names: [name] }),
    /already running: viewer-controls/,
  );
});
