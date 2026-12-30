import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { WORLD } from "../core/world.js";
import { floorDetail } from "../server/floors.js";
import { floorRegisters } from "../server/register-sections.js";
import {
  REGISTER,
  SITE_STANDARD,
  checkCampus,
  readRegister,
  registerFiles,
  sharedSections,
  totals,
} from "../tools/check-register.mjs";

// Every place in docs/Status campus scope section 1, and the teaching block.
const EXPECTED =
  `01-spinning 02-jute-mill 03-man-made-fibre 04-accessories-estate
  05-woven-fabric-mill 06-denim-mill 07-home-textile-terry 08-knit-composite
  09-woven-garments-washing 10-sweater-factory 11-intimates-socks
  12-testing-laboratory 13-buying-office 14-container-depot
  15-nonwovens-technical 16-wool 17-silk 18-fibre-recycling
  19-commission-dye-house 20-embroidery-printing 21-loom-cluster
  22-teaching-block
  23-visitor-centre`.split(/\s+/);

// A mill reduced to one section, to prove the check sees what is missing.
const section = (over = {}) => ({
  id: "weaving",
  name: "Weaving shed",
  kind: "production",
  in: "Beams and weft",
  out: "Cloth rolls",
  machines: [
    { name: "Air-jet loom", count: 10, basis: "design", does: "Weaves" },
  ],
  equipment: [{ name: "Beam truck", count: 2 }],
  people: [
    {
      role: "Weaving supervisor",
      level: "supervisor",
      count: 1,
      does: "Runs the shift",
    },
    { role: "Weaver", level: "operator", count: 4, does: "Tends looms" },
  ],
  records: ["Loom production card"],
  ...over,
});
const mill = (sections, over = {}) => ({
  campus: 99,
  slug: "test-mill",
  name: "Test mill",
  size: "ten looms",
  handles: ["fabric"],
  siteStandard: false,
  siteStandardReason: "A fixture for the test",
  // The gate and floor rule is tested on its own below.
  openSite: true,
  openSiteReason: "A fixture for the test",
  sections,
  ...over,
});

test("a register cannot repeat the same record within one section", () => {
  const repeated = section({ records: ["Approval note", "Approval note"] });
  assert.ok(
    checkCampus(mill([repeated])).some((issue) =>
      issue.includes("a record is listed twice"),
    ),
  );
});

test("every gate has a reception and a security gate, and every floor a guard", () => {
  const gated = (sections) =>
    checkCampus(mill(sections, { openSite: false, handles: [] }));
  const bare = gated([section()]);
  assert.ok(bare.some((p) => /has no reception at the gate/.test(p)));
  assert.ok(bare.some((p) => /has no security gate with a guard/.test(p)));
  assert.ok(bare.some((p) => /has no security guard on every floor/.test(p)));

  const guard = {
    role: "Security guard",
    level: "security",
    count: 1,
    does: "Checks passes",
  };
  const reception = section({
    id: "gate-reception",
    name: "Gate reception",
    kind: "gate",
    machines: [],
    equipment: [{ name: "Reception counter", count: 1 }],
    people: [
      { role: "Gate receptionist", level: "admin", count: 1, does: "Receives" },
    ],
  });
  const gate = section({
    id: "security-gate",
    name: "Security gate",
    kind: "gate",
    machines: [],
    equipment: [{ name: "Boom barrier", count: 1 }],
    people: [guard],
  });
  const floors = section({
    id: "floor-security",
    name: "Floor security post",
    kind: "safety",
    perFloor: true,
    machines: [],
    equipment: [{ name: "Guard desk", count: 1 }],
    people: [{ ...guard, role: "Floor security guard" }],
  });
  assert.deepEqual(gated([section(), reception, gate, floors]), []);

  // A gate with a guard but nothing to stop a vehicle or a person is not one.
  const open = gated([
    section(),
    reception,
    { ...gate, equipment: [{ name: "Chair", count: 1 }] },
    floors,
  ]);
  assert.ok(open.some((p) => /has no security gate/.test(p)));
  // A guard listed once for the building is not a guard on every floor.
  const once = gated([
    section(),
    reception,
    gate,
    { ...floors, perFloor: false },
  ]);
  assert.ok(once.some((p) => /security guard on every floor/.test(p)));
  // A place with no gate must say why.
  assert.ok(
    checkCampus(mill([section()], { openSiteReason: "", handles: [] })).some(
      (p) => /no gate but gives no reason/.test(p),
    ),
  );
});

test("the check names what a campus is missing", () => {
  // The owner's example: cloth is made, and nothing inspects it.
  const noInspection = checkCampus(mill([section()]));
  assert.ok(
    noInspection.some((p) =>
      /handles fabric but has no fabric inspection machine/.test(p),
    ),
    noInspection.join("\n"),
  );
  assert.ok(noInspection.some((p) => /fabric weight/.test(p)));

  const inspected = mill([
    section(),
    section({
      id: "inspection",
      name: "Grey inspection",
      kind: "inspection",
      machines: [
        {
          name: "Fabric inspection machine",
          count: 2,
          basis: "design",
          does: "Unrolls cloth over a lit board",
        },
        {
          name: "GSM cutter and balance",
          count: 1,
          basis: "design",
          does: "Weighs a cut disc",
        },
      ],
    }),
  ]);
  assert.deepEqual(checkCampus(inspected), []);

  // Nobody supervising, nobody working, nothing recorded.
  const empty = checkCampus(mill([section({ people: [], records: [] })]));
  assert.ok(empty.some((p) => /nobody works here/.test(p)));
  assert.ok(empty.some((p) => /no record is kept/.test(p)));
  assert.ok(empty.some((p) => /production section with no supervisor/.test(p)));
  const noMachine = checkCampus(mill([section({ machines: [] })]));
  assert.ok(
    noMachine.some((p) => /production section with no machine/.test(p)),
  );

  // A count that claims a source must name it.
  const unsourced = checkCampus(
    mill([
      section({
        machines: [
          { name: "Air-jet loom", count: 10, basis: "sourced", does: "Weaves" },
        ],
      }),
    ]),
  );
  assert.ok(
    unsourced.some((p) => /marked sourced but names no source/.test(p)),
  );

  // A factory without the shared sections lacks its gate, welfare and the rest.
  const factory = checkCampus(mill([section()], { siteStandard: true }));
  for (const kind of ["gate", "welfare", "safety", "utilities", "despatch"])
    assert.ok(
      factory.some((p) => p.endsWith(`has no ${kind} section`)),
      kind,
    );
  assert.ok(factory.some((p) => /nobody at the medical level/.test(p)));

  // Wet work needs its safety items and a treatment plant.
  const wet = checkCampus(mill([section()], { handles: ["chemicals"] }));
  assert.ok(wet.some((p) => /no eye-wash station/.test(p)));
  assert.ok(wet.some((p) => /no effluent section/.test(p)));
});

test("every campus has its register, and nothing in it is missing", () => {
  assert.ok(
    existsSync(join(REGISTER, SITE_STANDARD)),
    "the site standard is written",
  );
  const shared = sharedSections(),
    files = registerFiles(),
    names = files.map((file) => basename(file, ".json"));
  assert.deepEqual(names, EXPECTED, "one register per campus");
  const problems = [];
  let machines = 0,
    people = 0;
  for (const file of files) {
    const campus = readRegister(file);
    assert.equal(
      basename(file, ".json"),
      String(campus.campus).padStart(2, "0") + "-" + campus.slug,
      "a file is named for its campus",
    );
    problems.push(...checkCampus(campus, shared));
    const t = totals(campus, shared);
    machines += t.machines;
    people += t.people;
    assert.ok(
      t.sections >= 5,
      `${campus.name} has only ${t.sections} sections`,
    );
  }
  assert.deepEqual(problems, []);
  assert.ok(
    machines > 1000 && people > 1000,
    "the register is filled in, not sketched",
  );
});

test("Offices floor details retain each programme's work, crew and door records", () => {
  const sources = registerFiles()
    .map(readRegister)
    .filter(({ slug }) =>
      ["visitor-centre", "buying-office", "teaching-block"].includes(slug),
    );
  for (const source of sources) {
    const floors = WORLD.arrival.floors
      .map(floorDetail)
      .filter((floor) => floor.registerSlug === source.slug);
    assert.ok(floors.length, source.slug);
    const post = source.sections.find(({ perFloor }) => perFloor);
    const installed = [];
    for (const floor of floors) {
      const { registers, doorPost } = floorRegisters(floor);
      assert.equal(floor.programme, "line", floor.code);
      assert.deepEqual(doorPost, post, floor.code);
      assert.deepEqual(
        registers.map(({ id }) => id),
        floor.sections.map(({ id }) => id),
        floor.code,
      );
      assert.deepEqual(
        floor.bands.map(({ id }) => id),
        registers.map(({ id }) => id),
        floor.code,
      );
      assert.deepEqual(
        floor.records,
        registers.flatMap(({ records }) => records),
        floor.code,
      );
      assert.deepEqual(
        floor.crew,
        registers.flatMap(({ id, people }) =>
          people.map((role) => ({ ...role, section: id })),
        ),
        floor.code,
      );
      installed.push(...registers);
    }
    assert.deepEqual(
      installed.map(({ id }) => id).sort(),
      source.sections
        .filter(({ perFloor }) => !perFloor)
        .map(({ id }) => id)
        .sort(),
      source.slug,
    );
  }
});
