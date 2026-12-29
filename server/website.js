// The website is a site of its own at another address, and keeps nothing: it
// asks the park for accounts, profiles and passes from the visitor's browser.
// PARK_WEBSITES names the addresses allowed to do that. Every other site is
// refused, and even the website reaches only what is listed here: never the
// administrator's page, the floors or anything done inside the park.
const OPEN = [
  /^\/api\/(config|session|login|register|logout|profile|profile\/log)$/,
  /^\/api\/campuses(\/[a-z0-9-]+)?$/,
  /^\/api\/access\/(purchase|quote|request\/P\d{4,})$/,
];
// How long a browser may remember that it was allowed.
const REMEMBER_SECONDS = 600;

// "https://a.example, https://b.example" to a list of addresses. The first is
// the website the park itself links to.
export function websitesFrom(text) {
  return text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((value) => {
      let url;
      try {
        url = new URL(value);
      } catch {
        throw Error(`PARK_WEBSITES: ${value} is not a web address`);
      }
      const here = ["localhost", "127.0.0.1"].includes(url.hostname);
      if (url.protocol !== "https:" && !(here && url.protocol === "http:"))
        throw Error(`PARK_WEBSITES: ${value} must start with https://`);
      if (url.origin !== value.replace(/\/$/, ""))
        throw Error(`PARK_WEBSITES: ${value} must be an address with no path`);
      return url.origin;
    });
}

// Says whether a request is the website asking for something open to it, and
// if so lets the visitor's browser hand it the answer.
export function createWebsiteAccess(websites) {
  const known = new Set(websites);
  return (req, res, path) => {
    const { origin } = req.headers;
    if (!known.has(origin) || !OPEN.some((route) => route.test(path)))
      return false;
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods", "GET, POST");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", String(REMEMBER_SECONDS));
    }
    return true;
  };
}
