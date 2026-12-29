// The visitors' log over the web: a visitor's browser says what they did,
// the visitor reads their own profile, and the administrator audits everyone.
import { FLOORS } from "../shared/campus.js";
import { campusName, floorName, sentence } from "../shared/log-words.js";
import { ADDONS } from "../shared/addons.js";
import { fail } from "./router.js";
import { paymentCampusName } from "./payments.js";

const query = (req) =>
  Object.fromEntries(new URL(req.url, "http://park").searchParams);

export function activityRoutes(router, { auth, activity, payments, feature }) {
  const own = { session: true, feature },
    audit = { admin: true, feature };
  // A demonstration account is shared by many people, so its profile is this
  // visit's alone.
  const scope = (session, token) =>
    auth.shared(session.username) ? auth.visitOf(token) : null;

  // Names for the website, which does not carry the park's own lists.
  const named = ({ floor, ...rest }) => ({
      ...rest,
      floor,
      name: floorName(floor),
      place: campusName(FLOORS[floor - 1]?.campus),
    }),
    passTitle = ({ plan, floor, campus, sourceCampus }) =>
      // Floor codes start again at F01 on every campus.
      plan === "floor"
        ? `${floorName(floor)}, ${campusName(FLOORS[floor - 1]?.campus)}`
        : plan === "campus"
          ? `All of ${paymentCampusName({ campus: campus ?? FLOORS[floor - 1]?.campus, sourceCampus })}`
          : plan === "all"
            ? "Every campus"
            : (ADDONS.find((addon) => addon.id === plan)?.title ?? plan);

  router.post(
    "/api/activity",
    async ({ session, token, body }) => ({
      json: await activity.report(
        session,
        auth.visitOf(token),
        body?.events,
        auth.shared(session.username),
      ),
    }),
    own,
  );
  router.get(
    "/api/profile",
    async ({ session, token }) => {
      const visit = scope(session, token),
        found = await activity.of(session.username, visit);
      return {
        json: {
          username: session.username,
          // Never on an account that many people use.
          ...(visit ? {} : auth.contactOf(session.username)),
          package: session.package,
          card: session.card,
          made: auth.madeAt(session.username),
          // Whether what is shown is this visit only.
          shared: visit !== null,
          freeUntil: session.freeUntil ?? null,
          pass: { floors: session.grants.length, of: FLOORS.length },
          passes: payments
            .all()
            .filter((entry) => entry.username === session.username && !visit)
            .map(
              ({
                id,
                plan,
                floor,
                campus,
                sourceCampus,
                state,
                asked,
                until,
              }) => ({
                id,
                plan,
                floor,
                campus,
                state,
                asked,
                until,
                title: passTitle({ plan, floor, campus, sourceCampus }),
              }),
            ),
          ...found,
          seen: found.seen.map(named),
        },
      };
    },
    own,
  );
  router.get(
    "/api/profile/log",
    async ({ req, session, token }) => {
      const { kind, before, limit } = query(req),
        page = await activity.search({
          who: session.username,
          visit: scope(session, token) ?? undefined,
          kind,
          before,
          limit,
        });
      return {
        json: {
          ...page,
          entries: page.entries.map((entry) => ({
            ...entry,
            ...sentence(entry),
          })),
        },
      };
    },
    own,
  );
  router.get(
    "/api/admin/engagement",
    async () => ({ json: { visitors: await activity.visitors() } }),
    audit,
  );
  router.get(
    "/api/admin/engagement/:name([^/]{1,40})",
    async ({ params }) => {
      const found = await activity.of(params.name);
      if (!found.last) throw fail(404, "Nothing is logged for that visitor.");
      return { json: { username: params.name, ...found } };
    },
    audit,
  );
  // ?who=&visit=&kind=&campus=&from=&to=&q=&before=&limit= narrow the log.
  router.get(
    "/api/admin/activity",
    async ({ req }) => ({ json: await activity.search(query(req)) }),
    audit,
  );
}
