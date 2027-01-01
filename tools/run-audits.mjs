// Every browser audit, one after another, against one local server.
// Usage: node tools/run-audits.mjs [name ...]   (no names: all of them)
// Builds the app, serves it with the demo passes, runs each audit and prints
// a table. Exits 1 if any audit fails. Reports land in test-results/.
import { spawn } from "node:child_process";
import { build } from "vite";
import { AUDITS } from "../server/audit-catalog.js";
import { checkEnded, checkStarted } from "./check-feed.mjs";
import { deskPassword } from "./park-desk.mjs";

// The audits never use the production port (4173) or its build: they serve
// their own build on their own port, so the park in service is not disturbed.
const AUDIT_PORT = process.env.PARK_AUDIT_PORT || "4183",
  // Two runs at once each need a build of their own.
  AUDIT_BUILD = process.env.PARK_AUDIT_BUILD || "dist-audit",
  // The audits may ask the park's desk what it was told (park-desk.mjs).
  DESK = process.env.PARK_AUDIT_DESK || deskPassword();
const origin = process.env.PARK_URL || "http://127.0.0.1:" + AUDIT_PORT;

const wanted = process.argv.slice(2),
  unknown = wanted.filter((name) => !AUDITS[name]);
if (unknown.length) {
  console.error(
    `Unknown audit: ${unknown.join(", ")}. Known: ${Object.keys(AUDITS).join(", ")}`,
  );
  process.exit(2);
}
const names = wanted.length ? wanted : Object.keys(AUDITS);

const run = (args, options = {}) =>
  new Promise((done) => {
    const child = spawn(process.execPath, args, {
      stdio: ["ignore", "pipe", "pipe"],
      // Each audit is told where the park under test is.
      env: { ...process.env, PARK_URL: origin, PARK_AUDIT_DESK: DESK },
      ...options,
    });
    let tail = "";
    const keep = (chunk) => (tail = (tail + chunk).slice(-1500));
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.on("error", (error) => keep(`\n${error.message}`));
    child.on("close", (code, signal) => {
      if (signal) keep(`\nAudit interrupted by ${signal}`);
      done({ code: code ?? 1, tail });
    });
  });

const withoutParkUrl = () => {
  const env = { ...process.env };
  delete env.PARK_URL;
  return env;
};

async function ready() {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(origin + "/api/health")).ok) return true;
    } catch {
      // Not listening yet.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

// An audit run that is given PARK_URL uses the server already running there.
let served = null;
if (!process.env.PARK_URL) {
  // Two runs on one port would share one park, its mutes and its messages.
  if (
    await fetch(origin + "/api/health").then(
      () => true,
      () => false,
    )
  ) {
    console.error(
      `Something already answers at ${origin}. Let that run end, or set PARK_AUDIT_PORT.`,
    );
    process.exit(2);
  }
  await build({
    mode: "audit",
    logLevel: "error",
    build: { outDir: AUDIT_BUILD, emptyOutDir: true },
  });
  served = spawn(process.execPath, ["server/start.js"], {
    stdio: "ignore",
    env: {
      ...process.env,
      PORT: AUDIT_PORT,
      PARK_FILES: AUDIT_BUILD,
      // The audits never read or write the park's own data or settings.
      PARK_DATABASE_URL: "memory",
      PARK_ADMIN_PASSWORD: DESK,
      PARK_ENV_FILE: "",
    },
  });
}
let failed = 0;
try {
  if (!(await ready())) throw Error("The park did not start at " + origin);
  for (const name of names) {
    checkStarted(name);
    const started = Date.now(),
      { code, tail } = await run(
        AUDITS[name],
        name === "circulation" ? { env: withoutParkUrl() } : {},
      ),
      seconds = Math.round((Date.now() - started) / 1000);
    checkEnded(name, !code, seconds);
    console.log(
      `${code ? "FAIL" : "pass"}  ${name.padEnd(14)} ${String(seconds).padStart(4)} s`,
    );
    if (code) {
      failed++;
      console.log(tail.replace(/^/gm, "      "));
    }
  }
} finally {
  served?.kill();
}
console.log(
  failed
    ? `${failed} of ${names.length} audits failed`
    : `All ${names.length} audits passed`,
);
process.exit(failed ? 1 : 0);
