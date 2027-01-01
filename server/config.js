// Every setting the park can be run with, in one place. Each has a default
// that matches how the park behaved before settings existed, a range it must
// fall in, and an environment variable that overrides it. A value outside its
// range stops the server at start-up with a message naming the variable,
// rather than running with something silently wrong.
import { resolveFeatures } from "../core/features.js";
import { resolveCards } from "../core/identity.js";
import { CAMPUSES, FLOORS } from "../shared/campus.js";
import { floorsFrom } from "../core/floor-grants.js";
import { INCLUDES, addonList } from "../shared/addons.js";
import { QUALITY_MODES } from "../core/quality.js";
import { FREE_TIME } from "../shared/free-time.js";
import { websitesFrom } from "./website.js";

const number = (name, fallback, min, max, integer = true) => ({
  name,
  fallback,
  min,
  max,
  integer,
  kind: "number",
});
// `means` says in words what a right value is, for whoever wrote a wrong one.
const text = (name, fallback, pattern, means) => ({
  name,
  fallback,
  pattern,
  means,
  kind: "text",
});

export const SETTINGS = Object.freeze({
  server: {
    port: number("PORT", 4173, 1, 65535),
    // Loopback by default. Set to 0.0.0.0 only behind HTTPS.
    host: text("PARK_HOST", "127.0.0.1", /^[\w.:-]+$/),
    // The folder of built files to serve, from the project folder. An audit
    // serves its own build so it never disturbs the one in service.
    files: text("PARK_FILES", "dist", /^[\w./-]+$/),
    sessionHours: number("PARK_SESSION_HOURS", 8, 0.25, 720, false),
    loginAttemptsPerMinute: number("PARK_LOGIN_ATTEMPTS", 18, 1, 1000),
    // The header a tunnel or proxy on this machine gives a visitor's own
    // address in, such as cf-connecting-ip. See server/client.js.
    clientHeader: text("PARK_CLIENT_HEADER", "", /^[a-z][a-z-]{0,40}$/i),
    // The website's own addresses, which may ask the park about accounts and
    // passes: https://one.example,https://two.example. The park links to the
    // first. See server/website.js.
    websites: text("PARK_WEBSITES", "", /^[\w.:/, -]*$/),
    maxJsonBytes: number("PARK_MAX_JSON_BYTES", 8192, 512, 1048576),
    maxAudioBytes: number(
      "PARK_MAX_AUDIO_BYTES",
      4 * 1024 * 1024,
      65536,
      32 * 1024 * 1024,
    ),
    providerTimeoutSeconds: number("PARK_PROVIDER_TIMEOUT", 30, 1, 300),
    // How long a quiet connection is kept. Node drops it after 5 seconds,
    // even with an answer still on its way to a phone on a weak signal; the
    // public tunnel keeps its own for 90.
    keepAliveSeconds: number("PARK_KEEP_ALIVE", 95, 5, 600),
    // Visiting together: how far, in metres, a visitor sees others, and how
    // many visitors the park holds at once. Design values until measured.
    presenceRadius: number("PARK_PRESENCE_RADIUS", 60, 10, 500),
    presenceMax: number("PARK_PRESENCE_MAX", 200, 2, 100000),
    // The PostgreSQL database everything the park keeps is in:
    // postgres://user:password@host:5432/name or redis://host:6379/name.
    // "memory" keeps nothing after
    // a restart, for trials and audits. It is never sent to a browser or
    // written to a log; keep it in .env.local.
    database: text(
      "PARK_DATABASE_URL",
      "",
      /^(memory|postgres(ql)?:\/\/\S+|rediss?:\/\/\S+)?$/,
    ),
    // How many days the visitors' log is kept.
    activityDays: number("PARK_ACTIVITY_DAYS", 365, 1, 3650),
    // The folder an older park kept its records in. Only the tool that moves
    // them into the database reads it (npm run move-data).
    data: text("PARK_DATA", "data", /^[\w./-]+$/),
    // The administrator's password for /admin: at least 8 characters. Empty
    // means there is no administrator and /admin lets nobody in. It is never
    // sent to a browser; keep it in .env.local.
    adminPassword: text("PARK_ADMIN_PASSWORD", "", /^(.{8,200})?$/),
    // Which features run: empty for the defaults, "all", "none", or names
    // with + or - in front, such as "-crew-voice". See core/features.js.
    features: text("PARK_FEATURES", "", /^[\w\s,+-]*$/),
    visitorHostReply: text(
      "PARK_VISITOR_HOST_REPLY",
      "approved",
      /^(approved|refused)$/,
      '"approved" or "refused"',
    ),
    // Ribbon colours that replace the park's own, as "visitor=#c8102e
    // security=#222222". See core/identity.js.
    ribbons: text("PARK_RIBBONS", "", /^[\w\s,=#-]*$/),
  },
  // What access costs, as the owner set it on 2 December 2026: one floor, a
  // whole campus with every floor in it, or every campus, each for so many
  // months. A price of zero takes that pass off sale. Sent to the browser.
  access: {
    floorPrice: number("PARK_FLOOR_PRICE", 20, 0, 100000000, false),
    campusPrice: number("PARK_CAMPUS_PRICE", 100, 0, 100000000, false),
    allPrice: number("PARK_ALL_PRICE", 500, 0, 100000000, false),
    passMonths: number("PARK_PASS_MONTHS", 1, 1, 120),
    // The add-ons (shared/addons.js). A price of zero means the add-on is
    // free: every visitor has it. The AI crew is open questions and voice, on
    // the park's own key.
    aiPrice: number("PARK_AI_PRICE", 100, 0, 100000000, false),
    guidePrice: number("PARK_GUIDE_PRICE", 80, 0, 100000000, false),
    cartPrice: number("PARK_CART_PRICE", 0, 0, 100000000, false),
    atlasPrice: number("PARK_ATLAS_PRICE", 0, 0, 100000000, false),
    trucksPrice: number("PARK_TRUCKS_PRICE", 0, 0, 100000000, false),
    // The add-ons each pass includes at no extra price, like "cart,atlas".
    floorIncludes: text("PARK_FLOOR_INCLUDES", "", /^[a-z,\s]*$/),
    campusIncludes: text("PARK_CAMPUS_INCLUDES", "", /^[a-z,\s]*$/),
    allIncludes: text("PARK_ALL_INCLUDES", "", /^[a-z,\s]*$/),
    // The floors everyone may enter without a pass: one sample floor on each
    // campus. Written like 1,7 or none. Offices opens the visitor centre and
    // both buying office floors by default. The teaching storeys require
    // their own access.
    freeFloors: text(
      "PARK_FREE_FLOORS",
      [
        ...new Set(
          CAMPUSES.flatMap((campus) =>
            campus.arrival
              ? campus.floors.filter((id) => {
                  const { registerSlug } = FLOORS[id - 1];
                  return (
                    registerSlug === campus.slug ||
                    registerSlug === "buying-office"
                  );
                })
              : [campus.floors[0]],
          ),
        ),
      ].join(","),
      /^(all|none|[\d\s,-]*)$/,
    ),
    // How long every floor is free to a visitor who makes an account, from
    // the moment they make it: 12h, 3d, or 0 for none.
    signupFree: text(
      "PARK_SIGNUP_FREE",
      "1d",
      FREE_TIME,
      "a number of hours or days, like 12h or 3d, or 0 for none",
    ),
    currency: text("PARK_CURRENCY", "BDT", /^[A-Z]{3}$/),
    // The number visitors send the money to, for each wallet the park takes.
    // A wallet with a number is taken; one left empty is not offered. They are
    // never written into the code: keep them in .env.local or set them at
    // /admin.
    bkash: text("PARK_BKASH", "", /^\+?\d{6,15}$/),
    rocket: text("PARK_ROCKET", "", /^\+?\d{6,15}$/),
    nagad: text("PARK_NAGAD", "", /^\+?\d{6,15}$/),
  },
  // Sent to the browser, so picture quality can be tuned without a rebuild.
  render: {
    maxPixelRatio: number("PARK_RENDER_MAX_PIXEL_RATIO", 1.6, 0.5, 3, false),
    minPixelRatio: number("PARK_RENDER_MIN_PIXEL_RATIO", 0.7, 0.3, 3, false),
    shadowMapSize: number("PARK_RENDER_SHADOW_MAP", 1024, 0, 4096),
    viewDistance: number("PARK_RENDER_VIEW_DISTANCE", 242, 60, 2000, false),
    targetFrameMs: number("PARK_RENDER_TARGET_FRAME_MS", 17.3, 4, 100, false),
    // "auto" lets each browser fit the picture to its device; "low",
    // "medium" or "high" forces one tier for everyone. See core/quality.js.
    quality: text(
      "PARK_RENDER_QUALITY",
      "auto",
      new RegExp("^(" + QUALITY_MODES.join("|") + ")$"),
    ),
  },
});

function read(spec, env) {
  const raw = env[spec.name];
  if (raw === undefined || raw === "") return spec.fallback;
  if (spec.kind === "text") {
    if (!spec.pattern.test(raw))
      throw Error(
        spec.means
          ? `${spec.name} must be ${spec.means}`
          : `${spec.name} is not a valid value`,
      );
    return raw;
  }
  const value = Number(raw);
  if (
    !Number.isFinite(value) ||
    (spec.integer && !Number.isInteger(value)) ||
    value < spec.min ||
    value > spec.max
  )
    throw Error(
      `${spec.name} must be ${spec.integer ? "a whole number" : "a number"} from ${spec.min} to ${spec.max}; got "${raw}"`,
    );
  return value;
}

export function loadConfig(env = process.env) {
  const out = {};
  for (const [group, specs] of Object.entries(SETTINGS)) {
    out[group] = {};
    for (const [key, spec] of Object.entries(specs))
      out[group][key] = read(spec, env);
  }
  if (out.render.minPixelRatio > out.render.maxPixelRatio)
    throw Error(
      "PARK_RENDER_MIN_PIXEL_RATIO must not exceed PARK_RENDER_MAX_PIXEL_RATIO",
    );
  freeFloorsOf(out.access);
  checkIncludes(out.access);
  websitesFrom(out.server.websites);
  return Object.freeze({
    server: Object.freeze(out.server),
    render: Object.freeze(out.render),
    access: Object.freeze(out.access),
    // Fails here, by name, if PARK_FEATURES names a feature that does not exist.
    features: resolveFeatures(out.server.features),
    // Fails here, by name, if PARK_RIBBONS names a card that does not exist.
    cards: resolveCards(out.server.ribbons),
  });
}

// The floors that are free, as a list. Fails, naming the setting, if one
// does not exist.
export function freeFloorsOf(access) {
  try {
    return floorsFrom(access.freeFloors, FLOORS.length);
  } catch (error) {
    throw Error("PARK_FREE_FLOORS: " + error.message, { cause: error });
  }
}

// What every pass includes, checked. Fails, naming the setting, on an add-on
// that does not exist.
function checkIncludes(access) {
  for (const key of Object.values(INCLUDES))
    try {
      addonList(access[key]);
    } catch (error) {
      throw Error(`${SETTINGS.access[key].name}: ${error.message}`, {
        cause: error,
      });
    }
}

// The access settings an administrator may change while the park runs, by
// the name each has in the environment.
export const ACCESS_NAMES = Object.values(SETTINGS.access).map(
  (spec) => spec.name,
);
// The access settings with an administrator's changes on top of what the park
// started with. `changes` is by name, as text: { PARK_FLOOR_PRICE: "25" }.
// A change is held to the same rule as the setting itself.
export function accessFrom(base, changes = {}) {
  const out = {};
  for (const [key, spec] of Object.entries(SETTINGS.access))
    out[key] = spec.name in changes ? read(spec, changes) : base[key];
  freeFloorsOf(out);
  checkIncludes(out);
  return Object.freeze(out);
}

// The defaults, for code and tests that run without an environment.
export const DEFAULTS = loadConfig({});

// The administrator may inspect every startup setting without receiving
// passwords, database URLs or filesystem paths. Values are intentionally
// read-only here because changing a startup setting needs a controlled restart.
const PRIVATE_SETTINGS = new Set([
  "PARK_ADMIN_PASSWORD",
  "PARK_DATABASE_URL",
  "PARK_DATA",
]);
const settingLabel = (key) =>
  key
    .replace(/^PARK_/, "")
    .toLowerCase()
    .replace(
      /(^|_)([a-z])/g,
      (_, space, letter) => (space ? " " : "") + letter.toUpperCase(),
    );

export function adminSettingCatalog(config = DEFAULTS) {
  return Object.entries(SETTINGS).flatMap(([group, specs]) =>
    Object.entries(specs).map(([key, spec]) => ({
      group,
      name: spec.name,
      label: settingLabel(spec.name),
      kind: spec.kind,
      value: PRIVATE_SETTINGS.has(spec.name) ? null : config[group][key],
      default: PRIVATE_SETTINGS.has(spec.name) ? null : spec.fallback,
      private: PRIVATE_SETTINGS.has(spec.name),
      restartRequired: true,
      ...(spec.kind === "number"
        ? { min: spec.min, max: spec.max, integer: spec.integer }
        : {}),
    })),
  );
}
