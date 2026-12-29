// The local board reads these files beside the original checks.json. Separate
// runners own separate starts. Each finished check replaces only its own result.
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const file = resolve(
  process.env.PARK_CHECKS_FILE ||
    fileURLToPath(new URL("../data/checks.json", import.meta.url)),
);

export function checkFeed(path = file) {
  const folder = path + ".d",
    active = "running-" + process.pid;
  function save(key, value) {
    mkdirSync(folder, { recursive: true });
    const target = join(folder, key + ".json");
    const next = target + "." + process.pid;
    writeFileSync(next, JSON.stringify(value) + "\n");
    renameSync(next, target);
  }
  return {
    start(name) {
      save(active, { name, at: new Date().toISOString(), pid: process.pid });
    },
    end(name, passed, seconds) {
      if (!/^[a-z0-9-]+$/.test(name)) throw Error("Invalid audit name");
      save("result-" + name, {
        name,
        passed,
        seconds,
        at: new Date().toISOString(),
      });
      rmSync(join(folder, active + ".json"), { force: true });
    },
  };
}

export const { start: checkStarted, end: checkEnded } = checkFeed();
