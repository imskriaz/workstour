import { node } from "./info-blocks.js";

function button(label, text, run) {
  const b = node("button", text, "detail-button");
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onclick = run;
  return b;
}

function adjustments(inspection) {
  const strip = node("div", undefined, "viewer-adjustments");
  const slots = inspection.controls().map(({ id, range }) => {
    const caption = button("", "", () => {
      inspection.use(id);
      update();
    });
    caption.dataset.control = id;
    const value = node("strong");
    const input = node("input");
    input.type = "range";
    input.min = range.min ?? 0;
    input.max = range.max ?? 100;
    input.step = range.step ?? 1;
    input.dataset.range = id;
    input.setAttribute("aria-label", range.label);
    input.oninput = () => {
      inspection.adjust(id, input.valueAsNumber);
      update();
    };
    const field = node("div", [caption, input]);
    strip.append(field);
    return { caption, value, input };
  });
  function update() {
    inspection
      .controls()
      .forEach(({ id, title, pressed, range, disabled, tip }, i) => {
        const { caption, value, input } = slots[i];
        const label = id === "apart" && !pressed ? "Split" : title;
        caption.title = tip;
        caption.setAttribute("aria-label", label);
        caption.setAttribute("aria-pressed", String(pressed));
        caption.disabled = !!disabled;
        caption.replaceChildren(label, value);
        value.textContent = range.value + (range.unit ?? "%");
        input.setAttribute("aria-valuetext", value.textContent);
        if (input.valueAsNumber !== range.value) input.value = range.value;
      });
  }
  inspection.onProgress(update);
  update();
  return strip;
}

export async function openObjectViewer({ object, status, models }, trigger) {
  const dialog = node("dialog", undefined, "status-detail status-object-view");
  dialog.id = "status-object-view";
  const title = node("h2", object.title, "status-detail-title");
  title.id = "status-object-view-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const close = button("Close", "×", () => dialog.close());
  close.dataset.detailClose = "";
  const header = node("header", [title, close], "status-detail-header");
  const body = node("div", undefined, "viewer-body");
  const message = (text) => {
    body.replaceChildren(node("strong", status), node("span", text));
  };
  dialog.append(header, body);
  document.body.append(dialog);
  let current;
  dialog.onclose = () => {
    current?.dispose();
    dialog.remove();
    trigger.focus({ preventScroll: true });
  };
  dialog.showModal();
  close.focus();
  if (!models.length) return message("No 3D model available");
  message("Loading model…");
  try {
    const { showModel } = await import("./status-model.js");
    if (!dialog.open) return;
    const selector = node("select");
    selector.setAttribute("aria-label", "Installation");
    for (const model of models)
      selector.add(new Option(model.code, model.code));
    const tools = node(
      "div",
      [
        models.length > 1 ? selector : node("span", models[0].code, "card-id"),
        button("Zoom out", "−", () => current.zoom(1.22)),
        button("Zoom in", "+", () => current.zoom(1 / 1.22)),
        button("Reset view", "↺", () => current.reset()),
      ],
      "viewer-camera",
    );
    function load() {
      current?.dispose();
      current = null;
      const model = models[selector.selectedIndex];
      const canvas = node("canvas");
      canvas.setAttribute("aria-label", object.title + " · " + model.code);
      body.replaceChildren(tools, canvas);
      try {
        current = showModel(canvas, model);
        if (current.inspection) body.append(adjustments(current.inspection));
      } catch {
        current?.dispose();
        current = null;
        message("3D view unavailable on this device");
      }
    }
    selector.onchange = load;
    load();
  } catch {
    if (dialog.open) message("Could not load the 3D viewer");
  }
}
