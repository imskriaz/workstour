// The selected object in the information panel. Its kind says which tabs it
// has, what each shows and which controls stand in it (core/object-tabs.js);
// the words come from its note and from the floor's register.
import { tabsOf } from "../core/object-tabs.js";
import { drawBlocks, node } from "./info-blocks.js";

export function subjectView(panel, onClose) {
  const element = node("div", undefined, "info-subject"),
    head = node("header", undefined, "info-head"),
    name = node("h2"),
    tools = node("div", undefined, "info-tools"),
    actions = node("div", undefined, "info-actions"),
    ranges = node("div", undefined, "info-ranges"),
    libLink = document.createElement("a"),
    body = node("div", undefined, "info-body");
  libLink.className = "info-lib-link";
  libLink.target = "_blank";
  libLink.rel = "noopener noreferrer";
  // An open book, so that six tabs fit beside it.
  libLink.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.500-.4 6.500 0 8.500 1.500 2-1.500 5-1.900 8.500-1.500V5C17 4.600 14 5 12 6.500Zm0 0v13"/></svg>';
  libLink.title = "Open its full Library page in a new tab";
  libLink.setAttribute("aria-label", "Library page");
  element.id = "info-object";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Controls of this object");
  element.tabIndex = 0;
  tools.append(actions, ranges);
  head.append(name, tools);
  element.append(head, body);
  let subject = null,
    tabs = [],
    tab = "glance",
    stops = [];
  const current = () => tabs.find(({ key }) => key === tab) ?? tabs[0];

  // Keep the native input under the pointer throughout a drag, including
  // when an animation updates the value or a control changes its title.
  let slots = [];
  function buildTools(controls) {
    actions.replaceChildren();
    ranges.replaceChildren();
    // DOM and Tab order follow the visible rows: actions, then adjustments.
    slots = controls.map(({ id, range }) => {
      const button = node("button");
      button.type = "button";
      button.dataset.control = id;
      button.onclick = () => {
        subject?.inspection?.use(id);
        drawTools();
      };
      actions.append(button);
      if (!range) return { id, button };

      const input = node("input"),
        value = node("strong"),
        caption = node("span", [node("span", range.label), value]);
      input.type = "range";
      input.dataset.range = id;
      input.min = range.min ?? 0;
      input.max = range.max ?? 100;
      input.step = range.step ?? 1;
      input.setAttribute("aria-label", range.label);
      input.oninput = () => {
        subject?.inspection?.adjust(id, input.valueAsNumber);
        drawTools();
      };
      ranges.append(node("label", [caption, input]));
      return { id, button, input, value };
    });
  }
  function drawTools() {
    const all = subject?.inspection?.controls() ?? [],
      controls = (current()?.controls ?? [])
        .map((id) => all.find((control) => control.id === id))
        .filter(Boolean);
    tools.hidden = !controls.length;
    if (subject?.facts) {
      const q = subject.facts.name || subject.facts.code || "";
      libLink.href = q ? `/library?q=${encodeURIComponent(q)}` : "/library";
      libLink.hidden = false;
    } else {
      libLink.hidden = true;
    }
    element.className =
      tabs.length < 2 ? "info-subject is-single" : "info-subject";
    head.hidden = tabs.length < 2 && !controls.length;
    if (
      slots.length !== controls.length ||
      controls.some(({ id }, i) => slots[i].id !== id)
    )
      buildTools(controls);
    controls.forEach(({ title, pressed, disabled, tip, range }, i) => {
      const { button, input, value } = slots[i];
      if (button.textContent !== title) button.textContent = title;
      button.disabled = Boolean(disabled);
      button.title = tip ?? "";
      if (pressed !== undefined)
        button.setAttribute("aria-pressed", String(pressed));
      if (input) {
        const text = range.value + (range.unit ?? "%");
        if (input.valueAsNumber !== range.value) input.value = range.value;
        if (value.textContent !== text) {
          value.textContent = text;
          const progress =
            (range.value - Number(input.min)) /
            (Number(input.max) - Number(input.min));
          input.style?.setProperty("--fill", progress * 100 + "%");
          input.setAttribute("aria-valuetext", text);
        }
      }
    });
  }
  function rest() {
    for (const stop of stops) stop();
    stops = [];
  }
  function draw() {
    rest();
    if (!subject) return body.replaceChildren();
    const content = drawBlocks(current(), subject);
    stops = content.map((item) => item.stop).filter(Boolean);
    for (const item of content) item.changed = drawTools;
    body.replaceChildren(...content);
    element.scrollTop = 0;
    drawTools();
  }
  function leave() {
    rest();
    subject?.inspection?.release();
    subject = null;
    tabs = [];
    body.replaceChildren();
    buildTools([]);
  }
  const view = panel.add({
    id: "object",
    order: 0,
    element,
    tool: libLink,
    tabs: () =>
      tabs.length === 1
        ? [{ key: tabs[0].key, title: subject.facts.name }]
        : tabs.map(({ key, title }) => ({ key, title })),
    brief: () => ({ title: subject.facts.name }),
    key: () => tab,
    select(key) {
      tab = tabs.some((entry) => entry.key === key) ? key : tabs[0]?.key;
      draw();
    },
    closed() {
      leave();
      onClose?.();
    },
  });
  return {
    clear() {
      if (!subject) return;
      leave();
      view.changed();
    },
    show(next, key) {
      rest();
      if (subject?.inspection !== next.inspection)
        subject?.inspection?.release();
      subject = next;
      subject.inspection?.onProgress?.(drawTools);
      tabs = tabsOf(next);
      name.textContent = next.facts.name;
      // With a single page its tab already carries the name.
      name.hidden = tabs.length < 2;
      view.open(key ?? tabs[0].key);
    },
    // The register entry arrives after the object was selected.
    update(facts) {
      if (!subject || subject.facts.code !== facts.code) return;
      subject = { ...subject, facts: { ...subject.facts, ...facts } };
      tabs = tabsOf(subject);
      // Only the summary shows them, so a running flow is left alone.
      if (current() === tabs[0] && view.showing) draw();
    },
    refresh: drawTools,
    get code() {
      return view.showing ? subject?.facts.code : null;
    },
    get inspection() {
      return subject?.inspection?.state?.() ?? null;
    },
    get tab() {
      return view.showing ? tab : null;
    },
  };
}
