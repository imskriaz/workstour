// Add-ons: parts of a visit the park may sell on top of a pass. Each belongs
// to a feature the server can switch off for everyone, and has a price the
// park sets. With no price it is free: every visitor has it. With a price, a
// visitor has it if they bought it, if a pass they hold includes it, or if
// the park put it on their account.
export const ADDONS = Object.freeze([
  Object.freeze({
    id: "cart",
    title: "Campus cart",
    does: "Call the cart and ride it between buildings and up to any floor on your pass.",
    feature: "cart",
    price: "cartPrice",
  }),
  Object.freeze({
    id: "atlas",
    title: "Atlas",
    does: "The site map, the floor directory, routes and waypoints.",
    feature: "atlas",
    price: "atlasPrice",
  }),
  Object.freeze({
    id: "trucks",
    title: "Delivery traffic",
    does: "Delivery trucks at work on the park's roads.",
    feature: "trucks",
    price: "trucksPrice",
  }),
  Object.freeze({
    id: "ai",
    title: "AI crew",
    does: "Ask the crew anything in your own words, and by voice.",
    feature: "crew-ai",
    price: "aiPrice",
  }),
  Object.freeze({
    id: "guide",
    title: "Campus Guide",
    does: "Ask the liaison office for a named guide who explains the campus, answers questions and accompanies walking or cart trips.",
    feature: "campus-guide",
    price: "guidePrice",
  }),
]);
export const ADDON_IDS = Object.freeze(ADDONS.map((addon) => addon.id));

// Where the settings say what each pass includes.
export const INCLUDES = Object.freeze({
  floor: "floorIncludes",
  campus: "campusIncludes",
  all: "allIncludes",
});

// A list of add-ons as the park writes it: "cart, atlas", or nothing.
export function addonList(text) {
  const ids = String(text ?? "")
    .split(/[\s,]+/)
    .filter(Boolean);
  for (const id of ids)
    if (!ADDON_IDS.includes(id))
      throw Error(`Unknown add-on "${id}". Known: ${ADDON_IDS.join(", ")}`);
  return [...new Set(ids)];
}

// The add-ons that come with a pass, from the access settings.
export const includedWith = (access, plan) =>
  INCLUDES[plan] ? addonList(access[INCLUDES[plan]]) : [];

// Whether an add-on is offered at all: its feature is on, and anything it
// depends on outside the park (`ready`) is there.
const offered = (addon, features, ready) =>
  features[addon.feature] !== false && ready[addon.id] !== false;

// The add-ons one account has. `plans` are the passes and add-ons it has paid
// for that are verified and have not run out.
export function addonsFor({
  account,
  access,
  features = {},
  plans = [],
  ready = {},
}) {
  return ADDONS.filter((addon) => {
    if (!offered(addon, features, ready)) return false;
    return (
      !(access[addon.price] > 0) ||
      Boolean(account?.addons?.includes(addon.id)) ||
      plans.includes(addon.id) ||
      plans.some((plan) => includedWith(access, plan).includes(addon.id))
    );
  }).map((addon) => addon.id);
}

// The add-ons on sale, with their prices and the passes that include them.
export const addonsOnSale = (access, features = {}, ready = {}) =>
  ADDONS.filter(
    (addon) => offered(addon, features, ready) && access[addon.price] > 0,
  ).map((addon) => ({
    id: addon.id,
    title: addon.title,
    does: addon.does,
    price: access[addon.price],
    includedWith: Object.keys(INCLUDES).filter((plan) =>
      includedWith(access, plan).includes(addon.id),
    ),
  }));
