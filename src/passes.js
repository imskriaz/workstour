import { ADDONS } from "../shared/addons.js";

// How the three passes are named and priced on the page. One copy, so the
// card reader's checkout and the landing page say the same thing.

// "BDT 20"
export const price = (amount, currency) =>
  `${currency} ${amount.toLocaleString("en")}`;

// "2 January 2027", from the moment a pass runs out.
export { longDay as untilDay } from "../shared/say-time.js";

// An add-on, by the name it is paid for under; or nothing for a pass.
const addon = (plan) => ADDONS.find((item) => item.id === plan);

// What a pass is called. `floor` has a code; `campus` a name and its floors.
export const passName = (plan, floor, campus) =>
  addon(plan)
    ? `The ${addon(plan).title} add-on`
    : plan === "all"
      ? "Every campus and floor"
      : plan === "campus"
        ? `Every floor of ${campus.name} (${campus.floors.length} floors)`
        : `${floor.code} only`;

// What the order line says is being bought.
export const passItem = (plan, floor, campus) =>
  addon(plan)
    ? `The ${addon(plan).title} add-on`
    : plan === "all"
      ? "Access to every campus and every floor"
      : plan === "campus"
        ? `Access to every floor of ${campus.name}`
        : `Access to ${floor.code} · ${floor.name}`;
