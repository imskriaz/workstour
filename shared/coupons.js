// Coupons: a code the park gives out for a better price on a pass. The park
// decides what each one takes off, which passes it is good for, how many
// times it may be used and until when. These are the rules; the server keeps
// the coupons and works out every price itself, so a browser cannot claim a
// discount it was not given.
import { PLANS } from "./payments.js";

const CODE = /^[A-Z0-9]{3,20}$/;

// A coupon as the park wrote it, made safe, or an error saying what is wrong.
export function cleanCoupon(raw) {
  const code = String(raw?.code ?? "")
      .trim()
      .toUpperCase(),
    kind = raw?.kind,
    value = Number(raw?.value),
    plans = raw?.plans?.length ? [...new Set(raw.plans)] : [...PLANS],
    limit = Number(raw?.limit ?? 0),
    until = raw?.until ? new Date(raw.until) : null;
  if (!CODE.test(code))
    throw Error("A coupon code is 3 to 20 letters and digits.");
  if (kind !== "amount" && kind !== "percent")
    throw Error("A coupon takes off an amount or a percent.");
  if (!(value > 0) || (kind === "percent" && value >= 100))
    throw Error(
      kind === "percent"
        ? "A percent coupon takes off more than 0 and less than 100."
        : "An amount coupon takes off more than 0.",
    );
  if (plans.some((plan) => !PLANS.includes(plan)))
    throw Error(`A coupon is for these passes: ${PLANS.join(", ")}.`);
  if (!Number.isInteger(limit) || limit < 0)
    throw Error(
      "How many times it may be used is a whole number; 0 is no limit.",
    );
  if (until && Number.isNaN(until.getTime()))
    throw Error("The last day of a coupon must be a date.");
  return {
    code,
    kind,
    value,
    plans,
    limit,
    until: until ? until.toISOString() : null,
    active: raw?.active !== false,
  };
}

// A last day is kept as its date, midnight UTC, and is good to its end in
// Bangladesh, which is six hours ahead. Any other moment is taken as given.
const DAY = 24 * 3600e3,
  DHAKA = 6 * 3600e3;
export function couponRunOut({ until }, now) {
  if (!until) return false;
  const last = Date.parse(until);
  return Date.parse(now) >= (last % DAY ? last : last + DAY - DHAKA);
}

// How many times a coupon has been used: every request made with it that the
// park has not rejected, so a waiting request holds its place.
export const couponUses = (requests, code) =>
  requests.filter(
    (request) => request.coupon === code && request.state !== "rejected",
  ).length;

// The price of a pass with a coupon, or an error saying why it does not
// apply. Money still has to be sent, so a coupon never brings a price below 1.
export function couponPrice(coupon, plan, price, { now, used }) {
  if (!coupon) throw Error("There is no such coupon.");
  if (!coupon.active) throw Error("This coupon is switched off.");
  if (couponRunOut(coupon, now)) throw Error("This coupon has run out.");
  if (coupon.limit && used >= coupon.limit)
    throw Error("This coupon has been used up.");
  if (!coupon.plans.includes(plan))
    throw Error("This coupon is not for that pass.");
  const reduced =
    coupon.kind === "percent"
      ? Math.round((price * (100 - coupon.value)) / 100)
      : price - coupon.value;
  const final = Math.max(1, Math.min(price, reduced));
  return { price: final, off: price - final };
}
