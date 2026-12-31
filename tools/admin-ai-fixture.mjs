import { createServer } from "node:http";
const server = createServer(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;
  if (req.headers.authorization !== "Bearer fixture-only")
    res.writeHead(401).end();
  else if (req.url === "/v1/models")
    res.end(
      JSON.stringify({
        data: [{ id: "fixture-chat" }, { id: "fixture-chat-mini" }],
      }),
    );
  else if (
    req.url === "/v1/chat/completions" &&
    JSON.parse(body).model === "fixture-chat"
  )
    res.end(JSON.stringify({ choices: [{ message: { content: "OK" } }] }));
  else res.writeHead(404).end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
process.env.PARK_AI_AUDIT_FIXTURE = process.env.PARK_AI_BASE_URL =
  "http://127.0.0.1:" + server.address().port + "/v1";
delete process.env.PARK_AI_API_KEY;
delete process.env.PARK_AI_NO_AUTH;
if (process.env.PARK_URL)
  throw Error("AI fixture requires an isolated audit server.");
process.argv = ["node", "tools/run-audits.mjs", "admin-settings"];
try {
  await import("./run-audits.mjs");
} finally {
  server.close();
}
