#!/usr/bin/env node
// Pure Node.js stdio MCP server (JSON-RPC 2.0, protocol 2024-11-05) for Works Tour.
// Gives agents full token-saving read + interact + update access to docs, full
// Status board, Library/products, wiki discussions, users/profiles, community,
// feedback inbox and safe settings — all acting cleanly as "system".
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { memoryRecords, openRecords } from "./records.js";
import { openRedisRecords } from "./redis-store.js";
import { createSocialStore } from "./social-store.js";
import { createMcpTools } from "./mcp-tools.js";
import { listIndexedDocs } from "./mcp-docs.js";

function loadEnvFile(envPath) {
  try {
    const raw = readFileSync(resolve(envPath), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined)
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    // Missing env file is fine for memory/default runs.
  }
}

if (process.env.PARK_ENV_FILE) loadEnvFile(process.env.PARK_ENV_FILE);

const pkg = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const dbUrl = process.env.PARK_DATABASE_URL || "memory";
const readOnly = process.env.MCP_READ_ONLY === "1";

const records =
  dbUrl === "memory"
    ? memoryRecords()
    : dbUrl.startsWith("redis://") || dbUrl.startsWith("rediss://")
      ? await openRedisRecords({
          url: dbUrl,
          log: (m) => process.stderr.write(`[mcp] ${m}\n`),
        })
      : await openRecords({
          url: dbUrl,
          log: (m) => process.stderr.write(`[mcp] ${m}\n`),
        });

const dbMode =
  dbUrl === "memory"
    ? "memory"
    : dbUrl.startsWith("redis://") || dbUrl.startsWith("rediss://")
      ? "redis"
      : "postgres";

const social = createSocialStore(records.settings);
const tools = createMcpTools({ records, social, readOnly, dbMode });

let useContentLength = false;
function send(msg) {
  const payload = JSON.stringify(msg);
  if (useContentLength) {
    const bytes = Buffer.byteLength(payload, "utf8");
    process.stdout.write(`Content-Length: ${bytes}\r\n\r\n${payload}`);
  } else {
    process.stdout.write(`${payload}\n`);
  }
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  const { id, method, params } = msg;
  if (
    method === "notifications/initialized" ||
    method === "notifications/cancelled"
  )
    return;
  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: "workstour-mcp", version: pkg.version },
        },
      });
      return;
    }
    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }
    if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: tools.list() } });
      return;
    }
    if (method === "tools/call") {
      const out = await tools.call(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(out) }],
        },
      });
      return;
    }
    if (method === "resources/list") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            {
              uri: "workstour://status/overview",
              name: "Status Board Overview",
              mimeType: "application/json",
            },
            {
              uri: "workstour://library/summary",
              name: "Library Summary",
              mimeType: "application/json",
            },
            {
              uri: "workstour://docs/index",
              name: "Docs Repository Index",
              mimeType: "application/json",
            },
            {
              uri: "workstour://events/recent",
              name: "Recent Auto-Trigger Events",
              mimeType: "application/json",
            },
          ],
        },
      });
      return;
    }
    if (method === "resources/read") {
      const uri = params?.uri || "";
      let data;
      if (uri === "workstour://status/overview")
        data = await tools.call("status_overview", {});
      else if (uri === "workstour://library/summary")
        data = await tools.call("library_summary", {});
      else if (uri === "workstour://events/recent")
        data = await tools.call("events_poll", { afterSeq: 0, limit: 40 });
      else if (uri === "workstour://docs/index")
        data = {
          docs: (await listIndexedDocs()).map((d) => ({
            slug: d.slug,
            title: d.title,
            folder: d.folder,
            lines: d.totalLines,
          })),
        };
      else throw new Error(`Unknown resource '${uri}'.`);
      send({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            { uri, mimeType: "application/json", text: JSON.stringify(data) },
          ],
        },
      });
      return;
    }
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (method === "tools/call") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: err?.message || String(err) }],
        },
      });
    } else if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: err?.message || String(err) },
      });
    }
  }
}

let buffer = Buffer.alloc(0);
process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (buffer.length > 0) {
    const asStr = buffer.toString("utf8");
    if (asStr.startsWith("Content-Length:")) {
      useContentLength = true;
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) return;
      const m = buffer
        .subarray(0, headerEnd)
        .toString("utf8")
        .match(/Content-Length:\s*(\d+)/i);
      if (!m) {
        buffer = buffer.subarray(headerEnd + 4);
        continue;
      }
      const len = Number.parseInt(m[1], 10);
      const total = headerEnd + 4 + len;
      if (buffer.length < total) return;
      const body = buffer.subarray(headerEnd + 4, total).toString("utf8");
      buffer = buffer.subarray(total);
      try {
        handleMessage(JSON.parse(body));
      } catch {
        // Ignore malformed frame.
      }
    } else {
      const nl = buffer.indexOf("\n");
      if (nl < 0) return;
      const line = buffer.subarray(0, nl).toString("utf8").trim();
      buffer = buffer.subarray(nl + 1);
      if (!line) continue;
      try {
        handleMessage(JSON.parse(line));
      } catch {
        // Ignore non-JSON line.
      }
    }
  }
});

const shutdown = async () => {
  await records.close?.().catch(() => {});
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.stdin.on("end", shutdown);
