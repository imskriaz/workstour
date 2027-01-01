import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Text once saved in the wrong encoding shows broken letters to visitors.
const BROKEN =
  /[\u00c2\u00c3\u00e2][\u0080-\u00bf\u0152\u0192\u201c-\u201e\u2020\u20ac\u2122]/;

test("no text is damaged by a wrong encoding", () => {
  const damaged = [];
  for (const folder of ["core", "shared", "src", "server", "docs", "tools"])
    for (const file of readdirSync(folder, { recursive: true }))
      if (/\.(js|mjs|css|json|md)$/.test(file)) {
        const at = readFileSync(`${folder}/${file}`, "utf8")
          .split("\n")
          .findIndex((line) => BROKEN.test(line));
        if (at >= 0) damaged.push(`${folder}/${file}:${at + 1}`);
      }
  assert.deepEqual(damaged, []);
});
