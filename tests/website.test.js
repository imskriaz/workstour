import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import manifest from "../package.json" with { type: "json" };
import { ADDRESSES, WEBSITE, buildWebsite } from "../tools/build-website.mjs";
import { websiteServer } from "../tools/serve-website.mjs";

const read = (...path) => readFile(join(...path), "utf8");

test("the website takes its two addresses from its settings", async () => {
  const folder = await mkdtemp(join(tmpdir(), "website-")),
    out = join(folder, "out");
  try {
    await buildWebsite({ env: {}, out });
    const defaultPage = await read(out, "index.html");
    assert.equal(
      defaultPage,
      (await read(WEBSITE, "index.html")).replaceAll(
        "{{releaseVersion}}",
        manifest.version,
      ),
      "without settings the only substitution is the package version",
    );
    assert.ok(
      defaultPage.includes(
        `<span data-release-version>Works Tour v${manifest.version}</span>`,
      ),
    );
    await buildWebsite({
      env: {
        WEBSITE_URL: "https://www.example.com/",
        WEBSITE_PARK_URL: "https://app.example.com",
      },
      out,
    });
    const page = await read(out, "index.html");
    // Logging in happens in the app: the website only links to it.
    assert.match(page, /href="https:\/\/app\.example\.com\/#signin"/);
    assert.match(page, /href="https:\/\/app\.example\.com\/#join"/);
    assert.ok((await read(out, "shared/free-time.js")).length > 0);
    assert.match(page, /name="park" content="https:\/\/app\.example\.com"/);
    assert.match(page, /rel="canonical" href="https:\/\/www\.example\.com\/"/);
    for (const written of Object.values(ADDRESSES))
      assert.ok(!page.includes(written), written);
    assert.ok(!(await readdir(out)).some((name) => name.startsWith(".env")));
    for (const value of [
      "http://app.example.com",
      "app.example.com",
      "https://app.example.com/login",
      "javascript:alert(1)",
    ])
      await assert.rejects(
        buildWebsite({ env: { WEBSITE_PARK_URL: value }, out }),
        /WEBSITE_PARK_URL/,
        value,
      );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("every way into the park starts hidden, and the logo is the kit's", async () => {
  const page = await read(WEBSITE, "index.html"),
    // A reader with no JavaScript is told the address in words.
    ways = page
      .replace(/<noscript>[^]*?<\/noscript>/g, "")
      .match(/<a\b[^>]*(?:account\.html|app\.workstour\.com)[^>]*>/g);
  assert.ok(ways.length > 1);
  for (const way of ways) assert.match(way, /\bhidden\b/);
  const plain = async (...path) => (await read(...path)).replaceAll("\r", "");
  for (const [site, kit] of [
    ["logo.svg", "mark.svg"],
    ["favicon.svg", "mark-small.svg"],
  ])
    assert.equal(
      await plain(WEBSITE, site),
      await plain(WEBSITE, "../marketing/src/logo", kit),
    );
});

test("the website is served from this computer, its own files and nothing else", async () => {
  const dir = await mkdtemp(join(tmpdir(), "website-"));
  await buildWebsite({ env: {}, out: dir });
  const server = await websiteServer({ dir, url: ADDRESSES.WEBSITE_URL });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  // Node's own request: fetch does not let a test say which host it asks for.
  const ask = (path, { method = "GET", ...headers } = {}) =>
    new Promise((done, failed) =>
      request(
        {
          host: "127.0.0.1",
          port: server.address().port,
          path,
          method,
          headers: { Host: "www.workstour.com", ...headers },
        },
        async (res) => {
          const parts = [];
          for await (const part of res) parts.push(part);
          done({
            ...res.headers,
            status: res.statusCode,
            body: parts.join(""),
          });
        },
      )
        .on("error", failed)
        .end(),
    );
  try {
    const front = await ask("/?from=a-post");
    assert.equal(front.status, 200);
    assert.equal(front["content-type"], "text/html; charset=utf-8");
    assert.equal(front["x-frame-options"], "DENY");
    assert.equal(front.body, await read(dir, "index.html"));
    assert.equal((await ask("/shared/free-time.js")).status, 200);
    // A copy the browser has is not sent again, also through Cloudflare.
    for (const mark of [front.etag, "W/" + front.etag])
      assert.equal((await ask("/", { "If-None-Match": mark })).status, 304);
    const small = await ask("/style.css", { "Accept-Encoding": "gzip, br" });
    assert.equal(small["content-encoding"], "gzip");
    const head = await ask("/", { method: "HEAD" });
    assert.deepEqual([head.status, head.body], [200, ""]);
    // Without www the same page is asked for at the one address.
    const bare = await ask("/style.css", { Host: "workstour.com" });
    assert.deepEqual(
      [bare.status, bare.location],
      [301, "https://www.workstour.com/style.css"],
    );
    for (const path of [
      "/README.md",
      "/.env",
      "/../package.json",
      "/%2e%2e/package.json",
      "/images",
      "http://workstour.com/",
    ])
      assert.equal((await ask(path)).status, 404, path);
    const missing = await ask("/missing");
    assert.equal(missing.status, 404);
    assert.ok(missing.body.includes(`Works Tour v${manifest.version}`));
    assert.equal((await ask("/", { method: "POST" })).status, 405);
  } finally {
    server.close();
    server.closeAllConnections();
    await rm(dir, { recursive: true, force: true });
  }
});

test("the website shows how to reach the company only as it is told", async () => {
  const out = await mkdtemp(join(tmpdir(), "website-"));
  try {
    const env = {
      WEBSITE_EMAIL: "hello@example.com",
      WEBSITE_PHONE: "+880 1700-000000",
    };
    await buildWebsite({ env, out });
    const page = await read(out, "index.html");
    assert.match(page, /name="contact-email" content="hello@example\.com"/);
    assert.match(page, /name="contact-phone" content="\+880 1700-000000"/);
    for (const wrong of [
      { WEBSITE_EMAIL: "hello" },
      { WEBSITE_EMAIL: 'a"><script>@example.com' },
      { WEBSITE_PHONE: "call us" },
    ])
      await assert.rejects(
        buildWebsite({ env: wrong, out }),
        new RegExp(Object.keys(wrong)[0]),
      );
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});
