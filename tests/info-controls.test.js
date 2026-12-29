import assert from "node:assert/strict";
import test from "node:test";
import { subjectView } from "../src/info-subject.js";

test("the action row precedes the ranges and a live update preserves the input", (t) => {
  const previous = globalThis.document;
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
  const nodes = [];
  globalThis.document = {
    createElement(tag) {
      const element = {
        tag,
        dataset: {},
        children: [],
        attributes: {},
        style: {
          setProperty(name, value) {
            this[name] = value;
          },
        },
        append(...items) {
          this.children.push(...items);
        },
        replaceChildren(...items) {
          this.children = items;
        },
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
      };
      nodes.push(element);
      return element;
    },
  };
  let level = 0;
  const view = subjectView({
    add: (slot) => ({ open: (key) => slot.select(key) }),
  });
  view.show({
    facts: { name: "Machine" },
    note: { kind: "machine", sources: [] },
    inspection: {
      controls: () => [
        {
          id: "run",
          title: "Run",
          range: { label: "Speed", min: 0.25, max: 2, value: 1, unit: "×" },
        },
        {
          id: "xray",
          title: "X-ray",
          range: { label: "Transparency", value: level },
        },
      ],
      adjust(id, value) {
        assert.equal(id, "xray");
        level = value;
      },
      use(id) {
        assert.equal(id, "xray");
        level = 100;
      },
    },
  });
  const [actions, ranges] = nodes.find(
    (e) => e.className === "info-tools",
  ).children;
  assert.deepEqual(
    actions.children.map((e) => e.dataset.control),
    ["run", "xray"],
  );
  assert.deepEqual(
    ranges.children.map((e) => e.children[1].dataset.range),
    ["run", "xray"],
  );
  const [caption, input] = ranges.children[1].children;
  assert.equal(caption.children[0].textContent, "Transparency");
  assert.equal(input.attributes["aria-valuetext"], "0%");
  input.valueAsNumber = 52;
  input.oninput();
  assert.equal(caption.children[1].textContent, "52%");
  actions.children[1].onclick();
  assert.equal(input.attributes["aria-valuetext"], "100%");
  assert.equal(input.style["--fill"], "100%");
  assert.equal(ranges.children[1].children[1], input);
});
