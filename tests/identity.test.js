import test from "node:test";
import assert from "node:assert/strict";
import {
  AVATAR,
  CARDS,
  DEFAULT_AVATAR,
  ID_CARD,
  PACKAGES,
  bodyOf,
  cardFor,
  cardOf,
  resolveCards,
  cleanAvatar,
  visitorCard,
} from "../core/identity.js";
import { yardRoles } from "../shared/workspaces.js";
import { accounts, auth } from "../server/auth.js";
import { loadConfig } from "../server/config.js";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("everyone has an ID card, and its colour says what they are", () => {
  const colours = Object.values(CARDS).map((card) => card.colour);
  assert.equal(
    new Set(colours).size,
    colours.length,
    "no two kinds share a colour",
  );
  for (const card of Object.values(CARDS)) {
    assert.match(card.colour, /^#[0-9a-f]{6}$/);
    assert.ok(card.label);
  }
  assert.equal(cardFor({ job: "operator" }).kind, "operator");
  assert.equal(cardFor({ job: "helper" }).kind, "helper");
  assert.equal(cardFor({ job: "desk" }).kind, "supervisor");
  assert.equal(cardFor({ job: "guard" }).kind, "security");
  // Every yard role has a card, and the gate posts have the right ones.
  for (const [index, role] of yardRoles.entries())
    assert.ok(cardFor({ job: "yard", index }).colour, role);
  assert.equal(
    cardFor({ job: "yard", index: yardRoles.indexOf("Gate receptionist") })
      .kind,
    "reception",
  );
  assert.equal(
    cardFor({ job: "yard", index: yardRoles.indexOf("Gate security guard") })
      .kind,
    "security",
  );
  assert.throws(() => cardFor({ job: "pilot" }), /No ID card for job "pilot"/);
  assert.throws(() => cardFor({ job: "yard", index: 99 }), /No ID card/);
});

test("a visitor's own card shows their name and their pass", () => {
  assert.deepEqual(visitorCard({ username: "weaver", grants: [1, 2, 6] }), {
    kind: "visitor",
    label: "Visitor",
    colour: CARDS.visitor.colour,
    name: "weaver",
    detail: "Pass for 3 floors",
  });
  assert.equal(
    visitorCard({ username: "x", grants: [9] }).detail,
    "Pass for 1 floor",
  );
  assert.equal(visitorCard().name, "Visitor");
});

test("the park issues the card: the package decides and the visitor has no say", () => {
  // Every package is issued a card that exists.
  for (const [name, pack] of Object.entries(PACKAGES))
    assert.ok(CARDS[pack.card], `package ${name} has no card`);
  assert.equal(cardOf({ username: "a" }).kind, "visitor");
  assert.deepEqual(cardOf({ username: "a", package: "student" }), {
    kind: "student",
    ...CARDS.student,
    package: "student",
  });
  // The park may name a card on one account; it wins over the package.
  assert.equal(
    cardOf({ username: "a", package: "student", card: "supervisor" }).kind,
    "supervisor",
  );
  assert.throws(
    () => cardOf({ username: "amina", package: "platinum" }),
    /"amina" has the unknown package "platinum"/,
  );
  assert.throws(
    () => cardOf({ username: "amina", card: "crown" }),
    /"amina" is issued the unknown card "crown"/,
  );
  // The card worn is upright, the size of a bank card.
  assert.ok(ID_CARD.height > ID_CARD.width);
  assert.ok(ID_CARD.holder.width > ID_CARD.width);
});

test("the server sets the ribbon colours and stops by name on a bad one", () => {
  assert.deepEqual(resolveCards(), CARDS);
  const own = resolveCards("visitor=#C8102E, security=#222222");
  assert.equal(own.visitor.colour, "#c8102e");
  assert.equal(own.security.colour, "#222222");
  assert.equal(own.operator.colour, CARDS.operator.colour);
  assert.equal(
    CARDS.visitor.colour,
    "#2f9e6e",
    "the table itself is not changed",
  );
  assert.ok(Object.isFrozen(own) && Object.isFrozen(own.visitor));
  assert.throws(() => resolveCards("pilot=#112233"), /Unknown card "pilot"/);
  assert.throws(
    () => resolveCards("visitor=red"),
    /ribbon colour for "visitor"/,
  );
  assert.throws(() => resolveCards("visitor"), /ribbon colour for "visitor"/);
  // From the environment, through the settings.
  const config = loadConfig({ PARK_RIBBONS: "student=#101010" });
  assert.equal(config.cards.student.colour, "#101010");
  assert.throws(() => loadConfig({ PARK_RIBBONS: "pilot=#112233" }), /pilot/);
  assert.equal(cardFor({ job: "guard" }, own).colour, "#222222");
  assert.equal(cardOf({ username: "a" }, own).colour, "#c8102e");
});

test("signing in tells a visitor which card they were issued", async () => {
  const records = accounts(),
    service = auth(records, true, {
      cards: resolveCards("student=#101010"),
    });
  try {
    const visitor = await service.login("visitor", "loom-pass", "a"),
      weaver = await service.login("weaver", "shuttle-pass", "b");
    assert.equal(visitor.info.package, "visitor");
    assert.deepEqual(visitor.info.card, { kind: "visitor", ...CARDS.visitor });
    assert.equal(weaver.info.package, "student");
    assert.deepEqual(weaver.info.card, {
      kind: "student",
      label: "Student",
      colour: "#101010",
    });
    assert.deepEqual(service.get(weaver.token).card, weaver.info.card);
  } finally {
    service.close();
  }
  // An account file naming a package the park does not have stops start-up.
  const file = join(mkdtempSync(join(tmpdir(), "park-")), "accounts.json");
  writeFileSync(
    file,
    JSON.stringify([
      {
        username: "amina",
        grants: [1],
        salt: "s",
        hash: "a".repeat(64),
        package: "platinum",
      },
    ]),
  );
  assert.throws(
    () => accounts(file),
    /"amina" has the unknown package "platinum"/,
  );
});

test("a chosen figure is handed to the builder one way, with a visitor's card", () => {
  assert.deepEqual(bodyOf({ body: 2, headwear: "cap", colour: 3 }), {
    variant: 2,
    cover: "cloth",
    uniform: 3,
    card: CARDS.visitor.colour,
  });
  assert.equal(bodyOf({ headwear: "none" }).cover, "none");
  // The ribbon is the park's: it is passed in, never part of the choice.
  assert.equal(bodyOf({ body: 1 }, "#101010").card, "#101010");
  // A broken choice still builds the default figure.
  assert.deepEqual(bodyOf("nonsense"), {
    variant: 0,
    cover: "hardhat",
    uniform: 0,
    card: CARDS.visitor.colour,
  });
  // Every choice offered has a name to show and a colour to wear.
  assert.equal(AVATAR.headwearNames.length, AVATAR.headwear.length);
  assert.equal(AVATAR.tints.length, AVATAR.colours.length);
});

test("a visitor's figure is their choice, kept within what exists", () => {
  assert.deepEqual(cleanAvatar(), DEFAULT_AVATAR);
  assert.deepEqual(cleanAvatar({ body: 2, headwear: "none", colour: 4 }), {
    body: 2,
    headwear: "none",
    colour: 4,
  });
  // A saved choice comes back from the browser as text.
  assert.deepEqual(cleanAvatar({ body: "1", headwear: "cap", colour: "3" }), {
    body: 1,
    headwear: "cap",
    colour: 3,
  });
  // Out of range, wrong or missing values cannot break the figure.
  assert.deepEqual(cleanAvatar({ body: 99, headwear: "crown", colour: -4 }), {
    body: AVATAR.bodies.length - 1,
    headwear: "hardhat",
    colour: 0,
  });
  assert.deepEqual(cleanAvatar({ body: "abc", colour: null }), DEFAULT_AVATAR);
  assert.deepEqual(cleanAvatar("nonsense"), DEFAULT_AVATAR);
});
