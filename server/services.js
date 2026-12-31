// The server, assembled from services on the kernel. Each part declares what
// it needs; the kernel starts them in order and stops them in reverse, so the
// listener closes before the sessions it depends on are cleared.
import { fileURLToPath } from "node:url";
import { createKernel } from "../core/kernel.js";
import { accounts, auth } from "./auth.js";
import { app } from "./http.js";
import { freeFloorsOf, loadConfig } from "./config.js";
import { createAdmin } from "./admin.js";
import { createActivity } from "./activity.js";
import { addressOf } from "./database.js";
import { createCoupons, createParkSettings } from "./park.js";
import { createPayments } from "./payments.js";
import { createPresence } from "./presence.js";
import { memoryRecords, openRecords } from "./records.js";
import { openRedisRecords } from "./redis-store.js";
import { createPlatformSettings } from "./community-routes.js";
import { communicationOptions } from "./conversation.js";
import { addonsFor } from "../shared/addons.js";
import { freeHours } from "../shared/free-time.js";

export function createServer({
  env = process.env,
  files,
  log = () => {},
} = {}) {
  // Stops here, naming the variable, if a setting is out of range.
  const config = loadConfig(env);
  files ??= fileURLToPath(
    new URL("../" + config.server.files + "/", import.meta.url),
  );
  const kernel = createKernel(config);

  // Everything the park keeps: in the database, or in memory if that is what
  // was asked for. It must be said which: a park that quietly kept nothing
  // would lose its visitors' accounts at the next restart.
  kernel.provide("records", async () => {
    const url = config.server.database;
    if (!url)
      throw Error(
        "PARK_DATABASE_URL is not set. Give the park a PostgreSQL or Redis database, or use memory to keep nothing after a restart.",
      );
    const records =
      url === "memory"
        ? memoryRecords()
        : url.startsWith("redis://") || url.startsWith("rediss://")
          ? await openRedisRecords({ url, log })
          : await openRecords({ url, log });
    log(
      url === "memory"
        ? "Records are in memory and are lost when the park stops."
        : `Records are kept in ${addressOf(url)}.`,
    );
    return { ...records, stop: () => records.close() };
  });

  // Payment requests, the administrator's settings and coupons, the
  // visitors' log, and the administrator's sign-in.
  kernel.provide(
    "payments",
    ({ records }) => {
      const activity = createActivity(records, {
          days: config.server.activityDays,
          log,
        }),
        tidy = () =>
          (tidying = activity
            .tidy()
            .catch((error) => log(`Log not tidied: ${error.message}`))),
        daily = setInterval(tidy, 86400000);
      let tidying;
      daily.unref();
      return {
        ...createPayments(records.payments),
        platform: createPlatformSettings(
          records.settings,
          config.features,
          records.kept !== "this run only",
        ),
        settings: createParkSettings(records.settings, config.access),
        coupons: createCoupons(records.coupons),
        presence: createPresence({
          radius: config.server.presenceRadius,
          max: config.server.presenceMax,
          kept: records,
          log,
        }),
        activity,
        places: records.places,
        admin: createAdmin({
          password: config.server.adminPassword,
          hours: config.server.sessionHours,
        }),
        start: tidy,
        stop: () => {
          clearInterval(daily);
          return tidying;
        },
      };
    },
    { needs: ["records"] },
  );

  kernel.provide(
    "accounts",
    ({ payments, records }) => {
      const platform = payments.platform;
      const path = env.PARK_ACCOUNTS,
        service = auth(accounts(path), !path, {
          ...config.server,
          cards: config.cards,
          paidFloors: payments.floors,
          addonsOf: (account) =>
            addonsFor({
              account,
              access: payments.settings.access(),
              features: config.features,
              plans: payments.plans(account.username),
              ready: {
                ai: communicationOptions(platform.ai.options()).ai,
                guide: communicationOptions(platform.ai.options()).ai,
              },
            }),
          freeFloors: () => freeFloorsOf(payments.settings.access()),
          signupFreeHours: () =>
            freeHours(payments.settings.access().signupFree),
          kept: records,
        });
      return {
        ...service,
        get sessions() {
          return service.sessions;
        },
        source: path ? "assigned accounts" : "local demo",
        stop: () => service.close(),
      };
    },
    { needs: ["payments", "records"] },
  );

  kernel.provide(
    "http",
    ({ accounts, payments, records }) => {
      const server = app(accounts, files, config, {
        payments,
        platform: payments.platform,
        settings: payments.settings,
        settingsTable: records.settings,
        feedback: records.feedback,
        wiki: records.wiki,
        coupons: payments.coupons,
        admin: payments.admin,
        presence: payments.presence,
        activity: payments.activity,
      });
      return {
        server,
        get address() {
          return server.address();
        },
        start: () =>
          new Promise((resolve, reject) => {
            server.once("error", reject);
            server.listen(config.server.port, config.server.host, () => {
              server.off("error", reject);
              log(
                `Works Tour open on http://${config.server.host}:${server.address().port} (${accounts.source})`,
              );
              resolve();
            });
          }),
        // Finish requests in flight, then refuse new ones.
        stop: () =>
          new Promise((resolve) => {
            server.close(() => resolve());
            server.closeIdleConnections?.();
          }),
      };
    },
    { needs: ["accounts", "payments", "records"] },
  );

  kernel.on("error", ({ during, error }) =>
    log(`Error during ${during}: ${error?.message ?? error}`),
  );
  return kernel;
}
