import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = "server/status-data.js";

function git(...args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  if (result.error) throw result.error;
  return result;
}

function requireGit(...args) {
  const result = git(...args);
  if (result.status !== 0)
    throw new Error(result.stderr.trim() || `git ${args[0]} failed.`);
  return result.stdout.trimEnd();
}

function version(ref = null) {
  const packageFile = ref
    ? requireGit("show", `${ref}:package.json`)
    : readFileSync(new URL("../package.json", import.meta.url), "utf8");
  const lockFile = ref
    ? requireGit("show", `${ref}:package-lock.json`)
    : readFileSync(new URL("../package-lock.json", import.meta.url), "utf8");
  const pkg = JSON.parse(packageFile);
  const lock = JSON.parse(lockFile);
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version))
    throw new Error(
      `${ref ?? "Working tree"}: expected a major.minor.patch version.`,
    );
  if (
    lock.version !== pkg.version ||
    lock.packages?.[""]?.version !== pkg.version
  )
    throw new Error(
      `${ref ?? "Working tree"}: package-lock.json must match package.json.`,
    );
  return pkg.version;
}

function checkVersion(ref, parent) {
  const current = version(ref);
  if (!parent) return;
  const previous = version(parent).split(".").map(Number);
  const next = current.split(".").map(Number);
  if (
    next.every((value, index) => value === previous[index]) ||
    next.some((value, index) => value < previous[index])
  )
    throw new Error(`${ref}: bump the version above ${version(parent)}.`);
}

function checkWorktree() {
  if (
    !lstatSync(new URL("../.git", import.meta.url), { throwIfNoEntry: false })
  )
    return;
  const head = git("rev-parse", "--verify", "--quiet", "HEAD");
  checkVersion(null, head.status === 0 ? "HEAD" : null);
  const statusData = readFileSync(
    new URL("../" + source, import.meta.url),
    "utf8",
  );
  if (
    !statusData.includes("STATUS_TASKS") ||
    !statusData.includes("STATUS_CHECKS")
  )
    throw new Error(`${source}: missing the live Status task feed.`);
}

function checkPush(before, after) {
  if (!/^[\da-f]{40,64}$/.test(before) || !/^[\da-f]{40,64}$/.test(after))
    throw new Error("A push check needs the full before and after commit IDs.");
  requireGit("cat-file", "-e", `${after}^{commit}`);
  const range = requireGit(
    "rev-list",
    "--first-parent",
    "--reverse",
    `${before}..${after}`,
  );
  for (const commit of range.split(/\r?\n/).filter(Boolean))
    checkVersion(commit, commit + "^1");
}

try {
  const args = process.argv.slice(2);
  if (!args.length) checkWorktree();
  else if (args.length === 3 && args[0] === "--push")
    checkPush(args[1], args[2]);
  else
    throw new Error(
      "Usage: node tools/check-progress.mjs [--push before after]",
    );
} catch (error) {
  console.error(`Progress check failed. ${error.message}`);
  process.exitCode = 1;
}
