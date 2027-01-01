// The controls of one machine in the information panel: run it, look through
// its covers, and take it apart after it has been switched off. They act on
// the machine where it stands in the park: its own drawing is set aside and
// the same machine, built as separate parts, stands in its place until the
// visitor leaves it.
import * as T from "three";
import { modelFor } from "../core/machine-models/index.js";
import { buildModel } from "./machine-model.js";

const LOOK = Object.freeze({
  // Turns of the main shaft in a second. The real speed is far too fast to
  // follow, so the visitor is shown each movement slowed down.
  turns: 0.11,
  transparency: 87, // per cent removed from the covers on first use
  apart: 0.9, // seconds to lift the parts out
  light: "#ffb84a",
  moving: "#127695",
  label: 0.042, // height of a part's name, in metres
});
const GONE = new T.Matrix4().makeScale(0, 0, 0);

// Every machine of a hall is drawn together. Take one out of the drawing,
// and put it back as it was.
function setAside(drawn, item, section) {
  const kept = [];
  for (const mesh of drawn.children)
    mesh.userData.owners?.forEach((owner, i) => {
      if (owner !== item) return;
      const matrix = new T.Matrix4();
      mesh.getMatrixAt(i, matrix);
      if (section) {
        const along =
          item.along === "x"
            ? matrix.elements[12] - item.x
            : item.z - matrix.elements[14];
        if (Math.abs(along - section.offset) > section.length / 2) return;
      }
      mesh.setMatrixAt(i, GONE);
      mesh.instanceMatrix.needsUpdate = true;
      kept.push([mesh, i, matrix]);
    });
  return () => {
    for (const [mesh, i, matrix] of kept) {
      mesh.setMatrixAt(i, matrix);
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

function nameLabel(name) {
  const canvas = document.createElement("canvas"),
    font = "600 44px 'Segoe UI',Arial,sans-serif",
    c = canvas.getContext("2d");
  c.font = font;
  canvas.width = Math.ceil(c.measureText(name).width) + 36;
  canvas.height = 68;
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#173642e8";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.font = font;
  pen.fillStyle = "#f4f4e8";
  pen.textBaseline = "middle";
  pen.fillText(name, 18, 36);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map, depthTest: false, toneMapped: false }),
  );
  sprite.scale.set((LOOK.label * canvas.width) / canvas.height, LOOK.label, 1);
  sprite.renderOrder = 5;
  return sprite;
}

// What can be done with the machine `subject` names, or null. `frames`
// calls back with the seconds passed, each frame, until it is let go.
export function inspectMachine(subject, frames) {
  const model = modelFor(subject.name);
  if (!model || !subject.drawn) return null;
  let running = false,
    paused = false,
    speed = 1,
    transparency = 0,
    goal = 0,
    share = 0,
    lit = null,
    opened = null,
    restore = null,
    stop = null,
    labels = [],
    follower = null,
    refresh = null;
  const moments = model.moments ?? [],
    assembled = () => goal === 0 && share === 0,
    currentStep = () =>
      moments.findLast(({ from }) => from <= (opened?.turn ?? 0))?.step;

  function open() {
    if (opened) return;
    restore = setAside(subject.drawn, subject.item, model.section);
    opened = buildModel(model, subject.item, 0, Boolean(subject.size));
    // The hall assigned its camera layers before these parts existed.
    opened.group.traverse((node) => {
      node.layers.mask = subject.drawn.layers.mask;
    });
    subject.drawn.add(opened.group);
    stop = frames(step);
  }
  function step(dt) {
    if (running) {
      opened.step(dt * speed * LOOK.turns * 2 * Math.PI);
      follower?.(currentStep());
    }
    if (share !== goal) {
      const by = dt / LOOK.apart;
      spread(
        share < goal ? Math.min(goal, share + by) : Math.max(goal, share - by),
      );
      refresh?.();
    }
  }
  function pause() {
    paused = true;
    running = false;
  }
  function spread(level) {
    const wasTogether = share === 0;
    share = level;
    opened.spread(level);
    if (wasTogether !== (level === 0)) show();
    if (level === 1 || labels.length) name();
  }
  function veil(value, start) {
    if (
      start &&
      !(model.section && paused) &&
      !transparency &&
      value &&
      assembled()
    ) {
      running = true;
      paused = false;
    }
    transparency = value;
    show();
  }
  function name() {
    for (const label of labels) {
      label.removeFromParent();
      label.material.map.dispose();
      label.material.dispose();
    }
    labels = [];
    if (share < 1) return;
    const box = new T.Box3(),
      middle = new T.Vector3();
    for (const { name: words, holder, apart: way, cover } of opened.parts) {
      if (!way && !cover) continue;
      const label = nameLabel(words);
      box.setFromObject(holder);
      box.getCenter(middle).setY(box.max.y + LOOK.label);
      opened.group.worldToLocal(middle);
      label.layers.mask = opened.group.layers.mask;
      label.position.copy(middle);
      opened.group.add(label);
      label.visible = words === lit;
      label.name = words;
      labels.push(label);
    }
  }
  function show() {
    // The panel names every part. Label only the selected one in the scene.
    for (const label of labels) label.visible = label.name === lit;
    for (const {
      name: part,
      motion,
      updates,
      cover,
      clear: veil,
      materials,
    } of opened.parts)
      for (const material of materials) {
        const clear = Boolean(transparency > 0 && (cover || veil)),
          on = part === lit,
          moving = (motion || updates.length) && transparency && assembled();
        // Three compiles opaque materials with a fixed output alpha. Rebuild
        // only on a mode change, not at each stop along the transparency slider.
        // A clear cover must also skip the depth test so solid internals remain
        // visible through it. Restore normal occlusion when X-ray is off.
        const depthTest = !clear,
          modeChanged =
            material.transparent !== clear || material.depthTest !== depthTest;
        material.transparent = clear;
        material.depthTest = depthTest;
        if (modeChanged) material.needsUpdate = true;
        material.depthWrite = !clear;
        material.opacity = clear ? 1 - transparency / 100 : 1;
        material.emissive.set(
          on ? LOOK.light : moving ? LOOK.moving : "#000000",
        );
        material.emissiveIntensity = on ? 0.75 : moving ? 0.65 : 0;
      }
  }
  return {
    simplified: model.simplified,
    onProgress(update) {
      refresh = update;
    },
    controls: () => [
      {
        id: "run",
        title: running ? "Stop" : "Run",
        range: {
          label: "Cycle speed",
          min: 0.25,
          max: 2,
          step: 0.25,
          value: speed,
          unit: "×",
        },
        pressed: running,
        disabled: !assembled(),
        tip: !assembled()
          ? "Put it together first"
          : "Shown slowly, so that each movement can be followed",
      },
      {
        id: "xray",
        title: "X-ray",
        range: { label: "Cover transparency", value: transparency },
        pressed: transparency > 0,
        tip: transparency
          ? "Restore the covers"
          : assembled()
            ? "Watch the mechanism run slowly through transparent covers"
            : "See through the covers",
      },
      {
        id: "apart",
        range: { label: "Part separation", value: Math.round(share * 100) },
        disabled: Boolean(model.section && running),
        title: goal ? "Join" : "Take apart",
        tip:
          model.section && running
            ? "Stop the machine first"
            : goal
              ? "Put it together again"
              : "Switch it off and lift its parts out",
        pressed: goal > 0,
      },
    ],
    use(id) {
      open();
      if (id === "run" && assembled()) {
        running = !running;
        paused = !running;
      }
      if (id === "xray") veil(transparency ? 0 : LOOK.transparency, true);
      if (id === "apart" && !(model.section && running)) {
        pause();
        goal = goal ? 0 : 1;
        if (labels.length) spread(Math.min(share, 0.999));
      }
    },
    adjust(id, value) {
      if (!Number.isFinite(value)) return;
      const range = this.controls().find((control) => control.id === id)?.range;
      if (!range) return;
      const by = range.step ?? 1;
      value = Math.min(
        range.max ?? 100,
        Math.max(range.min ?? 0, Math.round(value / by) * by),
      );
      if (id === "run") {
        speed = value;
        return;
      }
      open();
      if (id === "xray") veil(value, !paused);
      if (id === "apart" && !(model.section && running)) {
        pause();
        // Direct manipulation takes over even halfway through a Join.
        goal = value / 100;
        spread(goal);
      }
    },
    // The part that does the step being read about.
    light(part) {
      lit = model.parts.some(({ name: own }) => own === part) ? part : null;
      if (!lit && !opened) return;
      open();
      show();
    },
    // The steps of the flow in time with the machine while it runs, and the
    // machine at the moment of one step.
    follow: moments.length
      ? (told) => {
          follower = told;
          told(currentStep());
          return () => (follower = null);
        }
      : null,
    moment(name) {
      const moment = moments.find(({ step }) => step === name);
      if (!moment || !assembled()) return false;
      open();
      pause();
      opened.turn = moment.from + 0.02;
      show();
    },
    // Parts and what they are doing, for the browser checks.
    state: () => ({
      running,
      xray: transparency > 0,
      transparency,
      speed,
      apart: share,
      lit,
      turn: opened?.turn ?? 0,
      open: Boolean(opened),
      names: labels.length,
    }),
    release() {
      refresh = follower = null;
      stop?.();
      if (!opened) return;
      share = 0;
      name();
      opened.dispose();
      restore();
      opened = null;
    },
  };
}
