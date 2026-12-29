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

test("a file that has outgrown one part is known, and the list only shrinks", () => {
  // AGENTS.md: about 400 lines is a sign a file holds more than one part.
  // These are the files past that today. Split one and take it off the list;
  // a new file may not join it.
  const known = new Set(
    `src/equipment-process.js src/equipment-dyeing.js src/equipment-weaving.js
     src/engine.js src/campus-world.js src/operator-hardware.js
     src/equipment-apparel.js src/campus-shuttle.js src/equipment-fibre.js
     shared/shuttle.js src/equipment-specialty.js src/process-board.js
     src/machines.js src/ui.js src/site-facilities.js src/people.js
     src/campus-exterior.js shared/cart-journey.js shared/cart-driver.js
     src/landing.js src/library-community.js src/library-materials.js src/library.js src/main.js
     src/showcase-preview.js server/community-routes.js server/http.js`.split(
      /\s+/,
    ),
  );
  // A campus plan is content, not code: it lists a campus's register
  // sections and is as long as the campus is (AGENTS.md, "Content is data").
  const content = /^core[\\/]campus-plan-\d+\.js$/;
  const long = Object.keys(MAY_IMPORT)
    .flatMap(files)
    .filter((file) => !content.test(file))
    .filter((file) => readFileSync(file, "utf8").split("\n").length > 410)
    .map((file) => file.split(sep).join("/"));
  assert.deepEqual(
    long.filter((file) => !known.has(file)),
    [],
    "a new file passed about 400 lines: split it",
  );
});
