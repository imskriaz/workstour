// The routes for buying access and for the park's administrator. They are
// part of the one route table in http.js, kept here so that file stays one
// part. Nothing here moves money: a visitor says what they sent, and the park
// verifies it.
import { FLOORS } from "../shared/campus.js";
import { cleanPayment, coveredFloors } from "../shared/payments.js";
import { grantsFrom } from "../core/floor-grants.js";
import { ADDONS, addonsOnSale, includedWith } from "../shared/addons.js";
import { SETTINGS, freeFloorsOf } from "./config.js";
import { freeHours } from "../shared/free-time.js";
import { couponPrice, couponUses } from "../shared/coupons.js";
import { ADMINISTRATOR } from "../shared/activity.js";
import { ADMIN_COOKIE } from "./admin.js";
import { secureMark } from "./client.js";
import { fail } from "./router.js";
import { paymentCampusName } from "./payments.js";

// The wallets the park can take, and the setting that holds each one's number.
export const WALLETS = Object.freeze([
  { name: "bKash", key: "bkash" },
  { name: "Rocket", key: "rocket" },
  { name: "Nagad", key: "nagad" },
]);

// What is on sale and where to send the money, as the browser is told. A
// wallet is taken only if its number is set; a pass is sold only if it has a
// price.
// `features` are the server's switches and `ready` says what an add-on needs
// from outside the park is there: an add-on is sold only when both allow it.
export function offerOf(access, { features = {}, ready = {} } = {}) {
  const addons = addonsOnSale(access, features, ready);
  return {
    currency: access.currency,
    months: access.passMonths,
    freeFloors: freeFloorsOf(access),
    // Hours every floor is free to a visitor who makes an account now.
    signupFreeHours: features.signup ? freeHours(access.signupFree) : 0,
    wallets: WALLETS.filter(({ key }) => access[key]).map(({ name, key }) => ({
      name,
      number: access[key],
    })),
    plans: [
      { id: "floor", price: access.floorPrice },
      { id: "campus", price: access.campusPrice },
      { id: "all", price: access.allPrice },
    ]
      .filter((plan) => plan.price > 0)
      .map((plan) => ({ ...plan, includes: includedWith(access, plan.id) }))
      .concat(addons.map(({ id, price }) => ({ id, price }))),
    // The add-ons on sale: what each is, and which passes include it.
    addons,
  };
}

export function parkRoutes(
  router,
  {
    auth,
    payments,
    settings,
    coupons,
    admin,
    sale = () => ({}),
    activity,
    clientOf,
  },
) {
  const offerNow = () => offerOf(settings.access(), sale());
  // The price of a pass now, with a coupon if one is given. Fails with the
  // reason a coupon does not apply.
  function priced(offer, plan, code) {
    const listed = offer.plans.find((item) => item.id === plan);
    if (!listed) throw fail(400, "The park does not sell that pass.");
    if (!code) return { price: listed.price, listPrice: listed.price };
    const coupon = coupons.find(code);
    try {
      return {
        ...couponPrice(coupon, plan, listed.price, {
          now: new Date().toISOString(),
          used: coupon ? couponUses(payments.all(), coupon.code) : 0,
        }),
        listPrice: listed.price,
        coupon: coupon.code,
      };
    } catch (error) {
      throw fail(400, error.message);
    }
  }

  // Paying for a pass. The visitor has sent money to the park's number and
  // gives the wallet and its transaction ID; the request waits until the park
  // verifies it.
  router.post(
    "/api/access/purchase",
    async ({ session, body, token }) => {
      const offer = offerNow();
      if (!offer.wallets.length || !offer.plans.length)
        throw fail(
          503,
          "The park has not set up payment yet. Ask at the gate reception.",
        );
      let payment, entry;
      try {
        payment = cleanPayment(body, {
          modes: offer.wallets.map((wallet) => wallet.name),
          floors: FLOORS,
        });
      } catch (error) {
        throw fail(400, error.message);
      }
      // The server works the price out itself, coupon and all.
      const cost = priced(offer, payment.plan, body.coupon);
      const covered = coveredFloors(payment, FLOORS),
        own = new Set(auth.ownFloors(session.username));
      if (
        covered.length
          ? covered.every((id) => own.has(id))
          : session.addons?.includes(payment.plan)
      )
        throw fail(409, "All of this is already on your pass.");
      try {
        entry = await payments.request(
          session.username,
          {
            ...payment,
            coupon: cost.coupon ?? null,
            listPrice: cost.listPrice,
          },
          { price: cost.price, currency: offer.currency, months: offer.months },
        );
      } catch (error) {
        // The rules say why in words; a database error, which has a code, is
        // the park's own trouble and is not shown.
        if (error.code) throw error;
        throw fail(409, error.message);
      }
      await activity.note(session.username, "payment", {
        visit: auth.visitOf(token),
        floor: entry.floor,
        campus: entry.campus,
        detail: `${entry.id} · ${entry.plan} · ${entry.price} ${entry.currency}`,
      });
      return {
        json: {
          status: entry.state,
          id: entry.id,
          price: entry.price,
          message: `Received. The park will check ${entry.mode} transaction ${entry.transaction}.`,
        },
      };
    },
    { session: true, feature: "payments" },
  );
  // What a pass costs now, with a coupon if one is given.
  router.post(
    "/api/access/quote",
    ({ body }) => {
      if (typeof body.plan !== "string") throw fail(400, "Which pass?");
      const offer = offerNow();
      return {
        json: {
          ...priced(offer, body.plan, body.coupon),
          currency: offer.currency,
        },
      };
    },
    { feature: "payments" },
  );
  // Where one of the visitor's own requests stands, by its number.
  router.get(
    "/api/access/request/:id(P\\d{4,})",
    ({ params, session }) => ({
      json: payments.request_status(session.username, params.id),
    }),
    { session: true, feature: "payments" },
  );
  // Where the visitor's payment for a floor stands.
  router.get(
    "/api/access/:floor(\\d{1,4})",
    ({ params, session }) => {
      const floor = Number(params.floor);
      return {
        json: {
          floor,
          onPass: session.grants.includes(floor),
          ...payments.status(session.username, floor),
        },
      };
    },
    { session: true, feature: "payments" },
  );

  // The administrator: signing in, and everything only they may do.
  const adminCookie = (req, value, maxAge) =>
    `${ADMIN_COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secureMark(req)}`;
  router.get("/api/admin/session", ({ req }) => ({
    json: { enabled: admin.enabled, signedIn: Boolean(admin.of(req)) },
  }));
  router.post("/api/admin/login", async ({ req, res, body }) => {
    if (!admin.enabled)
      throw fail(
        503,
        "No administrator is set up. Set PARK_ADMIN_PASSWORD on the server.",
      );
    const token = await admin.login(body.password, clientOf(req));
    if (token === "wait")
      throw fail(429, "Too many attempts. Try again in a minute.");
    if (!token) throw fail(401, "That is not the administrator's password.");
    await activity.note(ADMINISTRATOR, "admin-signed-in");
    res.setHeader(
      "Set-Cookie",
      adminCookie(req, token, Math.round(admin.maxAge / 1000)),
    );
    return { json: { signedIn: true } };
  });
  router.post(
    "/api/admin/logout",
    ({ req, res }) => {
      admin.logout(admin.of(req));
      res.setHeader("Set-Cookie", adminCookie(req, "", 0));
      return { json: { signedIn: false } };
    },
    { body: "none" },
  );
  const state = () => ({
    access: settings.access(),
    changes: settings.changes(),
    payments: payments
      .all()
      .map((entry) =>
        entry.plan === "campus"
          ? { ...entry, campusName: paymentCampusName(entry) }
          : entry,
      ),
    users: auth.list(),
    // Every add-on, and the name of the setting that holds its price.
    addons: ADDONS.map(({ id, title, does, price }) => ({
      id,
      title,
      does,
      price,
      setting: SETTINGS.access[price].name,
    })),
    coupons: coupons.all().map((coupon) => ({
      ...coupon,
      used: couponUses(payments.all(), coupon.code),
    })),
  });
  const acting = async (act) => {
    try {
      await act();
    } catch (error) {
      throw fail(400, error.message);
    }
    return { json: state() };
  };
  router.get("/api/admin/state", () => ({ json: state() }), { admin: true });
  // Prices, months and the wallets' numbers: { changes: { name: value } }.
  router.post(
    "/api/admin/settings",
    ({ body }) =>
      acting(async () => {
        await settings.set(body.changes ?? {});
        await activity.note(ADMINISTRATOR, "admin-settings", {
          detail: Object.keys(body.changes ?? {}).join(", "),
        });
      }),
    { admin: true },
  );
  // The park's verdict on a payment: { verdict: "verified" | "rejected" }.
  router.post(
    "/api/admin/payments/:id(P\\d{4,})",
    ({ params, body }) =>
      acting(async () => {
        const entry = await payments.decide(params.id, body.verdict);
        await activity.note(entry.username, "payment-" + entry.state, {
          floor: entry.floor,
          campus: entry.campus,
          detail: `${entry.id} · ${entry.plan}`,
        });
      }),
    { admin: true },
  );
  // An account made: { create: { username, password, floors, package } };
  // changed: { change: username, floors?, package?, password? }, both with
  // name?, email? and phone?; or removed:
  // { remove: username }. Floors are parsed by grantsFrom().
  router.post(
    "/api/admin/users",
    ({ body }) =>
      acting(async () => {
        const done = (what) =>
          activity.note(ADMINISTRATOR, "admin-account", { detail: what });
        if (body.remove) {
          await auth.remove(String(body.remove));
          return done(`removed ${body.remove}`);
        }
        if (body.change) {
          await auth.change(String(body.change), {
            grants:
              body.floors === undefined ? undefined : grantsFrom(body.floors),
            package: body.package,
            role: body.role,
            password: body.password,
            addons: body.addons,
            name: body.name,
            email: body.email,
            phone: body.phone,
          });
          // What was changed, never what a password became.
          const { change, ...changes } = body;
          return done(`changed ${change}: ${Object.keys(changes).join(", ")}`);
        }
        await auth.create({
          ...body.create,
          grants: grantsFrom(body.create?.floors),
        });
        return done(`made ${String(body.create?.username).toLowerCase()}`);
      }),
    { admin: true },
  );
  // A coupon added or replaced: { coupon }, or removed: { remove: code }.
  router.post(
    "/api/admin/coupons",
    ({ body }) =>
      acting(async () => {
        if (body.remove) await coupons.remove(String(body.remove));
        else await coupons.save(body.coupon);
        await activity.note(ADMINISTRATOR, "admin-coupon", {
          detail: body.remove
            ? `removed ${body.remove}`
            : `kept ${String(body.coupon?.code).toUpperCase()}`,
        });
      }),
    { admin: true },
  );
}
