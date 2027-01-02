import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const lines = (data) => data.toString("utf8").replaceAll("\r\n", "\n");

test("the website carries the kit's logo and link picture", async () => {
  for (const [site, kit] of [
    ["public/tour-factory.svg", "assets/src/logo/mark.svg"],
    ["public/favicon.svg", "assets/src/logo/mark-small.svg"],
  ])
    assert.equal(lines(await read(site)), lines(await read(kit)), site);
  assert.deepEqual(
    await read("public/link-image.png"),
    await read("assets/out/share-park-1200x630.png"),
  );
});

test("the website, the flyer and its code lead to one address", async () => {
  const { address } = JSON.parse(await read("assets/src/site.json"));
  const canonical = "https://workstour.com/";
  assert.equal(`https://${address}/`, canonical);
  assert.ok(lines(await read("assets/src/qr.svg")).includes(canonical));
  const page = lines(await read("index.html"));
  for (const tag of [
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `content="${canonical}share/park.jpg"`,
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
