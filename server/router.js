// A table of API routes with the rules every one of them shares: who may
// call it, what body it accepts and how large, and how failures are reported.
// Adding an endpoint is one line that states those things; nothing about
// sessions, limits or error shapes is rewritten per route.
//
//   router.get("/api/floors/:id", ({ params, session }) => ({ json: … }), { session: true });
//   router.post("/api/crew/talk", ({ body }) => ({ json: … }), { session: true });
//
// A handler receives { req, params, session, token, body, signal } and returns
// { status = 200, json } or { status, bytes, type }, or throws fail(status, message).
// A `tag` naming the present content of a shared answer lets a browser that
// already holds it keep its copy.

import { sendPacked } from "./compress.js";

export const fail = (status, message) =>
  Object.assign(new Error(message), { status });

async function read(req, limit) {
  let size = 0;
  const parts = [];
  for await (const part of req) {
    size += part.length;
    if (size > limit) throw fail(413, "Request is too large.");
    parts.push(part);
  }
  return Buffer.concat(parts);
}

function compile(path) {
  const names = [];
  // ":id" matches one path segment; ":id(\d+)" matches only what the pattern allows.
  const pattern = path.replace(
    /:([a-z]+)(?:\(([^)]+)\))?/g,
    (_, name, only) => {
      names.push(name);
      return "(" + (only ?? "[^/]+") + ")";
    },
  );
  const test = new RegExp("^" + pattern + "$");
  return (actual) => {
    const found = test.exec(actual);
    return (
      found && Object.fromEntries(names.map((name, i) => [name, found[i + 1]]))
    );
  };
}

export function createRouter({
  sessionOf,
  maxJsonBytes = 8192,
  timeoutSeconds = 30,
  // Which features are switched on; a route may belong to one.
  features = {},
  // Whether a request comes from the signed-in administrator.
  adminOf = () => null,
} = {}) {
  const routes = [];
  function add(method, path, handler, options = {}) {
    if (routes.some((r) => r.method === method && r.path === path))
      throw Error(`Route ${method} ${path} is already defined`);
    routes.push({
      method,
      path,
      match: compile(path),
      handler,
      // Whether a signed-in session is required, and what to say if absent.
      session: options.session ?? false,
      signedOut: options.signedOut ?? "Sign in again",
      jsonRequired: options.jsonRequired ?? "JSON required",
      // "json" (default for POST), "bytes" for a raw upload, or "none".
      body: options.body ?? (method === "POST" ? "json" : "none"),
      maxBytes: options.maxBytes ?? maxJsonBytes,
      // The feature this route belongs to, if it can be switched off.
      feature: options.feature ?? null,
      // Whether only the park's administrator may call it.
      admin: options.admin ?? false,
    });
    return router;
  }
  const router = {
    get: (path, handler, options) => add("GET", path, handler, options),
    post: (path, handler, options) => add("POST", path, handler, options),
    // For documentation and tests: every route and its rules.
    list: () =>
      routes.map(({ method, path, session, body, feature, admin }) => ({
        method,
        path,
        session,
        body,
        ...(feature ? { feature } : {}),
        ...(admin ? { admin } : {}),
      })),
    // Answers the request if a route matches. Returns false if none does.
    async handle(req, res, path, token) {
      const method = req.method === "HEAD" ? "GET" : req.method;
      let params;
      const route = routes.find(
        (r) => r.method === method && (params = r.match(path)),
      );
      if (!route) return false;
      const send = (status, value, tag) =>
        sendPacked(req, res, {
          status,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": tag ? "no-cache" : "no-store",
          },
          body: () => JSON.stringify(value),
          ...(tag ? { key: path, tag } : {}),
        });
      try {
        if (route.feature && !features[route.feature])
          throw fail(404, "This feature is switched off on this server.");
        if (route.admin && !adminOf(req))
          throw fail(401, "Sign in as the administrator.");
        const session = sessionOf(token);
        if (route.session && !session) throw fail(401, route.signedOut);
        let body;
        if (route.body === "json") {
          if (!req.headers["content-type"]?.startsWith("application/json"))
            throw fail(415, route.jsonRequired);
          body = JSON.parse((await read(req, route.maxBytes)).toString());
        } else if (route.body === "bytes")
          body = await read(req, route.maxBytes);
        const result =
          (await route.handler({
            req,
            res,
            params,
            session,
            token,
            body,
            signal: AbortSignal.timeout(timeoutSeconds * 1000),
          })) ?? {};
        if (res.headersSent) return true;
        if (result.bytes) {
          res.writeHead(result.status ?? 200, {
            "Content-Type": result.type,
            "Content-Length": result.bytes.length,
            "Cache-Control": "no-store",
          });
          res.end(result.bytes);
        } else await send(result.status ?? 200, result.json ?? {}, result.tag);
      } catch (error) {
        if (res.headersSent) res.end();
        // A failure raised on purpose carries its own message; anything else
        // is reported without detail.
        else
          await send(error.status || 400, {
            error: error.status ? error.message : "Invalid request",
          });
      }
      return true;
    },
  };
  return router;
}
