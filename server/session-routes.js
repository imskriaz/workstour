// Signing in, making an account and signing out: part of the one route table
// in http.js, kept here so that file stays one part.
import { secureMark } from "./client.js";
import { fail } from "./router.js";

const cookie = (req, value, maxAge) =>
  `sw_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secureMark(req)}`;

export function sessionRoutes(router, { auth, activity, clientOf }) {
  router.post("/api/login", async ({ req, res, token, body }) => {
    const { username, password } = body;
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      password.length > 256
    )
      throw fail(400, "Invalid sign-in");
    const r = await auth.login(username.trim(), password, clientOf(req));
    if (r.status !== 200)
      throw fail(
        r.status,
        r.status === 429
          ? "Too many attempts. Try again in a minute."
          : "Username or password not recognized.",
      );
    await auth.logout(token);
    await activity.note(r.info.username, "signed-in", { visit: r.visit });
    res.setHeader(
      "Set-Cookie",
      cookie(req, r.token, Math.round(auth.maxAge / 1000)),
    );
    return { json: r.info };
  });
  // A visitor makes an account of their own and is signed in with it.
  router.post(
    "/api/register",
    async ({ req, res, token, body }) => {
      const r = await auth.register(body, clientOf(req));
      if (r.status !== 200)
        throw fail(
          r.status,
          r.error ?? "Too many attempts. Try again in a minute.",
        );
      await auth.logout(token);
      await activity.note(r.info.username, "registered", { visit: r.visit });
      res.setHeader(
        "Set-Cookie",
        cookie(req, r.token, Math.round(auth.maxAge / 1000)),
      );
      return { json: r.info };
    },
    { feature: "signup" },
  );
  router.post(
    "/api/logout",
    async ({ req, res, token, session }) => {
      if (session)
        await activity.note(session.username, "signed-out", {
          visit: auth.visitOf(token),
        });
      await auth.logout(token);
      res.setHeader("Set-Cookie", cookie(req, "", 0));
      return { json: { ok: true } };
    },
    { body: "none" },
  );
}
