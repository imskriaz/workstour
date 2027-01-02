// The tables of what the server holds: the overview, the payments, the users
// and the coupons, a row for each, with what can be done about it.
import { couponRunOut } from "../shared/coupons.js";
import { freeUntilText } from "../shared/free-time.js";
import {
  action,
  actions,
  badge,
  cell,
  clock,
  contactCell,
  day,
  el,
  figure,
  isLike,
  noted,
  once,
  rows,
  tally,
} from "./admin-kit.js";

const $ = (selector) => document.querySelector(selector);
const ARRIVES =
  "A payment is listed here when a visitor gives its transaction ID.";

export function stats(list) {
  $("#stats").replaceChildren(
    ...list.map(([value, label, alert]) => {
      const card = el("div", null, "stat" + (alert ? " alert" : ""));
      card.append(el("b", String(value)), " ", el("span", label));
      return card;
    }),
  );
}

// Whether a visitor can use it, by the server's own rules
// (shared/coupons.js): switched on, not run out and not used up.
function couponState(coupon) {
  if (!coupon.active) return ["Off", "off"];
  if (couponRunOut(coupon, new Date().toISOString())) return ["Run out", "off"];
  if (coupon.limit && coupon.used >= coupon.limit) return ["Used up", "off"];
  return ["On", "on"];
}
// Where a payment stands. A pass that has run its time is over, not verified.
function verdictBadge(entry) {
  if (entry.state === "pending") return badge("Waiting", "pending");
  if (entry.state === "rejected")
    return badge("Rejected", "rejected", day(entry.decided));
  return new Date(entry.until) > new Date()
    ? badge("Verified", "verified", "until " + day(entry.until))
    : badge("Ended", "park", day(entry.until));
}

// `held()` is what the server last said; `act` makes a change without a
// dialog; `money` and `placeOf` word a price and what a pass opens; `passes`
// names everything that can be bought; `confirm` and `forms` open the dialog.
export function createTables({
  api,
  held,
  act,
  money,
  passes,
  placeOf,
  confirm,
  forms,
}) {
  let paymentState = "pending";

  // --- Payments ---
  function paymentRow(entry, short) {
    const tr = el("tr");
    tr.dataset.id = entry.id;
    const priceTd = figure(
      money(entry.price),
      entry.coupon && "with " + entry.coupon,
    );
    priceTd.classList.add(short ? "rec-state" : "rec-meta");
    tr.append(
      cell(entry.id, "rec-meta"),
      cell(entry.username, "rec-name"),
      noted(passes[entry.plan], placeOf(entry), "pass rec-meta"),
      priceTd,
      cell(entry.mode, "rec-meta"),
      cell(entry.transaction, "mono rec-meta"),
    );
    if (!short) {
      const verdictTd = verdictBadge(entry);
      verdictTd.classList.add("rec-state");
      tr.append(
        noted(day(entry.asked), clock(entry.asked), "rec-meta"),
        verdictTd,
      );
    }
    tr.append(
      entry.state === "pending"
        ? actions(
            action("Verify", () => forms.decide(entry, "verified"), "primary"),
            action("Reject", () => forms.decide(entry, "rejected")),
          )
        : actions(),
    );
    return tr;
  }
  function showPayments() {
    const find = $("#payment-search").value.trim().toLowerCase(),
      payments = [...held().payments]
        .filter((entry) => !paymentState || entry.state === paymentState)
        .filter(
          (entry) =>
            !find ||
            entry.username.toLowerCase().includes(find) ||
            entry.transaction.toLowerCase().includes(find) ||
            entry.id.toLowerCase().includes(find),
        )
        .sort((a, b) => b.asked.localeCompare(a.asked));
    rows(
      $("#payments tbody"),
      payments,
      find
        ? "No payment here matches that search. Clear it, or choose All."
        : {
            pending: "Nothing is waiting to be checked. " + ARRIVES,
            verified: "No payment has been verified yet.",
            rejected: "No payment has been rejected.",
          }[paymentState] || "No payments yet. " + ARRIVES,
      (entry) => paymentRow(entry, false),
    );
  }
  // --- The overview ---
  function showOverview() {
    const waiting = held().payments.filter(
        (entry) => entry.state === "pending",
      ),
      now = new Date(),
      thisMonth = (iso) => {
        const at = new Date(iso);
        return (
          at.getMonth() === now.getMonth() &&
          at.getFullYear() === now.getFullYear()
        );
      },
      income = held()
        .payments.filter(
          (entry) =>
            entry.state === "verified" &&
            entry.decided &&
            thisMonth(entry.decided),
        )
        .reduce((sum, entry) => sum + entry.price, 0),
      working = held().coupons.filter((c) => couponState(c)[0] === "On").length,
      many = (n, one, more = one + "s") => (n === 1 ? one : more);
    tally("payments", waiting.length, "waiting to be checked");
    stats([
      [waiting.length, "waiting", waiting.length > 0],
      [money(income), "this month"],
      [
        held().users.length.toLocaleString("en"),
        many(held().users.length, "user"),
      ],
      [working, many(working, "coupon")],
    ]);
    rows(
      $("#waiting tbody"),
      waiting,
      "Nothing is waiting. " + ARRIVES,
      (entry) => paymentRow(entry, true),
    );
  }
  // --- Users ---
  function userRow(user) {
    const tr = el("tr"),
      own = user.source === "park",
      role = user.role || "visitor",
      contactTd = contactCell(user),
      fromTd = badge(own ? "Built in" : "Added", "park"),
      givenTd = figure(
        user.floors,
        user.freeUntil && `every floor until ${freeUntilText(user.freeUntil)}`,
      ),
      paidTd = figure(user.paid),
      made = day(user.made) || "—";
    contactTd.classList.add("rec-meta");
    if (contactTd.textContent === "—") contactTd.classList.add("is-blank");
    fromTd.classList.add("rec-state");
    givenTd.classList.add("rec-meta", "rec-floors");
    paidTd.classList.add("rec-meta", "rec-paid");
    tr.dataset.user = user.username;
    tr.append(
      cell(user.username, "rec-name"),
      contactTd,
      fromTd,
      cell(role, "rec-meta"),
      cell(user.package, "rec-meta" + (user.package === role ? " is-dup" : "")),
      givenTd,
      paidTd,
      cell(made, "rec-meta" + (made === "—" ? " is-blank" : "")),
      actions(
        action("Edit", () => forms.editUser(user)),
        action("Remove", () =>
          confirm({
            title: `Remove ${user.username}?`,
            text: "They will no longer be able to sign in. Payments they made stay in the record. This cannot be undone.",
            label: "Remove user",
            danger: true,
            submit: () => api("users", { remove: user.username }),
            said: `${user.username} removed.`,
          }),
        ),
      ),
    );
    return tr;
  }
  function showUsers() {
    const who = $("#user-search").value.trim().toLowerCase();
    rows(
      $("#users tbody"),
      held().users.filter((user) => isLike(user, who)),
      who
        ? "No user matches that search. Clear it to see everyone."
        : "No users yet. Add user makes the first.",
      userRow,
    );
  }

  // --- Coupons ---
  function couponRow(coupon) {
    const tr = el("tr"),
      on = coupon.active;
    tr.dataset.code = coupon.code;
    tr.append(
      cell(coupon.code, "mono"),
      figure(
        coupon.kind === "percent" ? coupon.value + "%" : money(coupon.value),
      ),
      cell(
        coupon.plans.length >= Object.keys(passes).length
          ? "Every pass"
          : coupon.plans.map((plan) => passes[plan]).join(", "),
        "pass",
      ),
      figure(coupon.used + (coupon.limit ? " of " + coupon.limit : "")),
      cell(day(coupon.until, "UTC") || "No end"),
      badge(...couponState(coupon)),
      actions(
        action("Edit", () => forms.editCoupon(coupon)),
        action(on ? "Switch off" : "Switch on", (event) =>
          once(event.currentTarget, () =>
            act(
              () => api("coupons", { coupon: { ...coupon, active: !on } }),
              on
                ? `${coupon.code} switched off. Switch it on again at any time.`
                : `${coupon.code} switched on.`,
            ),
          ),
        ),
        action("Remove", () =>
          confirm({
            title: `Remove ${coupon.code}?`,
            text: "Visitors can no longer use it. Payments already made with it are not changed. This cannot be undone; Switch off keeps the coupon for later.",
            label: "Remove coupon",
            danger: true,
            submit: () => api("coupons", { remove: coupon.code }),
            said: `${coupon.code} removed.`,
          }),
        ),
      ),
    );
    return tr;
  }

  function showCoupons() {
    rows(
      $("#coupons tbody"),
      held().coupons,
      "No coupons yet. New coupon makes the first.",
      couponRow,
    );
  }

  const chips = document.querySelectorAll("#payment-filter button");
  for (const button of chips)
    button.onclick = () => {
      paymentState = button.dataset.state;
      for (const other of chips)
        other.setAttribute("aria-pressed", String(other === button));
      if (held()) showPayments();
    };
  $("#payment-search").oninput = () => held() && showPayments();
  $("#user-search").oninput = () => held() && showUsers();
  return {
    show() {
      showOverview();
      showPayments();
      showUsers();
      showCoupons();
    },
  };
}
