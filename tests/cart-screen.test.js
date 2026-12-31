import test from "node:test";
import assert from "node:assert/strict";
import { CAMPUSES, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { regionalRoute } from "../shared/region-road.js";
import { campusPlan, parkPlan, tripBounds } from "../src/cart-map-plan.js";
import {
  MIN_TEXT,
  ROOFS,
  INK,
  NAME_INK,
  WHITE,
  CREAM,
} from "../src/cart-screen-style.js";
import { keyAt, screenLayout, paintScreen } from "../src/cart-screen.js";
import { lookAside } from "../src/look-aside.js";
import { passengerDisplay } from "../shared/cart-console.js";
import { siteOf } from "../shared/site.js";

const aspect = passengerDisplay.width / passengerDisplay.height,
  middle = ({ cell }) => [cell.x + cell.width / 2, cell.y + cell.height / 2];

const pressable = (laid, slug) => {
  for (const item of laid) {
    assert.equal(
      keyAt(laid, ...middle(item), aspect),
      item,
      slug + " " + item.key,
    );
    const { x, y, width, height } = item.cell;
    assert.ok(
      x >= -1e-9 && y >= 0 && x + width <= 1 + 1e-9 && y + height <= 1 + 1e-9,
      `${slug}: ${item.key} runs off the screen`,
    );
  }
};

test("on every campus a press on the map is taken as the building or the floor under it", () => {
  for (const { slug } of CAMPUSES) {
    const site = siteOf(slug),
      plan = campusPlan(site, site.buildings),
      zoom = ["zoom/park", "Whole park"],
      plain = screenLayout({ plan, zoom }, aspect);
    assert.equal(plain.length, site.buildings.length + 2);
    pressable(plain, slug);
    // With a building's floors open, each floor answers, and so does the
    // building they belong to.
    for (const building of site.buildings) {
      const of = "dept/" + building.id,
        keys = Array.from({ length: building.last - building.first + 1 }).map(
          (_, i) => ["floor/" + (building.first + i), "F" + i, "key", "Floor"],
        ),
        laid = screenLayout({ plan, zoom, floors: { of, keys } }, aspect);
      pressable(laid, slug);
      assert.ok(laid.some((item) => item.key === zoom[0]));
      const label = laid.filter(
          ({ key }) => key.startsWith("floor/") && key !== "floor/0",
        ),
        own = laid.find(({ key }) => key === of);
      assert.ok(own, `${slug}: ${of} is hidden by its own floors`);
      assert.equal(label.length, keys.length);
    }
  }
});

test("on the map of the park a press on a campus is taken as that campus", () => {
  const laid = screenLayout(
    { plan: parkPlan(), zoom: ["zoom/campus", "This campus"] },
    aspect,
  );
  assert.equal(laid.length, PUBLIC_CAMPUSES.length + 1);
  pressable(laid, "park");
});

test("the map of a trip shows its whole road and both campuses", () => {
  const plan = parkPlan();
  for (const { slug: from } of PUBLIC_CAMPUSES)
    for (const { slug: to } of PUBLIC_CAMPUSES) {
      if (from === to) continue;
      const { points } = regionalRoute(from, to),
        laid = screenLayout(
          {
            plan,
            shown: tripBounds(points),
            zoom: ["zoom/park", "Whole park"],
          },
          aspect,
        );
      pressable(laid, from);
      for (const p of laid)
        assert.ok(
          !laid.some((q) => p !== q && intersects(p.cell, q.cell)),
          from + " to " + to + " overlaps " + p.key,
        );
      for (const slug of [from, to])
        assert.ok(
          laid.some(({ key }) => key === "campus/" + slug),
          `${slug} is off the map of the trip ${from} to ${to}`,
        );
    }
});

test("a press just beside a building is meant for it; one on open ground is nothing", () => {
  const laid = [
    {
      key: "a",
      place: true,
      cell: { x: 0.2, y: 0.2, width: 0.05, height: 0.05 },
    },
    {
      key: "b",
      place: true,
      cell: { x: 0.28, y: 0.2, width: 0.05, height: 0.05 },
    },
  ];
  assert.equal(keyAt(laid, 0.26, 0.22, aspect).key, "a");
  assert.equal(keyAt(laid, 0.275, 0.22, aspect).key, "b");
  assert.equal(keyAt(laid, 0.6, 0.6, aspect), null);
});

test("a conversation turns the visitor only as far as the panel asks", () => {
  // A wide view: the panel is in the corner and the person stands clear.
  assert.deepEqual(lookAside({ left: 760, right: 1140, top: 288 }, 1152, 720), {
    yaw: 0,
    pitch: 0,
  });
  // A low one: the person moves to the left of the panel.
  const low = lookAside({ left: 306, right: 686, top: 136 }, 844, 390);
  assert.ok(low.yaw < 0 && low.pitch === 0);
  // An upright phone: the person moves above it.
  const tall = lookAside({ left: 12, right: 378, top: 336 }, 390, 844);
  assert.ok(tall.yaw === 0 && tall.pitch < 0);
});

const W = 1152,
  H = Math.round(W / aspect);
const intersects = (a, b) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;
const onGlass = ({ x, y, width, height }) =>
  x >= 0 && y >= 0 && x + width <= W && y + height <= H;
const scaled = ({ x, y, width, height }) => ({
  x: x * W,
  y: y * H,
  width: width * W,
  height: height * H,
});

// Record the actual fills and text, including temporary fonts for measurement.
function record(view) {
  const layout = screenLayout(view, W / H),
    rects = [],
    words = [],
    names = [];
  let style, px, box, puck;
  const c = {
    set font(value) {
      style = value;
      px = Number(/([\d.]+)px/.exec(value)[1]);
      assert.ok(px >= W * MIN_TEXT, value);
    },
    get font() {
      return style;
    },
    measureText(s) {
      return { width: 0.55 * px * s.length };
    },
    fillText(s, x, y) {
      const { width } = this.measureText(s);
      const text = {
        s,
        x: this.textAlign === "center" ? x - width / 2 : x,
        y: y - px / 2,
        width,
        height: px,
      };
      assert.ok(onGlass(text), s + " outside screen");
      words.push(text);
      if (
        this.fillStyle === NAME_INK &&
        this.textAlign === "center" &&
        !layout.some((p) => p.code === s)
      )
        names.push(text);
    },
    beginPath() {
      box = null;
    },
    roundRect(x, y, width, height) {
      box = { x, y, width, height };
    },
    fill() {
      if (box) rects.push({ ...box, fill: this.fillStyle });
    },
    arc(x, y, r) {
      if (r > W * 0.02)
        puck = { x: x - r, y: y - r, width: 2 * r, height: 2 * r };
    },
    fillRect() {},
    strokeText() {},
    closePath() {},
    stroke() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    moveTo() {},
    lineTo() {},
  };
  paintScreen(c, W, H, view, layout);
  const panels = rects.filter((b) => b.fill === INK && b.height > H * 0.09),
    places = layout.filter((p) => p.place);
  assert.ok(
    panels.length >=
      1 + Number(!!view.zoom) + Number(Number.isFinite(view.left)),
  );
  for (const panel of panels) {
    assert.ok(onGlass(panel));
    for (const p of places) {
      const [x, y] = middle(p);
      assert.ok(
        !intersects(panel, { x: x * W, y: y * H, width: 0, height: 0 }),
        p.key + " behind panel",
      );
    }
  }
  for (const p of layout) {
    if (!p.code) continue;
    const cell = scaled(p.cell);
    assert.ok(
      words.some((t) => t.s === p.code && intersects(cell, t)),
      p.key + " lost code " + p.code,
    );
    if (p.card) assert.ok(p.cell.height >= 0.115);
  }
  const card = layout.find((p) => p.card)?.card;
  if (card) {
    const outer = scaled(card);
    assert.ok(onGlass(outer));
    assert.ok(panels.slice(0, 2).every((b) => !intersects(b, outer)));
    assert.ok(layout.some((p) => p.key === view.floors.of));
  }
  return { words, names, panels, places, card: card && scaled(card), puck };
}

test("readable codes and clear controls on every campus and every open floor card", () => {
  assert.ok(MIN_TEXT >= 0.024);
  for (const { slug } of CAMPUSES) {
    const site = siteOf(slug),
      plan = campusPlan(site, site.buildings),
      view = {
        plan,
        title: "Where to?",
        zoom: ["zoom/park", "Whole park"],
        live: {
          pose: { ...site.gate, z: site.roads.eastWest.at(-1), heading: 0 },
          route: [],
          open: (k) => !k.endsWith("2"),
        },
      };
    const plain = record(view);
    assert.equal(plain.places.length, site.buildings.length + 1);
    const { x0, x1, z0, z1 } = site.bounds;
    for (const [start, end] of plan.roads) {
      if (end.z > z1) {
        assert.equal(end.x, site.gate.x);
        assert.equal(start.z, site.roads.eastWest.at(-1));
      } else if (start.z === end.z) {
        assert.deepEqual([start.x, end.x], [x0, x1]);
      } else {
        assert.deepEqual([start.z, end.z], [z0, z1]);
      }
    }
    for (const b of site.buildings) {
      const of = "dept/" + b.id,
        keys = site.floors
          .filter((f) => f.division === b.id)
          .map((f, i) => [
            "floor/" + f.id,
            f.code,
            i % 2 ? "on" : "locked",
            f.name,
          ]);
      assert.equal(keys.length, b.last - b.first + 1);
      const { card, puck } = record({
        ...view,
        title: "Which floor?",
        floors: { of, keys },
        live: { ...view.live, goal: of },
      });
      if (slug === "visitor-centre" && b === site.buildings[0])
        assert.ok(!intersects(puck, card));
    }
  }
});

test("park names clear each other, markers and panels, and the parked car leaves OF readable", () => {
  const view = {
    plan: parkPlan(),
    title: "Which campus?",
    zoom: ["zoom/campus", "This campus"],
    live: {
      pose: { x: 3700, z: 1100, heading: 0 },
      here: "campus/visitor-centre",
      route: [],
      open: () => true,
    },
  };
  const { names, places, panels, puck } = record(view);
  assert.equal(places.length, PUBLIC_CAMPUSES.length);
  assert.ok(names.length > 0);
  const taken = [...panels, puck, ...places.map((p) => scaled(p.cell))];
  for (const name of names) {
    assert.ok(!taken.some((t) => intersects(name, t)), name.s);
    taken.push(name);
  }
  assert.ok(
    !intersects(
      puck,
      scaled(places.find((p) => p.key === view.live.here).cell),
    ),
  );
});

test("the code of the campus a trip starts from stays clear of the car", () => {
  const { points } = regionalRoute("visitor-centre", "commission-dye-house"),
    { words, puck } = record({
      plan: parkPlan(),
      shown: tripBounds(points),
      title: "To Commission dyeing",
      zoom: ["zoom/park", "Whole park"],
      live: {
        pose: { ...points[0], heading: 0 },
        route: points,
        here: "campus/visitor-centre",
        goal: "campus/commission-dye-house",
        open: () => true,
      },
    });
  const code = words.find(({ s }) => s === "OF");
  assert.ok(code && !intersects(code, puck));
});

test("the trip and park views fit a long destination and show kilometres remaining", () => {
  const { points } = regionalRoute("visitor-centre", "commission-dye-house"),
    mid = Math.floor(points.length / 2),
    live = {
      pose: { ...points[mid], heading: 0 },
      route: points.slice(mid + 1),
      behind: points.slice(0, mid + 1),
      goal: "campus/commission-dye-house",
      open: () => true,
    };
  for (const shown of [tripBounds(points), undefined]) {
    const { words, panels } = record({
      plan: parkPlan(),
      shown,
      live,
      title: "To " + "W".repeat(120),
      left: 3220,
      zoom: shown ? ["zoom/park", "Whole park"] : ["zoom/trip", "This trip"],
    });
    const title = words.find((t) => t.s.startsWith("To "));
    assert.ok(title.s.endsWith("…"));
    assert.ok(title.x + title.width <= panels[0].x + panels[0].width);
    assert.ok(!intersects(panels[0], panels[1]));
    assert.ok(words.some((t) => t.s === "3.2 km"));
  }
});

test("dashboard text has at least 4.5:1 contrast", () => {
  function luminance(hex) {
    const [r, g, b] = hex
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const v = parseInt(pair, 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  }
  for (const { fill, ink } of [
    ...Object.values(ROOFS),
    { fill: INK, ink: WHITE },
    { fill: INK, ink: CREAM },
    { fill: "#30535e", ink: WHITE },
  ]) {
    const a = luminance(fill),
      b = luminance(ink);
    assert.ok(
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
      fill + " " + ink,
    );
  }
});
