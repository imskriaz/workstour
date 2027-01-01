import assert from "node:assert/strict";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildLibraryCache,
  objectStatusOf,
  summarizeObjects,
} from "../server/library-cache.js";
import { changelogsFor } from "../server/library-changelogs.js";
import { buildLibraryItemPayload } from "../server/library-item.js";
import { statusInventory } from "../server/status-inventory.js";
import { statusSnapshot } from "../server/status.js";
import { isSnapshot } from "../src/status-schema.js";
import { groupSignoff } from "../server/status-acceptance.js";
import { objectProgress, reviewRows } from "../src/status-object.js";
import { contextualReviewForInventoryGroup } from "../server/status-object-reviews.js";
import {
  variantsForObject,
  withProductModels,
} from "../core/product-models.js";
import { viewerModels } from "../src/status-installations.js";

test("a sign-off covers a single installed group only after every comparison passes", () => {
  const group = {
    id: "C23F1-fixture",
    basis: "measured",
    review: {
      reference: {
        name: "Fixture",
        url: "https://example.org/report",
        scope: "Installation drawings",
      },
    },
  };
  const subject = "post/equipment/Test fixture x 1";
  const row = (Subject, Check) => ({
    fields: {
      Subject,
      Check,
      Configuration: group.id,
      Observed: "Checked fixture",
      Result: "pass",
    },
    source: { line: 10 },
  });
  const rows = ["count", "size", "form", "placement"].map((check) =>
    row(subject, check),
  );
  const sign = (items, item = group) =>
    groupSignoff(items, item, subject, "equipment", "test.md");
  assert.equal(sign(rows), undefined);
  rows.push(row(group.id, "whole-group"));
  assert.equal(sign(rows.slice(1)), undefined);
  assert.equal(sign(rows, { ...group, basis: "design" }), undefined);
  assert.equal(sign(rows, { ...group, id: "C23F2-fixture" }), undefined);
  assert.equal(sign(rows, { ...group, review: {} }), undefined);
  assert.equal(sign(rows, { ...group, basis: "register" }), undefined);
  const acceptance = sign(rows);
  assert.equal(acceptance.source, "test.md#L10");
  assert.equal(objectProgress(group).lane, "software");
  const accepted = { ...group, acceptance };
  assert.equal(objectProgress(accepted).lane, "completed");
  assert.deepEqual(reviewRows([accepted, group, {}]), [
    ["Software checked", "2 of 3 object groups"],
    ["Fully accepted", "1 of 3 object groups"],
  ]);
  rows[0].fields.Result = "open";
  assert.equal(sign(rows), undefined);
});

test("reference-context reviews stay visibly unverified", () => {
  const group = {
    review: {
      level: "reference",
      software: "Context only",
      comparison: "Measure the installation",
      evidence:
        "docs/evidence/campus-guide-and-process-library.md#inventory-software-review",
      reference: {
        name: "Bangladesh source",
        url: "https://example.org/source",
        scope: "Context",
      },
    },
  };
  assert.deepEqual(objectProgress(group), {
    lane: "unverified",
    status: "Reference checked",
  });
  assert.deepEqual(objectStatusOf(group), {
    lane: "unverified",
    status: "Reference checked",
  });
  assert.deepEqual(summarizeObjects([group]), {
    total: 1,
    software: 0,
    accepted: 0,
    unverified: 1,
    byCategory: { machine: 0, equipment: 0, role: 0, record: 0 },
  });
  const [entry] = changelogsFor(
    { checks: [] },
    "object",
    {
      object: {
        ...group,
        title: "Test object",
        category: "equipment",
        count: 1,
        basis: "design",
        section: "Test",
      },
      location: "Test floor",
    },
    [],
  );
  assert.equal(entry.title, "Reference check");
  assert.equal(entry.status, "recorded");
});

test("the dye-liquor pump review uses a Bangladesh pump reference", () => {
  const review = contextualReviewForInventoryGroup({
    title: "Dye liquor pump",
    category: "machine",
    section: "Yarn dye house: package dyeing",
    count: 4,
  }).review;
  assert.equal(review.level, "reference");
  assert.match(review.reference.name, /Sellco Bangladesh/);
  assert.match(review.reference.url, /sellcobd\.com/);
  assert.match(review.reference.scope, /does not identify the C5F3 pump model/);
});

test("dyeing objects expose sourced replacement variants", () => {
  const variants = variantsForObject("Dye liquor pump");
  assert.ok(variants.length >= 4);
  assert.ok(variants.every((variant) => variant.level === "reference"));
  assert.ok(
    variants.some((variant) => /Sellco Bangladesh/.test(variant.source)),
  );
  assert.equal(variants[0].match, "closest");
  assert.equal(variants[1].match, "alternative");
  const fallback = variantsForObject("Unmapped object", {
    name: "Bangladesh source",
    url: "https://example.com/source",
    scope: "Context only",
  });
  assert.deepEqual(fallback, [], "contextual evidence is not a product");
  const models = viewerModels(
    {
      id: "C5F3-yarn-dyeing-machine-dye-liquor-pump",
      title: "Dye liquor pump",
      category: "machine",
      review: {
        reference: { name: "Sellco Bangladesh", url: "https://sellcobd.com" },
      },
      variants,
    },
    null,
  );
  assert.equal(models[0].code, variants[0].name);
  assert.equal(models[0].modelId, variants[0].id);
  assert.equal(models[0].reference, "online");
});

test("yarn dye-house groups expose named Bangladesh and international alternatives", () => {
  for (const title of ["Soft winder", "Yarn dryer", "Rewinder"]) {
    const rows = variantsForObject(title);
    assert.ok(rows.length >= 3, title);
    assert.equal(
      rows.filter((row) => row.match === "closest").length,
      1,
      title,
    );
    assert.ok(
      rows.some((row) => /Bangladesh/i.test(row.source)),
      title,
    );
    for (const row of rows) {
      assert.match(row.id, /^[a-z0-9]+(?:-[a-z0-9]+)+$/, title);
      assert.match(row.url, /^https:\/\//, `${title}: ${row.name}`);
      assert.match(row.note, /\S/, `${title}: ${row.name}`);
      assert.equal(row.level, "reference");
    }
  }
});

test("C23F3 floor detector uses a Bangladesh-first product reference", async () => {
  const snapshot = await statusSnapshot();
  const floor = snapshot.inventory.campuses
    .flatMap((campus) => campus.floors)
    .find((candidate) => candidate.code === "C23F3");
  const object = floor.objects.find(
    (candidate) => candidate.title === "Hand-held metal detector, floor",
  );
  assert.equal(
    object.review.reference.name,
    "ZKTeco ZK-D100S, ZKTeco Bangladesh",
  );
  const variants = variantsForObject(object.title);
  assert.equal(variants[0].match, "closest");
  assert.match(variants[0].source, /Bangladesh/i);
  assert.ok(variants.every((variant) => variant.id));
});

test("boom barrier installations share the Bangladesh-first product catalogue", async () => {
  const snapshot = await statusSnapshot();
  const groups = [
    ...snapshot.inventory.commons.flatMap((section) => section.objects),
    ...snapshot.inventory.campuses.flatMap((campus) =>
      campus.floors.flatMap((floor) => floor.objects),
    ),
  ];
  const titles = new Set([
    "Boom barrier",
    "Boom barrier, lane in",
    "Boom barrier, lane out",
    "Vehicle boom barrier",
  ]);
  const found = groups.filter((group) => titles.has(group.title));
  assert.equal(found.length, 4);
  for (const group of found) {
    const variants = variantsForObject(group.title);
    assert.equal(
      variants[0].name,
      "ZKTeco PB4130 automatic folding-arm barrier",
    );
    assert.equal(variants[0].match, "closest");
    assert.match(variants[0].source, /Tech Land BD/);
    assert.equal(variants.length, 3);
    assert.ok(variants.every((variant) => /^https:\/\//.test(variant.url)));
    if (group.title !== "Boom barrier") {
      assert.equal(
        group.review.reference.name,
        "Tech Land BD, Bangladesh, ZKTeco PB4130",
      );
      assert.match(group.review.comparison, /loop or photocell safety/);
    }
  }
});

test("walk-through detector installations share the Bangladesh-first product catalogue", async () => {
  const snapshot = await statusSnapshot();
  const groups = [
    ...snapshot.inventory.commons.flatMap((section) => section.objects),
    ...snapshot.inventory.campuses.flatMap((campus) =>
      campus.floors.flatMap((floor) => floor.objects),
    ),
  ];
  const titles = new Set([
    "Walk-through metal detector",
    "Walk-through metal detector, worker gate",
  ]);
  const found = groups.filter((group) => titles.has(group.title));
  assert.equal(found.length, 3);
  for (const group of found) {
    const variants = variantsForObject(group.title);
    assert.equal(
      variants[0].name,
      "ZKTeco ZK-D1065S six-zone walk-through detector",
    );
    assert.equal(variants[0].match, "closest");
    assert.match(variants[0].source, /ZKTeco Bangladesh/);
    assert.equal(variants.length, 3);
    assert.ok(variants.every((variant) => /^https:\/\//.test(variant.url)));
    assert.equal(
      group.review.reference.name,
      "ZKTeco Bangladesh, ZK-D1065S six-zone walk-through detector",
    );
    assert.match(group.review.comparison, /queue.*bag-screening/);
  }
});

test("main-gate equipment has Bangladesh-first product alternatives and open installation gates", async () => {
  const snapshot = await statusSnapshot();
  const groups = [
    ...snapshot.inventory.commons.flatMap((section) => section.objects),
    ...snapshot.inventory.campuses.flatMap((campus) =>
      campus.floors.flatMap((floor) => floor.objects),
    ),
  ];
  const expected = new Map([
    ["commons-main-gate-machine-visitor-pass-printer", "Visitor pass printer"],
    ["commons-main-gate-machine-cctv-camera", "CCTV camera"],
    [
      "commons-main-gate-equipment-under-vehicle-inspection-mirror",
      "Under-vehicle inspection mirror",
    ],
    ["commons-main-gate-equipment-security-post-cabin", "Security post cabin"],
    [
      "commons-main-gate-equipment-visitor-register-book",
      "Visitor register book",
    ],
  ]);
  for (const [id, title] of expected) {
    const rows = groups.filter((group) => group.id === id);
    assert.ok(rows.length >= 1, title);
    const variants = variantsForObject(title);
    assert.equal(variants.length, 3, title);
    assert.equal(variants[0].match, "closest", title);
    assert.match(variants[0].source, /Bangladesh/i, title);
    assert.ok(
      variants.every((variant) => /^https:/.test(variant.url)),
      title,
    );
    assert.ok(
      rows.every((row) => row.review?.reference?.url),
      title,
    );
    assert.ok(
      rows.every((row) => row.review.comparison),
      title,
    );
  }
});

test("security screening and floor-post records expose sourced alternatives", async () => {
  const snapshot = await statusSnapshot();
  const groups = [
    ...snapshot.inventory.commons.flatMap((section) => section.objects),
    ...snapshot.inventory.campuses.flatMap((campus) =>
      campus.floors.flatMap((floor) => floor.objects),
    ),
  ];
  const expected = new Map([
    [
      "commons-main-gate-equipment-hand-held-metal-detector",
      "Hand-held metal detector",
    ],
    ["commons-main-gate-equipment-gate-pass-book", "Gate pass book"],
    [
      "C23F3-floor-security-machine-door-access-card-reader",
      "Door access card reader",
    ],
    [
      "C23F3-floor-security-machine-two-way-radio-handset",
      "Two-way radio handset",
    ],
    [
      "C23F3-floor-security-equipment-floor-entry-register",
      "Floor entry register",
    ],
    [
      "C23F3-floor-security-record-floor-entry-and-exit-log",
      "Floor entry and exit log",
    ],
  ]);
  for (const [id, title] of expected) {
    const group = groups.find((candidate) => candidate.id === id);
    assert.ok(group, id);
    const variants = variantsForObject(title);
    assert.equal(variants.length, 3, title);
    assert.equal(variants[0].match, "closest", title);
    assert.match(variants[0].source, /Bangladesh/i, title);
    assert.ok(
      variants.every((variant) => /^https:/.test(variant.url)),
      title,
    );
    assert.ok(group.review?.reference?.url, title);
    assert.match(group.review.comparison, /Confirm|Compare/, title);
  }
});

test("sewing-line machine families expose Bangladesh context and named alternatives", () => {
  const titles = [
    "Single-needle lockstitch machine",
    "Lockstitch sewing machine",
    "Sample lockstitch machine",
    "Overlock, 3-thread",
    "Overlock, 4-thread",
    "Overlock, 5-thread",
    "Flatlock machine, 3-thread",
    "Buttonhole machine",
    "Button sewing machine",
    "Bartack machine",
    "Feed-off-the-arm machine",
  ];
  for (const title of titles) {
    const variants = variantsForObject(title);
    assert.equal(variants.length, 3, title);
    assert.equal(variants[0].match, "closest", title);
    assert.match(variants[0].source, /Bangladesh/i, title);
    assert.ok(
      variants.every((variant) => /^https:/.test(variant.url)),
      title,
    );
  }
});

test("weaving loom families expose Bangladesh context and named alternatives", () => {
  const titles = [
    "Air-jet loom",
    "Denim loom (3/1 twill)",
    "Hessian loom",
    "Sacking loom",
    "Terry loom",
    "Plain shuttle power loom",
    "Power loom with jacquard",
    "Power loom, woollen (shuttle)",
  ];
  for (const title of titles) {
    const variants = variantsForObject(title);
    assert.equal(variants.length, 3, title);
    assert.equal(variants[0].match, "closest", title);
    assert.match(variants[0].source, /Bangladesh/i, title);
    assert.ok(
      variants.every((variant) => /^https:/.test(variant.url)),
      title,
    );
  }
});

test("an older inventory response cannot supply a citation as a product or substitute the wrong dosing system", () => {
  const legacy = {
    category: "machine",
    variants: [{ match: "closest-reference", name: "Curriculum" }],
  };
  assert.deepEqual(
    withProductModels({ ...legacy, title: "Unknown" }).variants,
    [],
  );
  const beam = withProductModels({ ...legacy, title: "Beam dyeing machine" });
  assert.equal(beam.variants[0].name, "THEN HST");
  assert.deepEqual(viewerModels(beam), []);
  const dosing = withProductModels({
    ...legacy,
    title: "Dye dosing unit",
    variants: [{ renderKind: "dye-dosing-unit", id: "old", name: "Old model" }],
  });
  assert.equal(dosing.variants[1].name, "Enmos Profix C");
  assert.deepEqual(viewerModels(dosing), []);
});

test("dye dosing unit uses Bangladesh automation evidence", () => {
  const review = contextualReviewForInventoryGroup({
    title: "Dye dosing unit",
    category: "machine",
    section: "Yarn dye house: package dyeing",
    count: 1,
  }).review;
  assert.match(review.reference.name, /Tropical Knitex/);
  assert.match(review.reference.url, /textiletoday\.com\.bd/);
  assert.equal(variantsForObject("Dye dosing unit")[0].match, "closest");
});

test("a line machine without a product model shows the park's own, and says it is simple", async () => {
  const snapshot = await statusSnapshot();
  const floor = snapshot.inventory.campuses
    .flatMap((campus) => campus.floors)
    .find((candidate) => candidate.code === "C5F15");
  const object = floor.objects.find(
    (candidate) => candidate.title === "Beam dyeing machine",
  );
  const [shown, ...others] = viewerModels(object, floor);
  assert.deepEqual(others, []);
  assert.equal(shown.park, true);
  assert.equal(shown.detailed, false);
  assert.equal(shown.group.name, object.title);
  assert.equal(shown.reference, undefined);
  assert.equal(object.variants.length, 4);
  assert.equal(
    object.variants.find((v) => v.match === "closest").name,
    "THEN HST",
  );
  assert.ok(object.variants.every((v) => !v.renderKind));
});

test("every named product has one source and only matching renders reach the viewer", async () => {
  const { inventory } = await statusSnapshot();
  const places = [
    ...inventory.commons,
    ...inventory.campuses.flatMap((c) => c.floors),
  ];
  const seen = new Set();
  for (const place of places) {
    for (const object of place.objects) {
      if (object.review?.state === "reset" && !object.acceptance) {
        assert.equal(objectProgress(object).status, "Unverified", object.id);
        assert.deepEqual(
          objectProgress(object),
          objectStatusOf(object),
          object.id,
        );
      }
      if (object.category !== "machine") continue;
      const shown = viewerModels(object, place),
        models = shown.filter((m) => !m.park);
      if (!object.acceptance) {
        assert.ok(!models.some((m) => m.group || m.generic), object.id);
        // The park's own drawing is offered once, after any named product.
        assert.ok(shown.length - models.length <= 1, object.id);
        assert.ok(!shown.slice(0, -1).some((m) => m.park), object.id);
      }
      if (!object.variants?.length) continue;
      seen.add(object.title);
      const rows = object.variants;
      assert.equal(rows.filter((v) => v.match === "closest").length, 1);
      assert.equal(new Set(rows.map((v) => v.id)).size, rows.length);
      assert.ok(
        rows.every(
          (v) =>
            v.id && v.name && v.source && new URL(v.url).protocol === "https:",
        ),
      );
      const supported = rows.filter((v) => v.renderKind);
      assert.equal(
        new Set(supported.map((v) => v.renderKind)).size,
        supported.length,
      );
      assert.deepEqual(
        models.map((m) => m.modelId),
        supported.map((v) => v.id),
        object.id,
      );
      assert.ok(models.every((m) => m.reference === "online"));
      if (object.title === "Dye dosing unit")
        assert.deepEqual(
          models,
          [],
          "no dyehouse model matches the three-tank layout",
        );
    }
  }
  for (const name of [
    "Dye liquor pump",
    "Dye dosing unit",
    "Beam dyeing machine",
    "Package dyeing machine (Fong's or Thies type)",
  ])
    assert.ok(seen.has(name), name);
});

test("cited object-kind references expose stable product ids", () => {
  const rows = variantsForObject("CCTV camera");
  assert.equal(rows.length, 3);
  assert.match(rows[0].id, /^hikvision-/);
  assert.equal(rows[0].match, "closest");
  assert.match(rows[0].url, /^https:\/\//);
});

test("every surfaced product variant has an id, source and match label", async () => {
  const snapshot = await statusSnapshot();
  const groups = [
    ...snapshot.inventory.commons,
    ...snapshot.inventory.campuses.flatMap((campus) =>
      campus.floors.flatMap((floor) => floor.objects),
    ),
  ];
  let count = 0;
  for (const group of groups) {
    const ids = new Set();
    for (const variant of group.variants ?? []) {
      count += 1;
      assert.match(variant.id, /^[a-z0-9]+(?:-[a-z0-9]+)+$/, group.title);
      assert.match(variant.url, /^https:\/\//, group.title);
      assert.match(variant.name, /\S/, group.title);
      assert.match(variant.note, /\S/, group.title);
      assert.ok(
        variant.match === "closest" || variant.match === "alternative",
        `${group.title}: ${variant.id}`,
      );
      assert.ok(
        !ids.has(variant.id),
        `${group.title}: duplicate ${variant.id}`,
      );
      ids.add(variant.id);
    }
  }
  assert.ok(count > 0);
});

test("catalog-only machines do not receive generic reference geometry", () => {
  const models = viewerModels(
    {
      id: "C5F15-dyeing-machine-beam-dyeing-machine",
      title: "Beam dyeing machine",
      category: "machine",
      review: {
        reference: {
          name: "Bangladesh source",
          url: "https://example.com/source",
        },
      },
    },
    null,
  );
  assert.deepEqual(models, []);
});

test("the board rejects broken review details and accepts groups without evidence", async () => {
  const snapshot = await statusSnapshot();
  const group = reviewedObjects(snapshot)[0];
  const valid = group.review;
  assert.ok(isSnapshot(snapshot));
  group.acceptance = { finding: "", source: "missing" };
  assert.ok(!isSnapshot(snapshot));
  delete group.acceptance;
  for (const review of [
    null,
    {},
    { ...valid, software: " " },
    { ...valid, comparison: 0 },
    { ...valid, evidence: "docs/evidence/../private.md#one" },
  ]) {
    group.review = review;
    assert.ok(!isSnapshot(snapshot));
  }
  delete group.review;
  assert.ok(isSnapshot(snapshot));
});

const project = fileURLToPath(new URL("../", import.meta.url));
const registerPath = "docs/campus-register/23-visitor-centre.json";
const visitorEvidence =
  "docs/evidence/real-world/campus-visitor-centre-route.md";
const radioEvidence = "docs/evidence/office-guard-post.md";
const roomEvidence = "docs/evidence/d03-room-access.md";
const spinningEvidence = "docs/evidence/real-world/campus-spinning-route.md";
const receivingGroups = [
  ["role-cleaner", "Cleaner", "Sweeps the scale pit and the receiving apron"],
  [
    "record-bale-ticket-bale-number-origin-weight",
    "Bale ticket (bale number, origin, weight)",
  ],
  ["record-weighment-slip", "Weighment slip"],
  ["record-truck-challan-received", "Truck challan received"],
];
const receivingReviewIds = receivingGroups.map(
  ([suffix]) => "C1F1-bale-receiving-" + suffix,
);
const c1f1PostReviewIds = [
  "C1F1-floor-security-machine-door-access-card-reader",
  "C1F1-floor-security-machine-two-way-radio-handset",
  "C1F1-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
  "C1F1-floor-security-equipment-floor-entry-register",
  "C1F1-floor-security-equipment-hand-held-metal-detector-floor",
  "C1F1-floor-security-equipment-torch-and-whistle",
  "C1F1-floor-security-equipment-emergency-exit-key-box",
  "C1F1-floor-security-role-floor-security-guard",
  "C1F1-floor-security-record-floor-entry-and-exit-log",
  "C1F1-floor-security-record-material-movement-gate-pass-floor-copy",
  "C1F1-floor-security-record-exit-and-aisle-check-sheet",
  "C1F1-floor-security-record-incident-note",
];

const gateReceptionIntercomReviewIds = [
  "commons-gate-reception-machine-intercom-and-telephone-set",
];

const gateReceptionCounterReviewIds = [
  "commons-gate-reception-equipment-reception-counter",
];

const gateReceptionWaitingBenchReviewIds = [
  "commons-gate-reception-equipment-visitor-waiting-bench",
];

const gateReceptionRegisterReviewIds = [
  "commons-gate-reception-equipment-visitor-register-book",
];

const gateReceptionSafetyKitReviewIds = [
  "commons-gate-reception-equipment-visitor-safety-kit-rack-vest-cap-ear-plugs-mask",
];

const gateReceptionLockerReviewIds = [
  "commons-gate-reception-equipment-locker-for-phones-and-bags",
];

const gateReceptionBoardReviewIds = [
  "commons-gate-reception-equipment-safety-induction-board",
];

const gateReceptionWaterReviewIds = [
  "commons-gate-reception-equipment-drinking-water-dispenser",
];

const gateReceptionRoleReviewIds = [
  "commons-gate-reception-role-gate-receptionist",
];

const gateReceptionEscortReviewIds = [
  "commons-gate-reception-role-visitor-escort",
];

const gateReceptionRecordReviewIds = [
  "commons-gate-reception-record-visitor-register",
  "commons-gate-reception-record-visitor-pass",
  "commons-gate-reception-record-safety-kit-issue-and-return-log",
  "commons-gate-reception-record-courier-and-parcel-register",
  "commons-gate-reception-record-induction-sign-off",
];

const gateReceptionReviewIds = [
  "commons-gate-reception-machine-visitor-pass-printer",
];

const gateReviewIds = [
  "commons-main-gate-equipment-torch",
  "commons-main-gate-equipment-fire-extinguisher-dry-powder",
  "commons-main-gate-equipment-key-cabinet",
  "commons-main-gate-role-security-supervisor",
  "commons-main-gate-role-security-guard-gate",
  "commons-main-gate-role-security-guard-perimeter",
  "commons-main-gate-role-visitor-reception-clerk",
  "commons-main-gate-role-vehicle-search-officer",
  "commons-main-gate-record-visitor-register",
  "commons-main-gate-record-gate-pass",
  "commons-main-gate-record-vehicle-entry-and-exit-log",
  "commons-main-gate-record-cctv-retention-log",
  "commons-main-gate-record-security-patrol-register",
  "commons-main-gate-record-incident-report",
];

const reviewIds = [
  "C23F1-floor-security-equipment-floor-entry-register",
  "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
  "C23F1-floor-security-machine-door-access-card-reader",
  "C23F1-floor-security-machine-two-way-radio-handset",
  "C23F1-floor-security-record-floor-entry-and-exit-log",
  "C23F1-floor-security-role-floor-security-guard",
  "C23F3-block-gate-and-security-machine-access-card-reader",
  "C23F3-block-gate-and-security-machine-cctv-camera",
  "C23F3-block-gate-and-security-machine-turnstile-with-pass-reader",
  "C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader",
  "C23F3-chemistry-lab-equipment-burette-and-stand",
  "C23F3-chemistry-lab-equipment-chemical-resistant-apron",
  "C23F3-chemistry-lab-equipment-eye-wash-station",
  "C23F3-chemistry-lab-equipment-glassware-set-titration",
  "C23F3-chemistry-lab-equipment-reagent-store-cabinet",
  "C23F3-chemistry-lab-equipment-safety-shower",
  "C23F3-chemistry-lab-equipment-sliding-room-door-with-staff-card-reader",
  "C23F3-chemistry-lab-equipment-spill-containment-tray",
  "C23F3-chemistry-lab-machine-analytical-balance-teaching",
  "C23F3-chemistry-lab-machine-drying-oven-teaching",
  "C23F3-chemistry-lab-machine-fume-hood",
  "C23F3-chemistry-lab-machine-hot-plate-stirrer",
  "C23F3-chemistry-lab-machine-ph-meter-teaching",
  "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
  "C23F3-chemistry-lab-record-chemical-incident-record",
  "C23F3-chemistry-lab-record-fume-hood-check-record",
  "C23F3-chemistry-lab-record-reagent-register",
  "C23F3-chemistry-lab-record-safety-data-sheet-file",
  "C23F3-chemistry-lab-record-student-practical-log-titration",
  "C23F3-chemistry-lab-role-chemistry-instructor",
  "C23F3-chemistry-lab-role-chemistry-lab-technician",
  "C23F3-floor-security-equipment-emergency-exit-key-box",
  "C23F3-floor-security-equipment-floor-entry-register",
  "C23F3-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
  "C23F3-floor-security-equipment-hand-held-metal-detector-floor",
  "C23F3-floor-security-equipment-torch-and-whistle",
  "C23F3-floor-security-machine-door-access-card-reader",
  "C23F3-floor-security-machine-two-way-radio-handset",
  "C23F3-floor-security-record-exit-and-aisle-check-sheet",
  "C23F3-floor-security-record-floor-entry-and-exit-log",
  "C23F3-floor-security-record-incident-note",
  "C23F3-floor-security-record-material-movement-gate-pass-floor-copy",
  "C23F3-floor-security-role-floor-security-guard",
  "commons-main-gate-equipment-gate-pass-book",
  "commons-main-gate-equipment-hand-held-metal-detector",
  "commons-main-gate-equipment-security-post-cabin",
  "commons-main-gate-equipment-under-vehicle-inspection-mirror",
  "commons-main-gate-equipment-visitor-register-book",
  "commons-main-gate-machine-boom-barrier",
  "commons-main-gate-machine-cctv-camera",
  "commons-main-gate-machine-visitor-pass-printer",
  "commons-main-gate-machine-walk-through-metal-detector",
  "C1F1-bale-receiving-machine-bale-weighing-platform",
  "C1F1-bale-receiving-equipment-clamp-truck",
  "C1F1-bale-receiving-equipment-bale-tag-and-ticket-book",
  "C1F1-bale-receiving-role-godown-supervisor",
  "C1F1-bale-receiving-role-bale-checker",
  "C1F1-bale-receiving-role-weighing-helper",
  ...receivingReviewIds,
  ...gateReviewIds,
  ...c1f1PostReviewIds,
  ...gateReceptionReviewIds,
  ...gateReceptionIntercomReviewIds,
  ...gateReceptionCounterReviewIds,
  ...gateReceptionWaitingBenchReviewIds,
  ...gateReceptionRegisterReviewIds,
  ...gateReceptionSafetyKitReviewIds,
  ...gateReceptionLockerReviewIds,
  ...gateReceptionBoardReviewIds,
  ...gateReceptionWaterReviewIds,
  ...gateReceptionRoleReviewIds,
  ...gateReceptionEscortReviewIds,
  ...gateReceptionRecordReviewIds,
];
const fixtureReviewIds = new Set([
  "commons-main-gate-equipment-gate-pass-book",
  "commons-main-gate-machine-boom-barrier",
  "commons-main-gate-equipment-security-post-cabin",
  "C23F1-floor-security-equipment-floor-entry-register",
  "C23F1-floor-security-equipment-guard-desk-and-wooden-chair-at-the-floor-entrance",
  "C23F1-floor-security-machine-door-access-card-reader",
  "C23F1-floor-security-machine-two-way-radio-handset",
  "C23F1-floor-security-record-floor-entry-and-exit-log",
  "C23F1-floor-security-role-floor-security-guard",
  "C23F3-block-gate-and-security-machine-access-card-reader",
  "C23F3-block-gate-and-security-machine-cctv-camera",
  "C23F3-block-gate-and-security-machine-turnstile-with-pass-reader",
  "C23F3-block-store-equipment-sliding-room-door-with-staff-card-reader",
  "C23F3-chemistry-lab-equipment-burette-and-stand",
  "C23F3-chemistry-lab-equipment-chemical-resistant-apron",
  "C23F3-chemistry-lab-equipment-glassware-set-titration",
  "C23F3-chemistry-lab-equipment-eye-wash-station",
  "C23F3-chemistry-lab-equipment-reagent-store-cabinet",
  "C23F3-chemistry-lab-equipment-safety-shower",
  "C23F3-chemistry-lab-equipment-sliding-room-door-with-staff-card-reader",
  "C23F3-chemistry-lab-equipment-spill-containment-tray",
  "C23F3-chemistry-lab-machine-analytical-balance-teaching",
  "C23F3-chemistry-lab-machine-drying-oven-teaching",
  "C23F3-chemistry-lab-machine-fume-hood",
  "C23F3-chemistry-lab-machine-hot-plate-stirrer",
  "C23F3-chemistry-lab-machine-ph-meter-teaching",
  "C23F3-chemistry-lab-machine-ultra-pure-water-purification-unit",
  "C23F3-chemistry-lab-record-chemical-incident-record",
  "C23F3-chemistry-lab-record-fume-hood-check-record",
  "C23F3-chemistry-lab-record-reagent-register",
  "C23F3-chemistry-lab-record-safety-data-sheet-file",
  "C23F3-chemistry-lab-role-chemistry-instructor",
  "C23F3-chemistry-lab-role-chemistry-lab-technician",
  "C23F3-chemistry-lab-record-student-practical-log-titration",
  "commons-main-gate-machine-walk-through-metal-detector",
  "commons-main-gate-machine-visitor-pass-printer",
  "commons-main-gate-machine-cctv-camera",
  "commons-main-gate-equipment-hand-held-metal-detector",
  "commons-main-gate-equipment-visitor-register-book",
  "commons-main-gate-equipment-under-vehicle-inspection-mirror",
  "C1F1-bale-receiving-machine-bale-weighing-platform",
  "C1F1-bale-receiving-equipment-clamp-truck",
  "C1F1-bale-receiving-equipment-bale-tag-and-ticket-book",
  "C1F1-bale-receiving-role-godown-supervisor",
  "C1F1-bale-receiving-role-bale-checker",
  "C1F1-bale-receiving-role-weighing-helper",
  ...receivingReviewIds,
  ...gateReviewIds,
  ...c1f1PostReviewIds,
  ...gateReceptionReviewIds,
  ...gateReceptionIntercomReviewIds,
  ...gateReceptionCounterReviewIds,
  ...gateReceptionWaitingBenchReviewIds,
  ...gateReceptionRegisterReviewIds,
  ...gateReceptionSafetyKitReviewIds,
  ...gateReceptionLockerReviewIds,
  ...gateReceptionBoardReviewIds,
  ...gateReceptionWaterReviewIds,
  ...gateReceptionRoleReviewIds,
  ...gateReceptionEscortReviewIds,
  ...gateReceptionRecordReviewIds,
]);

function reviewedObjects({ inventory }) {
  return (
    [...inventory.commons, ...inventory.campuses.flatMap((c) => c.floors)]
      .flatMap(({ objects }) => objects)
      // Keep these legacy evidence-fixture assertions focused on hand-written
      // reviews. Inventory-wide contextual reviews are checked separately.
      .filter(
        ({ id, review }) =>
          review &&
          reviewIds.includes(id) &&
          !review.evidence.includes("campus-guide-and-process-library"),
      )
      .sort((a, b) => reviewIds.indexOf(a.id) - reviewIds.indexOf(b.id))
  );
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "tour-status-object-review-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const registers = "docs/campus-register";
  await Promise.all([
    cp(join(project, registers), join(root, registers), { recursive: true }),
    mkdir(join(root, dirname(visitorEvidence)), { recursive: true }),
  ]);
  await Promise.all(
    [visitorEvidence, radioEvidence, roomEvidence].map((path) =>
      cp(join(project, path), join(root, path)),
    ),
  );
  await cp(join(project, spinningEvidence), join(root, spinningEvidence));
  return root;
}

test("audited object groups carry software evidence and outstanding comparisons", async () => {
  const snapshot = await statusInventory(project);
  assert.deepEqual(snapshot.errors, []);
  const reviewed = reviewedObjects(snapshot);
  assert.deepEqual(
    reviewed.map(({ id }) => id),
    reviewIds,
  );
  for (const object of reviewed) {
    const { review } = object;
    assert.deepEqual(Object.keys(review).sort(), [
      "comparison",
      "evidence",
      "reference",
      "software",
      "state",
    ]);
    assert.equal(new URL(review.reference.url).protocol, "https:");
    assert.ok(review.reference.name.trim() && review.reference.scope.trim());
    assert.match(review.software, /\S/);
    assert.match(review.comparison, /\S/);
    assert.match(review.evidence, /^docs\/evidence\/.+\.md#[a-z0-9-]+$/);
    assert.equal(object.status, undefined);
    assert.equal(object.accepted, undefined);
  }
  assert.match(
    reviewed.find(({ id }) => id.includes("guard-desk"))?.review.evidence,
    /#d01-guard-chair-/,
  );
  assert.match(
    reviewed.find(({ id }) => id.includes("block-store"))?.review.evidence,
    /d03-room-access\.md#block-store-door-software-check-30-december-2026/,
  );
  assert.match(
    reviewed.find(
      ({ id }) =>
        id.startsWith("C23F3-") && id.endsWith("floor-entry-register"),
    )?.review.evidence,
    /object-completion\.md#30-december-2026-c23f3-floor-security-register-software-review/,
  );
  assert.match(
    reviewed.find(
      ({ id }) =>
        id === "C23F3-floor-security-equipment-hand-held-metal-detector-floor",
    )?.review.evidence,
    /object-completion\.md#30-december-2026-c23f3-floor-security-hand-held-metal-detector-software-review/,
  );
  assert.match(
    reviewed.find(
      ({ id }) =>
        id === "C23F3-floor-security-equipment-hand-held-metal-detector-floor",
    )?.review.software,
    /C23F3E216/,
  );
  assert.match(
    reviewed.find(
      ({ id }) => id === "C23F3-floor-security-machine-door-access-card-reader",
    )?.review.evidence,
    /object-completion\.md#30-december-2026-c23f3-floor-security-card-reader-software-review/,
  );
  assert.match(
    reviewed.find(
      ({ id }) => id === "C23F3-floor-security-machine-two-way-radio-handset",
    )?.review.evidence,
    /object-completion\.md#30-december-2026-c23f3-floor-security-two-way-radio-software-review/,
  );
  assert.match(
    reviewed.find(
      ({ id }) => id === "C23F3-floor-security-machine-two-way-radio-handset",
    )?.review.software,
    /C23F3E215/,
  );
  assert.match(
    reviewed[3].review.evidence,
    /office-guard-post\.md#d01-training-call/,
  );
  assert.match(reviewed[3].review.software, /simulated reply/);
  assert.match(reviewed[4].review.software, /automatic practice row/);
});

test("C1F1 cleaner and receiving records carry their own review and Library route", async () => {
  const snapshot = await statusSnapshot(project);
  const lib = buildLibraryCache(snapshot);
  const floor = snapshot.inventory.campuses
    .find(({ slug }) => slug === "spinning")
    .floors.find(({ code }) => code === "C1F1");
  const libraryItem = (type, id) =>
    buildLibraryItemPayload({
      type,
      id,
      lib,
      posts: [],
      freeFloors: [],
      isAdmin: false,
    });
  const libraryFloor = libraryItem("floor", floor.code).item;
  const evidence = new Set();

  for (const [index, [suffix, title, detail]] of receivingGroups.entries()) {
    const id = receivingReviewIds[index];
    const object = floor.objects.find((group) => group.id === id);
    assert.equal(object.title, title);
    assert.equal(object.category, suffix.split("-")[0]);
    assert.equal(object.count, 1);
    assert.equal(object.basis, "register");
    assert.equal(object.section, "Bale receiving and weighing");
    assert.equal(object.target, "register");
    assert.equal(object.acceptance, undefined);
    if (detail) assert.equal(object.detail, detail);
    evidence.add(object.review.evidence);
    assert.deepEqual(objectProgress(object), {
      lane: "unverified",
      status: "Unverified",
    });

    const { item, breadcrumbs } = libraryItem("object", id);
    assert.deepEqual(item.object, object);
    assert.deepEqual(item.status, {
      lane: "unverified",
      status: "Unverified",
    });
    assert.ok(
      libraryFloor.objects.some((entry) => entry.id === id),
      id,
    );
    assert.equal(breadcrumbs.at(-2).href, "/library/floor/C1F1");
    const link = item.processes.find(
      ({ type, fromCode, toCode }) =>
        type === "register" && fromCode === "C1F1" && toCode === "C1F2",
    );
    assert.ok(link, id);
    const process = libraryItem("process", link.id).item;
    assert.equal(
      process.toFloor.title,
      "Incoming fibre inspection and quarantine",
    );
    assert.equal(process.fromFloor.code, floor.code);
  }
  assert.equal(evidence.size, receivingGroups.length);
});

test("missing evidence and anchors withdraw reviews and change the inventory revision", async (t) => {
  const root = await fixture(t);
  const baseline = await statusInventory(root);
  const path = join(root, radioEvidence);
  const before = await readFile(path, "utf8");
  await writeFile(
    path,
    before.replace("## D01 training call,", "## Renamed call,"),
  );
  const missingAnchor = await statusInventory(root);
  assert.deepEqual(missingAnchor.errors, []);
  assert.notEqual(missingAnchor.revision, baseline.revision);
  assert.deepEqual(
    reviewedObjects(missingAnchor).map(({ id }) => id),
    reviewIds.filter(
      (id) =>
        fixtureReviewIds.has(id) &&
        !id.startsWith("C23F1-floor-security-machine-two-way-radio-handset") &&
        !id.startsWith(
          "C23F1-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
        ) &&
        !id.startsWith("C23F3-floor-security-machine-two-way-radio-handset") &&
        !id.startsWith(
          "C23F3-floor-security-equipment-guard-desk-and-stool-at-the-floor-entrance",
        ) &&
        id !== "C23F3-floor-security-equipment-floor-entry-register" &&
        id !==
          "C23F3-floor-security-equipment-hand-held-metal-detector-floor" &&
        id !== "C23F3-floor-security-machine-door-access-card-reader",
    ),
  );
  await Promise.all(
    [visitorEvidence, roomEvidence, spinningEvidence].map((path) =>
      rm(join(root, path)),
    ),
  );
  const missingFiles = await statusInventory(root);
  assert.notEqual(missingFiles.revision, missingAnchor.revision);
  assert.deepEqual(reviewedObjects(missingFiles), []);
  await Promise.all(
    [visitorEvidence, radioEvidence, roomEvidence, spinningEvidence].map(
      (path) => cp(join(project, path), join(root, path)),
    ),
  );
  assert.equal((await statusInventory(root)).revision, baseline.revision);
});

test("missing, renamed, resized and ambiguous register groups cannot inherit D01 evidence", async (t) => {
  const root = await fixture(t);
  const path = join(root, registerPath);
  const register = JSON.parse(await readFile(path, "utf8"));
  const post = register.sections.find(({ id }) => id === "floor-security");
  post.records = post.records.filter(
    (name) => name !== "Floor entry and exit log",
  );
  post.people.find(({ role }) => role === "Floor security guard").count = 2;
  post.equipment.find(({ name }) => name === "Floor entry register").name +=
    "!";
  const reader = post.machines.find(
    ({ name }) => name === "Door access card reader",
  );
  post.machines.push({ ...reader });
  await writeFile(path, JSON.stringify(register));
  const changed = await statusInventory(root);
  assert.deepEqual(
    reviewedObjects(changed).map(({ id }) => id),
    [
      reviewIds[1],
      reviewIds[3],
      reviewIds[5],
      reviewIds[6],
      reviewIds[7],
      reviewIds[8],
      reviewIds[9],
      reviewIds[10],
      reviewIds[11],
      reviewIds[12],
      reviewIds[13],
      reviewIds[14],
      reviewIds[15],
      reviewIds[16],
      reviewIds[17],
      reviewIds[18],
      reviewIds[19],
      reviewIds[20],
      reviewIds[21],
      reviewIds[22],
      reviewIds[23],
      reviewIds[24],
      reviewIds[25],
      reviewIds[26],
      reviewIds[27],
      reviewIds[28],
      reviewIds[29],
      reviewIds[30],
      reviewIds[43],
      reviewIds[44],
      reviewIds[45],
      reviewIds[46],
      reviewIds[47],
      reviewIds[48],
      reviewIds[49],
      reviewIds[50],
      reviewIds[51],
      reviewIds[52],
      reviewIds[53],
      reviewIds[54],
      reviewIds[55],
      reviewIds[56],
      reviewIds[57],
      ...receivingReviewIds,
      ...gateReviewIds,
      ...c1f1PostReviewIds,

      ...gateReceptionReviewIds,

      ...gateReceptionIntercomReviewIds,
      ...gateReceptionCounterReviewIds,
      ...gateReceptionWaitingBenchReviewIds,
      ...gateReceptionRegisterReviewIds,
      ...gateReceptionSafetyKitReviewIds,
      ...gateReceptionLockerReviewIds,
      ...gateReceptionBoardReviewIds,
      ...gateReceptionWaterReviewIds,
      ...gateReceptionRoleReviewIds,
      ...gateReceptionEscortReviewIds,
      ...gateReceptionRecordReviewIds,
    ],
  );
  register.sections.push(post);
  await writeFile(path, JSON.stringify(register));
  const duplicate = await statusInventory(root);
  assert.ok(
    duplicate.errors.some((error) => error.includes("duplicate section IDs")),
  );
  assert.deepEqual(
    reviewedObjects(duplicate).map(({ id }) => id),
    [
      reviewIds[6],
      reviewIds[7],
      reviewIds[8],
      reviewIds[9],
      reviewIds[10],
      reviewIds[11],
      reviewIds[12],
      reviewIds[13],
      reviewIds[14],
      reviewIds[15],
      reviewIds[16],
      reviewIds[17],
      reviewIds[18],
      reviewIds[19],
      reviewIds[20],
      reviewIds[21],
      reviewIds[22],
      reviewIds[23],
      reviewIds[24],
      reviewIds[25],
      reviewIds[26],
      reviewIds[27],
      reviewIds[28],
      reviewIds[29],
      reviewIds[30],
      reviewIds[43],
      reviewIds[44],
      reviewIds[45],
      reviewIds[46],
      reviewIds[47],
      reviewIds[48],
      reviewIds[49],
      reviewIds[50],
      reviewIds[51],
      reviewIds[52],
      reviewIds[53],
      reviewIds[54],
      reviewIds[55],
      reviewIds[56],
      reviewIds[57],
      ...receivingReviewIds,
      ...gateReviewIds,

      ...c1f1PostReviewIds,

      ...gateReceptionReviewIds,

      ...gateReceptionIntercomReviewIds,
      ...gateReceptionCounterReviewIds,
      ...gateReceptionWaitingBenchReviewIds,
      ...gateReceptionRegisterReviewIds,
      ...gateReceptionSafetyKitReviewIds,
      ...gateReceptionLockerReviewIds,
      ...gateReceptionBoardReviewIds,
      ...gateReceptionWaterReviewIds,
      ...gateReceptionRoleReviewIds,
      ...gateReceptionEscortReviewIds,
      ...gateReceptionRecordReviewIds,
    ],
  );
  await rm(path);
  assert.deepEqual(
    reviewedObjects(await statusInventory(root)).map(({ id }) => id),
    [
      reviewIds[6],
      reviewIds[7],
      reviewIds[8],
      reviewIds[9],
      reviewIds[10],
      reviewIds[11],
      reviewIds[12],
      reviewIds[13],
      reviewIds[14],
      reviewIds[15],
      reviewIds[16],
      reviewIds[17],
      reviewIds[18],
      reviewIds[19],
      reviewIds[20],
      reviewIds[21],
      reviewIds[22],
      reviewIds[23],
      reviewIds[24],
      reviewIds[25],
      reviewIds[26],
      reviewIds[27],
      reviewIds[28],
      reviewIds[29],
      reviewIds[30],
      reviewIds[43],
      reviewIds[44],
      reviewIds[45],
      reviewIds[46],
      reviewIds[47],
      reviewIds[48],
      reviewIds[49],
      reviewIds[50],
      reviewIds[51],
      reviewIds[52],
      reviewIds[53],
      reviewIds[54],
      reviewIds[55],
      reviewIds[56],
      reviewIds[57],
      ...receivingReviewIds,
      ...gateReviewIds,

      ...c1f1PostReviewIds,

      ...gateReceptionReviewIds,

      ...gateReceptionIntercomReviewIds,
      ...gateReceptionCounterReviewIds,
      ...gateReceptionWaitingBenchReviewIds,
      ...gateReceptionRegisterReviewIds,
      ...gateReceptionSafetyKitReviewIds,
      ...gateReceptionLockerReviewIds,
      ...gateReceptionBoardReviewIds,
      ...gateReceptionWaterReviewIds,
      ...gateReceptionRoleReviewIds,
      ...gateReceptionEscortReviewIds,
      ...gateReceptionRecordReviewIds,
    ],
  );
});
