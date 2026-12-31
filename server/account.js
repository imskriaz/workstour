// Makes an account on the park's database, with the floors the park assigns:
//   PARK_PASSWORD=… npm run account -- username 1-6,12,jute-mill/D12/1 [package]
import { existsSync } from "node:fs";
import { accounts, auth } from "./auth.js";
import { loadConfig } from "./config.js";
import { createActivity } from "./activity.js";
import { recordsFor } from "./records.js";
import { grantsFrom } from "../core/floor-grants.js";
import { ADMINISTRATOR } from "../shared/activity.js";
import {
  DEFAULT_PACKAGE,
  DEFAULT_ROLE,
  PACKAGES,
  ROLES,
} from "../core/identity.js";

const envFile = process.env.PARK_ENV_FILE ?? ".env.local";
if (envFile && existsSync(envFile)) process.loadEnvFile(envFile);
const [username, spec, pack = DEFAULT_PACKAGE, role = DEFAULT_ROLE] =
    process.argv.slice(2),
  password = process.env.PARK_PASSWORD;
if (!username || !password || password.length < 12 || !spec)
  throw Error(
    "Set PARK_PASSWORD (12+ characters), then npm run account -- username 1-6,12,jute-mill/D12/1 [package] [role]",
  );
if (!PACKAGES[pack])
  throw Error(
    `Unknown package "${pack}". Known: ${Object.keys(PACKAGES).join(", ")}`,
  );
if (!ROLES.includes(role))
  throw Error(`Unknown role "${role}". Known: ${ROLES.join(", ")}`);
const grants = grantsFrom(spec, false),
  records = await recordsFor(loadConfig()),
  path = process.env.PARK_ACCOUNTS,
  service = auth(accounts(path), !path, { kept: records });
try {
  await service.create({ username, password, grants, package: pack, role });
  await createActivity(records).note(ADMINISTRATOR, "admin-account", {
    detail: `made ${username.toLowerCase()}`,
  });
  console.log("Account created. It can sign in now.");
} finally {
  service.close();
  await records.close();
}
