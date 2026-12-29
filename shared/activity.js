// What the park notes of a visit, in one list: the server checks entries
// against it, and the visitor's profile and the administrator's page name
// them from it. `from` says who may report an entry: the visitor's browser,
// which sees what they do in the park, or only the server.
const kind = (title, from = "server") => Object.freeze({ title, from });

export const ACTIVITY = Object.freeze({
  registered: kind("Made an account"),
  "signed-in": kind("Signed in"),
  "signed-out": kind("Signed out"),
  campus: kind("Arrived at", "browser"),
  floor: kind("Entered", "browser"),
  "floor-left": kind("Left", "browser"),
  machine: kind("Used a control on", "browser"),
  crew: kind("Spoke with", "browser"),
  kit: kind("Collected the pass and kit", "browser"),
  cart: kind("Rode the cart", "browser"),
  payment: kind("Asked for a pass"),
  "payment-verified": kind("Payment verified"),
  "payment-rejected": kind("Payment not verified"),
  "admin-signed-in": kind("Administrator signed in"),
  "admin-settings": kind("Changed the park's settings"),
  "admin-account": kind("Changed an account"),
  "admin-coupon": kind("Changed a coupon"),
});

// Limits on what one browser may report: entries in one message, entries an
// hour, the length of a note, and the longest stay. Design values.
export const ACTIVITY_LIMITS = Object.freeze({
  batch: 20,
  perHour: 600,
  detail: 80,
  seconds: 12 * 3600,
});

// The administrator has no account among the visitors'. The name cannot be
// taken: a username has no space in it.
export const ADMINISTRATOR = "the administrator";

// The entries of a browser's message that may be kept, with the rest left
// out. `floors` is every floor of the park, `campuses` the installed sites,
// and `grants` the floors on this visitor's pass.
export function cleanActivity(raw, { floors, campuses, grants }) {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set(grants),
    out = [];
  for (const entry of raw.slice(0, ACTIVITY_LIMITS.batch)) {
    if (
      !Object.hasOwn(ACTIVITY, entry?.kind ?? "") ||
      ACTIVITY[entry.kind].from !== "browser"
    )
      continue;
    const floor = Number.isInteger(entry.floor)
      ? floors[entry.floor - 1]
      : null;
    // A floor is noted only for someone who may be on it.
    if (entry.kind.startsWith("floor") && !floor) continue;
    if (floor && !allowed.has(floor.id)) continue;
    const campus = floor
      ? floor.campus
      : Number.isInteger(entry.campus) &&
          campuses.some(({ id }) => id === entry.campus)
        ? entry.campus
        : null;
    if (entry.kind === "campus" && campus === null) continue;
    out.push({
      kind: entry.kind,
      campus,
      floor: floor?.id ?? null,
      detail: Array.from(String(entry.detail ?? ""), (c) =>
        c < " " || c === "\x7f" ? " " : c,
      )
        .join("")
        .trim()
        .slice(0, ACTIVITY_LIMITS.detail),
      seconds:
        entry.kind === "floor-left" && entry.seconds >= 0
          ? Math.min(ACTIVITY_LIMITS.seconds, Math.round(entry.seconds))
          : null,
    });
  }
  return out;
}

// What a list of entries adds up to, for one visitor or for all of them.
export function tallyOf(entries) {
  const count = (kind) => entries.filter((e) => e.kind === kind).length,
    distinct = (list) => new Set(list.filter((v) => v !== null)).size,
    times = entries.map((e) => e.at).sort();
  return {
    visits: distinct(entries.map((e) => e.visit ?? null)),
    floors: distinct(
      entries.filter((e) => e.kind === "floor").map((e) => e.floor),
    ),
    campuses: distinct(
      entries
        .filter((e) => e.kind === "floor" || e.kind === "campus")
        .map((e) => e.campus),
    ),
    machines: count("machine"),
    people: count("crew"),
    seconds: entries.reduce((sum, e) => sum + (e.seconds ?? 0), 0),
    first: times[0] ?? null,
    last: times.at(-1) ?? null,
  };
}
