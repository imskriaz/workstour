import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

// The folder table in AGENTS.md, as a check: which folders a folder's code
// may import from.
const MAY_IMPORT = {
  core: ["core"],
  shared: ["shared", "core"],
  src: ["src", "shared", "core"],
  server: ["server", "shared", "core"],
};

const files = (folder) =>
  readdirSync(folder, { recursive: true })
    .filter((name) => /\.(js|mjs)$/.test(name))
    .map((name) => join(folder, name));
const imports = (file) =>
  [
    ...readFileSync(file, "utf8").matchAll(
      /(?:^|\n)\s*(?:import|export)\s[^"'`;]*?from\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)|(?:^|\n)\s*import\s*["']([^"']+)["']/g,
    ),
  ].map((m) => m[1] ?? m[2] ?? m[3]);

test("each folder imports only from the folders the code rule allows", () => {
  const broken = [];
  for (const [folder, allowed] of Object.entries(MAY_IMPORT))
    for (const file of files(folder))
      for (const target of imports(file)) {
        if (!target.startsWith(".")) continue; // a package or a node: builtin
        const top = relative(".", resolve(dirname(file), target)).split(sep)[0];
        if (!allowed.includes(top))
          broken.push(`${file} imports ${target} (${top}/)`);
      }
  assert.deepEqual(broken, []);
});

test("the core depends on no package: it runs anywhere the language does", () => {
  for (const file of files("core"))
    for (const target of imports(file))
      assert.ok(
        target.startsWith("./") || target.startsWith("../"),
        `${file} imports ${target}`,
      );
});
