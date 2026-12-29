import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const lines = (data) => data.toString("utf8").replaceAll("\r\n", "\n");

test("the website carries the kit's logo and link picture", async () => {
  for (const [site, kit] of [
    ["public/tour-factory.svg", "marketing/src/logo/mark.svg"],
    ["public/favicon.svg", "marketing/src/logo/mark-small.svg"],
  ])
    assert.equal(lines(await read(site)), lines(await read(kit)), site);
  assert.deepEqual(
    await read("public/link-image.png"),
    await read("marketing/out/link-image-1200x630.png"),
  );
});

test("the website, the flyer's code and the kit give one address", async () => {
  const { address } = JSON.parse(await read("marketing/src/site.json"));
  const url = `https://${address}/`;
  assert.ok(lines(await read("marketing/src/qr.svg")).includes(url));
  const page = lines(await read("index.html"));
  for (const tag of [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:url" content="${url}" />`,
    `content="${url}link-image.png"`,
  ])
    assert.ok(page.includes(tag), tag);
});

// Scripts find their element by id; a second element with the same id takes
// the other one's place without a word, as the landing page's account menu
// once hid the park's own Sign out menu.
test("every id in the app's page names one element", async () => {
  const ids = [
    ...lines(await read("index.html")).matchAll(/\sid="([^"]+)"/g),
  ].map((match) => match[1]);
  const twice = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(twice, []);
});
