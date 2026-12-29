import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { WORLD } from "../core/world.js";
import {
  FLOOR_HISTORY,
  FLOOR_MOVE_BUYING_OFFICE,
  FLOOR_MOVE_OFFICES,
  FLOOR_MOVE_STAGE_1B,
  FLOOR_MOVE_VISITOR_CENTRE,
  floorMove,
  floorMoveRows,
  legacyFloorMove,
  movedGrant,
  movedFloorList,
  moveStoredFloors,
} from "../server/floor-move.js";
import { moveBuyingOfficeFreeFloors } from "../server/buying-office-move.js";
import { moveOfficesFreeFloors } from "../server/offices-move.js";
import { cleanPlace } from "../shared/place.js";
import { coveredFloors } from "../shared/payments.js";
import { siteOf } from "../shared/site.js";
import { openDatabase } from "../server/database.js";
import { STEPS } from "../server/schema.js";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const history = read(FLOOR_HISTORY);
const released = read(
  new URL("../server/floor-history/2026-12-14.json", import.meta.url),
);
const beforeVisitorCentre = read(
  new URL("../server/floor-history/2026-12-17.json", import.meta.url),
);
const beforeOffices = read(
  new URL("../server/floor-history/2026-12-20.json", import.meta.url),
);
const beforeBuyingOfficeSplit = read(
  new URL("../server/floor-history/2026-12-21.json", import.meta.url),
);
const officesMove = read(FLOOR_MOVE_OFFICES);
const buyingOfficeMove = read(FLOOR_MOVE_BUYING_OFFICE);
const old = (slug, section) =>
  history.floors.find(([, s, , id]) => s === slug && id === section)[0];

test("step 3 maps every old floor to the released numbering", () => {
  const move = floorMove();
  assert.equal(move.size, history.floors.length);
  for (const [from, slug, address, section] of history.floors) {
    const to = released.floors[move.get(from) - 1];
    assert.ok(to, `${address} moves nowhere`);
    const [, newSlug, newAddress, newSections] = to;
    assert.equal(newSlug, slug, address);
    if (section)
      assert.ok(
        newSections.includes(section),
        `${address}: ${section} is not on ${newAddress}`,
      );
    else assert.equal(newAddress, address);
  }
  for (let id = 1; id <= 64; id++) assert.equal(move.get(id), id);
  // Despatch went into the yarn store, with packing.
  assert.equal(
    move.get(old("spinning", "finished-goods-despatch")),
    move.get(old("spinning", "conditioning-packing")),
  );
});

test("step 5 maps all 602 released floors into the released 576-floor park", () => {
  assert.equal(released.floors.length, 602);
  assert.equal(beforeVisitorCentre.floors.length, 576);
  assert.ok(released.floors.some(([, , , sections]) => sections.length > 1));
  const rows = read(FLOOR_MOVE_STAGE_1B).floors;
  const retainedSections = new Set(
    beforeVisitorCentre.floors.flatMap(([, slug, , sections]) =>
      sections.map((section) => `${slug}/${section}`),
    ),
  );
  assert.deepEqual(
    rows.map(([from]) => from),
    released.floors.map(([id]) => id),
  );
  assert.deepEqual(
    new Set(rows.map(([, to]) => to)),
    new Set(beforeVisitorCentre.floors.map(([id]) => id)),
  );
  for (const [from, to, , , , oldAddress, newAddress] of rows) {
    const [, slug, address, sections] = released.floors[from - 1];
    const [, newSlug, target, targetSections] =
      beforeVisitorCentre.floors[to - 1];
    assert.equal(oldAddress, address);
    assert.equal(newAddress, target);
    assert.equal(newSlug, slug);
    if (!sections.length) assert.equal(newAddress, oldAddress);

    const surviving = sections.filter((section) =>
      retainedSections.has(`${slug}/${section}`),
    );
    for (const section of sections)
      assert.ok(
        targetSections.includes(section) ||
          (!surviving.includes(section) &&
            released.perFloor.includes(`${slug}/${section}`)),
        `${oldAddress}: ${section} is not on ${newAddress}`,
      );
    if (sections.length && !surviving.length)
      assert.equal(
        to,
        beforeVisitorCentre.floors.find(([, campus]) => campus === slug)[0],
      );
  }
});

test("step 6 moves only the three retired visitor centre floors", () => {
  const rows = read(FLOOR_MOVE_VISITOR_CENTRE).floors;
  for (const [from, to, , oldCode, newCode, oldAddress, newAddress] of rows) {
    assert.equal(oldAddress, beforeVisitorCentre.floors[from - 1][2]);
    assert.equal(newAddress, beforeOffices.floors[to - 1][2]);
    if (from !== to) continue;
    assert.equal(newCode, oldCode);
    assert.equal(newAddress, oldAddress);
  }
  assert.deepEqual(
    rows.filter(([from, to]) => from !== to).map(([from, to]) => [from, to]),
    [
      [574, 573],
      [575, 573],
      [576, 573],
    ],
  );
  const move = floorMove(FLOOR_MOVE_VISITOR_CENTRE);
  assert.deepEqual(
    new Set(move.values()),
    new Set(beforeOffices.floors.map(([id]) => id)),
  );
  assert.equal(movedFloorList("1,573-576", move, move.size), "1,573");
});

test("step 7 maps every old floor and keeps the depot's addresses", () => {
  const { campuses, floors } = officesMove;
  assert.deepEqual(
    floors.map(([from]) => from),
    beforeOffices.floors.map(([id]) => id),
  );
  assert.deepEqual(
    new Set(floors.map(([, to]) => to)),
    new Set(beforeBuyingOfficeSplit.floors.map(([id]) => id)),
  );
  for (const row of floors) {
    const [from, to, , oldCode, newCode, oldAddress, newAddress] = row;
    const [, register, sourceAddress, sections] =
      beforeOffices.floors[from - 1];
    const [, slug, targetAddress, targetSections, , targetRegister] =
      beforeBuyingOfficeSplit.floors[to - 1];
    assert.equal(oldAddress, sourceAddress);
    assert.equal(newAddress, targetAddress);
    assert.equal(targetRegister ?? slug, register);
    for (const section of sections)
      assert.ok(
        targetSections.includes(section),
        `${sourceAddress}: ${section}`,
      );
    if (oldCode.startsWith("C14F")) {
      assert.equal(newCode, oldCode);
      assert.equal(newAddress, oldAddress);
    }
  }
  const site = siteOf("visitor-centre");
  for (const { from, to, place } of campuses.filter(({ place }) => place)) {
    const floor = site.floors.find(({ registerId }) => registerId === from);
    const building = site.building(floor.division);
    assert.equal(place.x, building.x);
    assert.equal(site.walk.buildingAt(place.x, place.z), undefined);
    assert.deepEqual(cleanPlace({ campus: to, ...place }, WORLD.campuses), {
      campus: to,
      ...place,
    });
  }
});

test("step 8 keeps every prior floor address and its public code", () => {
  const { floors, split } = buyingOfficeMove;
  const ground = WORLD.floorAt("visitor-centre/D02/1");
  const samples = WORLD.floorAt("visitor-centre/D02/2");
  assert.equal(ground.code, "C23F2");
  assert.equal(samples.code, "C23F6");
  assert.deepEqual(split, { retained: ground.id, added: samples.id });
  assert.deepEqual(
    floors,
    floorMoveRows(
      beforeBuyingOfficeSplit,
      new Map(),
      new Set([ground.address]),
    ),
  );
  assert.deepEqual(
    [...floors.map(([, to]) => to), samples.id].sort((a, b) => a - b),
    WORLD.floors.map(({ id }) => id),
  );
  for (const [, , , oldCode, newCode, oldAddress, newAddress] of floors) {
    assert.equal(newCode, oldCode);
    assert.equal(newAddress, oldAddress);
  }
  const [, , , oldSections] = beforeBuyingOfficeSplit.floors[ground.id - 1];
  assert.deepEqual(
    new Set(
      [ground, samples].flatMap(({ sections }) => sections.map(({ id }) => id)),
    ),
    new Set(oldSections),
  );
  assert.throws(
    () => floorMoveRows(beforeBuyingOfficeSplit),
    /visitor-centre\/D02\/1 split across floors/,
  );
});

test("step 8 free floors expand only the original office and shift teaching", () => {
  const { retained, added } = buyingOfficeMove.split;
  const teaching = buyingOfficeMove.floors.find((row) => row[3] === "C23F3");
  assert.equal(
    moveBuyingOfficeFreeFloors(`${retained}`),
    `${retained},${added}`,
  );
  assert.equal(moveBuyingOfficeFreeFloors(`${teaching[0]}`), `${teaching[1]}`);
  assert.equal(
    moveBuyingOfficeFreeFloors(`1,${retained}-${teaching[0]}`),
    `1,${retained},${added},${teaching[1]}`,
  );
  for (const value of ["", "all", "none"])
    assert.equal(moveBuyingOfficeFreeFloors(value), value);
});

test("a future floor history keeps the public number outside physical order", () => {
  const samples = WORLD.floorAt("visitor-centre/D02/2");
  const sampleHistory = {
    ...beforeBuyingOfficeSplit,
    floors: [
      [
        samples.id,
        "visitor-centre",
        samples.address,
        ["sample-room"],
        samples.name,
        samples.registerSlug,
        samples.code,
      ],
    ],
  };
  const [[, , , oldCode, newCode]] = floorMoveRows(sampleHistory);
  assert.equal(oldCode, "C23F6");
  assert.equal(newCode, oldCode);
});

test("a legacy free teaching gate does not open the shared labs", () => {
  const teaching = officesMove.floors.filter((row) =>
    row[3].startsWith("C22F"),
  );
  const gate = teaching.find((row) => row[3] === "C22F1");
  const ground = teaching.filter((row) => row[1] === gate[1]);
  const visitorCentre = beforeOffices.floors.at(-1)[0];
  const reception = WORLD.floorAtSection("visitor-centre/visitor-reception");
  assert.equal(moveOfficesFreeFloors(String(gate[0])), "none");
  assert.equal(
    moveOfficesFreeFloors(`${gate[0]},${visitorCentre}`),
    String(reception.id),
  );
  assert.equal(
    moveOfficesFreeFloors(ground.map(([from]) => from).join(",")),
    String(gate[1]),
  );
  assert.equal(moveOfficesFreeFloors("all"), "all");
  assert.equal(moveOfficesFreeFloors("none"), "none");
});

test("a retired guard follows a surviving shared section and other losses fail", () => {
  const slug = "testing-laboratory";
  const guard = released.floors.find(
    ([, campus, , sections]) =>
      campus === slug && sections.includes("floor-security"),
  );
  const withSections = (sections) => ({
    ...released,
    floors: [[...guard.slice(0, 3), sections]],
  });
  const reception = WORLD.floorAtSection(`${slug}/gate-reception`);
  assert.equal(
    floorMoveRows(withSections(["floor-security", "gate-reception"]))[0][1],
    reception.id,
  );
  assert.throws(
    () => floorMoveRows(withSections(["no-such-section"])),
    /lost section no-such-section/,
  );
  const first = released.floors.find(([, campus]) => campus === slug);
  assert.throws(
    () => floorMoveRows(withSections([...first[3], "gate-reception"])),
    /split across floors/,
  );
});

test("a free-floor setting is rewritten in the new numbering", () => {
  const move = floorMove(),
    from = [1, old("spinning", "ring-spinning"), old("spinning", "carding")];
  assert.equal(
    movedFloorList(from.join(","), move, move.size),
    [...new Set(from.map((id) => move.get(id)))].join(","),
  );
  assert.equal(movedFloorList("all", move, move.size), "all");
  assert.equal(movedFloorList("none", move, move.size), "none");
});

test("ranges, addresses and unknown floors in the old numbering", () => {
  const move = legacyFloorMove();
  assert.equal(
    movedFloorList("1-3, 64", move, move.size),
    [1, 2, 3, 64].map((id) => move.get(id)).join(","),
  );
  const [id, , address] = history.floors.at(-1);
  assert.equal(movedGrant(address), move.get(id));
  assert.equal(movedGrant(id), move.get(id));
  assert.throws(() => movedGrant(history.floors.length + 1), /old numbering/);
  assert.throws(() => movedGrant("nowhere/D01/1"), /old numbering/);
});

test("legacy numeric and address grants follow the released renumberings", () => {
  const section = "buying-office/merchandising";
  const from = old(...section.split("/"));
  const [, , address] = history.floors[from - 1];
  const to = WORLD.floorAtSection(section).id;
  assert.notEqual(floorMove().get(from), to);
  assert.equal(movedGrant(address), to);
  assert.equal(movedGrant(from), to);
  const first = floorMove();
  const beforeCentre = floorMove(FLOOR_MOVE_STAGE_1B);
  const now = floorMove(FLOOR_MOVE_VISITOR_CENTRE);
  const offices = floorMove(FLOOR_MOVE_OFFICES);
  const buyingOffice = floorMove(FLOOR_MOVE_BUYING_OFFICE);
  assert.deepEqual(
    [...legacyFloorMove()],
    history.floors.map(([id]) => [
      id,
      buyingOffice.get(offices.get(now.get(beforeCentre.get(first.get(id))))),
    ]),
  );
});

test("on an empty database the step changes nothing and does not fail", async () => {
  const asked = [];
  await moveStoredFloors(async (sql) => {
    asked.push(sql);
    return { rows: [] };
  });
  assert.ok(asked.some((sql) => /update accounts/.test(sql)));
  assert.ok(!asked.some((sql) => /update park_settings/.test(sql)));
});

// On a database of its own, made and dropped on the test server:
//   PARK_TEST_DATABASE_URL=postgres://user@127.0.0.1:5432/postgres npm test
const server = process.env.PARK_TEST_DATABASE_URL;
const skip = server ? false : "PARK_TEST_DATABASE_URL is not set";

async function migrationDatabase(t, start) {
  const { default: pg } = await import("pg");
  const name = "tour_move_" + randomUUID().slice(0, 8);
  const admin = new pg.Client({ connectionString: server });
  await admin.connect();
  await admin.query(`create database ${name}`);
  const url = new URL(server);
  url.pathname = "/" + name;
  const db = new pg.Client({ connectionString: url.href });
  let park;
  t.after(async () => {
    await park?.close();
    await db.end();
    await admin.query(`drop database ${name} with (force)`);
    await admin.end();
  });
  await db.connect();
  const query = (sql, values) => db.query(sql, values);
  await query(`create table schema_steps (
    step integer primary key, name text not null,
    applied timestamptz not null default now())`);
  for (const [i, step] of STEPS.slice(0, start).entries()) {
    if (step.sql) await query(step.sql);
    else await step.run(query);
    await query("insert into schema_steps (step, name) values ($1, $2)", [
      i + 1,
      step.name,
    ]);
  }
  const restart = async () => {
    await park?.close();
    park = await openDatabase(url.href);
  };
  return { query, restart };
}

for (const [start, snapshot] of [
  [2, history],
  [4, released],
  [5, beforeVisitorCentre],
  [6, beforeOffices],
]) {
  test(
    `PostgreSQL: startup from step ${start} moves existing floor records once`,
    { skip },
    async (t) => {
      const { query, restart } = await migrationDatabase(t, start);
      const prior = (slug, section) =>
        snapshot.floors.find(
          ([, campus, , sections]) =>
            campus === slug && [sections].flat().includes(section),
        )?.[0];
      const merch = prior("buying-office", "merchandising");
      const reception = prior("buying-office", "gate-reception");
      const depot = prior("container-depot", "gate-reception");
      const teachingGate = prior("teaching-block", "block-gate-and-security");
      const teachingLab = prior("teaching-block", "fibre-and-microscopy-lab");
      const lab = WORLD.campuses.find(
        ({ slug }) => slug === "testing-laboratory",
      );
      const guard =
        prior("testing-laboratory", "floor-security") ?? lab.floors[0];
      const welcome = prior("visitor-centre", "visitor-reception");
      const amenities = prior("visitor-centre", "visitor-amenities");
      const pool = prior("visitor-centre", "transport-pool");
      // The visitor centre opened after the step-2 numbering.
      const hasVisitorCentre = start >= 4;
      const grants = [2, merch, reception, depot, teachingLab];
      const freeFloors = [1, reception, merch, teachingGate];
      if (hasVisitorCentre) {
        grants.push(welcome, amenities, pool);
        freeFloors.push(welcome, pool);
      }
      await query(
        "insert into accounts (username, salt, hash, grants) values ($1, 's', $2, $3), ($4, 's', $2, '{}')",
        ["kim", "a".repeat(64), grants, "lee"],
      );
      await query(
        `insert into payment_requests (id, username, plan, floor, campus,
        mode, transaction, list_price, price, currency, months, state, asked)
        values ('p1', 'kim', 'floor', $1, 13, 'bKash', 't1', 20, 20, 'BDT', 1, 'pending', now()),
               ('p2', 'kim', 'all', null, null, 'bKash', 't2', 20, 20, 'BDT', 1, 'pending', now())`,
        [merch],
      );
      await query(
        `insert into activity (at, username, kind, floor, campus)
         values (now(), 'kim', 'floor', $1, $2), (now(), 'kim', 'floor', $3, 22)`,
        [guard, lab.id, teachingLab],
      );
      await query(`insert into payment_requests (id, username, plan, campus,
        mode, transaction, list_price, price, currency, months, state, asked)
        values ('p4', 'kim', 'campus', 13, 'bKash', 't4', 20, 20, 'BDT', 1, 'pending', now()),
               ('p5', 'kim', 'campus', 22, 'bKash', 't5', 20, 20, 'BDT', 1, 'pending', now()),
               ('p6', 'kim', 'campus', 14, 'bKash', 't6', 20, 20, 'BDT', 1, 'pending', now()),
               ('p7', 'kim', 'campus', 23, 'bKash', 't7', 20, 20, 'BDT', 1, 'pending', now())`);
      await query("insert into park_settings values ('PARK_FREE_FLOORS', $1)", [
        freeFloors.join(","),
      ]);
      if (hasVisitorCentre) {
        await query(
          `insert into payment_requests (id, username, plan, floor, campus,
          mode, transaction, list_price, price, currency, months, state, asked)
          values ('p3', 'kim', 'floor', $1, 23, 'bKash', 't3', 20, 20, 'BDT', 1, 'pending', now())`,
          [pool],
        );
        await query(
          "insert into activity (at, username, kind, floor) values (now(), 'kim', 'floor', $1)",
          [amenities],
        );
        await query(
          `insert into visitor_places values
            ('kim', 13, 7, 8, 0, now()), ('lee', 22, 7, 8, 0, now()),
            ('min', 14, 7, 8, 0, now()), ('rab', 23, 7, 8, 0, now())`,
        );
      }

      const officeFloor = WORLD.floorAtSection(
        "buying-office/merchandising",
      ).id;
      const depotFloor = WORLD.floorAtSection(
        "container-depot/gate-reception",
      ).id;
      const visitorFloor = WORLD.floorAtSection(
        "visitor-centre/transport-pool",
      ).id;
      const teachingFloor = WORLD.floorAtSection(
        "teaching-block/fibre-and-microscopy-lab",
      ).id;
      const { added: sampleFloor } = buyingOfficeMove.split;
      const accounts = () =>
        query("select username, grants from accounts order by username");
      const expectedGrants = [
        2,
        officeFloor,
        sampleFloor,
        depotFloor,
        teachingFloor,
      ];
      const expectedPayments = [
        {
          id: "p1",
          floor: officeFloor,
          campus: 23,
          paired_floor: sampleFloor,
          source_campus: null,
        },
        { id: "p2", floor: null, campus: null, source_campus: null },
      ];
      const expectedActivity = [
        { floor: lab.floors[0], campus: lab.id },
        { floor: teachingFloor, campus: 23 },
      ];
      const expectedFreeFloors = [1, officeFloor, sampleFloor];
      const expectedPlaces = [];
      if (hasVisitorCentre) {
        expectedGrants.push(visitorFloor);
        expectedPayments.push({
          id: "p3",
          floor: visitorFloor,
          campus: 23,
          source_campus: null,
        });
        expectedActivity.push({ floor: visitorFloor, campus: null });
        expectedFreeFloors.push(visitorFloor);
        const movedPlace = (username, from) => {
          const { to, place } = officesMove.campuses.find(
            (campus) => campus.from === from,
          );
          return { username, campus: to, ...place };
        };
        expectedPlaces.push(
          movedPlace("kim", 13),
          movedPlace("lee", 22),
          { username: "min", campus: 14, x: 7, z: 8, yaw: 0 },
          { username: "rab", campus: 23, x: 7, z: 8, yaw: 0 },
        );
      }
      expectedPayments.push(
        { id: "p4", floor: null, campus: 23, source_campus: 13 },
        { id: "p5", floor: null, campus: 23, source_campus: 22 },
        { id: "p6", floor: null, campus: 14, source_campus: null },
        { id: "p7", floor: null, campus: 23, source_campus: 23 },
      );
      const expectedAccounts = [
        { username: "kim", grants: expectedGrants.sort((a, b) => a - b) },
        { username: "lee", grants: [] },
      ];
      await restart();
      assert.deepEqual((await accounts()).rows, expectedAccounts);
      assert.deepEqual(
        (
          await query(
            "select id, floor, campus, paired_floor, source_campus from payment_requests order by id",
          )
        ).rows,
        expectedPayments.map((entry) => ({ paired_floor: null, ...entry })),
      );
      assert.deepEqual(
        coveredFloors(
          { plan: "campus", campus: 23, sourceCampus: 13 },
          WORLD.floors,
        ),
        [officeFloor, sampleFloor],
      );
      assert.deepEqual(
        (await query("select floor, campus from activity order by n")).rows,
        expectedActivity,
      );
      assert.deepEqual((await query("select value from park_settings")).rows, [
        { value: expectedFreeFloors.sort((a, b) => a - b).join(",") },
      ]);
      assert.deepEqual(
        (
          await query(
            "select username, campus, x, z, yaw from visitor_places order by username",
          )
        ).rows,
        expectedPlaces,
      );
      assert.deepEqual(
        (await query("select name from schema_steps order by step")).rows,
        STEPS.map(({ name }) => ({ name })),
      );

      await restart();
      assert.deepEqual((await accounts()).rows, expectedAccounts);
    },
  );
}

test(
  "PostgreSQL: step 8 preserves exactly the pre-split buying-office coverage",
  { skip },
  async (t) => {
    const { query, restart } = await migrationDatabase(t, 7);
    const { retained, added } = buyingOfficeMove.split;
    const [oldTeaching, teaching] = buyingOfficeMove.floors.find(
      (row) => row[3] === "C23F3",
    );
    assert.equal(oldTeaching, added);
    await query(
      `insert into accounts (username, salt, hash, grants)
     values ('buyer', 's', $1, array[$2::integer]),
            ('teacher', 's', $1, array[$3::integer])`,
      ["a".repeat(64), retained, oldTeaching],
    );
    await query(
      `insert into payment_requests (id, username, plan, floor, campus, mode,
       transaction, list_price, price, currency, months, state, asked, until)
     values ('legacy-buying', 'buyer', 'floor', $1, 23, 'bKash', 'A', 20, 20, 'BDT', 1, 'verified', now(), now() + interval '1 month'),
            ('legacy-teaching', 'teacher', 'floor', $2, 23, 'bKash', 'B', 20, 20, 'BDT', 1, 'pending', now(), null)`,
      [retained, oldTeaching],
    );
    await query(
      `insert into activity (at, username, kind, floor, campus)
     values (now(), 'buyer', 'floor', $1, 23), (now(), 'teacher', 'floor', $2, 23)`,
      [retained, oldTeaching],
    );
    await query("insert into park_settings values ('PARK_FREE_FLOORS', $1)", [
      `${retained}-${oldTeaching}`,
    ]);
    await query(
      "insert into visitor_places values ('buyer', 23, 7, 8, 0.5, now())",
    );

    for (let attempt = 0; attempt < 2; attempt++) {
      await restart();
      assert.deepEqual(
        (await query("select username, grants from accounts order by username"))
          .rows,
        [
          { username: "buyer", grants: [retained, added] },
          { username: "teacher", grants: [teaching] },
        ],
      );
      const { rows: payments } = await query(
        'select id, plan, floor, state, paired_floor as "pairedFloor" from payment_requests order by id',
      );
      assert.deepEqual(
        payments.map(({ id, state }) => ({ id, state })),
        [
          { id: "legacy-buying", state: "verified" },
          { id: "legacy-teaching", state: "pending" },
        ],
      );
      assert.deepEqual(coveredFloors(payments[0], WORLD.floors), [
        retained,
        added,
      ]);
      assert.deepEqual(coveredFloors(payments[1], WORLD.floors), [teaching]);
      assert.deepEqual(
        (await query("select floor from activity order by n")).rows,
        [{ floor: retained }, { floor: teaching }],
      );
      assert.deepEqual((await query("select value from park_settings")).rows, [
        { value: `${retained},${added},${teaching}` },
      ]);
      assert.deepEqual(
        (await query("select campus, x, z, yaw from visitor_places")).rows,
        [{ campus: 23, x: 7, z: 8, yaw: 0.5 }],
      );
    }
  },
);
