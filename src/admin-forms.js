// The dialogs of the administration page: the verdict on a payment, a user
// to add or edit, a coupon to add or edit. Each asks the server and hands
// back what it answers.
import {
  checks,
  clock,
  el,
  day,
  dayField,
  facts,
  field,
  floorsText,
  pair,
} from "./admin-kit.js";
import { createFloorPicker } from "./admin-floor-picker.js";

const PACKAGES = [
  ["visitor", "Visitor"],
  ["student", "Student"],
  ["teacher", "Teacher"],
];
const ROLES = [
  ["visitor", "Visitor"],
  ["moderator", "Moderator"],
  ["admin", "Admin"],
];

// `api` asks the server; `openModal` shows the dialog; `money` and `passOf`
// word a price and a pass; `currency()` is the currency in force; `passes()`
// names everything that can be bought, by its id; `addons()` lists the
// add-ons as the server describes them.
export function createForms({
  api,
  openModal,
  money,
  passOf,
  currency,
  passes,
  addons,
}) {
  function decide(entry, verdict) {
    const verify = verdict === "verified";
    openModal({
      title: verify ? `Verify ${entry.id}?` : `Reject ${entry.id}?`,
      label: verify ? "Verify payment" : "Reject payment",
      danger: !verify,
      fields: [
        facts([
          ["Visitor", entry.username],
          ["Pass", passOf(entry)],
          [
            "Price",
            money(entry.price) + (entry.coupon ? ` with ${entry.coupon}` : ""),
          ],
          ["Wallet", entry.mode],
          ["Transaction ID", entry.transaction],
          ["Given", `${day(entry.asked)}, ${clock(entry.asked)}`],
        ]),
        el(
          "p",
          verify
            ? `Verify only if ${money(entry.price)} has arrived in your ${entry.mode} with this transaction ID. It is on the visitor's card at once.`
            : "The visitor is told it could not be verified and may give another transaction ID.",
          "hint",
        ),
        // The park takes one verdict on a payment (shared/payments.js).
        el(
          "p",
          verify
            ? "A verified payment cannot be changed back here."
            : "A rejected payment cannot be verified afterwards.",
          "final",
        ),
      ],
      submit: () => api("payments/" + entry.id, { verdict }),
      said: verify
        ? `${entry.id} verified. It is on ${entry.username}'s card now.`
        : `${entry.id} rejected. ${entry.username} is told.`,
    });
  }

  function editUser(user) {
    const adding = !user;
    openModal({
      title: adding ? "Add a user" : `Edit ${user.username}`,
      label: adding ? "Add user" : "Save changes",
      said: ({ username }) =>
        adding
          ? `${username.trim().toLowerCase()} added. They can sign in now.`
          : `${user.username} saved.`,
      fields: [
        field("Username", "username", {
          value: user?.username,
          required: adding,
          disabled: !adding,
          maxLength: 24,
          hint: adding
            ? "3 to 24 letters, digits, dots, dashes or underscores."
            : undefined,
        }),
        field(adding ? "Password" : "New password", "password", {
          type: "password",
          autocomplete: "new-password",
          required: adding,
          hint: adding
            ? "At least 4 characters."
            : "Leave empty to keep the password they have.",
        }),
        pair(
          field("Email", "email", {
            type: "email",
            value: user?.email,
            maxLength: 254,
          }),
          field("Name", "name", { value: user?.name, maxLength: 80 }),
        ),
        field("Floors", "floors", {
          value: user ? floorsText(user.grants) : "",
          placeholder: "none",
        }),
        pair(
          field("Package", "package", {
            choices: PACKAGES,
            value: user?.package ?? "visitor",
          }),
          field("Role", "role", {
            choices: ROLES,
            value: user?.role ?? "visitor",
          }),
        ),
        field("Phone", "phone", {
          type: "tel",
          value: user?.phone,
          maxLength: 24,
        }),
        // Add-ons the park gives this account without payment. Add-ons that
        // are free, bought, or included with a pass are theirs anyway.
        checks(
          "Add-ons given",
          "addons",
          addons().map((addon) => [addon.id, addon.title]),
          user?.addons ?? [],
        ),
      ],
      submit: ({
        username,
        password,
        floors,
        package: pack,
        role,
        addons: given,
        ...contact
      }) =>
        adding
          ? api("users", {
              create: {
                username,
                password,
                floors,
                package: pack,
                role,
                addons: given,
                ...contact,
              },
            })
          : api("users", {
              change: user.username,
              floors: floors || "none",
              package: pack,
              role,
              password,
              addons: given,
              ...contact,
            }),
    });
    const floorsInput = document.querySelector('#modal-form [name="floors"]');
    if (floorsInput)
      createFloorPicker({
        input: floorsInput,
        allowAll: true,
        emptyText: "No floors granted",
      });
  }

  function editCoupon(coupon) {
    const adding = !coupon,
      all = Object.entries(passes());
    openModal({
      title: adding ? "New coupon" : `Edit ${coupon.code}`,
      label: adding ? "Add coupon" : "Save changes",
      said: ({ code }) =>
        adding
          ? `${code.trim().toUpperCase()} added. Visitors can use it now.`
          : `${coupon.code} saved.`,
      fields: [
        field("Code", "code", {
          value: coupon?.code,
          required: adding,
          disabled: !adding,
          maxLength: 20,
          hint: adding
            ? "3 to 20 letters and digits, such as EID25."
            : undefined,
        }),
        pair(
          field("Takes off", "value", {
            value: coupon?.value,
            required: true,
            inputMode: "decimal",
          }),
          field("As", "kind", {
            choices: [
              ["percent", "Percent"],
              ["amount", "An amount in " + currency()],
            ],
            value: coupon?.kind ?? "percent",
          }),
        ),
        checks(
          "Good for",
          "plans",
          all,
          coupon?.plans ?? all.map(([id]) => id),
        ),
        pair(
          field("Uses", "limit", {
            value: coupon?.limit ?? 0,
            inputMode: "numeric",
            hint: "0 for no limit.",
          }),
          field("Last day", "until", {
            type: "date",
            value: dayField(coupon?.until),
            hint: "Empty for no end.",
          }),
        ),
      ],
      submit: ({ code, value, kind, plans, limit, until }) => {
        if (!plans.length)
          throw Error("Choose at least one pass it is good for.");
        return api("coupons", {
          coupon: {
            code: coupon?.code ?? code,
            kind,
            value,
            plans,
            limit,
            until: until || null,
            active: coupon?.active ?? true,
          },
        });
      },
    });
  }

  return { decide, editUser, editCoupon };
}
