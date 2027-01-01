import assert from "node:assert/strict";
import test from "node:test";
import {
  SECTOR_CLUSTER,
  SECTORS,
  sectorOf,
  visitCluster,
  visitClusters,
  visitPath,
} from "../core/visit-clusters.js";
import { FLOORS, PUBLIC_CAMPUSES } from "../shared/campus.js";
import { campusCenter, createCampusTour, WHOLE } from "../src/campus-tour.js";
import { createMapSearch } from "../src/map-search-index.js";

test("the sector directory identifies sectors consistently and opens only live ones", () => {
  const slugs = SECTORS.map(({ slug }) => slug);
  const codes = SECTORS.map(({ code }) => code.toLowerCase());
  assert.equal(new Set(slugs).size, SECTORS.length);
  assert.equal(new Set(codes).size, SECTORS.length);
  assert.deepEqual(
    visitClusters,
    SECTORS.filter(({ planned }) => !planned),
  );
  assert.equal(sectorOf("textile-garment"), SECTOR_CLUSTER);
  assert.equal(SECTOR_CLUSTER.motif, "weave");
  assert.equal(sectorOf("unlisted-sector"), undefined);

  for (const sector of SECTORS) {
    assert.match(sector.slug, /^[a-z\d-]+$/);
    assert.match(sector.code, /^CL-\d+$/);
    assert.ok(sector.title.trim(), sector.slug);
    assert.ok(sector.description.trim(), sector.slug);
    assert.equal(sectorOf(sector.slug), sector);
    const reachable = sector.planned ? undefined : sector;
    assert.equal(visitCluster(visitPath(sector)), reachable);
    assert.equal(visitCluster(`/visit/${sector.slug}/`), reachable);
  }
});

const hold = 96;
const glide = 96;

function fakeTour(t, allowed) {
  const page = new EventTarget();
  page.hidden = false;
  let clock = 0;
  let nextId = 0;
  const frames = new Map();
  const globals = {
    document: page,
    requestAnimationFrame(callback) {
      frames.set(++nextId, callback);
      return nextId;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  };
  const descriptors = Object.keys(globals).map((key) => [
    key,
    Object.getOwnPropertyDescriptor(globalThis, key),
  ]);
  let tour;
  t.after(() => {
    try {
      tour?.dispose();
    } finally {
      for (const [key, descriptor] of descriptors) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    }
  });
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }

  const wholePark = [0, 0, 12000];
  const poseOf = (campus) =>
    campus ? [...campusCenter(campus), 240] : wholePark;
  const states = [];
  const views = [];
  tour = createCampusTour({
    campuses: PUBLIC_CAMPUSES,
    poseOf,
    now: () => views.at(-1)?.pose,
    show: (pose, campus) => views.push({ pose, campus }),
    changed: (state) => states.push(state),
    allowed,
    hold,
    glide,
  });

  return {
    tour,
    page,
    states,
    views,
    poseOf,
    frames,
    step(ms) {
      clock += ms;
      const pending = [...frames.values()];
      frames.clear();
      for (const callback of pending) callback(clock);
    },
  };
}

for (const cadence of [8, 16, 33]) {
  test(`the park tour visits every campus and returns at ${cadence} ms per frame`, (t) => {
    const { tour, states, views, poseOf, step } = fakeTour(t);
    assert.equal(tour.active, false);
    tour.start();
    assert.equal(tour.active, true);
    assert.equal(states[0].stop, WHOLE);
    assert.deepEqual(views[0], { pose: poseOf(), campus: undefined });

    const cycleLength = PUBLIC_CAMPUSES.length + 2;
    for (let i = 0; i < cycleLength * 32; i++) {
      step(cadence);
      if (states.length === cycleLength && views.at(-1).pose[2] === poseOf()[2])
        break;
    }

    assert.deepEqual(
      states.map(({ stop }) => stop),
      [WHOLE, ...PUBLIC_CAMPUSES.keys(), WHOLE],
    );
    assert.deepEqual(
      new Set(states.slice(1, -1).map(({ campus }) => campus)),
      new Set(PUBLIC_CAMPUSES),
    );
    for (const campus of PUBLIC_CAMPUSES) {
      const approach = views.filter((view) => view.campus === campus);
      assert.notDeepEqual(approach[0].pose, poseOf(campus), campus.slug);
      assert.deepEqual(approach.at(-1).pose, poseOf(campus), campus.slug);
    }
    assert.deepEqual(views.at(-1), views[0]);
    assert.equal(tour.campus, undefined);
  });
}

test("pausing respects visibility and restarts the tour from the selected campus", (t) => {
  let allowed = true;
  const { tour, page, states, views, frames, step } = fakeTour(
    t,
    () => allowed,
  );
  tour.start();
  for (let i = 0; i < hold / 16; i++) step(16);
  step(16);
  const campus = tour.campus;
  assert.ok(campus);
  const travellingPose = views.at(-1);

  page.hidden = true;
  step(60_000);
  assert.equal(tour.active, true);
  assert.equal(frames.size, 0);
  assert.equal(views.at(-1), travellingPose);
  page.hidden = false;
  allowed = false;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(frames.size, 0);
  allowed = true;
  tour.resume();
  tour.resume();
  assert.equal(frames.size, 1);
  step(16);
  assert.equal(tour.campus, campus);
  assert.notEqual(views.at(-1), travellingPose);

  assert.equal(tour.pause(), true);
  assert.equal(tour.pause(), false);
  assert.equal(states.at(-1).active, false);
  assert.equal(tour.active, false);
  assert.equal(frames.size, 0);
  const pausedView = views.at(-1);
  step(60_000);
  tour.resume();
  assert.equal(views.at(-1), pausedView);
  assert.equal(frames.size, 0);

  const selected = states.at(-1).route[3];
  tour.at(selected);
  tour.start();
  assert.equal(states.at(-1).stop, 3);
  assert.equal(views.at(-1).campus, selected);
  for (let i = 0; i < hold / 16; i++) step(16);
  assert.equal(states.at(-1).stop, 4);
  tour.start({ over: true });
  assert.equal(states.at(-1).stop, WHOLE);
  assert.equal(views.at(-1).campus, undefined);
  tour.dispose();
  assert.equal(frames.size, 0);
});

test("the first meaningful map query builds and reuses the equipment index", () => {
  const campus = PUBLIC_CAMPUSES[0];
  const floor = FLOORS[campus.floors[0] - 1];
  const title = "Calibrated test fixture";
  let reads = 0;
  const search = createMapSearch([campus], {
    get programmes() {
      reads++;
      return { [floor.id]: { equipment: [title] } };
    },
  });

  const [directoryEntry] = search("  ");
  assert.equal(directoryEntry.campus, campus);
  assert.deepEqual(search(" / "), []);
  assert.equal(reads, 0);

  const [equipment] = search(`${floor.address} CALIBRATED test`);
  assert.equal(equipment.type, "equipment");
  assert.equal(equipment.floor, floor);
  assert.equal(equipment.stationTitle, title);
  assert.ok(reads > 0);
  const afterFirstSearch = reads;
  assert.equal(search(title)[0], equipment);
  assert.equal(search(campus.slug)[0], directoryEntry);
  assert.deepEqual(search("no matching machine"), []);
  assert.equal(reads, afterFirstSearch);
});
