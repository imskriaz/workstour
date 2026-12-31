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
  libLink.textContent = "Details ↗";
  libLink.title = "Open full Library page in new tab";
  element.id = "info-object";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Controls of this object");
  element.tabIndex = 0;
  tools.append(actions, ranges);
  head.append(name, libLink, tools);
  element.append(head, body);
  let subject = null,
    rawTabs = [],
    tabs = [],
    tab = "overview",
    stops = [];
  const PANEL_TABS = [
    { key: "overview", title: "Overview" },
    { key: "content", title: "Content" },
    { key: "history", title: "History" },
  ];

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
      controls = tab === "overview" ? all : [];
    tools.hidden = !controls.length;
    if (subject?.facts) {
      const q = subject.facts.name || subject.facts.code || "";
      libLink.href = q ? `/library?q=${encodeURIComponent(q)}` : "/library";
      libLink.hidden = false;
    } else {
      libLink.hidden = true;
    }
    head.hidden = tabs.length < 2 && !controls.length && libLink.hidden;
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
  function buildContentFolds() {
    const folds = node("div", undefined, "wt-folds");
    rawTabs.forEach((section, idx) => {
      const det = node("details", undefined, "wt-fold");
      det.append(node("summary", section.title, "wt-fold-head"));
      const foldBody = node("div", undefined, "wt-fold-body");
      let loaded = false;
      const mount = () => {
        if (loaded) return;
        loaded = true;
        const nodes = drawBlocks(section, subject, idx === 0);
        for (const item of nodes) {
          if (item?.stop) stops.push(item.stop);
          item.changed = drawTools;
        }
        foldBody.append(...nodes);
      };
      det.addEventListener?.("toggle", () => {
        if (det.open) mount();
      });
      if (idx === 0 && rawTabs.length === 1) {
        det.open = true;
        mount();
      }
      det.append(foldBody);
      folds.append(det);
    });
    return [folds];
  }
  function buildHistoryBlocks() {
    const facts = subject?.facts ?? {};
    const rows = [
      ["Code", facts.code],
      ["Section", facts.section],
      ["Count", facts.count],
      ["Status", facts.status],
      ["Basis", facts.basis],
    ].filter(([, v]) => v != null && v !== "");
    const out = [];
    if (rows.length) {
      out.push(
        node(
          "dl",
          rows.flatMap(([k, v]) => [node("dt", k), node("dd", String(v))]),
        ),
      );
    }
    out.push(
      node(
        "p",
        "Check history and wiki revisions are tracked on the Library page (Details ↗).",
        "info-quiet",
      ),
    );
    return out;
  }
  function draw() {
    rest();
    if (!subject) return body.replaceChildren();
    let content = [];
    if (tab === "content") content = buildContentFolds();
    else if (tab === "history") content = buildHistoryBlocks();
    else if (rawTabs[0]) {
      content = drawBlocks(rawTabs[0], subject, true);
      stops = content.map((item) => item.stop).filter(Boolean);
      for (const item of content) item.changed = drawTools;
    }
    body.replaceChildren(...content);
    element.scrollTop = 0;
    drawTools();
  }
  function leave() {
    rest();
    subject?.inspection?.release();
    subject = null;
    rawTabs = [];
    tabs = [];
    body.replaceChildren();
    buildTools([]);
  }
  const view = panel.add({
    id: "object",
    order: 0,
    element,
    tabs: () =>
      tabs.length ? PANEL_TABS.map(({ key, title }) => ({ key, title })) : [],
    brief: () => ({ title: subject.facts.name }),
    key: () => tab,
    select(key) {
      tab = PANEL_TABS.some((entry) => entry.key === key) ? key : "overview";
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
      rawTabs = tabsOf(next);
      tabs = PANEL_TABS;
      name.textContent = next.facts.name;
      view.open(
        PANEL_TABS.some((entry) => entry.key === key) ? key : "overview",
      );
    },
    // The register entry arrives after the object was selected.
    update(facts) {
      if (!subject || subject.facts.code !== facts.code) return;
      subject = { ...subject, facts: { ...subject.facts, ...facts } };
      rawTabs = tabsOf(subject);
      // Only the summary shows them, so a running flow is left alone.
      if (tab === "overview" && view.showing) draw();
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
