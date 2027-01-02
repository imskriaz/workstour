import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { readFileSync } from "node:fs";
import { FLOORS } from "../shared/campus.js";
import {
  CARDS,
  DEFAULT_PACKAGE,
  canModerate,
  cardOf,
  cleanRole,
  roleOf as roleFromAccount,
  roleKey,
} from "../core/identity.js";
import { floorIdOfGrant } from "../core/floor-grants.js";
import { ADDON_IDS, addonList } from "../shared/addons.js";
import { contactFrom } from "../shared/contact.js";
import { memoryRecords } from "./records.js";

// What a visitor may call themselves.
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,23}$/;
// What is kept of a session's token: never the token itself.
const digestOf = (token) =>
  createHash("sha256")
    .update(String(token ?? ""))
    .digest("hex");
const derive = promisify(scrypt);
export function verifier(password) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(password, salt, 32).toString("hex") };
}
// An account as a file has it, made safe: floors by number, or an error that
// names the account and says what is wrong.
export function accountFrom(raw) {
  if (
    !raw?.username ||
    !Array.isArray(raw.grants) ||
    !/^[0-9a-f]{64}$/i.test(raw.hash) ||
    !raw.salt
  )
    throw Error("Invalid account file");
  if (
    raw.staffRooms !== undefined &&
    (!Array.isArray(raw.staffRooms) ||
      raw.staffRooms.some(
        (key) =>
          !FLOORS.some((f) =>
            f.line?.roomDoors?.some(
              (door) => key === f.registerSlug + "/" + door.section,
            ),
          ),
      ))
  )
    throw Error("Invalid staffRooms for " + raw.username);
  // Fails here, by name, on a package or card the park does not have.
  cardOf(raw);
  try {
    return {
      ...raw,
      hash: raw.hash.toLowerCase(),
      grants: [...new Set(raw.grants.map(floorIdOfGrant))],
    };
  } catch (error) {
    throw Error(
      `Invalid account file for "${raw.username}". ${error.message}`,
      { cause: error },
    );
  }
}
export function accounts(path) {
  if (path) {
    const data = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(data) || !data.length)
      throw Error("Invalid account file");
    return data.map(accountFrom);
  }
  return [
    // The demonstration account the owner asked for, with every floor.
    ["demo", "demo", FLOORS.map((f) => f.id), "visitor"],
    ["visitor", "loom-pass", FLOORS.map((f) => f.id), "visitor"],
    [
      "weaver",
      "shuttle-pass",
      [1, 2, 6, 12, 16, 17, 19, 27, 51, 64],
      "student",
    ],
  ].map(([username, pw, grants, pack]) => ({
    username,
    ...verifier(pw),
    grants,
    package: pack,
    addons: [...ADDON_IDS],
  }));
}
export function auth(
  records,
  demo = false,
  {
    sessionHours = 8,
    loginAttemptsPerMinute = 18,
    cards = CARDS,
    // The floors a visitor has paid for and the park has verified.
    paidFloors = () => [],
    // The floors free to everyone, and the add-ons an account has. With no
    // such rule given, a session says nothing about add-ons.
    freeFloors = () => [],
    addonsOf = null,
    // How many hours every floor is free to a visitor who makes an account.
    signupFreeHours = () => 0,
    // Where accounts and sessions are kept (server/records.js): in memory
    // when none is given.
    kept = memoryRecords(),
  } = {},
) {
  const { accounts: signups, sessions, settings: roleStore } = kept;
  const getRole = (a) => {
    if (!a) return "visitor";
    const row = roleStore?.get?.(roleKey(a.username));
    return roleFromAccount(row ? row.value : a);
  };
  const maxAge = sessionHours * 3600 * 1000;
  // What a visitor's conversation holds while they are here, by session.
  const privateStates = new Map(),
    attempts = new Map(),
    dummy = verifier(randomBytes(24).toString("hex"));
  async function end(digests) {
    if (!digests.length) return;
    for (const digest of digests) privateStates.delete(digest);
    await sessions.apply({ drop: digests });
  }
  const endAll = (username) =>
    end(
      sessions
        .all()
        .filter((session) => session.username === username)
        .map(({ digest }) => digest),
    );
  // Signs an account in: the token goes to the visitor, its digest is kept.
  async function begin(account) {
    const token = randomBytes(32).toString("hex"),
      now = Date.now(),
      visit = randomUUID();
    await sessions.put({
      digest: digestOf(token),
      username: account.username,
      visit,
      started: new Date(now).toISOString(),
      ends: new Date(now + maxAge).toISOString(),
    });
    return { status: 200, token, visit, info: info(account) };
  }
  // The session a token stands for, if it has not run out and its account is
  // still there.
  function live(token) {
    const session = token && sessions.get(digestOf(token));
    if (!session || Date.parse(session.ends) <= Date.now()) return null;
    const account = find(session.username);
    return account ? { session, account } : null;
  }
  function sweep() {
    const now = Date.now();
    const over = sessions
      .all()
      .filter((session) => Date.parse(session.ends) <= now)
      .map(({ digest }) => digest);
    end(over).catch(() => {});
    for (const [k, v] of attempts) if (now >= v.end) attempts.delete(k);
  }
  const timer = setInterval(sweep, 60000);
  timer.unref();
  // The card is issued here, from the account's package: the visitor is told
  // what they wear and cannot ask for another.
  const inFreeTime = (a) =>
    Boolean(a.freeUntil) && Date.parse(a.freeUntil) > Date.now();
  // The floors an account has whether or not it is in its free time.
  const ownFloors = (a) => [
    ...new Set([...a.grants, ...paidFloors(a.username), ...freeFloors()]),
  ];
  const info = (a) => {
    const { package: pack, ...card } = cardOf(a, cards),
      free = inFreeTime(a),
      role = getRole(a);
    return {
      username: a.username,
      grants: free ? FLOORS.map((floor) => floor.id) : ownFloors(a),
      ...(free ? { freeUntil: a.freeUntil } : {}),
      ...(addonsOf ? { addons: addonsOf(a) } : {}),
      demo,
      package: pack,
      role,
      canModerate: canModerate(role),
      card,
    };
  };
  const contact = (a) => ({
    name: a?.name ?? null,
    email: a?.email ?? null,
    phone: a?.phone ?? null,
  });
  const summary = (a) => ({
    username: a.username,
    ...contact(a),
    package: a.package ?? DEFAULT_PACKAGE,
    role: getRole(a),
    grants: a.grants,
    addons: a.addons ?? [],
    floors: a.grants.length,
    paid: paidFloors(a.username).length,
    made: a.made ?? null,
    freeUntil: inFreeTime(a) ? a.freeUntil : null,
  });
  // An account by name. What the administrator has changed is kept beside
  // the park's own accounts and wins over them; one they removed is gone.
  const find = (name) => {
    const changed = signups.get(name);
    if (changed) return changed.removed ? undefined : changed;
    return records.find((a) => a.username === name);
  };
  const builtIn = (name) => records.some((a) => a.username === name);
  // A name is taken by any account, the park's own or kept, removed or not.
  const taken = (name) =>
    Boolean(signups.get(name)) ||
    records.some((a) => a.username.toLowerCase() === name);
  const password = async (word) => {
    if (typeof word !== "string" || word.length < 4 || word.length > 200)
      throw Error("A password is 4 to 200 characters.");
    const salt = randomBytes(16).toString("hex");
    return { salt, hash: (await derive(word, salt, 32)).toString("hex") };
  };
  return {
    demo,
    maxAge,
    // Every account, for the administrator: the park's own, which are set
    // where the park is started, and those visitors made, which can be changed.
    list: () =>
      [
        ...records.filter((a) => !signups.get(a.username)),
        ...signups.all().filter((a) => !a.removed),
      ].map((a) => ({
        ...summary(a),
        source: builtIn(a.username) ? "park" : "visitor",
      })),
    // The administrator makes an account: { username, password, grants, package }.
    async create(raw) {
      const username = String(raw?.username ?? "")
        .trim()
        .toLowerCase();
      if (!USERNAME.test(username))
        throw Error(
          "A username is 3 to 24 letters, digits, dots, dashes or underscores, starting with a letter or digit.",
        );
      if (taken(username)) throw Error("That username is taken.");
      const credential = await password(raw.password);
      if (taken(username)) throw Error("That username is taken.");
      const account = {
        username,
        ...contactFrom(raw, { required: false }),
        ...credential,
        grants: raw.grants ?? [],
        package: raw.package ?? DEFAULT_PACKAGE,
        role: cleanRole(raw.role),
        // Add-ons the park puts on this account without payment.
        addons: addonList((raw.addons ?? []).join(",")),
        made: new Date().toISOString(),
      };
      cardOf(account, cards);
      if (!(await signups.add(account))) throw Error("That username is taken.");
      if (raw.role !== undefined && roleStore)
        await roleStore.put({ name: roleKey(username), value: account.role });
    },
    // The administrator changes any account: its floors, its package, its
    // role or its password. A change to one of the park's own is kept beside it.
    async change(username, raw) {
      if (!find(username)) throw Error(`There is no account "${username}".`);
      let credential;
      if (raw.password !== undefined && raw.password !== "")
        credential = await password(raw.password);
      const account = find(username);
      if (!account) throw Error(`There is no account "${username}".`);
      const next = {
        ...account,
        ...contactFrom(raw, { required: false }),
        ...credential,
      };
      if (raw.grants) next.grants = raw.grants;
      if (raw.package) next.package = raw.package;
      if (raw.role !== undefined && raw.role !== "")
        next.role = cleanRole(raw.role);
      if (raw.addons) next.addons = addonList(raw.addons.join(","));
      cardOf(next, cards);
      await signups.put(next);
      if (raw.role !== undefined && raw.role !== "" && roleStore)
        await roleStore.put({ name: roleKey(username), value: next.role });
      // Whoever is signed in carries on as the changed account, unless the
      // password is new: then only those who know it may be in.
      if (credential) await endAll(username);
    },
    async setRole(username, role) {
      const target = String(username ?? "").toLowerCase();
      if (!find(target)) throw Error(`There is no account "${target}".`);
      const nextRole = cleanRole(role);
      if (roleStore)
        await roleStore.put({ name: roleKey(target), value: nextRole });
      return nextRole;
    },
    roleOf: (username) => getRole(find(String(username ?? "").toLowerCase())),
    publicAccounts: () =>
      [
        ...records.filter((a) => !signups.get(a.username)),
        ...signups.all().filter((a) => !a.removed),
      ].map((a) => ({
        username: a.username,
        name: a.name ?? null,
        role: getRole(a),
        package: a.package ?? DEFAULT_PACKAGE,
        card: cardOf(a, cards),
        floors: ownFloors(a).length,
        made: a.made ?? null,
      })),
    // Removed, an account cannot sign in. One of the park's own is marked as
    // removed, since the park would otherwise bring it back at the next start.
    async remove(username) {
      if (!find(username)) throw Error(`There is no account "${username}".`);
      // Keep a tombstone for every removed name.  Dropping a visitor's row
      // made the name available again while role, payment and social records
      // still used it as their owner.
      await signups.put({ username, removed: true });
      await endAll(username);
    },
    // A visitor makes an account of their own, saying who they are: no floors
    // until a pass is bought. Answers like login, or with why it cannot be made.
    async register({ username: wanted, password, ...person }, ip) {
      sweep();
      let bucket = attempts.get(ip);
      if (!bucket) {
        bucket = { end: Date.now() + 60000, n: 0 };
        attempts.set(ip, bucket);
      }
      if (++bucket.n > loginAttemptsPerMinute) return { status: 429 };
      const username = String(wanted ?? "")
        .trim()
        .toLowerCase();
      if (!USERNAME.test(username))
        return {
          status: 400,
          error:
            "A username is 3 to 24 letters, digits, dots, dashes or underscores, starting with a letter or digit.",
        };
      if (typeof password !== "string" || password.length < 8)
        return { status: 400, error: "A password is at least 8 characters." };
      if (password.length > 200)
        return { status: 400, error: "That password is too long." };
      if (taken(username))
        return {
          status: 409,
          error: "That username is taken. Choose another, or sign in.",
        };
      let who;
      try {
        who = contactFrom(person);
      } catch (error) {
        return { status: 400, error: error.message };
      }
      const salt = randomBytes(16).toString("hex"),
        made = Date.now(),
        hours = signupFreeHours(),
        account = {
          username,
          ...who,
          salt,
          hash: (await derive(password, salt, 32)).toString("hex"),
          grants: [],
          package: DEFAULT_PACKAGE,
          made: new Date(made).toISOString(),
          // Fixed now: a later change of the setting is for later visitors.
          ...(hours > 0 && {
            freeUntil: new Date(made + hours * 3600000).toISOString(),
          }),
        };
      if (taken(username) || !(await signups.add(account)))
        return {
          status: 409,
          error: "That username is taken. Choose another, or sign in.",
        };
      return begin(account);
    },
    get sessions() {
      sweep();
      return sessions.all().length;
    },
    close() {
      clearInterval(timer);
      privateStates.clear();
    },
    async login(name, password, ip) {
      sweep();
      let bucket = attempts.get(ip);
      if (!bucket) {
        bucket = { end: Date.now() + 60000, n: 0 };
        attempts.set(ip, bucket);
      }
      if (++bucket.n > loginAttemptsPerMinute) return { status: 429 };
      // A new account's name is kept in lower case, however it was typed.
      if (typeof name === "string" && !find(name)) name = name.toLowerCase();
      const v = find(name) ?? dummy;
      const ok = timingSafeEqual(
        await derive(password, v.salt, 32),
        Buffer.from(v.hash, "hex"),
      );
      const account = find(name);
      if (!ok || !account || account.salt !== v.salt || account.hash !== v.hash)
        return { status: 401 };
      return begin(account);
    },
    get(token) {
      const found = live(token);
      return found && info(found.account);
    },
    // The floors an account has of its own, so that a pass can still be
    // bought while every floor is free.
    ownFloors(username) {
      const account = find(username);
      return account ? ownFloors(account) : [];
    },
    // The visit a token belongs to: one signing in, however long it lasts.
    visitOf: (token) => live(token)?.session.visit ?? null,
    privateState(token) {
      const found = live(token);
      if (!found) return null;
      const { digest } = found.session;
      if (!privateStates.has(digest)) privateStates.set(digest, {});
      return privateStates.get(digest);
    },
    // Who an account belongs to, for its owner.
    contactOf: (username) => contact(find(username)),
    // When an account was made, for its owner; the park's own do not say.
    madeAt: (username) => find(username)?.made ?? null,
    // Only the private account file can issue training cards. A signup or
    // purchased pass cannot acquire a room assignment.
    staffCard: (username, room) =>
      !demo &&
      records.some(
        (a) => a.username === username && a.staffRooms?.includes(room),
      ),
    // Shared demo visitors must never inherit another visitor's activity.
    shared: (username) => demo && builtIn(username),
    async logout(token) {
      if (token) await end([digestOf(token)]);
    },
  };
}
