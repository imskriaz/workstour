import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import { spawn } from "node:child_process";
import test from "node:test";
import { memoryRecords } from "../server/records.js";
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
    env: { ...process.env, PARK_DATABASE_URL: "memory", ...env },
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
    assert.ok(names.length >= 38, `Expected >=38 tools, got ${names.length}`);
    for (const req of [
      "mcp_capabilities",
      "docs_search",
      "docs_headings",
      "docs_read",
      "status_overview",
      "status_tasks",
      "status_campuses",
      "status_note",
      "wiki_post",
      "wiki_reply",
      "community_create",
      "community_interact",
      "community_reply",
      "group_manage",
      "feedback_reply",
      "events_poll",
      "events_ack",
      "hook_configure",
      "hook_test",
    ]) {
      assert.ok(names.includes(req), `Missing MCP tool ${req}`);
    }

    const caps = await mcp.callTool("mcp_capabilities");
    assert.equal(caps.data.actor, "system");
    assert.equal(caps.data.toolCount, names.length);

    // Docs token-saving search + headings + line slice
    const ds = await mcp.callTool("docs_search", {
      q: "Maksons Spinning",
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
    const campuses = await mcp.callTool("status_campuses");
    assert.ok(campuses.data.campuses.length >= 21);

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

    // Secret key blocking
    const blocked = await mcp.callTool("settings_set", {
      key: "OPENAI_API_KEY",
      value: "nope",
    });
    assert.equal(blocked.isError, true);

    // Resource read
    const res = await mcp.rpc("resources/read", {
      uri: "workstour://events/recent",
    });
    assert.ok(res.result.contents[0].text.includes("events"));
  } finally {
    await mcp.close();
  }
});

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
