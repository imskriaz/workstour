import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMPUS_PLANS } from "../core/campus-plans.js";
import { fitSection } from "../core/section-fit.js";
import { footprintOf } from "../core/machine-footprints.js";
import { equipmentFootprintOf } from "../core/equipment-footprints.js";
import { layoutLine, LINE_HALL, lineHallOf } from "../core/line-layout.js";
import { SHELL, WORLD } from "../core/world.js";
import { BUYING_SURFACES } from "../core/buying-office-objects.js";

const BAY = { halfWidth: SHELL.hallHalfWidth, depth: 2 * SHELL.hallHalfDepth };
const sections = CAMPUS_PLANS.flatMap((plan) =>
  plan.sections.map((section) => ({ plan, section })),
);

test("every register machine has a footprint class", () => {
  const generic = sections.flatMap(({ plan, section }) =>
    (section.machines ?? [])
      .filter(([name]) => footprintOf(name).kind === "generic")
      .map(([name]) => `${plan.slug}: ${name}`),
  );
  assert.deepEqual(generic, []);
  // Spindle frames grow with their spindles; a teaching model does not.
  assert.ok(
    footprintOf("Ring frame, 1,200 spindles").length >
      footprintOf("Ring frame, 600 spindles").length + 20,
  );
  assert.ok(footprintOf("Ring spinning frame, teaching").length < 5);
  assert.ok(footprintOf("Laboratory steamer").length < 5);
  assert.equal(footprintOf("Hydro-extractor").kind, "washer");
  assert.equal(
    footprintOf("Compact spinning attachment (on ring frames)").length,
    0,
  );
});

test("a line is laid out whole, in its hall, clear of the walkway", () => {
  const H = LINE_HALL;
  for (const { plan, section } of sections) {
    const line = layoutLine(section.machines, BAY);
    if (!line) continue;
    const at = `${plan.slug}: ${section.name}`,
      rects = [];
    for (const [name, count] of section.machines) {
      const placed = line.groups.find((g) => g.name === name);
      if (footprintOf(name).length) assert.equal(placed.items.length, count);
    }
    for (const g of line.groups)
      for (const item of g.items) {
        const f = footprintOf(g.name),
          wx = (item.along === "x" ? f.length : f.width) / 2,
          wz = (item.along === "x" ? f.width : f.length) / 2;
        const r = {
          x0: item.x - wx,
          x1: item.x + wx,
          z0: item.z - wz,
          z1: item.z + wz,
        };
        assert.ok(r.x0 >= -line.width / 2 + H.sideAisle - 1e-6, at);
        assert.ok(r.x1 <= line.width / 2 - H.sideAisle + 1e-6, at);
        assert.ok(r.z1 <= BAY.depth - H.frontAisle + 1e-6, at);
        assert.ok(r.z0 >= -line.depth + H.endAisle - 1e-6, at);
        assert.ok(
          r.x1 <= -H.aisle / 2 + 1e-6 || r.x0 >= H.aisle / 2 - 1e-6,
          at,
        );
        for (const o of rects)
          assert.ok(
            r.x1 <= o.x0 + 1e-6 ||
              r.x0 >= o.x1 - 1e-6 ||
              r.z1 <= o.z0 + 1e-6 ||
              r.z0 >= o.z1 - 1e-6,
            `${at}: ${g.name} overlaps`,
          );
        rects.push(r);
      }
  }
});

test("a line that outgrows its bay gets a line hall, and only on the ground", () => {
  let halls = 0;
  for (const { plan, section } of sections) {
    const line = layoutLine(section.machines, BAY);
    if (!line || line.fitsBay) continue;
    // A storey cannot grow a hall behind it; such a line belongs on the ground.
    assert.ok(
      fitSection(section, plan.slug).ground,
      `${plan.slug}: ${section.name} is stacked but outgrows its bay`,
    );
  }
  for (const b of WORLD.buildings.filter((b) => b.line && !b.stackedLine)) {
    halls++;
    assert.equal(b.first, b.last, b.name);
    assert.equal(b.shell.hallNorth, SHELL.hallHalfDepth + b.line.depth);
    assert.ok(b.shell.halfWidth >= b.line.width / 2, b.name);
    assert.equal(b.form.hall.z0, -b.shell.hallNorth);
  }
  // The ring frames stand in the spinning shed, in their own band.
  const ring = WORLD.buildings
    .flatMap((b) => b.line?.groups ?? [])
    .find((g) => g.section === "ring-spinning");
  assert.ok(ring, "the ring frames stand in a line hall");
  assert.equal(ring.items.length, 25, "all 25 ring frames of the register");
  assert.ok(halls >= 40, `${halls} line halls`);
});

test("buildings, line halls and roads keep clear of each other", () => {
  for (const campus of WORLD.campuses.slice(1)) {
    const boxes = campus.buildings.map((id) => {
      const b = WORLD.buildings[id - 1];
      return {
        b,
        x0: b.x - b.shell.halfWidth,
        x1: b.x + b.shell.halfWidth,
        z0: b.z - b.shell.north,
        z1: b.z + b.shell.south,
      };
    });
    for (const [i, p] of boxes.entries()) {
      for (const q of boxes.slice(i + 1))
        assert.ok(
          p.x1 <= q.x0 || p.x0 >= q.x1 || p.z1 <= q.z0 || p.z0 >= q.z1,
          `${campus.slug}: ${p.b.short} and ${q.b.short} overlap`,
        );
      // Paved widths from src/campus-world.js: cross roads 7 m, east-west
      // roads 11 m. A building's own landing meets the road in front of it.
      for (const x of campus.roads.northSouth)
        assert.ok(
          x + 3.5 <= p.x0 || x - 3.5 >= p.x1,
          `${campus.slug}: a cross road runs through ${p.b.short}`,
        );
      for (const z of campus.roads.eastWest)
        if (z !== p.b.z + SHELL.road)
          assert.ok(
            z + 5.5 <= p.z0 || z - 5.5 >= p.z1,
            `${campus.slug}: a road runs through ${p.b.short}`,
          );
      assert.ok(campus.roads.eastWest.includes(p.b.z + SHELL.road));
      assert.ok(p.x0 > campus.bounds.x0 && p.x1 < campus.bounds.x1);
      assert.ok(p.z0 > campus.bounds.z0 && p.z1 < campus.bounds.z1);
    }
  }
});

test("a widened campus keeps its gate and roads on round centimetres", async () => {
  // The browser and the catalogue reach the gate by different arithmetic; an
  // unrounded sum such as -127.80000000000001 makes them disagree.
  const cm = (v) => v === +v.toFixed(2);
  for (const campus of WORLD.campuses.filter((c) => c.gate)) {
    for (const v of [campus.gate.x, campus.gate.z])
      assert.ok(cm(v), `${campus.slug} gate ${v}`);
    for (const v of campus.roads?.northSouth ?? [])
      assert.ok(cm(v), `${campus.slug} road ${v}`);
    // The visitor arrives at the gate's approach: gate plus the gate lane.
    const { siteOf } = await import("../shared/site.js");
    const approach = siteOf(campus.slug).entryApproach;
    for (const v of [approach.x, approach.z])
      assert.ok(cm(v), `${campus.slug} entry approach ${v}`);
  }
});

test("every line-hall machine stands in its hall, in the building's frame", async () => {
  // Checked in building coordinates, not the hall's own: a machine drawn
  // from the hall frame without its offset once stood 13 m south of its
  // place.
  const { lineHallOf } = await import("../core/line-layout.js");
  let halls = 0;
  for (const d of WORLD.buildings.filter((b) => b.line)) {
    const hall = lineHallOf(d);
    halls++;
    for (const g of hall.groups)
      for (const i of g.items) {
        const wz = i.along === "x" ? g.width : g.length,
          wx = i.along === "x" ? g.length : g.width,
          at = `${d.short} ${g.name} at ${i.x}, ${i.z}`;
        assert.ok(
          i.z + wz / 2 <= hall.front - LINE_HALL.frontAisle + 1e-6,
          `${at} blocks the front aisle`,
        );
        assert.ok(i.z - wz / 2 >= hall.north, `${at} passes the north wall`);
        assert.ok(
          Math.abs(i.x) + wx / 2 <= hall.half,
          `${at} passes a side wall`,
        );
      }
  }
  assert.ok(halls >= 40);
});

test("a production hall is one open floor, left by its walkway", async () => {
  const { lineHallOf } = await import("../core/line-layout.js");
  const { siteOf } = await import("../shared/site.js");
  let wide = 0;
  for (const campus of WORLD.campuses.filter((c) => c.gate)) {
    const site = siteOf(campus.slug);
    for (const d of site.buildings.filter((b) => b.line)) {
      const hall = lineHallOf(d),
        { surface, routeTo } = site.walk;
      assert.equal(surface(d.x, d.z + hall.north + 1, 0, new Map()), 0);
      assert.equal(surface(d.x, d.z + hall.back, 0, new Map()), 0);
      // Beside the standard storey there is no wall: it is the hall's floor.
      if (hall.half > hall.bayHalf + 1) {
        wide++;
        const x = d.x + (hall.bayHalf + hall.half) / 2;
        assert.equal(surface(x, d.z, 0, new Map()), 0, `${d.short} side`);
      }
      // Leaving for its own floor's door starts on the walkway.
      const floor = site.floors.find((f) => f.id === d.first);
      const route = routeTo(
        { x: d.x + hall.half - 4, y: 0, z: d.z + hall.north + 3 },
        floor.id,
        [floor.id],
      );
      assert.ok(route.length, `${d.short} has a way out`);
      assert.match(
        route[1]?.key ?? "",
        /\/0\/(line|in)$/,
        `${d.short} leaves by the walkway`,
      );
    }
  }
  assert.ok(wide > 0);
});

test("every node of a route inside a production hall is on its floor", async () => {
  const { siteOf } = await import("../shared/site.js");
  for (const campus of WORLD.campuses.filter((c) => c.gate)) {
    const site = siteOf(campus.slug);
    for (const d of site.buildings.filter((b) => b.line)) {
      const from = { x: d.x + 3, y: 0, z: d.z - d.shell.hallNorth + 1 };
      for (const n of site.walk.routeTo(from, d.first, [d.first]))
        assert.ok(
          n.z >= d.z - d.shell.hallNorth + 0.5,
          `${d.short}: a route leads through the far wall`,
        );
    }
  }
});

test("a production hall's crew are the register's, each beside the line", async () => {
  const { lineHallOf } = await import("../core/line-layout.js");
  const { lineCrewPosts } = await import("../shared/line-crew.js");
  const { floorDetail } = await import("../server/floors.js");
  const { jobName } = await import("../shared/workspaces.js");
  const { cardFor } = await import("../core/identity.js");
  for (const d of WORLD.buildings.filter((b) => b.line)) {
    const f = floorDetail(d.first),
      hall = lineHallOf(d),
      posts = lineCrewPosts(f);
    assert.equal(f.programme, "line", d.short);
    // No teaching models: the floor's machines are the line's own groups.
    assert.deepEqual(
      f.equipment,
      d.line.groups.filter((g) => g.coded !== false).map((g) => g.name),
    );
    assert.equal(
      posts.length,
      f.crew.reduce((n, r) => n + r.count, 0),
      `${d.short}: everyone on the register is placed`,
    );
    // Nobody stands on anybody else: 15 minders of one machine once shared
    // three places.
    for (const [i, p] of posts.entries())
      for (const q of posts.slice(i + 1))
        assert.ok(
          Math.hypot(p.x - q.x, p.z - q.z) >= 0.9,
          `${d.short}: ${p.role} and ${q.role} share ${p.x}, ${p.z}`,
        );
    for (const p of posts) {
      const at = `${d.short}: ${p.role} at ${p.x}, ${p.z}`;
      assert.equal(jobName(f, "crew", p.index), p.role, at);
      // Each carries an ID card the park issues; a missing one stopped the
      // floor loading.
      assert.ok(cardFor({ job: "crew", badge: p.card }).colour, at);
      // Nobody stands on the walkway from the floor door.
      assert.ok(Math.abs(p.x) >= LINE_HALL.aisle / 2, `${at} on the walkway`);
      assert.ok(Math.abs(p.x) < hall.half - 0.3, `${at} outside the hall`);
      assert.ok(p.z > hall.north + 0.3 && p.z < hall.front - 0.3, at);
      for (const g of hall.groups)
        for (const i of g.items) {
          const wx = (i.along === "x" ? g.length : g.width) / 2,
            wz = (i.along === "x" ? g.width : g.length) / 2;
          assert.ok(
            Math.abs(p.x - i.x) >= wx + 0.25 ||
              Math.abs(p.z - i.z) >= wz + 0.25,
            `${at} stands inside a ${g.name}`,
          );
        }
    }
  }
});

test("names that fooled the footprint patterns keep their reviewed class", () => {
  // Each was once sized as something else: a label loom as a laboratory
  // model, a vacuum cleaner as a bale opener, a hand calender as a 28 m
  // range, a carton scale as a truck, a smoke detector as floor equipment.
  const reviewed = {
    "Jacquard label loom (Muller NG3 or NFMJ type)": "loom",
    "Label printer": "printer",
    "Hand calender": "hand-machine",
    Calender: "calender",
    "Line-shaft drive motor": "fixture",
    "Pirn winding machine (hand-turned)": "hand-machine",
    "Tearing line (six wire cylinders)": "range",
    "Automatic reeling machine (about 400 ends)": "spinning-frame",
    "Needle loom, pre-needling and main needling": "needle-loom",
    "Elastic needle loom": "loom",
    "Woollen card with condenser": "woollen-card",
    "Ring frame (worsted)": "wool-ring",
    "Web dryer": "conveyor-dryer",
    "Weighing scale (cartons)": "instrument",
    "Microwave oven, staff": "fixture",
    "Spin beam with metering pumps": "extrusion",
    "Film slitter-rewinder": "converter",
    "Smoke detector, laboratory": "ceiling",
    "Industrial vacuum cleaner": "hand-machine",
    "Pressure washer": "hand-machine",
    "Metal detector (conveyor)": "attachment",
    "Material trolley": "handling",
    "Hydro-extractor": "washer",
  };
  for (const [name, kind] of Object.entries(reviewed))
    assert.equal(footprintOf(name).kind, kind, name);
});

test("ring frames and cards take the maker's recorded size", () => {
  // Rieter G 38: spindles / 2 x 70 mm + 4.18 m endstock; Rieter C 81.
  const ring = footprintOf("Ring frame, 1,200 spindles");
  assert.equal(ring.length, 46.18);
  assert.equal(ring.width, 1.062);
  assert.equal(ring.basis, "maker");
  assert.equal(footprintOf("Card (C 81)").length, 3.44);
  assert.equal(footprintOf("Speed frame").basis, "design");
});

test("grown campuses stay clear of each other and of the park's trunk roads", async () => {
  const { parkOrigins, parkRoads } = await import("../core/park-region.js");
  // No trunk road crosses a campus: a regional route would drive through
  // the site and meet its gate from inside.
  const known = new Set();
  const rects = WORLD.campuses
    .filter((c) => parkOrigins[c.slug] && c.bounds)
    .map((c) => {
      const [ox, oz] = parkOrigins[c.slug],
        b = c.bounds;
      return {
        slug: c.slug,
        x0: ox + b.x0,
        x1: ox + b.x1,
        z0: oz + b.z0,
        z1: oz + b.z1,
      };
    });
  assert.equal(rects.length, 21);
  for (const a of rects)
    for (const b of rects)
      if (a.slug < b.slug)
        assert.ok(
          !(a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1),
          `${a.slug} overlaps ${b.slug}`,
        );
  const crossed = new Set();
  for (const road of parkRoads)
    for (let i = 1; i < road.length; i++) {
      const [ax, az] = road[i - 1],
        [bx, bz] = road[i],
        n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n,
          z = az + ((bz - az) * k) / n;
        // A road's centre line and half its 8 m width.
        for (const r of rects)
          if (x > r.x0 - 4 && x < r.x1 + 4 && z > r.z0 - 4 && z < r.z1 + 4)
            crossed.add(r.slug);
      }
    }
  for (const slug of crossed)
    assert.ok(known.has(slug), `a trunk road crosses ${slug}`);
});

test("a wider line building does not take a footbridge from its neighbours", async () => {
  // Counts from the layout before line halls. A widened column once moved a
  // stacked building 3.9 m out and dropped a 16 m bridge over the middle road.
  const { siteOf } = await import("../shared/site.js");
  const expected = {
    "accessories-estate": 2,
    "knit-composite": 2,
    "woven-garments-washing": 2,
    "intimates-socks": 2,
    "testing-laboratory": 4,
    "embroidery-printing": 1,
  };
  for (const campus of WORLD.campuses.filter(
    (c) => c.gate && c.slug !== "park",
  ))
    assert.equal(
      siteOf(campus.slug).walk.bridges.length,
      expected[campus.slug] ?? 0,
      campus.slug,
    );
});

test("the buying office and sample room each install their own crew and equipment", async () => {
  const { lineCrewPosts } = await import("../shared/line-crew.js"),
    { floorDetail } = await import("../server/floors.js"),
    { registerSections } = await import("../server/register-sections.js");
  for (const [work, code, level, family, count] of [
    ["merchandising", "C23F2", 0, "control", 17],
    ["sample-room", "C23F6", 1, "sew", 5],
  ]) {
    const floor = WORLD.floorAtSection(`buying-office/${work}`),
      f = floorDetail(floor.id),
      building = WORLD.buildings[f.division - 1],
      register = registerSections(f),
      posts = lineCrewPosts(f),
      hall = lineHallOf(building, f);
    assert.equal(floor.campus, WORLD.arrival.id);
    assert.equal(f.code, code);
    assert.equal(f.level, level);
    assert.equal(f.family, family);
    assert.equal(building.form.profile, "office");
    assert.equal(f.doorPost.id, "floor-security");
    assert.equal(register.length, count);
    f.crew.forEach((role, index) => {
      assert.equal(
        posts.filter((post) => post.index === index).length,
        role.count,
        role.role,
      );
    });
    const floorItems = register.flatMap((section) => [
      ...section.machines
        .filter(({ name }) => footprintOf(name).length)
        .map(({ name, count }) => [section.id, name, count, false]),
      ...section.equipment
        .filter(({ name }) => equipmentFootprintOf(name).length)
        .map(({ name, count }) => [section.id, name, count, true]),
    ]);
    const meetingRoom = register.find(({ id }) => id === "meeting-rooms");
    // The supporting furniture is placed separately from coded equipment.
    const surfaces = level === 0 ? BUYING_SURFACES : [];
    assert.deepEqual(
      hall.groups
        .filter((g) => g.coded === false)
        .map((g) => g.name)
        .sort(),
      surfaces.map((s) => s.name).sort(),
    );
    for (const { section, name, positions } of surfaces)
      floorItems.push([section, name, positions.length, true]);
    for (const { name, count } of meetingRoom?.equipment ?? [])
      if (["Meeting chair", "Whiteboard"].includes(name))
        floorItems.push([meetingRoom.id, name, count, true]);
    if (level === 1)
      floorItems.push(
        ["sample-room", "Pressing iron, steam", 4, true],
        ["sample-room", "Sample tag", 1, true],
        ["sample-room", "Fire extinguisher, CO2", 2, true],
      );
    assert.deepEqual(
      hall.groups
        .map((group) => [
          group.section,
          group.name,
          group.items.length,
          Boolean(group.equipment),
        ])
        .sort(),
      floorItems.sort(),
    );
    assert.ok(
      hall.groups.every(({ items }) =>
        items.every(
          ({ x, z }) =>
            Math.abs(x) <= hall.half && z >= hall.north && z <= hall.front,
        ),
      ),
    );
    assert.ok(f.explain.includes(level ? "Fit staff" : "Reception"));
    assert.ok(level ? hall.partitions.length : hall.rooms.length === 3);
    const sampleWork = hall.groups.filter(
      ({ section }) => section === "sample-room",
    );
    if (level === 0) assert.deepEqual(sampleWork, []);
    else
      assert.deepEqual(
        sampleWork.map(({ name }) => name),
        [
          "Cutting table",
          "Sample cutting machine, band knife",
          "Single-needle lockstitch sewing head",
          "Overlock machine",
          "Button attaching machine",
          "Pressing iron, steam",
          "Sample tag",
          "Fire extinguisher, CO2",
          "Sample rack",
        ],
      );
  }
});

test("the footprint table holds no control characters", async () => {
  // A backspace written where a pattern needed \b left two patterns dead.
  const { readFile } = await import("node:fs/promises");
  const text = await readFile(
    new URL("../core/machine-footprints.js", import.meta.url),
    "utf8",
  );
  const control = [...text].filter((c) => {
    const n = c.charCodeAt(0);
    return n < 32 && n !== 9 && n !== 10 && n !== 13;
  });
  assert.deepEqual(control, []);
});
