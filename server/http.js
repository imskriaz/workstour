import { floorRegisters } from "./register-sections.js";
import { createServer } from "node:http";
import { cpus, freemem, totalmem } from "node:os";
import { resolve } from "node:path";
import { serveStaticFile } from "./static-file.js";
import { visitorFloor } from "./floors.js";
import { resolveFloorAddress } from "../core/floor-grants.js";
import {
  communicationOptions,
  reply,
  transcribe,
  speak,
} from "./conversation.js";
import { DEFAULTS } from "./config.js";
import { createRouter, fail } from "./router.js";
import {
  CAMPUSES,
  DIVISIONS,
  FLOORS,
  PUBLIC_CAMPUSES,
} from "../shared/campus.js";
import { createActivity } from "./activity.js";
import { activityRoutes } from "./activity-routes.js";
import { cleanPlace } from "../shared/place.js";
import { createAdmin } from "./admin.js";
import { clientAddress } from "./client.js";
import { offerOf, parkRoutes } from "./park-routes.js";
import { createCoupons, createParkSettings } from "./park.js";
import { createPayments } from "./payments.js";
import { createPresence } from "./presence.js";
import { presenceRoutes } from "./presence-routes.js";
import { memoryRecords } from "./records.js";
import { sessionRoutes } from "./session-routes.js";
import { statusReader } from "./status.js";
import { createWebsiteAccess, websitesFrom } from "./website.js";
import { communityRoutes, createPlatformSettings } from "./community-routes.js";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".lod": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};
// Every API endpoint, in one table. To add one, add a line here.
// `park` is what the park keeps while it runs: payment requests, the
// administrator's settings and coupons, the visitors' log, and the
// administrator's sign-in. Each lives in memory when none is given.
export function routes(auth, config = DEFAULTS, park = {}) {
  const started = Date.now(),
    { server: limits } = config,
    kept = memoryRecords(),
    payments = park.payments ?? createPayments(kept.payments),
    settings =
      park.settings ?? createParkSettings(kept.settings, config.access),
    coupons = park.coupons ?? createCoupons(kept.coupons),
    admin =
      park.admin ?? createAdmin({ password: config.server.adminPassword }),
    presence =
      park.presence ??
      createPresence({
        radius: limits.presenceRadius,
        max: limits.presenceMax,
      }),
    places = park.places ?? kept.places,
    feedbackStore = park.feedback ?? kept.feedback,
    wikiStore = park.wiki ?? kept.wiki,
    platform =
      park.platform ??
      createPlatformSettings(
        park.settingsTable ?? kept.settings,
        config.features,
      ),
    // With the log switched off nothing is noted.
    activity = config.features["visitor-log"]
      ? (park.activity ?? createActivity(kept))
      : { note: async () => {} };
  const router = createRouter({
    sessionOf: (token) => auth.get(token),
    maxJsonBytes: limits.maxJsonBytes,
    timeoutSeconds: limits.providerTimeoutSeconds,
    features: config.features,
    adminOf: (req) => admin.of(req),
  });
  // What can be sold now: the server's switches, and whether the AI service
  // the AI crew needs is set up.
  const sale = () => ({
      features: config.features,
      ready: {
        ai: communicationOptions(platform.ai.options()).ai,
        guide: communicationOptions(platform.ai.options()).ai,
      },
    }),
    // A session that says nothing about add-ons has them all.
    hasAi = (session) =>
      !session.addons ||
      session.addons.includes("ai") ||
      session.addons.includes("guide"),
    needsAi = (session) => {
      if (!hasAi(session))
        throw fail(
          403,
          "Speaking with the crew is part of the AI crew add-on. It can be bought on the first page.",
        );
    };
  const crew = {
    session: true,
    signedOut: "Sign in again.",
    jsonRequired: "JSON required.",
  };
  const hasGuide = (session) =>
    !session.addons || session.addons.includes("guide");

  router.get("/api/config", () => ({
    json: {
      communication: communicationOptions(platform.ai.options()),
      render: config.render,
      features: config.features,
      cards: config.cards,
      access: offerOf(settings.access(), sale()),
      platform: platform.public(),
      // Where accounts are made and looked after, if that is elsewhere.
      website: websitesFrom(limits.websites)[0] ?? null,
    },
  }));
  // For monitoring: no secrets, no account detail. The website, which is at
  // another address, reads it to know whether the park is open.
  router.get("/api/health", ({ res }) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    return {
      json: {
        ok: true,
        uptimeSeconds: Math.round((Date.now() - started) / 1000),
        sessions: auth.sessions,
        campuses: PUBLIC_CAMPUSES.length,
        floors: FLOORS.length,
        features: config.features,
        // What the machine has and what this process is using, for deciding
        // when to add resources.
        resources: {
          processors: cpus().length,
          memoryMb: Math.round(totalmem() / 1048576),
          freeMemoryMb: Math.round(freemem() / 1048576),
          usedByParkMb: Math.round(process.memoryUsage().rss / 1048576),
        },
      },
    };
  });
  router.get("/api/campuses", () => ({
    json: PUBLIC_CAMPUSES.map((campus) => ({
      id: campus.id,
      slug: campus.slug,
      name: campus.name,
      buildings: campus.buildings.length,
      floors: campus.floors.length,
      sections: campus.floors.flatMap((id) =>
        (FLOORS[id - 1]?.sections ?? []).map((s) => s.name),
      ),
      // A register-derived site can be entered and walked. Its dimensions
      // remain design values until the structure review supplies measurements.
      state: campus.id === 0 ? "built" : "visit-ready-design",
    })),
  }));
  router.get("/api/campuses/:slug([a-z0-9-]+)", ({ params }) => {
    const campus = CAMPUSES.find((item) => item.slug === params.slug);
    if (!campus) return { status: 404 };
    return {
      json: {
        id: campus.id,
        slug: campus.slug,
        name: campus.name,
        origin: campus.origin,
        gate: campus.gate,
        roads: campus.roads,
        bounds: campus.bounds,
        facilities: campus.facilities,
        boards: campus.boards,
        state: campus.id === 0 ? "built" : "visit-ready-design",
        buildings: campus.buildings.map((id) => {
          const building = DIVISIONS[id - 1];
          return {
            id: building.id,
            code: building.code,
            name: building.name,
            floors: campus.floors
              .filter((floorId) => FLOORS[floorId - 1]?.division === id)
              .map((floorId) => {
                const floor = FLOORS[floorId - 1];
                // Every section on the floor; `register` is the first, at
                // the floor door.
                return { ...floor, ...floorRegisters(floor) };
              }),
          };
        }),
      },
    };
  });
  const readStatus = statusReader(limits.files);
  const clientOf = clientAddress(config.server.clientHeader);
  const shareData = communityRoutes(router, {
    clientOf,
    platform,
    feedback: feedbackStore,
    wiki: wikiStore,
    readStatus,
    settings,
    settingsTable: park.settingsTable ?? kept.settings,
    auth,
    activity,
    admin,
    features: config.features,
    config,
  });
  router.get(
    "/api/status",
    async () => {
      const snapshot = await readStatus();
      return {
        status: snapshot.tasks.length || snapshot.milestones.length ? 200 : 503,
        json: snapshot,
        tag: snapshot.tag,
      };
    },
    { feature: "status" },
  );
  router.get("/api/session", ({ session }) => ({
    status: session ? 200 : 401,
    json: session || {},
  }));
  router.get(
    "/api/visitor-checkin/host",
    () => ({ json: { decision: limits.visitorHostReply } }),
    { session: true, feature: "visitor-checkin" },
  );
  // Where the visitor last stood, for their next log-in (request 219). A
  // demonstration account many people share keeps no place.
  const placeRules = { session: true, feature: "last-place" },
    ownPlace = (session) => !auth.shared(session.username);
  router.get(
    "/api/place",
    ({ session }) => ({
      json: {
        place: ownPlace(session)
          ? cleanPlace(places.get(session.username), PUBLIC_CAMPUSES)
          : null,
      },
    }),
    placeRules,
  );
  router.post(
    "/api/place",
    async ({ session, body }) => {
      const place = cleanPlace(body, PUBLIC_CAMPUSES);
      if (!place) throw fail(400, "That is not a place on a public campus.");
      if (ownPlace(session))
        await places.put({
          username: session.username,
          ...place,
          at: new Date(),
        });
      return { json: { kept: ownPlace(session) } };
    },
    placeRules,
  );
  const grantedFloor = (id, session) => {
    if (!FLOORS[id - 1]) return { status: 404 };
    if (!session.grants.includes(id)) throw fail(403, "Floor not assigned");
    const detail = visitorFloor(id, session.username, auth, config.features);
    return { json: detail };
  };
  router.get(
    "/api/floors/:id(\\d{1,4})",
    ({ params, session }) => grantedFloor(Number(params.id), session),
    { session: true },
  );
  router.get(
    "/api/floors/:campus/:building/:storey",
    ({ params, session }) => {
      const { campus, building, storey } = params;
      const { floor, error, malformed } = resolveFloorAddress(
        `${campus}/${building}/${storey}`,
      );
      if (malformed) throw fail(400, error);
      return floor ? grantedFloor(floor.id, session) : { status: 404 };
    },
    { session: true },
  );

  sessionRoutes(router, { auth, activity, clientOf });
  // Buying access, and the park's administrator: see park-routes.js.
  parkRoutes(router, {
    auth,
    payments,
    settings,
    coupons,
    admin,
    sale,
    activity,
    clientOf,
  });
  if (activity.report)
    activityRoutes(router, {
      auth,
      activity,
      payments,
      feature: "visitor-log",
    });
  presenceRoutes(router, presence, { ...crew, feature: "together" });
  router.post(
    "/api/crew/transcribe",
    async ({ req, token, session, body, signal }) => {
      needsAi(session);
      return {
        json: await transcribe(
          auth.privateState(token),
          body,
          req.headers["content-type"] || "",
          signal,
          platform.ai.options(),
        ),
      };
    },
    {
      ...crew,
      body: "bytes",
      maxBytes: limits.maxAudioBytes,
      feature: "crew-voice",
    },
  );
  router.post(
    "/api/crew/speech",
    async ({ token, session, body, signal }) => {
      needsAi(session);
      const { audio, contentType } = await speak(
        auth.privateState(token),
        body.speechId,
        signal,
        platform.ai.options(),
      );
      return { bytes: audio, type: contentType };
    },
    { ...crew, feature: "crew-voice" },
  );
  router.post(
    "/api/crew/talk",
    async ({ token, session, body, signal }) => {
      const guide = body?.guide === true;
      if (guide && !hasGuide(session))
        throw fail(
          403,
          "The Campus Guide add-on is required. Buy it from the first page.",
        );
      if (guide && config.features["campus-guide"] !== true)
        throw fail(403, "Campus guides are switched off by the park.");
      return {
        json: await reply(
          auth.privateState(token),
          session.grants,
          body,
          signal,
          {
            ai: config.features["crew-ai"] && hasAi(session),
            aiOptions: { ...platform.get(), ...platform.ai.options() },
            guideContext: guide
              ? {
                  campus: body.guideCampus || "current campus",
                  currentFloor: body.currentFloor || "grounds",
                  destination: body.destination || "not chosen",
                  safety:
                    "Keep the visitor on marked routes and obey floor access.",
                }
              : null,
          },
        ),
      };
    },
    { ...crew, feature: "crew-talk" },
  );
  return Object.assign(router, { shareData });
}

// The pages that have an address of their own.
const PAGES = {
  "/": "/index.html",
  "/admin": "/admin.html",
  "/status": "/status.html",
  "/status/": "/status.html",
  "/library": "/library.html",
  "/library/": "/library.html",
  "/profile": "/people.html",
  "/profile/": "/people.html",
  "/app": "/index.html",
  "/app/": "/index.html",
  "/people": "/people.html",
  "/people/": "/people.html",
  "/feed": "/people.html",
  "/feed/": "/people.html",
  "/groups": "/people.html",
  "/groups/": "/people.html",
  "/articles": "/people.html",
  "/articles/": "/people.html",
  "/journal": "/people.html",
  "/journal/": "/people.html",
  "/messages": "/people.html",
  "/messages/": "/people.html",
};

export function app(auth, dir, config = DEFAULTS, park = {}) {
  const root = resolve(dir),
    router = routes(auth, config, park),
    fromWebsite = createWebsiteAccess(websitesFrom(config.server.websites));
  const keepAliveTimeout = config.server.keepAliveSeconds * 1000;
  return createServer({ keepAliveTimeout }, async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    const json = (status, value) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      let path;
      try {
        path = decodeURIComponent(pathname);
      } catch {
        // A damaged link can still load its page shell, never a partial ID.
        if (pathname.startsWith("/api/"))
          return json(400, { error: "Invalid request" });
        path = pathname;
      }
      const token = (req.headers.cookie || "").match(
        /(?:^|;\s*)sw_session=([a-f0-9]{64})(?:;|$)/,
      )?.[1];
      const website = fromWebsite(req, res, path);
      if (website && req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
      }
      if (!["GET", "HEAD", "POST"].includes(req.method)) return json(405, {});
      // A page on another site must not be able to act with the visitor's session.
      if (
        req.method === "POST" &&
        !website &&
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      )
        return json(403, { error: "Origin not permitted" });
      if (await router.handle(req, res, path, token)) return;
      if (req.method === "POST") return json(404, {});

      await serveStaticFile({
        req,
        res,
        path,
        root,
        pages: PAGES,
        mime,
        features: config.features,
        json,
        share: router.shareData,
      });
    } catch {
      if (!res.headersSent) json(400, { error: "Invalid request" });
      else res.end();
    }
  });
}
