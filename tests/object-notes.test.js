import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { OBJECT_TABS, tabsOf } from "../core/object-tabs.js";
import { noteFor, objectNotes } from "../core/notes/index.js";
import { registerFacts, sizeWords } from "../shared/object-facts.js";
import standard from "../docs/campus-register/site-standard.json" with { type: "json" };
import {
  registerDoorPost,
  registerSections,
} from "../server/register-sections.js";
import { FLOORS } from "../shared/campus.js";

test("every file of notes is in the one import", async () => {
  const before = objectNotes.ids().length;
  assert.ok(before > 0);
  for (const file of readdirSync("core/notes"))
    await import("../core/notes/" + file);
  assert.equal(objectNotes.ids().length, before);
});

test("each note serves an object of a register, and no object has two", () => {
  // Floor security is registered separately. The site standard also lists
  // equipment that is not installed on a programme floor.
  const sections = [
    ...FLOORS.flatMap(registerSections),
    ...FLOORS.map(registerDoorPost).filter(Boolean),
    ...standard.sections,
  ];
  const names = new Set(
    sections.flatMap(({ machines = [], equipment = [], records = [] }) => [
      ...[...machines, ...equipment].map(({ name }) => name),
      ...records,
    ]),
  );
  for (const note of objectNotes.all())
    assert.ok(
      [...names].some((name) => note.names.some((p) => p.test(name))),
      note.title + " serves nothing in the park",
    );
  for (const name of names) {
    const notes = objectNotes
      .all()
      .filter((note) => note.names.some((p) => p.test(name)));
    assert.ok(
      notes.length < 2,
      `${name} has ${notes.map((n) => n.title).join(" and ")}`,
    );
    assert.equal(noteFor(name), notes[0] ?? null);
  }
});

test("a note names no source it does not list, and no step without its part", () => {
  const good = objectNotes.all()[0];
  const define = (change) => () =>
    objectNotes.define("test-" + Math.random().toString(36).slice(2), {
      ...good,
      ...change,
    });
  assert.throws(define({ sources: [] }), /sources/);
  assert.throws(
    define({ work: { settings: [{ name: "a", value: "b", source: 99 }] } }),
    /names no source/,
  );
  assert.throws(
    define({
      parts: [],
      flow: {
        in: "a",
        out: "b",
        steps: [
          { name: "x", does: "y", part: "Nothing" },
          { name: "z", does: "y" },
        ],
      },
    }),
    /unknown part/,
  );
});

test("an object's facts come from its own section first", () => {
  const section = (id, does) => ({
    id,
    name: id,
    in: "in " + id,
    out: "out " + id,
    machines: [{ name: "Table", count: 2, does }],
    records: ["Job card"],
  });
  const registers = [section("a", "cuts"), section("b", "packs")];
  assert.equal(registerFacts(registers, "Table", "b").does, "packs");
  assert.equal(registerFacts(registers, "Table").does, "cuts");
  assert.equal(registerFacts(registers, "Job card", "b").section, "b");
  assert.equal(registerFacts(registers, "Lamp"), null);
  assert.equal(registerFacts(null, "Table"), null);
});

test("sizes are said in the unit a person would measure in", () => {
  assert.equal(
    sizeWords([0.225, 0.002, 0.315], "Maker 5"),
    "225 wide × 315 deep × 2 high, in millimetres (Maker 5)",
  );
  assert.equal(
    sizeWords([1.2, 0.75, 0.6], "design"),
    "1.20 wide × 0.60 deep × 0.75 high, in metres (design value)",
  );
});

test("About opens every kind of subject with the same summary key", () => {
  for (const note of [
    null,
    ...objectNotes.all(),
    ...Object.keys(OBJECT_TABS).map((kind) => ({ kind })),
  ]) {
    const [first] = tabsOf({ note, facts: {} });
    assert.equal(first.key, "glance");
    assert.equal(first.title, "About");
    assert.ok(first.shows.includes("figures"));
  }
});

test("subject tabs use short distinct labels and keep their own actions", () => {
  for (const note of objectNotes.all()) {
    const tabs = tabsOf({ note, facts: {} }),
      names = tabs.map((tab) => tab.title);
    assert.equal(new Set(names).size, names.length, note.title);
    assert.ok(names.length <= 4, note.title + " has " + names.length);
    for (const title of names)
      assert.match(title, /^[A-Z][a-z]{1,7}$/, note.title + " · " + title);
  }
  const machine = noteFor("Single-needle lockstitch machine");
  assert.deepEqual(
    tabsOf({ note: machine, facts: {} }).map((t) => t.title),
    ["About", "Stitch", "Care", "Learn"],
  );
});

test("the floor detector note describes the sourced Super Scanner V procedure", () => {
  const note = noteFor("Hand-held metal detector, floor");
  assert.match(note.sources[0].url, /garrett\.com/);
  assert.equal(note.parts.length, 5);
  assert.deepEqual(
    note.flow.steps.map(({ name, part }) => [name, part]),
    [
      ["Power", "Three-color LEDs"],
      ["Sweep", "Detection coil"],
      ["Respond", "Three-way switch"],
    ],
  );
  assert.equal(
    note.work.settings[1].value,
    "Move within approximately 25 mm of the person or item",
  );
  assert.equal(note.work.checks.length, 4);
});
