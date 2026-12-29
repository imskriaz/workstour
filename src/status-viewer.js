import { node } from "./info-blocks.js";

function button(label, text, run, className = "detail-button") {
  const b = node("button", text, className);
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
    const field = node("div", [caption, input], "viewer-slider-field");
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
        caption.replaceChildren(node("span", label), value);
        value.textContent = range.value + (range.unit ?? "%");
        input.setAttribute("aria-valuetext", value.textContent);
        const pct =
          input.max !== input.min
            ? ((range.value - Number(input.min)) /
                (Number(input.max) - Number(input.min))) *
              100
            : 0;
        input.style.setProperty(
          "--fill",
          `${Math.max(0, Math.min(100, pct))}%`,
        );
        if (input.valueAsNumber !== range.value) input.value = range.value;
      });
  }
  inspection.onProgress(update);
  update();
  return strip;
}

export function mountObjectViewer(
  container,
  { object, status, lane = "unverified", models = [] },
  { onExpand } = {},
) {
  let disposed = false;
  let current = null;
  let expanded = false;

  const message = (heading, detail, showSpinner = false) => {
    const wrap = node("div", undefined, "viewer-empty");
    wrap.dataset.lane = lane;
    if (showSpinner) {
      const spin = node("span", undefined, "viewer-spinner");
      spin.setAttribute("aria-hidden", "true");
      wrap.append(spin);
    }
    const badge = node("strong", heading, "viewer-status-pill");
    badge.dataset.lane = lane;
    if (!showSpinner) {
      const icon = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("class", "viewer-empty-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML =
        '<path d="M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M3.5 7.2 12 12l8.5-4.8M12 12v9.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" opacity=".55"/>';
      wrap.append(icon);
    }
    wrap.append(badge, node("span", detail, "viewer-empty-text"));
    if (!showSpinner && object.count != null) {
      wrap.append(
        node(
          "span",
          `${object.category} · ${object.section} · ${object.count}`,
          "viewer-empty-meta",
        ),
      );
    }
    container.replaceChildren(wrap);
  };

  function dispose() {
    disposed = true;
    current?.dispose();
    current = null;
    onExpand?.(false);
  }

  if (!models.length) {
    message(
      status,
      "3D view pending Â· this registered subject has no installed model yet",
    );
    return { dispose };
  }

  message(status, "Loading 3D model…", true);
  import("./status-model.js")
    .then(({ showModel }) => {
      if (disposed) return;
      const selector = node("select");
      selector.setAttribute("aria-label", "Installation");
      for (const model of models)
        selector.add(new Option(model.code, model.code));

      const expandBtn = onExpand
        ? button(
            "Expand 3D view",
            "⤢",
            () => {
              expanded = !expanded;
              expandBtn.setAttribute("aria-pressed", String(expanded));
              expandBtn.setAttribute(
                "aria-label",
                expanded ? "Show details panel" : "Expand 3D view",
              );
              expandBtn.title = expandBtn.getAttribute("aria-label");
              expandBtn.textContent = expanded ? "⤡" : "⤢";
              onExpand(expanded);
            },
            "detail-button viewer-expand",
          )
        : null;
      if (expandBtn) expandBtn.setAttribute("aria-pressed", "false");

      const tools = node(
        "div",
        [
          models.length > 1
            ? selector
            : node("span", models[0].code, "viewer-code"),
          button("Zoom out", "−", () => current?.zoom(1.22)),
          button("Zoom in", "+", () => current?.zoom(1 / 1.22)),
          button("Reset view", "↺", () => current?.reset()),
          ...(expandBtn ? [expandBtn] : []),
        ],
        "viewer-camera",
      );

      const shell = node("div", undefined, "viewer-body");
      const stage = node("div", undefined, "viewer-canvas-wrap");
      const hint = node(
        "span",
        "Drag to orbit · Scroll to zoom",
        "viewer-hint",
      );
      hint.setAttribute("aria-hidden", "true");

      function load() {
        current?.dispose();
        current = null;
        const model = models[selector.selectedIndex] ?? models[0];
        const canvas = node("canvas");
        canvas.setAttribute("aria-label", object.title + " · " + model.code);
        stage.replaceChildren(canvas, hint);
        shell.replaceChildren(tools, stage);
        container.replaceChildren(shell);
        try {
          current = showModel(canvas, model);
          if (current.inspection) {
            shell.append(adjustments(current.inspection));
            shell.classList.add("has-controls");
          } else {
            shell.classList.remove("has-controls");
          }
        } catch {
          current?.dispose();
          current = null;
          message(status, "3D view unavailable on this device");
        }
      }

      selector.onchange = load;
      load();
    })
    .catch(() => {
      if (!disposed) message(status, "Could not load the 3D viewer");
    });

  return { dispose };
}
