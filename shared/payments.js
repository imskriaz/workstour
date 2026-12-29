// Paying for access, the way this park does it: the visitor sends money to
// the park's number from a mobile wallet, then gives the wallet and the
// transaction ID; the park checks that against its own statement and only
// then is the access added. Nothing here talks to a wallet or moves money.
// These are the rules of a request; where requests are kept is the server's
// business.
//
// What can be bought, as the owner set it on 2 December 2026: one floor, a
// whole campus with every floor in it, or every campus; and, as an add-on,
// the add-ons of shared/addons.js. Each lasts a set number of months
// from the day the park verifies the payment. The prices and
// the number of months are server settings.
// The passes that open floors; the rest are add-ons to whatever is open.
export const FLOOR_PLANS = Object.freeze(["floor", "campus", "all"]);
export const PLANS = Object.freeze([...FLOOR_PLANS, ...ADDON_IDS]);
import { ADDON_IDS } from "./addons.js";

export const PAYMENT_STATES = Object.freeze([
  "pending",
  "verified",
  "rejected",
]);

// A wallet's transaction ID is a short run of letters and digits. Its exact
// form differs by wallet and is the park's to check against its statement.
const TRANSACTION = /^[A-Z0-9]{6,20}$/;

// What a visitor sent, made safe, or an error saying what is wrong with it.
// `floors` is every floor of the park: { id, campus }. A floor pass names its
// floor. A campus pass names its campus, or a floor in it, as at a reader.
// A pass for every campus names neither.
export function cleanPayment(raw, { modes, floors }) {
  const plan = raw?.plan ?? "floor",
    place = floors.find((floor) => floor.id === raw?.floor),
    campus = place ? place.campus : raw?.campus,
    mode = modes.find(
      (name) => name.toLowerCase() === String(raw?.mode ?? "").toLowerCase(),
    ),
    transaction = String(raw?.transaction ?? "")
      .replace(/\s+/g, "")
      .toUpperCase();
  if (!PLANS.includes(plan))
    throw Error(`Choose what to add: ${PLANS.join(", ")}.`);
  if (plan === "floor" && !place) throw Error("Unknown floor.");
  if (plan === "campus" && !floors.some((floor) => floor.campus === campus))
    throw Error("Unknown campus.");
  if (!mode) throw Error(`Choose how you sent it: ${modes.join(", ")}.`);
  if (!TRANSACTION.test(transaction))
    throw Error(
      "Give the transaction ID from your wallet's message: 6 to 20 letters and digits.",
    );
  return {
    plan,
    floor: plan === "floor" ? place.id : null,
    campus: plan === "floor" || plan === "campus" ? campus : null,
    mode,
    transaction,
  };
}

// The floors a request pays for.
export const coveredFloors = (entry, floors) =>
  entry.plan === "all"
    ? floors.map((floor) => floor.id)
    : entry.plan === "campus"
      ? floors
          .filter(
            (floor) =>
              floor.campus === entry.campus &&
              (entry.sourceCampus == null ||
                floor.registerId === entry.sourceCampus),
          )
          .map((floor) => floor.id)
      : entry.plan === "floor"
        ? [
            entry.floor,
            ...(entry.pairedFloor == null ? [] : [entry.pairedFloor]),
          ]
        : [];

// The same day so many months on; the last day of that month if it is shorter.
export function monthsOn(iso, months) {
  const from = new Date(iso),
    to = new Date(from);
  to.setUTCDate(1);
  to.setUTCMonth(to.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 0),
  ).getUTCDate();
  to.setUTCDate(Math.min(from.getUTCDate(), last));
  return to.toISOString();
}

// What two requests would both be paying for.
const sameThing = (a, b) =>
  a.plan === b.plan &&
  (a.plan === "campus"
    ? a.campus === b.campus &&
      (a.sourceCampus ?? null) === (b.sourceCampus ?? null)
    : a.plan === "floor"
      ? a.floor === b.floor || a.pairedFloor === b.floor
      : true);

// A new request added to the list, or an error saying why it cannot be.
// `offer` is what it was sold at: { price, currency, months }. Returns the
// new list and the entry.
export function addRequest(list, username, payment, offer, now) {
  if (
    list.some(
      (entry) =>
        entry.mode === payment.mode &&
        entry.transaction === payment.transaction,
    )
  )
    throw Error("This transaction ID has already been given to the park.");
  if (
    list.some(
      (entry) =>
        entry.username === username &&
        entry.state === "pending" &&
        sameThing(entry, payment),
    )
  )
    throw Error("A payment for this is already waiting to be checked.");
  const entry = {
    // The next number after the highest given out.
    id:
      "P" +
      String(
        Math.max(0, ...list.map((other) => Number(other.id.slice(1)))) + 1,
      ).padStart(4, "0"),
    username,
    ...payment,
    // The coupon used, if any, and the price before it.
    coupon: payment.coupon ?? null,
    listPrice: payment.listPrice ?? offer.price,
    price: offer.price,
    currency: offer.currency,
    months: offer.months,
    state: "pending",
    asked: now,
    decided: null,
    until: null,
  };
  return { list: [...list, entry], entry };
}

// The park's verdict on a waiting request: "verified" or "rejected". Access
// runs from the moment it is verified.
export function decideRequest(list, id, verdict, now) {
  if (verdict !== "verified" && verdict !== "rejected")
    throw Error(`A request is verified or rejected, not "${verdict}".`);
  const found = list.find((entry) => entry.id === id);
  if (!found) throw Error(`No payment request "${id}".`);
  if (found.state !== "pending")
    throw Error(`Request ${id} was already ${found.state}.`);
  const entry = {
    ...found,
    state: verdict,
    decided: now,
    until: verdict === "verified" ? monthsOn(now, found.months) : null,
  };
  return { list: list.map((e) => (e === found ? entry : e)), entry };
}

// Verified and not yet run out.
const running = (entry, now) => entry.state === "verified" && now < entry.until;

// Where a visitor's payment for a floor stands: what they have that covers
// it, what is waiting, or how the last try ended.
export function paymentStatus(list, username, floor, floors, now) {
  const mine = list.filter(
      (entry) =>
        entry.username === username &&
        coveredFloors(entry, floors).includes(floor),
    ),
    found =
      mine.find((entry) => running(entry, now)) ??
      mine.find((entry) => entry.state === "pending") ??
      mine[mine.length - 1];
  if (!found) return { status: "none" };
  const about = {
    id: found.id,
    plan: found.plan,
    mode: found.mode,
    transaction: found.transaction,
  };
  if (found.state !== "verified") return { status: found.state, ...about };
  return running(found, now)
    ? {
        status: "verified",
        ...about,
        until: found.until,
        floors: coveredFloors(found, floors),
      }
    : { status: "expired", ...about, until: found.until };
}

// The floors a visitor has paid for, the park has verified, and that have not
// run out.
export const paidFloors = (list, username, floors, now) => [
  ...new Set(
    list
      .filter((entry) => entry.username === username && running(entry, now))
      .flatMap((entry) => coveredFloors(entry, floors)),
  ),
];

// The add-ons a visitor has paid for, the park has verified, and that have
// not run out: today "ai" or nothing.
export const paidAddons = (list, username, now) => [
  ...new Set(
    list
      .filter(
        (entry) =>
          entry.username === username &&
          running(entry, now) &&
          !FLOOR_PLANS.includes(entry.plan),
      )
      .map((entry) => entry.plan),
  ),
];

// Where one request of a visitor's stands, by its number.
export function requestStatus(list, username, id, floors, now) {
  const found = list.find(
    (entry) => entry.id === id && entry.username === username,
  );
  if (!found) return { status: "none" };
  const about = {
    id: found.id,
    plan: found.plan,
    mode: found.mode,
    transaction: found.transaction,
  };
  if (found.state !== "verified") return { status: found.state, ...about };
  return running(found, now)
    ? {
        status: "verified",
        ...about,
        until: found.until,
        floors: coveredFloors(found, floors),
      }
    : { status: "expired", ...about, until: found.until };
}

// Everything a visitor has paid for that is verified and has not run out:
// passes and add-ons, by name.
export const paidPlans = (list, username, now) => [
  ...new Set(
    list
      .filter((entry) => entry.username === username && running(entry, now))
      .map((entry) => entry.plan),
  ),
];
