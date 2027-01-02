import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { shareTags } from "../server/share-tags.js";
import { serveStaticFile } from "../server/static-file.js";

const PAGE = `<html>
  <head>
    <title>Ours &amp; yours</title>
    <meta
      name="description"
      content="The page&#39;s own words."
    />
    <link rel="canonical" href="https://workstour.com/old" />
    <meta property="og:title" content="Old" />
  </head>
  <body></body>
</html>`;
const NOWHERE = join(tmpdir(), "no-such-share-folder");
const object = {
  floorCode: "C8F31",
  floorTitle: "Sewing lines",
  object: { title: "Overlock, 3-thread", section: "Sewing" },
};
const floor = {
  code: "C8F31",
  title: "Sewing lines",
  buildingName: "Garment block",
  clusterTitle: "Knit composite",
  objects: [{ category: "machine" }, { category: "role" }],
};
const library = {
  clusterBySlug: new Map([["knit", { title: "Knit composite" }]]),
  buildingByCode: new Map(),
  floorByCode: new Map([["C8F31", floor]]),
  objectById: new Map([["overlock", object]]),
  processById: new Map([
    ["P1", { title: "Cut parts", fromTitle: "Cutting", toTitle: "Sewing" }],
  ]),
  academyById: new Map(),
  curriculumById: new Map(),
  formulaById: new Map(),
};
const data = {
  getLibrary: async () => library,
  getDocument: async (path) => {
    if (path !== "guide") throw Error("Document not found.");
    return {
      title: "Guide",
      folder: "evidence",
      lines: ["# Guide", "Read me."],
    };
  },
  getPublicAccount: (id) =>
    id === "alice"
      ? { name: 'Alice "$&" <b>Rahman</b>', headline: "", bio: "Knits." }
      : null,
  getArticle: (id) =>
    id === "yarn" ? { title: "Yarn", body: "**Yarn** is [spun](/x)." } : null,
  getGroup: (id) => (id === "dyers" ? { name: "Dyers" } : null),
  getCertificate: async () => null,
};
const tags = async (address, folder = NOWHERE) => {
  const html = await shareTags(PAGE, address, data, folder),
    read = (name) =>
      html.match(
        new RegExp(`(?:property|name)="${name}" content="([^"]*)"`),
      )?.[1];
  return {
    html,
    title: html.match(/<title>(.*)<\/title>/)[1],
    url: read("og:url"),
    description: read("og:description"),
    image: read("og:image"),
    type: read("og:type"),
    read,
  };
};

test("a link shows the title, words and picture of its own page", async () => {
  for (const [address, title, words, image] of [
    ["/library/object/overlock", "Overlock, 3-thread", /Sewing/, "machine"],
    ["/library/floor/C8F31", "Sewing lines", /1 machine\b/, "library"],
    ["/library/process/P1", "Cut parts", /from Cutting to Sewing/, "learn"],
    ["/docs/guide", "Guide", /Read me/, "library"],
    ["/groups/dyers", "Dyers", /own words/, "people"],
  ]) {
    const page = await shareTags(PAGE, address, data, NOWHERE),
      seen = await tags(address);
    assert.equal(seen.title, `${title} | Works Tour`, address);
    assert.equal(seen.read("og:title"), seen.title);
    assert.equal(seen.read("twitter:title"), seen.title);
    assert.match(seen.description, words, address);
    assert.equal(seen.url, `https://workstour.com${address}`);
    assert.match(page, new RegExp(`rel="canonical" href="${seen.url}"`));
    // The picture stands in until the kind's own one is delivered.
    assert.equal(seen.image, "https://workstour.com/share/park.jpg");
    const folder = await mkdtemp(join(tmpdir(), "share-"));
    await writeFile(join(folder, `${image}.jpg`), image);
    assert.match(
      (await tags(address, folder)).image,
      new RegExp(`/share/${image}\\.jpg\\?v=[0-9a-f]{8}$`),
    );
    await rm(folder, { recursive: true });
  }
});

test("names and texts from people are words, never markup", async () => {
  const person = await tags("/people/alice");
  assert.equal(person.title, "Alice &quot;$&amp;&quot; Rahman | Works Tour");
  assert.equal(person.description, "Knits.");
  const article = await tags("/articles/yarn");
  assert.equal(article.description, "Yarn is spun.");
  assert.equal(article.type, "article");
});

test("a page without a record keeps the words of its HTML", async () => {
  for (const address of [
    "/",
    "/?campus=nowhere&fbclid=1",
    "/library/docs/any-words-they-like",
    "/library/object/unknown",
    "/people/private-person",
    "/articles/secret-draft",
    "/library/%E0%A4%A",
  ]) {
    const page = await tags(address);
    assert.equal(page.title, "Ours &amp; yours", address);
    assert.equal(page.description, "The page&#39;s own words.");
    assert.doesNotMatch(page.title + page.description, /secret|private|they/);
  }
  assert.equal(
    (await tags("/?campus=nowhere&fbclid=1")).url,
    "https://workstour.com/",
  );
  const campus = await tags("/?campus=knit&utm_source=x");
  assert.equal(campus.title, "Knit composite | Works Tour");
  assert.equal(campus.url, "https://workstour.com/?campus=knit");
});

test("every tag stands once and long names end at a word", async () => {
  const { html } = await tags("/library/object/overlock");
  for (const name of ["og:title", "og:image", "twitter:card", "description"])
    assert.equal(html.split(`="${name}"`).length, 2, name);
  object.object.title = "Circular knitting machine ".repeat(6).trim();
  const long = await tags("/library/object/overlock");
  assert.ok(long.title.length <= 70);
  assert.match(long.title, /(Circular|knitting|machine) \| Works Tour$/);
  object.object.title = "Overlock, 3-thread";
});

test("a changed picture gives the page a new ETag, and the switch ends it", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "share-page-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "share"));
  await writeFile(join(root, "index.html"), PAGE);
  await writeFile(join(root, "share", "park.jpg"), "one");
  const open = async (method = "GET", on = true) => {
    const answer = {};
    await serveStaticFile({
      req: { method, url: "/", headers: { accept: "text/html" } },
      res: {
        writeHead: (status, headers) =>
          Object.assign(answer, { status, headers }),
        end: (body) => (answer.body = body?.toString()),
      },
      path: "/",
      root,
      pages: { "/": "/index.html" },
      mime: { ".html": "text/html; charset=utf-8" },
      features: { "share-tags": on },
      json: assert.fail,
      share: data,
    });
    return answer;
  };
  const first = await open(),
    head = await open("HEAD");
  assert.match(first.body, /share\/park\.jpg\?v=/);
  assert.equal(head.body, undefined);
  assert.equal(head.headers.ETag, first.headers.ETag);
  await writeFile(join(root, "share", "park.jpg"), "another");
  assert.notEqual((await open()).headers.ETag, first.headers.ETag);
  assert.equal((await open("GET", false)).body, PAGE);
});
