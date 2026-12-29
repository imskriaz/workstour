import test from "node:test";
import assert from "node:assert/strict";
import { ROOM_ACCESS, roomAccessDecision } from "../core/room-access.js";
import { accountFrom, auth, verifier } from "../server/auth.js";
import { loadConfig } from "../server/config.js";
import { app } from "../server/http.js";
import { FLOORS } from "../shared/campus.js";

test("open rooms accept a visitor without a staff card", () => {
  assert.deepEqual(roomAccessDecision(null), { granted: true, reason: "open" });
});

test("staff-card rooms refuse without a card and accept an authorised card", () => {
  assert.deepEqual(roomAccessDecision(ROOM_ACCESS.STAFF_CARD), {
    granted: false,
    reason: "staff-card-required",
  });
  assert.deepEqual(
    roomAccessDecision(ROOM_ACCESS.STAFF_CARD, { staffCard: true }),
    {
      granted: true,
      reason: "staff-card-accepted",
    },
  );
});

test("unknown room access requirements fail by name", () => {
  assert.throws(() => roomAccessDecision("badge-and-key"), /badge-and-key/);
});

test("only a boolean true represents an accepted staff card", () => {
  for (const staffCard of [false, null, "true", "false", 1, {}, []])
    assert.deepEqual(
      roomAccessDecision(ROOM_ACCESS.STAFF_CARD, { staffCard }),
      {
        granted: false,
        reason: "staff-card-required",
      },
    );
});

const address = "visitor-centre/D03/1",
  teaching = FLOORS.find((floor) => floor.code === "C23F3"),
  lab = "teaching-block/chemistry-lab",
  store = "teaching-block/block-store",
  password = "room-test",
  account = { username: "teacher", ...verifier(password), grants: [address] };

test("private staffRooms must name installed restricted sections by register", () => {
  for (const staffRooms of [
    null,
    lab,
    [true],
    ["chemistry-lab"],
    ["visitor-centre/chemistry-lab"],
    ["teaching-block/block-office"],
    [store, "teaching-block/unknown"],
  ])
    assert.throws(
      () => accountFrom({ ...account, staffRooms }),
      /Invalid staffRooms for teacher/,
    );
  for (const staffRooms of [undefined, [], [lab, store]])
    assert.deepEqual(
      accountFrom({ ...account, staffRooms }).staffRooms,
      staffRooms,
    );
});

for (const [name, demo, readers] of [
  ["private staff cards", false, true],
  ["shared demo accounts", true, true],
  ["room readers switched off", false, false],
]) {
  test(`both floor routes enforce room scope with ${name}`, async (t) => {
    const config = loadConfig(
      readers ? {} : { PARK_FEATURES: "-room-readers" },
    );
    const accounts = [
      { ...account, staffRooms: [lab] },
      { ...account, username: "keeper", staffRooms: [store] },
      { ...account, username: "visitor" },
      { ...account, username: "offsite", grants: [], staffRooms: [lab] },
    ].map(accountFrom);
    const sessions = auth(accounts, demo, config.server);
    const server = app(sessions, "public", config);
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    t.after(async () => {
      sessions.close();
      await new Promise((done) => server.close(done));
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const { username } of accounts) {
      const { token, info } = await sessions.login(username, password, "test");
      assert.equal(info.staffRooms, undefined);
      for (const route of [teaching.id, address]) {
        const response = await fetch(
          `${origin}/api/floors/${route}?staffCard=true&staffRooms=${lab}`,
          { headers: { cookie: `sw_session=${token}` } },
        );
        if (username === "offsite") {
          assert.equal(
            response.status,
            403,
            "a room card cannot grant a floor",
          );
          await response.text();
          continue;
        }
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("cache-control"), "no-store");
        const detail = await response.json();
        assert.equal(detail.id, teaching.id);
        assert.equal(detail.staffRooms, undefined);
        const assigned = readers && !demo;
        const restricted = detail.bands.filter((band) => band.access);
        assert.deepEqual(
          Object.fromEntries(
            restricted.map((band) => [
              band.id,
              [band.readerEnabled, band.staffCard],
            ]),
          ),
          {
            "chemistry-lab": [readers, assigned && username === "teacher"],
            "block-store": [readers, assigned && username === "keeper"],
          },
          `${username} on ${route}`,
        );
        for (const band of detail.bands.filter((band) => !band.access)) {
          assert.equal(band.readerEnabled, undefined);
          assert.equal(band.staffCard, undefined);
        }
      }
    }
  });
}
