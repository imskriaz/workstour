// What the park's administrator sets while the park runs: the prices, the
// wallet number and the coupons. Each is checked by the same rules as the
// settings read at start-up, so a price typed into the admin page is held to
// exactly what PARK_FLOOR_PRICE is.
import { AI_SECRET } from "./admin-ai.js";
import { accessFrom, ACCESS_NAMES, DEFAULTS } from "./config.js";
import { cleanCoupon } from "../shared/coupons.js";

// The access settings: what the park started with (`base`), with whatever
// the administrator has changed since on top.
export function createParkSettings(kept, base = DEFAULTS.access) {
  const changes = () =>
      Object.fromEntries(
        kept
          .all()
          .filter((row) => row.name !== AI_SECRET)
          .map(({ name, value }) => [name, value]),
      ),
    current = () => accessFrom(base, changes());
  return {
    access: current,
    // What the administrator has changed, by setting name.
    changes,
    // `asked` is { PARK_FLOOR_PRICE: "25", … }; an empty value goes back to
    // what the park started with. Fails, naming the setting, if one is wrong,
    // and then changes nothing.
    async set(asked) {
      const next = changes(),
        put = [],
        drop = [];
      for (const [name, value] of Object.entries(asked)) {
        if (!ACCESS_NAMES.includes(name))
          throw Error(`"${name}" is not a setting that can be changed here.`);
        if (value === "" || value === null || value === undefined) {
          delete next[name];
          drop.push(name);
        } else {
          next[name] = String(value);
          put.push({ name, value: String(value) });
        }
      }
      accessFrom(base, next);
      await kept.apply({ put, drop });
      return current();
    },
  };
}

// The coupons the park has given out.
export function createCoupons(kept) {
  const all = () => kept.all().map(({ terms }) => terms);
  return {
    all,
    find: (code) => kept.get(String(code).trim().toUpperCase())?.terms,
    // Adds a coupon, or replaces the one with the same code.
    async save(raw) {
      const coupon = cleanCoupon(raw);
      await kept.put({ code: coupon.code, terms: coupon });
      return coupon;
    },
    async remove(raw) {
      const code = String(raw).trim().toUpperCase();
      if (!kept.get(code)) throw Error(`There is no coupon "${code}".`);
      await kept.drop(code);
    },
  };
}
