// The website, ready to put online: a copy of website/ with its two addresses
// taken from the environment or from website/.env (see website/.env.example).
// Usage: npm run website   (writes website-dist/)
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fillReleaseVersion } from "./release-version.mjs";

const here = resolve(import.meta.dirname, "..");
export const WEBSITE = resolve(here, "website");

// What each setting replaces: the address the files themselves carry.
export const ADDRESSES = {
  WEBSITE_URL: "https://www.workstour.com",
  WEBSITE_PARK_URL: "https://app.workstour.com",
};

// How to reach the company. Either may be left out.
const CONTACT = {
  WEBSITE_EMAIL: {
    name: "contact-email",
    is: /^[^\s@"<>&]+@[^\s@"<>&]+\.[a-z]+$/i,
  },
  WEBSITE_PHONE: { name: "contact-phone", is: /^\+?[0-9][0-9 -]{5,20}$/ },
};

const PAGES = ["index.html", "404.html"],
  SHARED = ["free-time.js", "say-time.js"],
  THREE_FILES = ["three.module.min.js", "three.core.min.js"];

// Visitors type passwords at the park, so its address must be a whole, secure
// one. Only this machine may go without, for trying things out.
function address(name, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error(`${name} is not a web address: ${value}`);
  }
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw Error(`${name} must start with https://, not ${value}`);
  if (url.pathname !== "/" || url.search || url.hash || url.username)
    throw Error(`${name} must be an address alone, with no path: ${value}`);
  return url.origin;
}

export async function buildWebsite({ env = process.env, out } = {}) {
  const used = Object.fromEntries(
    Object.entries(ADDRESSES).map(([name, written]) => [
      name,
      address(name, env[name] || written),
    ]),
  );
  const told = Object.entries(CONTACT).map(([setting, { name, is }]) => {
    const value = (env[setting] ?? "").trim();
    if (value && !is.test(value))
      throw Error(`${setting} cannot be shown on the website: ${value}`);
    return [`name="${name}" content="`, value];
  });
  await rm(out, { recursive: true, force: true });
  await cp(WEBSITE, out, {
    recursive: true,
    filter: (from) => !/^(\.env|README\.md$)/.test(basename(from)),
  });
  // The few helpers the website shares with the park.
  for (const name of SHARED)
    await cp(resolve(here, "shared", name), resolve(out, "shared", name));
  // Self-hosted Three.js for the interactive hero scene (no external CDN).
  for (const name of THREE_FILES)
    await cp(
      resolve(here, "node_modules/three/build", name),
      resolve(out, "vendor", name),
    );
  const named = Object.fromEntries(
    Object.entries(ADDRESSES).map(([name, written]) => [written, used[name]]),
  );
  const written = new RegExp(
    `(${Object.values(ADDRESSES).join("|").replaceAll(".", "\\.")})`,
  );
  for (const name of PAGES) {
    const page = resolve(out, name),
      parts = (await readFile(page, "utf8")).split(written);
    let text = parts.map((part) => named[part] ?? part).join("");
    for (const [tag, value] of told)
      text = text.replace(tag, () => tag + value);
    await writeFile(page, fillReleaseVersion(text));
  }
  return used;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = resolve(WEBSITE, ".env");
  if (existsSync(file)) process.loadEnvFile(file);
  const used = await buildWebsite({ out: resolve(here, "website-dist") });
  console.log(
    `Website ready in website-dist/ for ${used.WEBSITE_URL}, with the park at ${used.WEBSITE_PARK_URL}`,
  );
}
