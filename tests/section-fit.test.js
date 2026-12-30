import assert from "node:assert/strict";
import test from "node:test";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import {
  fitSection,
  planBuildings,
  STOREY_LIMIT,
} from "../core/section-fit.js";
import { WORLD } from "../core/world.js";
import {
  registerDoorPost,
  registerSections,
} from "../server/register-sections.js";

const buildingsOf = (slug) => {
  const campus = WORLD.campuses.find((c) => c.slug === slug);
  return campus.buildings.map((id) => WORLD.buildings[id - 1]);
};
const storeys = (b) => b.last - b.first + 1;
// Laboratory, design and teaching floors: a "wash" there is a bench test.
const BENCH = new Set([26, 28, 56, 57, 58, 59]);

test("wet, heavy and vibrating work stands alone on one storey (Status campus scope §2)", () => {
  // The owner's example: washing is single-storey. Red team: look for any
  // wet or heavy process name in a building that has another storey.
  const heavy =
    /wash|dye|dyeing|bleach|scour|mercer|effluent|weaving shed|looms?\b|blow ?room|^carding|ring spinning|roving|spunbond|needle-punch|stenter|boiler|humidif|godown/i;
  for (const campus of WORLD.campuses.slice(1))
    for (const b of buildingsOf(campus.slug)) {
      if (storeys(b) === 1) continue;
      for (const floor of WORLD.floors.slice(b.first - 1, b.last))
        assert.ok(
          !heavy.test(floor.section) ||
            BENCH.has(floor.template) ||
            /send-out|return|teaching/i.test(floor.section),
          `${campus.slug} ${b.code} stacks "${floor.section}" over or under other floors`,
        );
    }
});

test("the washing plant of the woven garment composite is one single-storey shed", () => {
  const [wash, ...more] = buildingsOf("woven-garments-washing").filter((b) =>
    /^washing plant$/i.test(b.short),
  );
  assert.equal(more.length, 0);
  assert.equal(storeys(wash), 1);
  // Dry process to drying, each in its own band of the hall.
  const bands = new Set(wash.line.groups.map((g) => g.section));
  assert.ok(bands.size >= 7);
});

test("garment floors stack up to six storeys and other blocks up to four", () => {
  for (const plan of CAMPUS_PLANS)
    for (const block of planBuildings(plan.sections, plan.slug, plan.shares)) {
      const limit = STOREY_LIMIT[block.profile] ?? STOREY_LIMIT.other;
      assert.ok(
        block.sections.length <= limit,
        plan.slug + " " + block.profile,
      );
      if (block.ground) assert.equal(block.sections.length, 1, plan.slug);
    }
  const knit = buildingsOf("knit-composite");
  assert.ok(
    knit.some((b) => storeys(b) >= 5),
    "a stacked garment block",
  );
});

test("every section installs machines that do its work", () => {
  // Red team for the old fault: a store showing a roving frame, a receiving
  // bay with circular knitting machines. A production-machine template must
  // only appear where the section's name says that work is done.
  const owns = {
    2: /blow ?room|carding|card|spinning teaching/i,
    3: /drawing|combing|gilling|lap/i,
    4: /roving/i,
    5: /spinning/i,
    10: /chip|melt|take-up|extrusion|wet-spinning/i,
    11: /textur/i,
    12: /knitting/i,
    14: /knitting|linking/i,
    15: /warp knitting/i,
    17: /weaving|loom|doffing/i,
    18: /carding|needle|spunbond|meltblown|thermal|opening|spunlace/i,
    22: /dyeing|turning/i,
    36: /sewing|hemming/i,
    37: /jeans|trousers/i,
    // Pumice stones are loaded into the washers.
    43: /wash|stone/i,
  };
  for (const plan of CAMPUS_PLANS)
    for (const section of plan.sections) {
      const { template } = fitSection(section, plan.slug);
      assert.ok(TEMPLATE_NAMES[template - 1], section.name);
      if (owns[template])
        assert.match(
          section.name,
          owns[template],
          `${plan.slug}: "${section.name}" would show ${TEMPLATE_NAMES[template - 1]}`,
        );
    }
});

test("a broad word does not pull a section into the wrong room", () => {
  // Found by red-team review: "pad-steam" dyeing and a printing steamer took
  // the boiler house, a size cooking kitchen took cocoon cooking, a finished
  // fabric store took the yarn store.
  const fit = (name, kind = "production") =>
    TEMPLATE_NAMES[fitSection({ name, kind }, "check").template - 1];
  assert.match(
    fit("Dyeing: pad-batch, pad-steam, thermosol, jigger"),
    /dyeing/i,
  );
  assert.match(
    fit("Printing: rotary, flat-bed and digital, steamer or ager"),
    /printing/i,
  );
  assert.match(fit("Pressing and steam forming", "finishing"), /pressing/i);
  assert.match(
    fit("Sizing and size cooking kitchen", "preparation"),
    /sizing/i,
  );
  assert.match(fit("Finished fabric store", "store"), /fabric QC/i);
  assert.match(fit("Humidification plant", "utilities"), /steam/i);
  assert.match(fit("Cooking", "preparation"), /pretreatment/i);
});

test("floors keep the register order, so numbers and section ids keep their meaning", () => {
  for (const plan of CAMPUS_PLANS) {
    const rooms = plan.sections.filter((section) => !section.perFloor),
      order = new Map(rooms.map((s, i) => [s.id, i])),
      floors = WORLD.floors
        .filter((f) => f.registerSlug === plan.slug)
        .map((f) => f.sections);
    // Every work section stands on exactly one floor.
    assert.deepEqual(
      floors.flatMap((list) => list.map((s) => s.name)).sort(),
      rooms.map((s) => s.name).sort(),
      plan.slug,
    );
    if (plan.slug === "teaching-block") {
      // Workshops need ground service access even when the register lists them later.
      assert.deepEqual(
        floors.map((l) => l.length),
        [15, 5, 4],
      );
      for (const id of [
        "wet-processing-teaching",
        "yarn-spinning-teaching",
        "weaving-and-knitting-teaching",
        "chemical-waste-and-effluent",
      ])
        assert.ok(floors[0].some((s) => s.id === id));
      continue;
    }
    // Floors run in the order of their first section; within a floor the
    // sections keep the register's order, a godown's despatch last.
    const firsts = floors.map((list) => order.get(list[0].id));
    assert.deepEqual(
      firsts,
      [...firsts].sort((a, b) => a - b),
      plan.slug,
    );
    for (const list of floors) {
      const at = list.map((s) => order.get(s.id));
      assert.deepEqual(
        at,
        [...at].sort((a, b) => a - b),
        plan.slug,
      );
    }
  }
});

test("explicit per-floor security registers belong to the doors of all actual floors", () => {
  const affected = CAMPUS_PLANS.filter((plan) =>
    plan.sections.some((s) => s.perFloor),
  );
  assert.deepEqual(
    affected.map((plan) => plan.slug),
    [
      "testing-laboratory",
      "buying-office",
      "container-depot",
      "teaching-block",
      "visitor-centre",
    ],
  );
  for (const plan of affected) {
    const { id, name, kind, fixtures, guardUniform } = plan.sections.find(
        (section) => section.perFloor,
      ),
      floors = WORLD.floors.filter((f) => f.registerSlug === plan.slug);
    assert.ok(floors.length);
    assert.equal(WORLD.floorAtSection(`${plan.slug}/${id}`), null);
    for (const floor of floors) {
      const post = registerDoorPost(floor),
        {
          fixtures: installed,
          guardUniform: clothing,
          ...identity
        } = floor.doorPost;
      assert.equal(clothing, guardUniform, floor.code);
      assert.deepEqual(identity, { id, name, kind }, floor.code);
      assert.equal(installed?.length, fixtures?.length, floor.code);
      assert.equal(post.id, id, floor.code);
      assert.equal(post.perFloor, true, floor.code);
      assert.ok(
        post.people.some((role) => role.role === "Floor security guard"),
        floor.code,
      );
      assert.ok(
        registerSections(floor).every((section) => section.id !== id),
        floor.code,
      );
    }
  }
});

test("a section nothing fits is refused by campus and name", () => {
  assert.throws(
    () => fitSection({ name: "Mystery room", kind: "unheard" }, "nowhere"),
    /nowhere: no floor fits section "Mystery room"/,
  );
});

test("a shared floor is named and sourced, runs unbroken, and gathers only when told", () => {
  const plan = CAMPUS_PLANS.find((p) => p.slug === "spinning"),
    get = (id) => plan.sections.find((s) => s.id === id),
    store = { ...get("finished-yarn-store"), share: "godown" },
    between = { ...get("roller-cot-workshop"), share: undefined },
    despatch = { ...get("finished-goods-despatch"), share: "godown" },
    about = { name: "Godown", basis: "Design value: a test." };
  const storeys = (shares) =>
    planBuildings([store, between, despatch], "spinning", shares).flatMap(
      (b) => b.sections,
    );
  assert.throws(
    () => storeys({ godown: { name: "Godown" } }),
    /name and a basis/,
  );
  assert.throws(() => storeys({ godown: about }), /"godown" is split/);
  const gathered = storeys({ godown: { ...about, gather: true } });
  const godown = gathered.find((s) => s.share === "godown");
  assert.deepEqual(
    godown.sections.map((s) => s.id),
    ["finished-yarn-store", "finished-goods-despatch"],
  );
  // The despatch's equipment stands in the godown, after the store's.
  assert.equal(godown.machines.at(-1)[2], "finished-goods-despatch");
  assert.equal(gathered.filter((s) => s.share === "godown").length, 1);
});
