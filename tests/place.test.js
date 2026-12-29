import test from "node:test";
import assert from "node:assert/strict";
import { newcomer } from "./kit.js";
import { accounts, auth } from "../server/auth.js";
import { routes } from "../server/http.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { PLACE, cleanPlace, movedFrom } from "../shared/place.js";
import { keepPlace, savedPlace } from "../src/last-place.js";

const [first] = PUBLIC_CAMPUSES,
  // A place is in the campus's own coordinates, as the scene reports it.
  middle = (c) => ({
    x: (c.bounds.x0 + c.bounds.x1) / 2,
    z: (c.bounds.z0 + c.bounds.z1) / 2,
  });

test("a kept place is on the ground of a public campus, rounded, its facing wrapped", () => {
  const { x, z } = middle(first);
  assert.deepEqual(
    cleanPlace({ campus: first.id, x, z, yaw: 7 }, PUBLIC_CAMPUSES),
    {
      campus: first.id,
      x: Math.round(x * 100) / 100,
      z: Math.round(z * 100) / 100,
      yaw: Math.round(Math.atan2(Math.sin(7), Math.cos(7)) * 1000) / 1000,
    },
  );
  for (const bad of [
    null,
    "here",
    { campus: -1, x, z },
    { campus: first.id, x: NaN, z },
    { campus: first.id, x: x + 5000, z },
    // Park-wide coordinates are not a campus's own.
    { campus: first.id, x: x + first.origin.x + 4000, z },
  ])
    assert.equal(cleanPlace(bad, PUBLIC_CAMPUSES), null, JSON.stringify(bad));
});

test("a place is sent again only after the visitor has moved", () => {
  const here = { campus: first.id, x: 0, z: 0 };
  assert.equal(movedFrom(null, here), true);
  assert.equal(movedFrom(here, { ...here, x: PLACE.moveMetres / 2 }), false);
  assert.equal(movedFrom(here, { ...here, x: PLACE.moveMetres }), true);
  assert.equal(movedFrom(here, { ...here, campus: first.id + 1 }), true);
});

test("the park keeps one place for each visitor and gives it back at the next log-in", async () => {
  const service = auth(accounts(), true),
    router = routes(service),
    call = async (method, path, token, body) => {
      const out = {};
      await router.handle(
        {
          method,
          socket: { remoteAddress: "a" },
          headers: body ? { "content-type": "application/json" } : {},
          async *[Symbol.asyncIterator]() {
            if (body) yield Buffer.from(JSON.stringify(body));
          },
        },
        {
          get headersSent() {
            return false;
          },
          setHeader() {},
          writeHead(status) {
            out.status = status;
          },
          end(text) {
            out.body = JSON.parse(text);
          },
        },
        path,
        token,
      );
      return out;
    };
  const made = await service.register(newcomer("rehana"), "a");
  assert.equal(made.status, 200);
  const { x, z } = middle(first),
    token = made.token;
  assert.deepEqual((await call("GET", "/api/place", token)).body, {
    place: null,
  });
  const kept = await call("POST", "/api/place", token, {
    campus: first.id,
    x,
    z,
    yaw: 1.5,
  });
  assert.deepEqual([kept.status, kept.body], [200, { kept: true }]);
  const back = (await call("GET", "/api/place", token)).body.place;
  assert.equal(back.campus, first.id);
  assert.ok(Math.abs(back.x - x) < 0.01 && Math.abs(back.z - z) < 0.01);
  assert.equal(back.yaw, 1.5);
  // Somewhere that is not a public campus is refused and changes nothing.
  const refused = await call("POST", "/api/place", token, {
    campus: first.id,
    x: x + 9000,
    z,
  });
  assert.equal(refused.status, 400);
  assert.equal((await call("GET", "/api/place", token)).body.place.x, back.x);
  // Without a session there is no place to read or keep.
  assert.equal((await call("GET", "/api/place")).status, 401);
});

test("a log-in resumes another campus only where the visitor can still travel", async () => {
  const away = PUBLIC_CAMPUSES.find((c) => c.slug !== "visitor-centre"),
    { x, z } = middle(away),
    api = async () => ({ place: { campus: away.id, x, z, yaw: 0 } }),
    home = "visitor-centre",
    full = { addons: ["atlas", "cart"] };
  const back = await savedPlace(api, full, { home, regionalTravel: true });
  assert.equal(back.slug, away.slug);
  assert.equal(back.entry.resumed, true);
  // Without the cart, the atlas or regional travel they would be stranded.
  for (const [session, regionalTravel] of [
    [{ addons: ["atlas"] }, true],
    [full, false],
  ])
    assert.equal(
      await savedPlace(api, session, { home, regionalTravel }),
      null,
    );
  // A place that cannot be read starts the visit at the gate.
  const broken = async () => {
    throw new Error("offline");
  };
  assert.equal(
    await savedPlace(broken, full, { home, regionalTravel: true }),
    null,
  );
});

test("a place is kept only on foot, never seated in a car", async () => {
  const sent = [],
    api = async (path, place) => sent.push(place),
    { x, z } = middle(first);
  let state = { player: { x, y: 0, z, yaw: 0 }, floor: null, onFoot: false };
  const keeper = keepPlace({ state: () => state, campus: first.id, api });
  await keeper.end();
  assert.deepEqual(sent, [], "a passenger's seat is not a place");
  state = { ...state, onFoot: true };
  const walking = keepPlace({ state: () => state, campus: first.id, api });
  await walking.end();
  assert.equal(sent.length, 1);
  // After the park has gone there is nothing to keep.
  state = undefined;
  const gone = keepPlace({ state: () => state, campus: first.id, api });
  await gone.end();
  assert.equal(sent.length, 1);
});
