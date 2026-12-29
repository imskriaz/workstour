// Visiting together: report where you are and hear who is near; everyone in
// the park for the people list; a message to those near, to the group or to
// one visitor; leave a group; mute, block or report a visitor; leave. The
// administrator sees who is in the park and the latest messages.
export function presenceRoutes(router, presence, together) {
  router.post(
    "/api/presence",
    ({ session, body }) => ({ json: presence.report(session, body) }),
    together,
  );
  router.post(
    "/api/presence/say",
    ({ session, body }) => ({ json: presence.say(session, body) }),
    together,
  );
  router.post(
    "/api/presence/mute",
    ({ session, body }) => ({
      json: presence.mute(session, body?.who, body?.on !== false),
    }),
    together,
  );
  router.get(
    "/api/presence/people",
    ({ session }) => ({ json: presence.roster(session) }),
    together,
  );
  router.post(
    "/api/presence/block",
    ({ session, body }) => ({
      json: presence.block(session, body?.who, body?.on !== false),
    }),
    together,
  );
  router.post(
    "/api/presence/group/leave",
    ({ session }) => ({ json: presence.leaveGroup(session) }),
    { ...together, body: "none" },
  );
  router.post(
    "/api/presence/report",
    ({ session, body }) => ({ json: presence.complain(session, body) }),
    together,
  );
  router.post(
    "/api/presence/leave",
    ({ session }) => ({ json: presence.leave(session) }),
    { ...together, body: "none" },
  );
  router.get("/api/admin/presence", () => ({ json: presence.overview() }), {
    admin: true,
    feature: "together",
  });
  // ?who=&channel=&kind=&q=&limit= narrow the kept log.
  const filter = (req) =>
    Object.fromEntries(new URL(req.url, "http://park").searchParams);
  router.get(
    "/api/admin/presence/messages",
    async ({ req }) => ({ json: await presence.messages(filter(req)) }),
    { admin: true, feature: "together" },
  );
  router.get(
    "/api/admin/presence/reports",
    async ({ req }) => ({ json: await presence.reports(filter(req)) }),
    { admin: true, feature: "together" },
  );
}
