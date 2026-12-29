import assert from "node:assert/strict";
import test from "node:test";
import { bindMinimapTap } from "../src/minimap-tap.js";

function minimap({ hit, onActivate } = {}) {
  const window = new EventTarget();
  const button = new EventTarget();
  const label = {};
  const captures = [];
  let activations = 0;
  Object.assign(button, {
    ownerDocument: {
      defaultView: window,
      elementFromPoint: hit ?? (() => label),
    },
    contains: (node) => node === button || node === label,
    setPointerCapture: (id) => captures.push(id),
  });
  bindMinimapTap(button, () => {
    activations++;
    onActivate?.(button);
  });
  function fire(type, fields, target = button) {
    const event = Object.assign(new Event(type, { cancelable: true }), fields);
    if (type === "pointerdown" && target === button)
      window.dispatchEvent(event);
    return target.dispatchEvent(event);
  }
  function touch(type, fields, target) {
    return fire(
      type,
      {
        pointerType: "touch",
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: 10,
        clientY: 12,
        ...fields,
      },
      target,
    );
  }
  return { button, window, captures, fire, touch, count: () => activations };
}

test("a primary touch opens the atlas on release and cancels the compatible click", () => {
  const atlas = minimap({ onActivate: (button) => (button.hidden = true) });
  atlas.touch("pointerdown");
  assert.deepEqual(atlas.captures, [1]);
  assert.equal(atlas.count(), 0);
  atlas.touch("pointerup", { clientX: 15, clientY: 15 });
  assert.equal(atlas.count(), 1);
  assert.equal(atlas.button.hidden, true);
  // Legacy touchend still targets the original control after it is hidden.
  assert.equal(atlas.fire("touchend"), false);
  assert.equal(atlas.touch("click"), false);
  assert.equal(
    atlas.fire("click", { sourceCapabilities: { firesTouchEvents: true } }),
    false,
  );
  assert.equal(atlas.count(), 1);
});

test("mouse and keyboard or assistive activation still use native click", () => {
  const atlas = minimap();
  atlas.fire("pointerdown", { pointerType: "mouse", button: 0 });
  atlas.fire("pointerup", { pointerType: "mouse", button: 0 });
  assert.equal(atlas.count(), 0);
  assert.deepEqual(atlas.captures, []);
  assert.equal(atlas.fire("click", { pointerType: "mouse", detail: 1 }), true);
  assert.equal(atlas.fire("click", { detail: 0 }), true);
  assert.equal(
    atlas.fire("click", {
      detail: 0,
      sourceCapabilities: { firesTouchEvents: true },
    }),
    true,
  );
  assert.equal(atlas.count(), 3);
});

test("the atlas leaves an uncancellable touch end alone", () => {
  const atlas = minimap();
  const end = new Event("touchend", { cancelable: false });
  let attempts = 0;
  end.preventDefault = () => attempts++;
  atlas.button.dispatchEvent(end);
  assert.equal(attempts, 0);
  assert.equal(atlas.count(), 0);
});

const rejected = [
  [
    "a nonprimary touch",
    (atlas) => atlas.touch("pointerdown", { isPrimary: false }),
  ],
  [
    "a second finger away from the button",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.touch(
        "pointerdown",
        { pointerId: 2, isPrimary: false },
        atlas.window,
      );
    },
  ],
  [
    "a cancelled pointer",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.touch("pointercancel");
    },
  ],
  [
    "lost capture",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.touch("lostpointercapture");
    },
  ],
  [
    "lost window focus",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.fire("blur", {}, atlas.window);
    },
  ],
  [
    "travel at the limit after reversing direction",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.touch("pointermove", { clientX: 14 });
    },
    { clientX: 11 },
  ],
  [
    "travel at the limit on release",
    (atlas) => atlas.touch("pointerdown"),
    { clientX: 17 },
  ],
  [
    "coalesced travel outside the tap threshold",
    (atlas) => {
      atlas.touch("pointerdown");
      atlas.touch("pointermove", {
        getCoalescedEvents: () => [{ clientX: 14, clientY: 12 }],
      });
    },
  ],
];
for (const [reason, prepare, release] of rejected) {
  test(`a touch does not open the atlas after ${reason}`, () => {
    const atlas = minimap();
    prepare(atlas);
    atlas.touch("pointerup", release);
    assert.equal(atlas.fire("touchend"), false);
    assert.equal(atlas.touch("click"), false);
    assert.equal(atlas.count(), 0);
    assert.equal(
      atlas.fire("click", {
        pointerType: "mouse",
        detail: 1,
        sourceCapabilities: { firesTouchEvents: false },
      }),
      true,
    );
    assert.equal(atlas.count(), 1);
  });
}

test("pointer capture does not select a release over an occluding element", () => {
  const calls = [];
  const atlas = minimap({
    hit(x, y) {
      calls.push([x, y]);
      return {};
    },
  });
  atlas.touch("pointerdown");
  atlas.touch("pointerup", { clientX: 12, clientY: 13 });
  assert.deepEqual(calls, [[12, 13]]);
  assert.equal(atlas.touch("click"), false);
  assert.equal(atlas.count(), 0);
});
