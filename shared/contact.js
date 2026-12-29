// Who a visitor is and how the park can reach them: a name, an email address
// and a phone number, asked for when an account is made. Only the visitor and
// the administrator are shown them.

// Bangladesh mobile numbers are 01 and nine digits, from 013 to 019.
const LOCAL = /^(?:\+?88)?(01[3-9]\d{8})$/,
  // Anywhere else: the country code and the number, 8 to 15 digits (E.164).
  ABROAD = /^\+[1-9]\d{7,14}$/,
  EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/,
  BANGLA_ZERO = "০".codePointAt(0);

const CHECKS = {
  name(text) {
    const name = text.replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 80 || !/\p{L}/u.test(name))
      throw Error("Give your name, in 2 to 80 letters.");
    return name;
  },
  email(text) {
    if (text.length > 254 || !EMAIL.test(text))
      throw Error("Give an email address, such as name@example.com.");
    return text.toLowerCase();
  },
  // Kept with its country code, however it was typed.
  phone(text) {
    const number = text
        .replace(/[০-৯]/g, (digit) =>
          String(digit.codePointAt(0) - BANGLA_ZERO),
        )
        .replace(/[\s().-]/g, ""),
      local = LOCAL.exec(number);
    if (local) return "+88" + local[1];
    if (!ABROAD.test(number) || number.startsWith("+880"))
      throw Error(
        "Give a mobile number, such as 01712 345678, or one from abroad with + and its country code.",
      );
    return number;
  },
};

// The three as they are kept, or an error that says which one to correct.
// Without `required`, one that is not given is left out and an empty one
// becomes null: the administrator may correct one, or have none to give.
export function contactFrom(raw, { required = true } = {}) {
  const contact = {};
  for (const [field, check] of Object.entries(CHECKS)) {
    const given = raw?.[field];
    if (given === undefined && !required) continue;
    const text = typeof given === "string" ? given.trim() : "";
    contact[field] = text || required ? check(text) : null;
  }
  return contact;
}
