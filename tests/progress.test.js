import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const statusPath = "docs/STATUS.md";
const guard = "tools/check-progress.mjs";
const first =
  "| Entrance | 17 December | Desk inspection passed. | Desk report |";
const second = "| Board | 16 December | Phone audit passed. | Phone report |";
const result =
  "| Entrance | 17 December | Pass issued on both routes. | Desk report |";
const status = (...rows) =>
  [
    "## Checked today",
    "",
    "| Check | Date | Result | Local report |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\r\n");

function fixture(t, { archive = false } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "tour-progress-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const run = (command, ...args) => {
    const result = spawnSync(command, args, { cwd, encoding: "utf8" });
    if (result.error) throw result.error;
    return result;
  };
  const git = (...args) => {
    const result = run("git", ...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  for (const directory of ["docs", "server", "tools"])
    mkdirSync(join(cwd, directory));
  for (const path of [guard, "server/status-records.js"])
    copyFileSync(new URL("../" + path, import.meta.url), join(cwd, path));
  const write = (path, text) => writeFileSync(join(cwd, path), text);
  const setStatus = (...rows) => write(statusPath, status(...rows));
  const check = (...args) => run(process.execPath, guard, ...args);
  const commit = (message) => {
    git("add", "--all");
    git("commit", "--quiet", "-m", message);
    return git("rev-parse", "HEAD");
  };
  const version = (value, locked = value, root = locked) => {
    write("package.json", JSON.stringify({ type: "module", version: value }));
    write(
      "package-lock.json",
      JSON.stringify({ version: locked, packages: { "": { version: root } } }),
    );
  };
  version("1.2.9");
  setStatus(first, second);
  if (!archive) {
    git("init", "--quiet", "--initial-branch=main");
    git("config", "user.name", "Progress test");
    git("config", "user.email", "progress@example.invalid");
    git("config", "commit.gpgSign", "false");
  }
  return { write, setStatus, check, commit, git, version };
}

function passes(result) {
  assert.equal(result.status, 0, result.stderr);
}

function refuses(result, message = /Record a new result/) {
  assert.equal(result.status, 1);
  assert.match(result.stderr, message);
}

test("a clean tree, an archive and a first commit can be checked", (t) => {
  const source = fixture(t);
  passes(source.check());
  source.commit("Initial record");
  passes(source.check());
  const archive = fixture(t, { archive: true });
  archive.setStatus();
  passes(archive.check());
});

test("untracked and staged documentation work needs a new public result", (t) => {
  const { check, commit, git, setStatus, write, version } = fixture(t);
  commit("Initial record");
  write("docs/plan.md", "A new plan");
  refuses(check());
  git("add", "docs/plan.md");
  refuses(check());
  for (const top of [
    first.replace("17 December", "18 December"),
    first.replace("Desk report", "New report"),
    first.replace("Entrance", "New title"),
    first.replace("Desk inspection passed.", "**Desk  inspection passed.**"),
    second,
  ]) {
    setStatus(top, first, second);
    refuses(check());
  }
  setStatus("| Incomplete row | 17 December |", second);
  refuses(check(), /incomplete row/);
  setStatus(result, first, second);
  refuses(check(), /bump the version/);
  version("1.2.8");
  refuses(check(), /bump the version/);
  version("1.2.10", "1.2.9", "1.2.10");
  refuses(check(), /package-lock/);
  version("1.2.10", "1.2.10", "1.2.9");
  refuses(check(), /package-lock/);
  version("1.2.10");
  refuses(check(), /Staged changes/);
  git("add", "--all");
  passes(check());
  commit("Record the new result");
  write("docs/plan.md", "Changed plan");
  refuses(check());
});

test("a main push checks each first-parent commit even when the tip has a new result", (t) => {
  const { check, commit, setStatus, write, version } = fixture(t);
  const base = commit("Initial record");
  setStatus(result, first, second);
  version("1.2.10");
  const good = commit("Record the new result");
  write("docs/plan.md", "A plan without a progress update");
  const bad = commit("Change the plan");
  setStatus(
    "| Board | 18 December | Keyword search passed. | Search report |",
    result,
  );
  version("1.3.0");
  const tip = commit("Record the search check");
  passes(check("--push", base, good));
  passes(check("--push", bad, tip));
  refuses(
    check("--push", base, tip),
    new RegExp(`${bad}:.*Record a new result`),
  );
  passes(check("--push", "0".repeat(40), tip));
  setStatus(first);
  const unversioned = commit("Forgot the bump");
  version("1.3.1");
  setStatus(second);
  const fixed = commit("Next release");
  refuses(
    check("--push", tip, fixed),
    new RegExp(unversioned + ":.*bump the version"),
  );
  refuses(check("--push", "1".repeat(40), tip), /Progress check failed/);
});
