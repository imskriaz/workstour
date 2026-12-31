import assert from "node:assert/strict";
import test from "node:test";
import { createParkInfo } from "../src/park-info.js";

// The panel owns focus and switching to chat. Keep only its object slot here.
function fixture(t, get) {
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      append() {},
      replaceChildren() {},
      setAttribute() {},
      contains: () => false,
    }),
  };
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  const events = [];
  let slot, current;
  const panel = {
    aside: () => ({}),
    add(view) {
      slot = view;
      return {
        get showing() {
          return current === "object";
        },
        open(key) {
          current = "object";
          events.push(key);
          view.select(key);
        },
        changed() {
          if (current === "object" && !view.tabs().length) view.closed();
        },
      };
    },
  };
  const info = createParkInfo(panel, {
    get,
    look: ({ floor }) => events.push("look " + floor),
    inspect: ({ floor }) => ({
      controls: () => [],
      release: () => events.push("release " + floor),
    }),
  });
  return {
    info,
    events,
    close: () => slot.closed(),
    chat: () => {
      current = "chat";
    },
    tabs: () => slot.tabs(),
  };
}

const item = (floor) => ({ floor, code: "E1", name: "Test fixture" });

test("a departure invalidates a pending selection before the camera moves", async (t) => {
  const { info, events } = fixture(t);
  const pending = info.show(item(1));
  info.leave({ floor: 1 });
  await pending;
  assert.deepEqual(events, []);
  assert.equal(info.state(), null);
});

test("a new floor survives the old floor leaving, even with the same code", async (t) => {
  const { info, events, chat, tabs } = fixture(t);
  await info.show(item(1));
  const next = info.show(item(2));
  info.leave({ floor: 1 });
  await next;
  await info.show(item(2));
  chat();
  info.leave({ floor: 2 });
  assert.deepEqual(tabs(), []);
  info.dispose();
  assert.deepEqual(events, [
    "overview",
    "look 1",
    "release 1",
    "overview",
    "look 2",
    "release 2",
    "overview",
    "look 2",
    "release 2",
  ]);
});

test("closing or disposing during a selection prevents a stale reopen", async (t) => {
  const { info, close, events } = fixture(t);
  await info.show(item(1));
  const next = info.show(item(2));
  close();
  await next;
  const last = info.show(item(3));
  info.dispose();
  await last;
  assert.deepEqual(events, ["overview", "look 1", "release 1"]);
});

test("an old register reply cannot overwrite the same code on another floor", async (t) => {
  const old = Promise.withResolvers(),
    requested = Promise.withResolvers();
  const register = (name) => ({
    registers: [{ name, machines: [{ name: "Test fixture", count: 1 }] }],
  });
  const { info } = fixture(t, async (path) => {
    if (path === "floors/1") {
      requested.resolve();
      return old.promise;
    }
    return register("Current section");
  });
  const drawn = [];
  const create = document.createElement;
  document.createElement = () => {
    const el = create();
    Object.defineProperty(el, "textContent", {
      set(text) {
        drawn.push(text);
      },
    });
    return el;
  };
  const first = info.show(item(1));
  await requested.promise;
  await info.show(item(2));
  old.resolve(register("Previous section"));
  await first;
  assert.ok(drawn.includes("1 · Current section"));
  assert.ok(!drawn.includes("1 · Previous section"));
});
