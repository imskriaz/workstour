import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer as createListener } from "node:net";
import { createKernel, createRegistry } from "../core/kernel.js";
import { campuses, WORLD } from "../core/world.js";
import { createServer } from "../server/services.js";

test("services start in dependency order, receive what they need, and stop in reverse", async () => {
  const log = [],
    kernel = createKernel({ answer: 42 });
  const part = (name) => ({
    start: () => log.push("start " + name),
    stop: () => log.push("stop " + name),
    name,
  });
  kernel.provide(
    "scene",
    ({ world, clock }, k) => {
      assert.equal(world.name, "world");
      assert.equal(clock.name, "clock");
      assert.equal(k.config.answer, 42);
      return part("scene");
    },
    { needs: ["world", "clock"] },
  );
  kernel.provide(
    "world",
    ({ clock }) => {
      assert.equal(clock.name, "clock");
      return part("world");
    },
    { needs: ["clock"] },
  );
  kernel.provide("clock", async () => part("clock"));
  assert.equal(kernel.state, "idle");
  assert.throws(() => kernel.get("clock"), /has not started/);
  await kernel.start();
  assert.equal(kernel.state, "running");
  assert.deepEqual(kernel.services, ["clock", "world", "scene"]);
  assert.equal(kernel.get("scene").name, "scene");
  assert.throws(() => kernel.get("ghost"), /No service called "ghost"/);
  assert.throws(
    () => kernel.provide("late", () => ({})),
    /after the kernel has started/,
  );
  await kernel.stop();
  assert.deepEqual(log, [
    "start clock",
    "start world",
    "start scene",
    "stop scene",
    "stop world",
    "stop clock",
  ]);
  assert.equal(kernel.state, "stopped");
  await kernel.stop();
  assert.equal(log.length, 6, "stopping twice does nothing more");
});

test("a missing or circular dependency is refused by name before anything starts", async () => {
  const started = [];
  const missing = createKernel()
    .provide("a", () => ({ start: () => started.push("a") }))
    .provide("b", () => ({}), { needs: ["store"] });
  await assert.rejects(
    missing.start(),
    /Service "b" needs "store", which is not provided/,
  );
  const circle = createKernel()
    .provide("a", () => ({}), { needs: ["b"] })
    .provide("b", () => ({}), { needs: ["c"] })
    .provide("c", () => ({}), { needs: ["a"] });
  await assert.rejects(circle.start(), /in a circle: a → b → c → a/);
  assert.deepEqual(started, []);
  assert.throws(
    () =>
      createKernel()
        .provide("a", () => ({}))
        .provide("a", () => ({})),
    /already provided/,
  );
});

test("a service that fails to start leaves nothing running", async () => {
  const log = [],
    kernel = createKernel();
  kernel.provide("one", () => ({ stop: () => log.push("stop one") }));
  kernel.provide(
    "two",
    () => ({
      start() {
        throw Error("port in use");
      },
      stop: () => log.push("stop two"),
    }),
    { needs: ["one"] },
  );
  kernel.provide(
    "three",
    () => {
      log.push("made three");
      return {};
    },
    { needs: ["two"] },
  );
  await assert.rejects(kernel.start(), /port in use/);
  assert.deepEqual(log, ["stop one"]);
  assert.equal(kernel.state, "stopped");
});

test("events reach every listener, and one that throws stops neither the rest nor a step", async () => {
  const kernel = createKernel(),
    seen = [],
    errors = [];
  kernel.on("error", ({ during, error }) =>
    errors.push(during + ": " + error.message),
  );
  kernel.on("door:opened", () => {
    throw Error("listener broke");
  });
  const off = kernel.on("door:opened", (p) => seen.push(p.floor));
  kernel.emit("door:opened", { floor: 7 });
  off();
  kernel.emit("door:opened", { floor: 8 });
  assert.deepEqual(seen, [7]);
  assert.deepEqual(errors, [
    "door:opened: listener broke",
    "door:opened: listener broke",
  ]);

  let ticks = 0;
  kernel.provide("faulty", () => ({
    step() {
      throw Error("bad frame");
    },
  }));
  kernel.provide("steady", () => ({
    step(dt) {
      ticks += dt;
    },
  }));
  kernel.step(1);
  assert.equal(ticks, 0, "nothing steps before the kernel runs");
  await kernel.start();
  kernel.step(0.5);
  kernel.step(0.5);
  assert.equal(ticks, 1);
  assert.equal(errors.filter((e) => e === "step:faulty: bad frame").length, 2);
});

test("a registry checks what is defined and names what is wrong", () => {
  const machines = createRegistry("machine", (m) => {
    if (!(m.length > 0)) throw Error("it needs a length in metres");
  });
  const loom = machines.define("air-jet-loom", { length: 4.36 });
  assert.deepEqual(loom, { length: 4.36, id: "air-jet-loom" });
  assert.ok(Object.isFrozen(loom));
  assert.equal(machines.get("air-jet-loom"), loom);
  assert.deepEqual(machines.ids(), ["air-jet-loom"]);
  assert.throws(
    () => machines.define("air-jet-loom", { length: 5 }),
    /machine "air-jet-loom" is already defined/,
  );
  assert.throws(
    () => machines.define("ring-frame", {}),
    /machine "ring-frame" is not valid: it needs a length in metres/,
  );
  assert.throws(
    () => machines.define("Ring Frame", { length: 1 }),
    /lower-case words joined by hyphens/,
  );
  assert.throws(
    () => machines.get("comber"),
    /No machine called "comber"\. Known: air-jet-loom/,
  );
});

test("campuses are registered definitions, and the world is built from them", () => {
  assert.deepEqual(campuses.ids(), [
    "park",
    "spinning",
    "jute-mill",
    "man-made-fibre",
    "accessories-estate",
    "woven-fabric-mill",
    "denim-mill",
    "home-textile-terry",
    "knit-composite",
    "woven-garments-washing",
    "sweater-factory",
    "intimates-socks",
    "testing-laboratory",
    "container-depot",
    "nonwovens-technical",
    "wool",
    "silk",
    "fibre-recycling",
    "commission-dye-house",
    "embroidery-printing",
    "loom-cluster",
    "visitor-centre",
  ]);
  assert.equal(WORLD.campuses[0].slug, "park");
  assert.throws(
    () => campuses.define("park", campuses.get("park")),
    /already defined/,
  );
  const base = {
    name: "Jute mill",
    origin: { x: 3560, z: 0 },
    buildings: [{ name: "Mill", x: 0, z: 0, storeys: [7, 8, 9] }],
  };
  const draft = createRegistry("campus", () => {});
  assert.ok(draft.define("jute", base));
  // The real registry refuses each kind of mistake with its reason. Nothing is added by a refusal.
  assert.throws(
    () => campuses.define("no-name", { ...base, name: "" }),
    /needs a name/,
  );
  assert.throws(
    () => campuses.define("no-origin", { ...base, origin: { x: 1 } }),
    /needs an origin/,
  );
  assert.throws(
    () => campuses.define("empty", { ...base, buildings: [] }),
    /at least one building/,
  );
  assert.throws(
    () =>
      campuses.define("bad-floor", {
        ...base,
        buildings: [{ name: "Mill", x: 0, z: 0, storeys: [99] }],
      }),
    /unknown floor template 99/,
  );
  assert.equal(campuses.ids()[0], "park");
});

test("the server is assembled on the kernel: it starts, answers, and stops cleanly", async (t) => {
  assert.throws(
    () => createServer({ env: { PORT: "99999" } }),
    /PORT must be a whole number/,
  );

  // A park that would keep nothing must be told to: it says what to set.
  await assert.rejects(
    createServer({ env: {}, files: "public" }).start(),
    /PARK_DATABASE_URL is not set/,
  );

  const occupied = createListener().listen(0, "127.0.0.1");
  await once(occupied, "listening");
  const free = occupied.address().port;
  const lines = [];
  const makeServer = () =>
    createServer({
      env: { PORT: String(free), PARK_DATABASE_URL: "memory" },
      files: "public",
      log: (l) => lines.push(l),
    });
  const refused = makeServer();
  t.after(() => refused.stop());
  // A busy port fails on every host, including those that allow low ports.
  try {
    await assert.rejects(refused.start(), /EADDRINUSE/);
    assert.equal(refused.state, "stopped");
  } finally {
    await new Promise((resolve) => occupied.close(resolve));
  }
  const server = makeServer();
  t.after(() => server.stop());
  await server.start();
  assert.deepEqual(server.services, [
    "records",
    "payments",
    "accounts",
    "http",
  ]);
  const health = await (
    await fetch(`http://127.0.0.1:${free}/api/health`)
  ).json();
  assert.equal(health.ok, true);
  assert.equal(health.floors, WORLD.floors.length);
  assert.ok(
    lines.some((l) => l.includes(`http://127.0.0.1:${free} (local demo)`)),
  );
  await server.stop();
  await assert.rejects(
    fetch(`http://127.0.0.1:${free}/api/health`),
    "the port is released",
  );
});
