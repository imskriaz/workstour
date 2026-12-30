import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the progress guard uses the live Status data source", async () => {
  const source = await readFile("tools/check-progress.mjs", "utf8");
  assert.match(source, /server\/status-data\.js/);
  assert.doesNotMatch(
    source,
    /OWNER-REQUESTS|REQUEST-HISTORY|docs\/STATUS\.md/,
  );
});
