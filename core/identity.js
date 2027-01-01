// Who someone is at a glance. Everyone in the park, visitor or crew, wears an
// ID card on a ribbon round the neck, as in a Bangladesh factory, and the
// colour of the ribbon says what they are. The park sets that colour: a
// visitor's follows the package on their account, a crew member's follows
// their job, and nobody chooses their own. The colours are design values: one
// table, so the ribbon, the card shown when a person is selected and any key
// agree. The server may replace any colour (see resolveCards).
export const CARDS = Object.freeze({
  visitor: Object.freeze({ label: "Visitor", colour: "#2f9e6e" }),
  student: Object.freeze({ label: "Student", colour: "#7a4fb5" }),
  teacher: Object.freeze({ label: "Teacher", colour: "#b5326e" }),
  operator: Object.freeze({ label: "Operator", colour: "#2f6fb5" }),
  helper: Object.freeze({ label: "Helper", colour: "#8a949c" }),
  supervisor: Object.freeze({ label: "Supervisor", colour: "#e0a030" }),
  security: Object.freeze({ label: "Security", colour: "#1f2c44" }),
  reception: Object.freeze({ label: "Reception", colour: "#f1ead2" }),
  technician: Object.freeze({ label: "Technician", colour: "#d9652b" }),
});

// What an account can be sold or given, and the card each one is issued.
// A starting set: the park adds a package here, with its card above.
export const PACKAGES = Object.freeze({
  visitor: Object.freeze({ title: "Visitor", card: "visitor" }),
  student: Object.freeze({ title: "Student", card: "student" }),
  teacher: Object.freeze({ title: "Teacher", card: "teacher" }),
});
export const DEFAULT_PACKAGE = "visitor";

// Platform permission roles: separate from the physical park ribbon/package.
// Moderators can approve/reject community wiki entries inline without needing
// the full administrator password.
export const ROLES = Object.freeze(["visitor", "moderator", "admin"]);
export const ROLE_LABELS = Object.freeze({
  visitor: "Visitor",
  moderator: "Moderator",
  admin: "Admin",
});
export const DEFAULT_ROLE = "visitor";

// The name under which an account's role is kept.
export const roleKey = (username) =>
  `USER_ROLE:${String(username ?? "").toLowerCase()}`;

export function cleanRole(value) {
  const role = String(value ?? DEFAULT_ROLE)
    .trim()
    .toLowerCase();
  if (!ROLES.includes(role))
    throw Error(`Unknown role "${value}". Known: ${ROLES.join(", ")}`);
  return role;
}

export function roleOf(account) {
  const raw =
    typeof account === "string" ? account : (account?.role ?? DEFAULT_ROLE);
  const role = String(raw).trim().toLowerCase();
  return ROLES.includes(role) ? role : DEFAULT_ROLE;
}

export function canModerate(roleOrAccount) {
  const role = roleOf(roleOrAccount);
  return role === "moderator" || role === "admin";
}

// The card itself, in metres. The card is ISO/IEC 7810 ID-1, the size of a
// bank card, worn upright. The holder, clip and 20 mm ribbon are design
// values after the common pattern; the drawn thicknesses are thicker than
// life so the card reads at a distance. `readRange` is how near the reader
// the card is held: proximity cards (ISO/IEC 14443) read within a few
// centimetres. None of these was measured from a factory's own card.
export const ID_CARD = Object.freeze({
  width: 0.054,
  height: 0.0856,
  depth: 0.003,
  holder: Object.freeze({ width: 0.062, height: 0.096, depth: 0.003 }),
  clip: Object.freeze({ width: 0.012, height: 0.03, depth: 0.004 }),
  ribbon: Object.freeze({ width: 0.02, depth: 0.002 }),
  readRange: 0.035,
});

// The colour table the park runs with. `spec` is what the operator wrote:
// empty for the table above, or pairs such as "visitor=#c8102e security=#222222"
// separated by spaces or commas.
export function resolveCards(spec = "") {
  const table = Object.fromEntries(
    Object.entries(CARDS).map(([kind, card]) => [kind, { ...card }]),
  );
  for (const word of String(spec)
    .split(/[\s,]+/)
    .filter(Boolean)) {
    const [kind, colour, ...rest] = word.split("=");
    if (!table[kind])
      throw Error(
        `Unknown card "${kind}". Known: ${Object.keys(table).join(", ")}`,
      );
    if (rest.length || !/^#[0-9a-f]{6}$/i.test(colour ?? ""))
      throw Error(
        `The ribbon colour for "${kind}" must look like #c8102e, not "${colour ?? ""}"`,
      );
    table[kind].colour = colour.toLowerCase();
  }
  for (const card of Object.values(table)) Object.freeze(card);
  return Object.freeze(table);
}

// The rule that issues a visitor's card. The package decides; the park may
// instead name a card on one account, which wins. The visitor has no say.
export function cardOf(account, table = CARDS) {
  const name = account?.package ?? DEFAULT_PACKAGE,
    pack = PACKAGES[name];
  if (!pack)
    throw Error(
      `Account "${account?.username}" has the unknown package "${name}". Known: ${Object.keys(PACKAGES).join(", ")}`,
    );
  const kind = account?.card ?? pack.card;
  if (!table[kind])
    throw Error(
      `Account "${account?.username}" is issued the unknown card "${kind}". Known: ${Object.keys(table).join(", ")}`,
    );
  return { kind, ...table[kind], package: name };
}

// The yard crew, in the order of their roles: liaison, technician, materials
// handler, gate receptionist, gate security guard.
const YARD = ["reception", "technician", "helper", "reception", "security"];
const BY_JOB = {
  operator: "operator",
  helper: "helper",
  cleaner: "helper",
  desk: "supervisor",
  guard: "security",
};

// The card of a member of the crew, from how the park addresses them. A
// production hall's crew are addressed by their register role and carry
// the card of the job they do (`badge`).
export function cardFor({ job, index = 0, badge } = {}, table = CARDS) {
  const kind = job === "yard" ? YARD[index] : BY_JOB[badge ?? job];
  if (!kind) throw Error(`No ID card for job "${job}" at ${index}`);
  return { kind, ...table[kind] };
}

// What a visitor may choose for their own figure. The card is not among it.
export const AVATAR = Object.freeze({
  bodies: Object.freeze(["Figure one", "Figure two", "Figure three"]),
  headwear: Object.freeze(["hardhat", "cap", "none"]),
  headwearNames: Object.freeze(["Hard hat", "Cap", "None"]),
  colours: Object.freeze(["As issued", "Blue", "Rose", "Green", "Sand", "Sky"]),
  // What each clothing colour multiplies the issued cloth by. Design values.
  tints: Object.freeze([
    0xffffff, 0xd6d8fb, 0xe7c8c0, 0xc0e1cd, 0xe3ddbb, 0xc8d8ee,
  ]),
});
export const DEFAULT_AVATAR = Object.freeze({
  body: 0,
  headwear: "hardhat",
  colour: 0,
});

// A choice made safe: anything missing or out of range falls back to the
// default, so a stale or tampered saved choice cannot break the figure.
export function cleanAvatar(raw) {
  const pick = (value, count) =>
    Number.isInteger(Number(value)) && value !== "" && value !== null
      ? Math.min(count - 1, Math.max(0, Number(value)))
      : 0;
  return {
    body: pick(raw?.body, AVATAR.bodies.length),
    headwear: AVATAR.headwear.includes(raw?.headwear)
      ? raw.headwear
      : DEFAULT_AVATAR.headwear,
    colour: pick(raw?.colour, AVATAR.colours.length),
  };
}

// How a visitor's choice is handed to the figure builder, with the ribbon
// colour the park issued. The park and the stage where the figure is chosen
// both use this, so they cannot differ.
export function bodyOf(avatar, ribbon = CARDS.visitor.colour) {
  const { body, headwear, colour } = cleanAvatar(avatar);
  return {
    variant: body,
    cover: headwear === "cap" ? "cloth" : headwear,
    uniform: colour,
    card: ribbon,
  };
}

// The visitor's own card, as the server issued it at sign-in.
export function visitorCard(session) {
  const floors = session?.grants?.length ?? 0,
    card = session?.card ?? { kind: "visitor", ...CARDS.visitor };
  return {
    kind: card.kind,
    label: card.label,
    colour: card.colour,
    name: session?.username ?? "Visitor",
    detail: session?.freeUntil
      ? "All floors free"
      : floors === 1
        ? "Pass for 1 floor"
        : `Pass for ${floors} floors`,
  };
}
