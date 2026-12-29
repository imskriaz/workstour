import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from "three";
import { cardFor } from "../core/identity.js";
import { WORLD } from "../core/world.js";
import { H } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";
import { blocked, R } from "../shared/traversal.js";
import { floorDetail } from "../server/floors.js";
import { createFloorPeople } from "../src/floor-people.js";
import { FloorSector } from "../src/sector.js";

const detail = (section) =>
  floorDetail(WORLD.floorAtSection("knit-composite/" + section).id);
const cutting = detail("cutting");
const adjoining = [detail("spreading"), detail("fusing")];

function canvasStub() {
  const noop = () => {};
  return {
    createElement: () => ({
      getContext: () =>
        new Proxy(
          {
            createImageData: (w, h) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            measureText: (text) => ({ width: String(text).length * 10 }),
          },
          { get: (methods, name) => methods[name] ?? noop },
        ),
    }),
  };
}

function testSector(t) {
  const canvas = canvasStub();
  globalThis.document = canvas;
  const scene = new Scene(),
    sector = new FloorSector(
      scene,
      [cutting.id, ...adjoining.map((f) => f.id)],
      { ping() {} },
      (id) => JSON.parse(JSON.stringify(floorDetail(id))),
      (...args) => {
        // Exercise contact and badge creation without fetching browser assets.
        delete globalThis.document;
        try {
          return createFloorPeople(...args);
        } finally {
          globalThis.document = canvas;
        }
      },
    );
  t.after(() => {
    sector.dispose();
    delete globalThis.document;
  });
  return sector;
}

test("the sector reopens cutting with the right contacts, storey and keyed station states", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { d, inner } = sector.active;
  const contacts = inner.group
    .getObjectByName("Floor crew")
    .children.map((person) => person.userData.contact);
  const expectedBadges = [
    "supervisor",
    "operator",
    "operator",
    "operator",
    "operator",
    "operator",
    "helper",
    "helper",
  ];
  assert.deepEqual(
    contacts.map((contact) => cardFor(contact).kind),
    expectedBadges,
  );
  assert.deepEqual(
    contacts.map(({ floor, job, index, name }) => [floor, job, index, name]),
    cutting.fitOut.crew.map(({ role }, i) => [cutting.id, "crew", i, role]),
  );
  const cncPosition = { x: d.x - 9, z: d.z + 4 };
  for (const f of [...adjoining, cutting])
    assert.equal(
      blocked({ ...cncPosition, y: f.level * H }, inner.worldBoxes),
      f === cutting,
    );

  const [cnc, band] = inner.stations,
    act = (item, control) => item.actions[control].userData.use();
  const before = { ...band.state };
  for (const command of [
    "stop",
    "isolate",
    "lock",
    "release",
    "verify",
    "guard",
  ])
    assert.equal(act(cnc, command), true, command);
  assert.deepEqual(band.state, before);
  inner.step(band.state.duration * 0.36);
  const held = { ...cnc.state };
  for (const f of adjoining) {
    assert.ok(await sector.load(f));
    assert.ok(sector.active.inner.stations.every(({ spec }) => !spec.fit));
    const prior = sector.saved.get(cutting.id);
    prior.keys.reverse();
    prior.states.reverse();
    prior.at -= band.state.duration * 2000;
    assert.ok(await sector.load(cutting));
    const [restored, stillRunning] = sector.active.inner.stations;
    assert.deepEqual(restored.state, held);
    assert.ok(stillRunning.state.running);
    assert.ok(stillRunning.state.count >= before.count + 2);
    assert.ok(Number.isFinite(stillRunning.state.phase));
    assert.equal(stillRunning.state.feedback, before.feedback);
  }
});

function assemblyParts(station) {
  const parts = [];
  const part = new Matrix4();
  station.high.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, part);
      parts.push(mesh.geometry.boundingBox.clone().applyMatrix4(part));
    }
  });
  return parts;
}

function envelopeOf(station) {
  const bounds = new Box3();
  for (const part of assemblyParts(station)) bounds.union(part);
  return bounds.translate(station.group.position);
}

const asBox3 = ({ x0, y0, z0, x1, y1, z1 }) =>
  new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));

test("the cutting board has a clear reading stance beside the crew", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner, d, people } = sector.active;
  const face = inner.targets.find(
    ({ userData }) => userData.prompt === "Read the process board",
  );
  assert.ok(face);
  inner.group.visible = true;
  inner.group.updateMatrixWorld(true);
  const centre = face.getWorldPosition(new Vector3());
  const { width, height } = face.geometry.parameters;
  const { x, z } = face.userData.floorStand;
  const stand = { x: d.x + x, y: inner.group.position.y, z: d.z + z };
  const meshes = [];
  inner.group.traverseVisible((object) => {
    if (object.isMesh) meshes.push(object);
  });

  const offsets = [[0, 0]];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    offsets.push([R * Math.cos(angle), R * Math.sin(angle)]);
  }
  for (const [dx, dz] of offsets) {
    const at = { x: stand.x + dx, y: stand.y, z: stand.z + dz };
    const crewBoxes = people.boxes(at);
    assert.ok(!blocked(at, [...inner.worldBoxes, ...crewBoxes]));
    const eye = new Vector3(at.x, at.y + 1.61, at.z);
    const depth = centre.z - eye.z;
    const left = centre.x - width / 2;
    const right = centre.x + width / 2;
    const intervening = crewBoxes.filter(
      ({ z0, z1 }) => z0 > eye.z && z1 < centre.z,
    );
    assert.ok(intervening.length, "The master is nearer than the board");
    for (const { x0, x1, z0, z1 } of intervening) {
      const projected = [x0, x1].flatMap((x) =>
        [z0, z1].map((z) => eye.x + ((x - eye.x) * depth) / (z - eye.z)),
      );
      assert.ok(
        Math.max(...projected) < left || Math.min(...projected) > right,
      );
    }

    // Check the rendered face as well as the nominal crew envelopes.
    const targets = [[0, 0]];
    for (const x of [-0.49, 0.49])
      for (const y of [-0.49, 0.49]) targets.push([width * x, height * y]);
    for (const [x, y] of targets) {
      const direction = new Vector3(centre.x + x, centre.y + y, centre.z).sub(
        eye,
      );
      const ray = new Raycaster(eye, direction.normalize(), 0, 4.25);
      assert.equal(ray.intersectObjects(meshes, false)[0]?.object, face);
    }
  }
});

test("cutting aisle paint accepts a ground ray from either side", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner, d } = sector.active;
  const floorY = inner.group.position.y;
  const { surface } = siteOf("knit-composite").walk;
  inner.group.visible = true;
  inner.group.updateMatrixWorld(true);
  const meshes = [];
  inner.group.traverseVisible((object) => {
    if (object.isMesh) meshes.push(object);
  });

  function checkRay(fromX, fromZ, toX, toZ, visibleY) {
    const eye = new Vector3(d.x + fromX, floorY + 1.61, d.z + fromZ);
    const aim = new Vector3(d.x + toX, floorY + 0.04, d.z + toZ);
    const ray = new Raycaster(eye, aim.sub(eye).normalize(), 0, 100);
    const [hit] = ray.intersectObjects(meshes, false);
    assert.ok(hit, `Ground ray from (${fromX}, ${fromZ})`);
    assert.ok(
      Math.abs(hit.face.normal.y) >= 0.6,
      `Ground ray from x=${fromX} to x=${toX} hits a vertical face`,
    );
    const { x, y, z } = hit.point;
    assert.ok(Math.abs(y - floorY - visibleY) < 0.0001);
    assert.equal(surface(x, z, y, new Map()), floorY);
    assert.ok(!blocked({ x, y: floorY, z }, inner.worldBoxes));
  }

  const paintY = 0.049,
    slabY = 0.0355;
  for (const side of [1, -1]) {
    // A sub-centimetre shift near the outer edge exposed the stripe's side.
    checkRay(side * 5.35, 7.43, side * 2.2, 7.42, paintY);
    for (const x of [2.204, 2.21])
      checkRay(side * 5.35, 7.43, side * x, 7.42, slabY);
    checkRay(side * 0.8, 7.43, side * 2.104, 7.42, slabY);
    checkRay(side * 0.8, 7.43, side * 2.112, 7.42, paintY);
    checkRay(side * 0.21, 0, side * 0.21, 0, 0.0605);
  }
});

test("drawn cutting assemblies and controls fit through their travel", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner, d } = sector.active;
  const { slab, aisle } = cutting.fitOut;
  inner.group.visible = true;
  for (const item of inner.stations) {
    const fit = item.spec.fit,
      extent = new Box3();
    for (const open of [false, true]) {
      for (let frame = 0; frame <= 24; frame++) {
        const phase = frame / 24;
        item.updateParts(phase, { ...item.state, phase, open });
        extent.union(envelopeOf(item));
      }
    }
    assert.ok(extent.min.x >= slab.x0 && extent.max.x <= slab.x1, item.id);
    assert.ok(
      extent.min.z >= aisle.rear && extent.max.z <= aisle.front,
      item.id,
    );
    assert.ok(
      extent.min.x >= aisle.half || extent.max.x <= -aisle.half,
      item.id,
    );
    if (fit.sweep)
      assert.ok(
        asBox3({ ...fit.sweep, y0: 0, y1: H }).containsBox(extent),
        item.id,
      );
    const collision = new Box3();
    for (const candidate of item.stationBoxes)
      collision.union(asBox3(candidate));
    assert.ok(
      collision.expandByScalar(0.001).containsBox(extent),
      item.id + " collision " + JSON.stringify({ extent, collision }),
    );
    item.updateParts(item.state.phase, item.state);
  }

  for (const open of [false, true]) {
    for (const item of inner.stations) {
      item.updateParts(0, { ...item.state, open, phase: 0 });
      if (item.actions.inspect) item.actions.inspect.visible = open;
    }
    inner.group.updateMatrixWorld(true);
    const meshes = [];
    inner.group.traverseVisible((object) => {
      if (object.isMesh) meshes.push(object);
    });
    for (const { actions } of inner.stations) {
      for (const target of Object.values(actions).filter(
        (object) => object.visible,
      )) {
        const { x, z } = target.userData.floorStand;
        const eye = new Vector3(
          d.x + x,
          inner.group.position.y + 1.61,
          d.z + z,
        );
        const direction = target.getWorldPosition(new Vector3()).sub(eye);
        const ray = new Raycaster(
          eye,
          direction.clone().normalize(),
          0,
          direction.length() + 0.015,
        );
        const [hit] = ray.intersectObject(target, false);
        assert.ok(hit && hit.distance < 4.25, target.name);
        const [front] = ray.intersectObjects(meshes, false);
        assert.ok(front.distance >= hit.distance - 0.012, target.name);
      }
    }
  }
});

test("physical cutting controls enforce a clear lay and isolated guard", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner } = sector.active,
    station = (key) => inner.stations.find(({ spec }) => spec.fitKey === key),
    tool = station("straight-knife-west"),
    table = station("cutting-table-1"),
    press = station("die-press"),
    act = (item, key) => item.actions[key].userData.use();
  assert.equal(act(table, "lay"), true);
  assert.equal(act(tool, "demo"), false);
  assert.equal(act(table, "lay"), true);
  assert.equal(act(tool, "demo"), true);
  assert.equal(act(table, "lay"), false);
  assert.equal(act(tool, "guard"), false);
  assert.equal(tool.actions.inspect.visible, false);
  for (const key of ["estop", "isolate", "lock", "release", "verify", "guard"])
    assert.equal(act(tool, key), true, key);
  assert.equal(tool.actions.inspect.visible, true);
  for (const key of ["guard", "lock", "isolate"])
    assert.equal(act(tool, key), true, key);
  assert.equal(act(tool, "demo"), false);
  assert.equal(act(tool, "reset"), true);
  assert.equal(act(tool, "demo"), true);
  assert.equal(press.actions.start, undefined);
  assert.equal(act(press, "demo"), true);
  inner.step(press.state.duration + 0.2);
  assert.equal(tool.state.count, 1);
  assert.equal(press.state.count, 1);
  assert.equal(press.state.running, false);
});

test("each installed portable cutter completes one demonstration over its held lay", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner } = sector.active;
  inner.group.visible = true;

  const portables = inner.stations.filter(({ spec }) => spec.fit.support);
  assert.deepEqual(
    portables.map(({ id, spec }) => [id, spec.fit.support]),
    [
      ["03", "cutting-table-1"],
      ["04", "cutting-table-3"],
      ["06", "cutting-table-1"],
      ["07", "cutting-table-2"],
      ["08", "cutting-table-3"],
      ["09", "cutting-table-4"],
    ],
  );
  const tables = inner.stations.filter(
    ({ spec }) => spec.fit.variant === "cutting-table",
  );

  for (const tool of portables) {
    const table = tables.find(
      ({ spec }) => spec.fitKey === tool.spec.fit.support,
    );
    const lay = table.actions.lay.userData.use;
    const demo = tool.actions.demo.userData.use;
    const aligned = assemblyParts(table);
    const parked = assemblyParts(tool);
    const adjacent = tables.filter((station) => station !== table);
    const adjacentStates = adjacent.map(({ state }) => ({ ...state }));
    const otherTools = portables.filter((station) => station !== tool);
    const otherStates = otherTools.map(({ state }) => ({ ...state }));
    const { duration, count } = tool.state;

    assert.equal(lay(), true, table.id);
    inner.step(0);
    assert.equal(table.state.layReady, false, table.id);
    assert.notDeepEqual(assemblyParts(table), aligned, table.id);
    assert.equal(demo(), false, tool.id);
    assert.equal(tool.state.running, false, tool.id);
    assert.equal(tool.state.count, count, tool.id);

    assert.equal(lay(), true, table.id);
    assert.equal(demo(), true, tool.id);
    inner.step(duration * 0.25);
    assert.equal(tool.state.running, true, tool.id);
    assert.notDeepEqual(assemblyParts(tool), parked, tool.id);
    assert.equal(lay(), false, table.id);
    assert.equal(table.state.layReady, true, table.id);
    inner.step(duration * 0.5);
    assert.equal(tool.state.running, true, tool.id);
    assert.equal(tool.state.count, count, tool.id);
    assert.deepEqual(assemblyParts(table), aligned, table.id);

    inner.step(duration * 0.5);
    assert.equal(tool.state.running, false, tool.id);
    assert.equal(tool.state.count, count + 1, tool.id);
    assert.deepEqual(assemblyParts(tool), parked, tool.id);
    assert.deepEqual(assemblyParts(table), aligned, table.id);
    inner.step(duration);
    assert.equal(tool.state.count, count + 1, tool.id);
    assert.deepEqual(
      adjacent.map(({ state }) => state),
      adjacentStates,
      tool.id,
    );
    assert.deepEqual(
      otherTools.map(({ state }) => state),
      otherStates,
      tool.id,
    );
  }
  assert.deepEqual(
    portables.map(({ state }) => state.count),
    [1, 1, 1, 1, 1, 1],
  );
});

test("a shared cutting table allows one demonstration and stays held through guard inspection", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner } = sector.active;
  const station = (key) =>
    inner.stations.find(({ spec }) => spec.fitKey === key);
  const act = (item, key) => item.actions[key].userData.use();

  for (const [side, current, sibling, neighbor] of [
    ["west", 1, 1, 2],
    ["east", 3, 3, 4],
  ]) {
    const table = station(`cutting-table-${current}`);
    const tool = station(`straight-knife-${side}`);
    const otherTool = station(`end-cutter-${sibling}`);
    const nextTable = station(`cutting-table-${neighbor}`);
    const nextTool = station(`end-cutter-${neighbor}`);

    assert.equal(act(tool, "demo"), true);
    assert.equal(act(otherTool, "demo"), false);
    assert.equal(otherTool.state.running, false);
    for (const key of ["isolate", "lock", "release", "verify"])
      assert.equal(act(otherTool, key), true, key);
    assert.equal(act(otherTool, "guard"), false);
    assert.equal(otherTool.actions.inspect.visible, false);

    inner.step(tool.state.duration * 0.5);
    assert.equal(act(tool, "stop"), true);
    assert.equal(tool.state.phase, 0.5);
    assert.equal(act(table, "lay"), false);
    assert.equal(
      table.state.feedback,
      "Finish the tool demo before moving the lay",
    );
    assert.equal(act(otherTool, "demo"), false);
    assert.equal(otherTool.state.feedback, "Finish the other tool demo first");
    assert.equal(act(otherTool, "guard"), false);
    assert.equal(otherTool.state.feedback, "Finish the other tool demo first");

    assert.equal(act(nextTable, "lay"), true);
    assert.equal(act(nextTable, "lay"), true);
    assert.equal(act(nextTool, "demo"), true);
    for (const key of ["isolate", "lock", "release", "verify", "guard"])
      assert.equal(act(tool, key), true, key);
    assert.equal(act(table, "lay"), false);
    assert.equal(
      table.state.feedback,
      "Close tool guards before moving the lay",
    );
    for (const key of ["guard", "lock", "isolate", "reset"])
      assert.equal(act(tool, key), true, key);
    assert.equal(tool.state.count, 0);
    assert.equal(act(table, "lay"), false);
    assert.equal(act(tool, "demo"), true);
    assert.equal(tool.state.phase, 0);
    assert.equal(tool.state.running, true);
    inner.step(Math.max(tool.state.duration, nextTool.state.duration));
    assert.equal(tool.state.count, 1);
    assert.equal(nextTool.state.count, 1);
    assert.equal(otherTool.state.count, 0);

    assert.equal(act(otherTool, "guard"), true);
    assert.equal(otherTool.actions.inspect.visible, true);
    assert.equal(act(table, "lay"), false);
    assert.equal(table.state.layReady, true);
    assert.equal(act(tool, "demo"), false);
    assert.equal(tool.state.running, false);
    assert.equal(act(nextTable, "lay"), true);
    assert.equal(act(nextTable, "lay"), true);

    assert.equal(act(otherTool, "guard"), true);
    assert.equal(otherTool.actions.inspect.visible, false);
    assert.equal(act(table, "lay"), true);
    assert.equal(act(table, "lay"), true);
    for (const key of ["lock", "isolate", "reset", "demo"])
      assert.equal(act(otherTool, key), true, key);
    inner.step(otherTool.state.duration);
    assert.equal(otherTool.state.count, 1);
    assert.equal(tool.state.count, 1);
    assert.equal(nextTool.state.count, 1);
  }
});

test("closing a cutter guard dismisses only its exposed assembly card", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const { inner } = sector.active;
  const act = (tool, key) => tool.actions[key].userData.use();
  const tools = ["straight-knife-west", "straight-knife-east"].map((key) =>
    inner.stations.find(({ spec }) => spec.fitKey === key),
  );
  for (const tool of tools) {
    assert.equal(act(tool, "inspect"), false);
    for (const key of ["isolate", "lock", "release", "verify", "guard"])
      assert.equal(act(tool, key), true, key);
  }

  const [west, east] = tools;
  const { framing: page } = act(east, "inspect");
  assert.ok(page.parent.visible);
  assert.equal(act(west, "guard"), true);
  assert.equal(act(west, "inspect"), false);
  assert.equal(page.parent.visible, true);
  assert.deepEqual(act(east, "guard"), { overview: true });
  assert.equal(page.parent.visible, false);
  assert.equal(east.actions.inspect.visible, false);
  assert.equal(act(east, "inspect"), false);
  assert.equal(page.parent.visible, false);
});

test("the CNC blade contacts the lay and retracts as cut panels leave", async (t) => {
  const sector = testSector(t);
  assert.ok(await sector.load(cutting));
  const [cnc] = sector.active.inner.stations;
  const phases = (phase) => {
    cnc.updateParts(phase, { ...cnc.state, phase });
    const size = new Vector3();
    const parts = assemblyParts(cnc);
    const match = (w, h, d) =>
      parts.filter((part) => {
        part.getSize(size);
        return (
          (w === null || Math.abs(size.x - w) < 0.001) &&
          Math.abs(size.y - h) < 0.001 &&
          Math.abs(size.z - d) < 0.001
        );
      });
    const [blade] = match(0.013, 0.06, 0.012);
    const [lay] = match(null, 0.029, 1.67);
    const panels = match(null, 0.029, 0.69);
    assert.ok(blade && lay && panels.length === 6, String(phase));
    return { blade, lay, panels };
  };
  const full = phases(0.5);
  const hidden = ({ min, max }) => max.x - min.x < 0.001;
  assert.ok(full.blade.intersectsBox(full.lay));
  assert.ok(full.blade.min.y > full.lay.min.y);
  assert.ok(full.panels.every(hidden));
  const leaving = phases(0.88);
  assert.ok(leaving.blade.min.y > full.lay.max.y);
  assert.ok(hidden(leaving.lay));
  assert.ok(leaving.panels.every(({ min, max }) => min.x > 0 && max.x > min.x));
  const end = phases(1);
  const start = phases(0);
  assert.ok(end.panels.every(hidden));
  assert.ok(hidden(start.lay));
  assert.ok(start.blade.min.distanceTo(end.blade.min) < 0.001);
  assert.ok(start.blade.max.distanceTo(end.blade.max) < 0.001);
});
