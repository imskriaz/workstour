import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import { spawn } from "node:child_process";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { ADMINISTRATOR } from "../shared/activity.js";
import { memoryRecords } from "../server/records.js";
import { openRedisRecords } from "../server/redis-store.js";
import { JOURNAL } from "../server/store.js";
import {
  ackMcpEvents,
  emitMcpEvent,
  getHookStatus,
  pollMcpEvents,
  setHookConfig,
  testMcpHook,
} from "../server/mcp-hooks.js";

function startMcp(env = {}) {
  const proc = spawn(process.execPath, ["server/mcp-server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PARK_ENV_FILE: "",
      PARK_DATABASE_URL: "memory",
      MCP_READ_ONLY: "0",
      ...env,
    },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let pending = new Map();
  let buf = "";
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      const entry = pending.get(msg.id);
      if (entry) {
        pending.delete(msg.id);
        entry.resolve(msg);
      }
    }
  });
  let nextId = 1;
  const rpc = (method, params = {}) => {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`MCP timeout for ${method}`));
      }, 15_000);
      pending.set(id, {
        resolve: (m) => {
          clearTimeout(t);
          resolve(m);
        },
      });
      proc.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n",
      );
    });
  };
  const callTool = async (name, args = {}) => {
    const res = await rpc("tools/call", { name, arguments: args });
    const text = res.result?.content?.[0]?.text || "";
    return {
      isError: Boolean(res.result?.isError),
      text,
      data: !res.result?.isError && text ? JSON.parse(text) : null,
    };
  };
  const close = () => {
    proc.stdin.end();
    return new Promise((resolve) => proc.once("exit", resolve));
  };
  return { rpc, callTool, close };
}

test("stdio MCP server handles tools, system actor, redaction & schemas", async () => {
  const mcp = startMcp();
  try {
    const init = await mcp.rpc("initialize", { protocolVersion: "2024-11-05" });
    assert.equal(init.result.serverInfo.name, "workstour-mcp");

    const listed = await mcp.rpc("tools/list");
    const names = listed.result.tools.map((t) => t.name);
    assert.equal(new Set(names).size, names.length);
    assert.ok(
      listed.result.tools.every(
        ({ inputSchema }) => inputSchema.type === "object",
      ),
    );

    const caps = await mcp.callTool("mcp_capabilities");
    assert.equal(caps.data.actor, "system");
    assert.equal(caps.data.toolCount, names.length);
    const { groups } = caps.data;
    assert.deepEqual(Object.keys(groups).sort(), [
      "admin",
      "community",
      "docs",
      "hooks",
      "library",
      "meta",
      "people",
      "project",
      "status",
      "users",
      "wiki",
    ]);
    assert.deepEqual(Object.values(groups).flat().sort(), names.sort());

    // Docs token-saving search + headings + line slice
    const ds = await mcp.callTool("docs_search", {
      q: "Works Tour MCP Server",
      limit: 2,
      snippets: false,
    });
    assert.ok(ds.data.matched >= 1);
    assert.equal(ds.data.docs[0].matches, undefined);

    const dh = await mcp.callTool("docs_headings", {
      path: ds.data.docs[0].slug,
    });
    assert.ok(dh.data.totalLines > 0);
    const dr = await mcp.callTool("docs_read", {
      path: ds.data.docs[0].slug,
      startLine: 1,
      endLine: 5,
    });
    assert.equal(dr.data.startLine, 1);
    assert.ok(dr.data.markdown.split("\n").length <= 5);

    // Status board overview + campus lookup
    const ov = await mcp.callTool("status_overview");
    assert.ok(ov.data.inventoryTotals.campuses >= 21);
    const everyTask = await mcp.callTool("status_tasks", { all: true });
    assert.equal(everyTask.data.total, ov.data.counts.tasks);
    // Open work by default, a line each; one task in full by its id.
    const open = await mcp.callTool("status_tasks");
    assert.ok(open.data.total < everyTask.data.total);
    assert.ok(
      open.data.tasks.every((line) =>
        /^(queued|in-progress|partly) [\w-]+: \S/.test(line),
      ),
    );
    const id = open.data.tasks[0].split(" ")[1].slice(0, -1);
    const one = await mcp.callTool("status_tasks", { id });
    assert.equal(one.data.id, id);
    assert.ok(one.data.detail);
    const checks = await mcp.callTool("status_checks");
    assert.deepEqual(checks.data.checks.slice(0, 10), ov.data.recentChecks);
    assert.ok(
      checks.data.audits.some(({ name }) => name === "viewer-controls"),
    );
    const campuses = await mcp.callTool("status_campuses");
    assert.ok(campuses.data.campuses.length >= 21);

    const project = await mcp.callTool("project_state");
    assert.match(project.data.version, /^\d+\.\d+\.\d+/);
    assert.deepEqual(project.data.tasks, ov.data.counts.byStatus);
    const available = await mcp.callTool("audits_list");
    assert.ok(
      available.data.audits.some(({ name }) => name === "viewer-controls"),
    );
    const invalid = await mcp.callTool("audit_run", {
      names: ["unknown-audit"],
    });
    assert.equal(invalid.isError, true);
    assert.match(invalid.text, /Unknown: unknown-audit/);

    const lib = await mcp.callTool("library_summary");
    assert.ok(lib.data.totals.products > 0);
    const search = await mcp.callTool("library_search", {
      q: "spinning",
      limit: 1,
    });
    assert.equal(search.data.count, 1);
    const products = await mcp.callTool("products_list", { limit: 1 });
    const firstProduct = products.data.products[0];
    const product = await mcp.callTool("product_get", { id: firstProduct.id });
    assert.equal(product.data.product.id, firstProduct.id);

    // Wiki post normalized campus -> cluster & reply as system
    const wp = await mcp.callTool("wiki_post", {
      entityType: "campus",
      entityId: "spinning",
      title: "MCP check",
      body: "System check note on spinning campus.",
    });
    assert.equal(wp.data.author, "system");
    assert.equal(wp.data.entityType, "cluster");
    const wr = await mcp.callTool("wiki_reply", {
      id: wp.data.id,
      body: "Follow-up reply from system.",
    });
    assert.equal(wr.data.author, "system");
    assert.equal(wr.data.proposedChanges._replyTo, wp.data.id);

    // Community post / reaction emoji alias / reply exact live schema
    const post = await mcp.callTool("community_create", {
      kind: "post",
      body: "System update broadcast",
      visibility: "public",
    });
    assert.equal(post.data.author, "system");
    assert.equal(post.data.text, "System update broadcast");
    assert.equal(post.data.visibility, "public");

    const inter = await mcp.callTool("community_interact", {
      targetKey: post.data.id,
      reaction: "like",
      text: "Great update",
    });
    assert.deepEqual(inter.data.reactions["👍"], ["system"]);
    assert.equal(inter.data.comment.author, "system");
    assert.equal(inter.data.comment.text, "Great update");
    const community = await mcp.callTool("community_list", {
      kind: "posts",
      author: "system",
    });
    assert.deepEqual(community.data.items[0].reactions["👍"], ["system"]);
    const wiki = await mcp.callTool("wiki_list", {
      entityType: "cluster",
      entityId: "spinning",
    });
    assert.deepEqual(
      new Set(wiki.data.items.map(({ id }) => id)),
      new Set([wp.data.id, wr.data.id]),
    );

    const saved = await mcp.callTool("settings_set", {
      key: "MCP_TEST_SETTING",
      value: "enabled",
    });
    assert.equal(saved.data.updatedBy, "system");
    const setting = await mcp.callTool("settings_get", {
      key: "MCP_TEST_SETTING",
    });
    assert.equal(setting.data.value, "enabled");
    const blocked = await mcp.callTool("settings_set", {
      key: "OPENAI_API_KEY",
      value: "nope",
    });
    assert.equal(blocked.isError, true);
    const hook = await mcp.callTool("hook_status");
    assert.equal(typeof hook.data.config.hasSecret, "boolean");

    // Resource read
    const res = await mcp.rpc("resources/read", {
      uri: "workstour://events/recent",
    });
    assert.ok(res.result.contents[0].text.includes("events"));
  } finally {
    await mcp.close();
  }
});

test(
  "read-only MCP summarizes activity from a Redis visitor journal",
  {
    skip:
      !process.env.PARK_TEST_REDIS_URL &&
      "Requires a dedicated empty PARK_TEST_REDIS_URL",
  },
  async (t) => {
    const url = process.env.PARK_TEST_REDIS_URL;
    const park = await openRedisRecords({ url });
    let empty = false;
    t.after(async () => {
      try {
        if (empty) await park.activity.forget("9999-01-01");
      } finally {
        await park.close();
      }
    });
    assert.equal(
      await park.db.dbSize(),
      0,
      "use a dedicated empty Redis database",
    );
    empty = true;
    const at = (minute) => `2027-01-01T00:0${minute}:00.000Z`;
    const entry = (username, kind, minute, details = {}) => ({
      at: at(minute),
      username,
      kind,
      visit: null,
      floor: null,
      campus: null,
      detail: "",
      seconds: null,
      ...details,
    });
    await park.activity.fill([
      entry("rina", "floor", 1, { floor: 34, campus: 1, visit: "first" }),
      entry("karim", "login", 1),
      entry(ADMINISTRATOR, "login", 2),
      ...Array.from({ length: JOURNAL.most }, () => entry("rina", "crew", 2)),
    ]);
    const mcp = startMcp({ PARK_DATABASE_URL: url, MCP_READ_ONLY: "1" });
    try {
      const { data: initial } = await mcp.callTool("activity_visitors");
      assert.equal(initial.total, 2);
      assert.deepEqual(
        initial.visitors.map(({ username }) => username),
        ["rina", "karim"],
      );
      assert.equal(initial.visitors[0].floors, 1);
      assert.equal(initial.visitors[0].people, JOURNAL.most);
      const { data: caps } = await mcp.callTool("mcp_capabilities");
      assert.equal(caps.dbMode, "redis");
      assert.equal(caps.readOnly, true);

      await park.activity.add(
        entry("rina", "machine", 3, { floor: 34, campus: 1, visit: "first" }),
      );
      await park.activity.add(
        entry("rina", "floor-left", 4, {
          floor: 34,
          campus: 1,
          visit: "first",
          seconds: 80,
        }),
      );
      let detail;
      for (let attempt = 0; attempt < 40; attempt++) {
        const result = await mcp.callTool("activity_visitors", {
          username: "Rina",
        });
        assert.equal(result.isError, false, result.text);
        detail = result.data;
        if (detail.seconds === 80) break;
        await delay(25);
      }
      assert.deepEqual(detail, {
        username: "Rina",
        visits: 1,
        floors: 1,
        campuses: 1,
        machines: 1,
        people: JOURNAL.most,
        seconds: 80,
        first: at(1),
        last: at(4),
        seen: [{ floor: 34, times: 1, seconds: 80, first: at(1), last: at(4) }],
      });
      const { data: log } = await mcp.callTool("activity_search", {
        who: "rina",
        limit: 1,
      });
      assert.equal(log.kept, "Redis");
      assert.equal(log.total, JOURNAL.most + 3);
      assert.equal(log.entries[0].kind, "floor-left");
    } finally {
      await mcp.close();
    }
  },
);

test("auto-trigger webhook hook signs payload, skips system loops & updates cursor", async () => {
  const received = [];
  const server = createHttpServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      received.push({ headers: req.headers, body });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  try {
    const records = memoryRecords();
    const secret = "test-hook-secret-123";
    await setHookConfig(records.settings, {
      enabled: true,
      url: `http://127.0.0.1:${port}/hook`,
      events: "wiki.*,feedback.created,system.test",
      secret,
      includeSystem: false,
    });

    // System event skipped when includeSystem=false
    const skipped = await emitMcpEvent(records.settings, {
      type: "wiki.created",
      actor: "system",
      entityType: "cluster",
      entityId: "spinning",
      summary: "Should not loop",
    });
    assert.equal(skipped.queued, false);
    assert.equal(skipped.skipped, "system-actor");

    // Visitor event queued & signed webhook delivered
    const sent = await emitMcpEvent(records.settings, {
      type: "feedback.created",
      actor: "visitor",
      entityType: "feedback",
      entityId: "FB-TEST1",
      summary: "Icon feedback message",
      awaitDelivery: true,
    });
    assert.equal(sent.queued, true);
    assert.equal(sent.delivered, true);
    assert.equal(received.length, 1);
    assert.equal(received[0].headers["x-workstour-event"], "feedback.created");
    const expectedSig =
      "sha256=" +
      createHmac("sha256", secret).update(received[0].body).digest("hex");
    assert.equal(received[0].headers["x-workstour-signature"], expectedSig);

    // Poll & ack cursor
    const polled = pollMcpEvents(records.settings, { afterSeq: 0 });
    assert.equal(polled.events.length, 1);
    await ackMcpEvents(records.settings, polled.latestSeq);
    const polledAfter = pollMcpEvents(records.settings);
    assert.equal(polledAfter.events.length, 0);

    // Synthetic hook test bypasses system skip
    const ping = await testMcpHook(records.settings);
    assert.equal(ping.delivered, true);
    assert.equal(received.length, 2);

    const status = getHookStatus(records.settings);
    assert.equal(status.config.hasSecret, true);
    assert.equal(status.config._secret, undefined);
    assert.equal(status.stats.deliveredCount, 2);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
