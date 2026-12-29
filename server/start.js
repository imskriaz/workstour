import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "./services.js";

if (process.argv.includes("--dev")) {
  const { build } = await import("vite");
  await build({
    root: fileURLToPath(new URL("../", import.meta.url)),
    logLevel: "warn",
  });
}

// The park's own settings, such as the number payments are sent to, are kept
// in a file beside the code that is never committed. What is already set in
// the environment wins. PARK_ENV_FILE names another file, or none when empty.
const envFile = process.env.PARK_ENV_FILE ?? ".env.local";
if (envFile && existsSync(envFile)) process.loadEnvFile(envFile);

const kernel = createServer({ log: console.log });
await kernel.start();

// Stop cleanly when asked to, so nobody's request is cut off mid-reply.
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received; stopping.`);
    await kernel.stop();
    process.exit(0);
  });
