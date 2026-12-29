import test from "node:test";
import assert from "node:assert/strict";
import { listName } from "../src/section-register.js";

test("a long section name is shortened in a list only where it stays its own", () => {
  const names = [
    "Visitor reception: welcome, passes and safety briefing",
    "Sewing: line 1",
    "Sewing: line 2",
    "Yarn godown",
  ];
  assert.deepEqual(
    names.map((name) => listName(name, names)),
    [
      ["Visitor reception", "Welcome, passes and safety briefing"],
      ["Sewing: line 1"],
      ["Sewing: line 2"],
      ["Yarn godown"],
    ],
  );
});
