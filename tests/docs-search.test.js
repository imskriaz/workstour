import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";
import { createServer } from "../server/services.js";

async function unusedPort() {
  const s = net.createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return port;
}

test("docs API supports full-text search, token-saving snippets, heading TOC and line slices", async () => {
  const port = await unusedPort();
  const kernel = createServer({
    env: {
      PORT: String(port),
      PARK_HOST: "127.0.0.1",
      PARK_DATABASE_URL: "memory",
      PARK_FILES: "dist",
    },
  });
  await kernel.start();
  try {
    const base = `http://127.0.0.1:${port}`;
    const res = await fetch(
      `${base}/api/library/docs?q=Maksons+Spinning&limit=5&snippets=1`,
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.total >= 60);
    assert.ok(data.matched >= 1);
    assert.ok(data.returned <= 5);
    assert.ok(data.docs[0].matches?.length >= 1);
    assert.ok(data.docs[0].matches[0].line >= 1);
    assert.ok(data.docs[0].matches[0].text.length <= 165);
    assert.ok(data.docs[0].apiUrl.startsWith("/api/library/doc?path="));

    const slim = await (
      await fetch(`${base}/api/library/docs?q=Maksons&limit=3&snippets=0`)
    ).json();
    assert.equal(slim.docs[0].matches, undefined);

    const slug = data.docs[0].slug;
    const toc = await (
      await fetch(
        `${base}/api/library/doc?path=${encodeURIComponent(slug)}&headings=1`,
      )
    ).json();
    assert.equal(toc.markdown, undefined);
    assert.ok(toc.totalLines >= 1);
    assert.ok(Array.isArray(toc.headings));

    const slice = await (
      await fetch(
        `${base}/api/library/doc?path=${encodeURIComponent(slug)}&lines=1-5`,
      )
    ).json();
    assert.equal(slice.startLine, 1);
    assert.ok(slice.endLine <= 5);
    assert.ok(slice.markdown.split("\n").length <= 5);
  } finally {
    await kernel.stop();
  }
});
