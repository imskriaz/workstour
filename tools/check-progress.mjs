import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readPublicChecks } from "../server/status-records.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const path = "docs/STATUS.md";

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

function checks(text, errors = []) {
  return readPublicChecks(text.split(/\r\n?|\n/), path, errors);
}

const comparable = (result) => result.replace(/\s+/g, " ").toLowerCase();

function checkUpdate(current, baseline, label) {
  const errors = [];
  const [top] = checks(current, errors);
  if (errors.length) throw new Error(`${label} ${errors.join(" ")}`);
  if (!top.check || !top.result)
    throw new Error(`${label} Add a named check and result to ${path}.`);
  const result = comparable(top.result);
  if (checks(baseline).some((entry) => comparable(entry.result) === result))
    throw new Error(
      `${label} Record a new result in the first row of Checked today in ${path}.`,
    );
}

function checkVersion(ref, parent) {
  const json = (file, revision = ref) =>
    JSON.parse(
      revision === null
        ? readFileSync(new URL("../" + file, import.meta.url), "utf8")
        : requireGit("show", revision + ":" + file),
    );
  const { version } = json("package.json");
  const lock = json("package-lock.json");
  const label = ref === "" ? "Staged changes" : (ref ?? "Working tree");
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))
    throw new Error(label + ": expected a major.minor.patch version.");
  if (lock.version !== version || lock.packages?.[""]?.version !== version)
    throw new Error(label + ": package-lock.json must match package.json.");
  if (!parent) return;
  const previous = json("package.json", parent).version;
  const parts = version.split(".").map(BigInt);
  const old = previous.split(".").map(BigInt);
  const index = parts.findIndex((value, i) => value !== old[i]);
  if (index === -1 || parts[index] < old[index])
    throw new Error(
      label +
        ": bump the version above " +
        previous +
        " with npm version patch --no-git-tag-version.",
    );
}

function checkWorktree() {
  if (
    !lstatSync(new URL("../.git", import.meta.url), { throwIfNoEntry: false })
  )
    return;
  if (!requireGit("status", "--porcelain=v1", "--untracked-files=normal")) {
    checkVersion(null);
    return;
  }
  const head = git("rev-parse", "--verify", "--quiet", "HEAD");
  if (head.status !== 0 && head.status !== 1)
    throw new Error(head.stderr.trim() || "Git could not resolve HEAD.");
  checkUpdate(
    readFileSync(new URL("../" + path, import.meta.url), "utf8"),
    head.status === 0 ? requireGit("show", `HEAD:${path}`) : "",
    "Working tree:",
  );
  checkVersion(null, head.status === 0 ? "HEAD" : null);
  if (requireGit("diff", "--cached", "--name-only")) {
    checkVersion("", head.status === 0 ? "HEAD" : null);
    checkUpdate(
      requireGit("show", ":" + path),
      head.status === 0 ? requireGit("show", "HEAD:" + path) : "",
      "Staged changes:",
    );
  }
}

function checkPush(before, after) {
  const objectId = /^(?:[\da-f]{40}|[\da-f]{64})$/;
  if (!objectId.test(before) || !objectId.test(after))
    throw new Error("A push check needs the full before and after commit IDs.");
  requireGit("cat-file", "-e", `${after}^{commit}`);
  if (/^0+$/.test(before)) {
    // A newly created branch has no prior tip and can include old history.
    checkUpdate(requireGit("show", `${after}:${path}`), "", `${after}:`);
    checkVersion(after);
    return;
  }
  requireGit("cat-file", "-e", `${before}^{commit}`);
  const range = requireGit(
    "rev-list",
    "--first-parent",
    "--reverse",
    `${before}..${after}`,
  );
  for (const commit of range.split(/\r?\n/).filter(Boolean)) {
    checkUpdate(
      requireGit("show", `${commit}:${path}`),
      requireGit("show", `${commit}^1:${path}`),
      `${commit}:`,
    );
    checkVersion(commit, commit + "^1");
  }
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
