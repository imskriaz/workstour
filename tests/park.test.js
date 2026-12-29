import test from "node:test";
import assert from "node:assert/strict";
import { FLOORS, H } from "../shared/campus.js";
import { LINKS } from "../shared/process.js";
import { stairY, blocked, aabb, rayBox } from "../shared/traversal.js";
import { park } from "./kit.js";
import { initialState, operate, advanceMachine } from "../src/safety.js";
import { app } from "../server/http.js";
import { auth, accounts } from "../server/auth.js";

const GATE = park.gate,
  { routeTo, surface, bridges } = park.walk,
  PARK_DIVISIONS = park.buildings,
  PARK_FLOORS = park.floors;
const full = PARK_FLOORS.map((f) => f.id);

test("graph preserves non-sequential branches and distinguishes return and supply", () => {
  const keys = new Set(LINKS.map((e) => `${e.from}/${e.to}/${e.type}`));
  assert.equal(keys.size, LINKS.length);
  for (const key of [
    "6/23/material",
    "9/64/material",
    "9/19/material",
    "11/18/material",
    "18/19/material",
    "26/22/design",
    "30/31/material",
    "30/32/material",
    "40/47/material",
    "40/41/material",
    "44/45/material",
    "45/44/material",
    "55/51/material",
    "51/64/material",
    "10/56/sample",
    "50/57/sample",
    "58/63/sample",
    "59/39/service",
    "60/64/service",
    "61/1/utility",
    "62/17/utility",
    "63/44/utility",
    "43/63/effluent",
    "40/64/recycling",
    "64/1/recycling",
    "64/18/recycling",
  ])
    assert.ok(keys.has(key), key);
});
test("walking paths connect gate to all 64 rooms, enforce assignments and end at the correct elevation", () => {
  for (const f of FLOORS.filter((floor) => floor.campus === 0)) {
    const r = routeTo(GATE, f.id, full);
    assert.ok(r.length >= 3, f.code);
    assert.equal(r.at(-1).key, `${f.division}/${f.level}/in`);
    assert.equal(r.at(-1).y, f.level * H);
    assert.ok(r.some((n) => n.label?.startsWith("Entry")));
  }
  assert.deepEqual(routeTo(GATE, 2, [1]), []);
  assert.ok(routeTo(GATE, 64, [64]).length);
});
test("all stairs have continuous walking surfaces in both directions; bridges and lift cabins meet landing elevations", () => {
  for (const d of PARK_DIVISIONS) {
    const lifts = new Map([[d.id, { y: H }]]);
    for (let i = 0; i < d.last - d.first; i++)
      for (const up of [true, false]) {
        let y = (i + (up ? 0 : 1)) * H;
        for (let n = 0; n <= 120; n++) {
          const x = -18 + (up ? n : 120 - n) / 10;
          y = surface(d.x + x, d.z + 21.4, y, lifts);
          assert.notEqual(y, null);
          assert.ok(Math.abs(y - (i * H + stairY(x))) < 1e-6);
        }
        assert.equal(surface(d.x + 11, d.z + 21, H, lifts), H);
      }
  }
  for (const b of bridges)
    assert.equal(surface((b.x0 + b.x1) / 2, b.z, H, new Map()), H);
});
test("wall sliding proxies and spring-arm segment hits respect volume, not mesh triangles", () => {
  const b = aabb(0, 1, 0, 2, 2, 0.2);
  assert.ok(blocked({ x: 0.9, y: 0, z: 0.15 }, [b]));
  assert.ok(!blocked({ x: 0, y: 5.4, z: 0 }, [b]));
  assert.ok(
    Math.abs(rayBox({ x: 0, y: 1, z: 3 }, { x: 0, y: 0, z: -1 }, b, 5) - 2.9) <
      1e-6,
  );
});
test("stop is not isolation: guard, stored energy and restart are independently gated", () => {
  const s = initialState();
  assert.equal(operate(s, "guard"), false);
  operate(s, "estop");
  assert.equal(operate(s, "guard"), false);
  for (const k of ["isolate", "lock"]) assert.ok(operate(s, k));
  assert.equal(operate(s, "verify"), false);
  for (const k of ["release", "verify", "guard", "cassette"])
    assert.ok(operate(s, k));
  for (const k of ["isolate", "lock", "start", "guard"])
    assert.equal(operate(s, k), false);
  for (const k of ["cassette", "guard", "lock", "isolate", "reset"])
    assert.ok(operate(s, k));
  assert.equal(s.running, false);
  advanceMachine(s, 2);
  assert.equal(s.count, 0);
  operate(s, "start");
  advanceMachine(s, 2.5);
  assert.equal(s.count, 2);
});
test("actual HTTP access matrix, rejection, session cookie, logout and server-only records", async (t) => {
  const a = auth(accounts(), true),
    s = app(a, "dist");
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  t.after(() => {
    a.close();
    s.closeAllConnections();
    return new Promise((r) => s.close(r));
  });
  const url = `http://127.0.0.1:${s.address().port}`,
    post = (path, data, cookie) =>
      fetch(url + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookie || "" },
        body: JSON.stringify(data),
      });
  assert.equal((await fetch(url + "/api/floors/1")).status, 401);
  assert.equal(
    (await post("/api/login", { username: "visitor", password: "wrong" }))
      .status,
    401,
  );
  for (const [username, password] of [
    ["visitor", "loom-pass"],
    ["weaver", "shuttle-pass"],
  ]) {
    const login = await post("/api/login", { username, password }),
      user = await login.json(),
      hdr = login.headers.get("set-cookie"),
      cookie = hdr.split(";")[0];
    assert.match(hdr, /HttpOnly/);
    assert.equal(login.status, 200);
    for (const id of full) {
      const res = await fetch(url + "/api/floors/" + id, {
        headers: { cookie },
      });
      assert.equal(
        res.status,
        user.grants.includes(id) ? 200 : 403,
        `${username} F${id}`,
      );
      if (res.ok) assert.equal((await res.json()).id, id);
    }
    await post("/api/logout", {}, cookie);
    assert.equal(
      (await fetch(url + "/api/floors/1", { headers: { cookie } })).status,
      401,
    );
  }
  assert.equal((await fetch(url + "/server/floors.js")).status, 404);
});
