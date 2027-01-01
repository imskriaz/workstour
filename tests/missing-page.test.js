import assert from "node:assert/strict";
import { mkdtemp, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { serveStaticFile } from "../server/static-file.js";

async function ask(path, accept, root) {
  const answer = {};
  await serveStaticFile({
    req: { url: path, headers: { accept } },
    res: {
      writeHead: (status, headers) =>
        Object.assign(answer, { status, headers }),
      end: (body) => (answer.body = body),
    },
    path,
    root,
    pages: { "/": "/index.html" },
    mime: { ".html": "text/html; charset=utf-8" },
    features: { status: true, library: true },
    json: (status, data) => Object.assign(answer, { status, data }),
  });
  return answer;
}

test("an address that leads nowhere is a page for a person and data for a program", async () => {
  const root = await mkdtemp(join(tmpdir(), "missing-"));
  try {
    await copyFile("public/offline.html", join(root, "offline.html"));
    for (const path of ["/visit/none", "/nothing", "/nothing.html"]) {
      const page = await ask(path, "text/html,*/*", root);
      assert.equal(page.status, 404);
      assert.match(page.headers["Content-Type"], /text\/html/);
      assert.match(page.body, /No page here/);
      assert.match(page.body, /<a href="\/">Home<\/a>/);
      assert.doesNotMatch(page.body, /No connection|already opened/);
      assert.ok((await ask(path, "application/json", root)).data);
    }
  } finally {
    await rm(root, { recursive: true });
  }
});
