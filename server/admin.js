// The administrator's sign-in. It is separate from visitors' accounts: one
// password, set on the server and never sent anywhere, its own cookie, and a
// tight limit on attempts. With no password set there is no administrator and
// nothing here lets anyone in.
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

export const ADMIN_COOKIE = "sw_admin";
const TOKEN = new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([a-f0-9]{64})(?:;|$)`);

export function createAdmin({
  password = "",
  hours = 8,
  attemptsPerMinute = 6,
} = {}) {
  const enabled = password.length > 0,
    salt = randomBytes(16),
    // Only a digest of the password is kept in memory.
    digest = enabled ? scryptSync(password, salt, 32) : null,
    sessions = new Map(),
    attempts = new Map(),
    maxAge = hours * 3600 * 1000;
  const live = (token) => {
    const end = sessions.get(token);
    if (end && end > Date.now()) return true;
    sessions.delete(token);
    return false;
  };
  return {
    enabled,
    maxAge,
    // A token for a correct password; null for a wrong one; "wait" when there
    // have been too many tries from that address this minute.
    async login(given, ip) {
      const now = Date.now();
      let bucket = attempts.get(ip);
      if (!bucket || now >= bucket.end) {
        bucket = { end: now + 60000, n: 0 };
        attempts.set(ip, bucket);
      }
      if (++bucket.n > attemptsPerMinute) return "wait";
      if (!enabled || typeof given !== "string" || given.length > 200)
        return null;
      const candidate = await derive(given, salt, 32);
      if (!timingSafeEqual(candidate, digest)) return null;
      const token = randomBytes(32).toString("hex");
      sessions.set(token, now + maxAge);
      return token;
    },
    logout: (token) => sessions.delete(token),
    // The administrator's token on a request, if it is a live one.
    of(req) {
      const token = (req.headers.cookie || "").match(TOKEN)?.[1];
      return token && live(token) ? token : null;
    },
  };
}
