import { node } from "./info-blocks.js";
import { floorSceneModels, modelIndex } from "./status-installations.js";
import { openAuthModal } from "./auth-modal.js";
import { objectSound } from "./park-sound.js";
import { createSoundButton } from "./sound-button.js";

function button(label, text, run, className = "detail-button") {
  const b = node("button", text, className);
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onclick = run;
  return b;
}

// Every model says what it is; none of them is verified yet.
function modelLabel(model, schematic) {
  if (model.reference)
    return [
      "REFERENCE ONLY",
      "Reference model. Installation evidence pending.",
    ];
  if (model.park && !model.detailed)
    return [
      "Simple park model",
      "What the 3D park shows now. Its detailed model is still to be made.",
    ];
  if (schematic && !model.park)
    return [
      "SCHEMATIC \u00b7 DESIGN GEOMETRY",
      "Schematic design geometry. A measured installation model is pending for this subject.",
    ];
  return ["Park model", "The model the 3D park shows. Not verified."];
}

function adjustments(inspection, onSyncRun, { page, request }) {
  const strip = node("div", undefined, "viewer-adjustments");
  const slots = inspection.controls().map(({ id, range }) => {
    const caption =
      id === "run"
        ? node("span", undefined, "viewer-slider-label")
        : button(
            "",
            "",
            () => {
              request(id);
              update();
            },
            "viewer-slider-label",
          );
    // The main camera row owns the Run/Pause action. The lower strip keeps
    // only its speed range, avoiding two controls that trigger the same action.
    if (id !== "run") caption.dataset.control = id;
    const value = node("strong");
    const input = node("input");
    input.type = "range";
    input.min = range.min ?? 0;
    input.max = range.max ?? 100;
    input.step = range.step ?? 1;
    input.dataset.range = id;
    input.setAttribute("aria-label", range.label);
    input.oninput = () => {
      request(id, input.valueAsNumber);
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
        const shortLabel =
          id === "run"
            ? "Speed"
            : id === "xray"
              ? "X-ray"
              : id === "apart"
                ? title === "Join"
                  ? "Join"
                  : page
                    ? "Take apart"
                    : "Separate"
                : title;
        caption.title = tip;
        caption.setAttribute("aria-label", shortLabel);
        // Keep the machine state discoverable on every control, including the
        // speed label that mirrors the primary Play/Pause action. The label
        // remains a non-action span for run, while its pressed state is still
        // exposed to browser and assistive-tech audits.
        caption.setAttribute("aria-pressed", String(pressed));
        caption.disabled = !!disabled;
        input.disabled = !!disabled;
        caption.replaceChildren(node("span", shortLabel), value);
        value.textContent =
          (range.step && range.step < 1
            ? Number(range.value).toFixed(2).replace(/\.00$/, "")
            : range.value) + (range.unit ?? "%");
        input.setAttribute("aria-valuetext", value.textContent);
        const pct =
          Number(input.max) !== Number(input.min)
            ? ((range.value - Number(input.min)) /
                (Number(input.max) - Number(input.min))) *
              100
            : 0;
        input.style.setProperty(
          "--fill",
          `${Math.max(0, Math.min(100, pct))}%`,
        );
        if (input.valueAsNumber !== range.value) input.value = range.value;
        if (id === "run") onSyncRun?.(pressed, disabled);
      });
  }
  inspection.onProgress?.(update);
  update();
  return { strip, update };
}

export function mountObjectViewer(
  container,
  {
    object,
    status = "Unverified",
    lane = "unverified",
    models = [],
    specimen = null,
    floorId = null,
    modelKey = null,
  },
  {
    onExpand,
    enforceAccess = true,
    page = false,
    guarded = false,
    demo = false,
  } = {},
) {
  let disposed = false;
  let current = null;
  let sound = null;
  let speaker = null;
  // The park can be run without sound.
  let heard = true;
  let expanded = false;
  const reducedMotion = Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  let autoOrbit = !page && !reducedMotion;
  let demonstrating = demo && !reducedMotion;

  const floorModels =
    models.length === 0 && specimen?.entityType === "floor"
      ? floorSceneModels(specimen.code)
      : [];
  const effectiveModels = models.length ? models : floorModels;

  const lockCard = (heading, detail, href, actionText) => {
    const wrap = node("div", undefined, "viewer-empty viewer-locked");
    wrap.dataset.lane = lane;
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("class", "viewer-lock-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML =
      '<rect x="5" y="11" width="14" height="9.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
    const badge = node("strong", heading, "viewer-status-pill");
    badge.dataset.lane = lane;
    const cta = document.createElement("a");
    cta.className = "detail-button detail-primary viewer-lock-cta";
    cta.href = href;
    cta.textContent = actionText;
    if (href === "/#signin" || href === "/#join") {
      cta.addEventListener("click", (event) => {
        event.preventDefault();
        openAuthModal({
          mode: href === "/#join" ? "join" : "login",
          onSignedIn: () => {
            if (!disposed) checkAccess();
          },
        });
      });
    }
    wrap.append(icon, badge, node("span", detail, "viewer-empty-text"), cta);
    container.replaceChildren(wrap);
  };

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
    wrap.append(badge, node("span", detail, "viewer-empty-text"));
    container.replaceChildren(wrap);
  };

  const requestedIndex = modelIndex(effectiveModels, modelKey);
  if (requestedIndex < 0) {
    message(
      "3D view pending",
      modelKey
        ? "No 3D view matches this selection."
        : "No model is linked to this entry. Installation evidence is pending.",
    );
    return {
      dispose() {
        disposed = true;
      },
    };
  }

  function silence() {
    sound?.dispose();
    speaker?.dispose();
    sound = speaker = null;
  }
  function dispose() {
    disposed = true;
    silence();
    current?.dispose();
    current = null;
    onExpand?.(false);
  }

  container.classList.remove("is-viewer-pending");

  function startViewer() {
    message("Loading 3D view…", "", true);
    import("./status-model.js")
      .then(({ showModel }) => {
        if (disposed) return;
        const selector = node("select");
        selector.setAttribute(
          "aria-label",
          object?.category === "role" ? "Crew position" : "Installation model",
        );
        for (const model of effectiveModels)
          selector.add(
            new Option(model.label || model.code, model.modelId || model.code),
          );
        selector.selectedIndex = requestedIndex;

        const feedback = node("div", "", "viewer-feedback");
        feedback.setAttribute("role", "status");
        function request(id, value) {
          const inspection = current?.inspection;
          if (!inspection) return;
          demonstrating = false;
          feedback.textContent = "";
          if (guarded) {
            const run = inspection.controls().find((c) => c.id === "run");
            if (id === "apart" && run?.pressed) {
              feedback.textContent = "Stop the machine first.";
              return;
            }
            if (id === "run" && run?.disabled) {
              feedback.textContent = "Join the parts first.";
              return;
            }
          }
          if (value === undefined) inspection.use(id);
          else inspection.adjust(id, value);
        }
        const runBtn = button("Play / Pause", "▶", () => {
          request("run");
          sound?.arm();
          refreshDeck?.();
        });
        runBtn.dataset.control = "run";
        runBtn.classList.add("viewer-tool-toggle");
        runBtn.setAttribute("aria-pressed", "false");

        const syncOrbit = () => {
          const tip = autoOrbit ? "Stop turning" : "Turn the model";
          orbitBtn.title = tip;
          orbitBtn.setAttribute("aria-label", tip);
          orbitBtn.setAttribute("aria-pressed", String(autoOrbit));
        };
        const orbitBtn = button("Turn the model", "", () => {
          autoOrbit = !autoOrbit;
          syncOrbit();
          current?.setAutoOrbit?.(autoOrbit);
        });
        orbitBtn.classList.add("viewer-tool-toggle");
        // Always the turntable arrow, lit while it turns: a pause sign here
        // would be taken for that of the machine beside it.
        orbitBtn.innerHTML =
          '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 10.6C3.1 10.2 1.5 9.2 1.5 8c0-1.7 2.9-3 6.5-3s6.5 1.3 6.5 3c0 1.3-1.8 2.4-4.4 2.8"/><path d="m11.9 8.9-2 1.9 2.2 1.7"/><circle cx="8" cy="7.9" r="0.6" fill="currentColor"/></svg>';
        syncOrbit();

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

        const titleGroup = node("div", undefined, "viewer-title-group");
        titleGroup.append(
          effectiveModels.length > 1
            ? selector
            : node("span", effectiveModels[0].code, "viewer-code"),
        );
        let schematicBadge = null;
        const resetBtn = button("Reset view", page ? "Reset" : "↺", () =>
          current?.reset(),
        );
        const actions = node(
          "div",
          [
            runBtn,
            orbitBtn,
            button("Zoom out", "−", () => current?.zoom(1.22)),
            button("Zoom in", "+", () => current?.zoom(1 / 1.22)),
            resetBtn,
            ...(expandBtn ? [expandBtn] : []),
          ],
          "viewer-actions",
        );

        const tools = node("div", [titleGroup, actions], "viewer-camera");
        if (page) actions.replaceChildren(runBtn, resetBtn);
        const shell = node("div", undefined, "viewer-body");
        const stage = node("div", undefined, "viewer-canvas-wrap");
        const hint = node("span", "Drag · Scroll", "viewer-hint");
        hint.setAttribute("aria-hidden", "true");
        let refreshDeck = null;

        const originalHint = hint.textContent;
        function load() {
          if (disposed) return;
          hint.textContent = originalHint;
          silence();
          current?.dispose();
          current = null;
          const model =
            effectiveModels[selector.selectedIndex] ?? effectiveModels[0];
          const canvas = node("canvas");
          if (page) canvas.className = "cap-3d-canvas";
          canvas.setAttribute(
            "aria-label",
            (object?.title || "3D preview") + " · " + model.code,
          );
          feedback.textContent = "";
          stage.replaceChildren(canvas, tools, ...(page ? [feedback] : [hint]));
          shell.replaceChildren(stage);
          container.replaceChildren(shell);
          try {
            canvas.addEventListener(
              "figureloading",
              () => {
                hint.textContent =
                  object?.category === "role"
                    ? "Loading crew model..."
                    : "Loading installation model...";
                canvas.style.visibility = "hidden";
              },
              { once: true },
            );
            canvas.addEventListener(
              "figureready",
              () => {
                hint.textContent = originalHint;
                canvas.style.visibility = "";
              },
              { once: true },
            );
            canvas.addEventListener(
              "figureerror",
              () => {
                if (disposed || !stage.contains(canvas)) return;
                silence();
                current?.dispose();
                current = null;
                message(
                  "3D view unavailable",
                  "The uniform model could not load. Reopen this entry to retry.",
                );
              },
              { once: true },
            );
            current = showModel(canvas, model, { page });
            current.setAutoOrbit?.(autoOrbit);
            if (demonstrating) current.inspection?.use("xray");
            const pauseDemo = () => {
              if (!demonstrating) return;
              if (current?.inspection?.state().running) request("run");
              demonstrating = false;
              refreshDeck?.();
            };
            if (demo) {
              canvas.addEventListener("pointerdown", pauseDemo);
              canvas.addEventListener("keydown", pauseDemo);
              selector.onpointerdown = pauseDemo;
              resetBtn.onclick = () => {
                pauseDemo();
                current?.reset();
              };
            }
            schematicBadge?.remove();
            schematicBadge = null;
            const [words, meaning] = modelLabel(model, current.isSchematic);
            schematicBadge = node("span", words, "viewer-schematic-badge");
            schematicBadge.title = meaning;
            if (model.reference) titleGroup.prepend(schematicBadge);
            else titleGroup.append(schematicBadge);
            const controls = current.inspection?.controls() ?? [];
            runBtn.remove();
            if (controls.some(({ id }) => id === "run"))
              actions.prepend(runBtn);
            if (heard && runBtn.isConnected) {
              sound = objectSound(current.inspection, {
                model,
                object,
                onSounding: (on) => speaker?.setSounding(on),
              });
              if (sound) {
                speaker = createSoundButton({ onPress: () => sound.arm() });
                runBtn.after(speaker.root);
              }
            }
            if (controls.length) {
              const deck = adjustments(
                current.inspection,
                (running, disabled) => {
                  runBtn.textContent = running ? "❚❚" : "▶";
                  runBtn.setAttribute("aria-pressed", String(running));
                  runBtn.disabled = !guarded && Boolean(disabled);
                  runBtn.title = running ? "Pause mechanism" : "Run mechanism";
                  if (page)
                    runBtn.textContent = runBtn.title = running
                      ? "Stop"
                      : "Run";
                  runBtn.setAttribute("aria-label", runBtn.title);
                  sound?.sync();
                },
                { page, request },
              );
              refreshDeck = deck.update;
              stage.append(deck.strip);
              // A strip across the whole width stands in front of the model;
              // one in the corner leaves it room enough.
              current.keepClear?.(() =>
                deck.strip.offsetWidth > stage.clientWidth * 0.75
                  ? stage.getBoundingClientRect().bottom -
                    deck.strip.getBoundingClientRect().top
                  : 0,
              );
              shell.classList.add("has-controls");
            } else {
              refreshDeck = null;
              shell.classList.remove("has-controls");
            }
          } catch {
            silence();
            current?.dispose();
            current = null;
            // Recreate the canvas on request if WebGL could not start.
            // Never replace a failed reference with another model.
            message("3D view unavailable", [
              button(
                "Retry 3D view",
                "Retry 3D view",
                load,
                "detail-button viewer-retry",
              ),
            ]);
          }
        }

        selector.onchange = () => {
          demonstrating = false;
          const selected =
            effectiveModels[selector.selectedIndex] ?? effectiveModels[0];
          if (window.location.pathname.startsWith("/library/object/")) {
            const url = new URL(window.location.href);
            url.searchParams.set("model", selected.modelId || selected.code);
            window.history.replaceState(window.history.state, "", url);
          }
          load();
        };
        load();
      })
      .catch(() => {
        if (!disposed) message(status, "Could not load the 3D viewer");
      });
  }

  function checkAccess() {
    message("Checking 3D access…", "", true);
    Promise.all([
      fetch("/api/me/access", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([acc, cfg]) => {
      if (disposed) return;
      heard = cfg?.features?.sound !== false;
      const public3d =
        acc?.public3dEnabled === true ||
        cfg?.platform?.public3dEnabled === true;
      if (public3d) return startViewer();
      const num = floorId == null ? null : Number(floorId);
      const free = Array.isArray(acc?.freeFloors)
        ? acc.freeFloors.map(Number)
        : [];
      const grants = Array.isArray(acc?.grants) ? acc.grants.map(Number) : [];
      if (acc?.isAdmin) return startViewer();
      if (!acc?.signedIn) {
        return lockCard(
          "Sign in required",
          "Log in to inspect interactive 3D models" +
            (num != null && free.includes(num)
              ? " (this sample floor is free once signed in)."
              : "."),
          "/#signin",
          "Log in / Sign up",
        );
      }
      if (num != null && !free.includes(num) && !grants.includes(num)) {
        return lockCard(
          "Floor pass required",
          "Your account does not yet include access to this floor. Activate a floor or cluster pass to unlock its 3D model.",
          "/#passes",
          "Get access pass",
        );
      }
      startViewer();
    });
  }

  if (!enforceAccess) {
    startViewer();
  } else {
    checkAccess();
  }

  return { dispose };
}
