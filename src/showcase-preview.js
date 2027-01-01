// The five presentations on the home page: one stage, and a scene with its
// controls for each. Every one plays by itself until the visitor takes over.
import { createLiveMapPreview } from "./live-map-preview.js";
import { PRESENTATIONS } from "./presentations.js";
import { facing, hallScene, traceScene } from "./showcase-scenes.js";
import { mountObjectViewer } from "./status-viewer.js";
import { showModel } from "./status-model.js";
import { SECTOR_CLUSTER } from "../core/visit-clusters.js";
import { localAnswer } from "../shared/crew-answers.js";
import { jobName } from "../shared/workspaces.js";
import installed from "virtual:map-stations";
import "./showcase.css";

const QUESTIONS = [
  ["job", "Your job?"],
  ["input", "What comes in?"],
  ["next", "What's next?"],
  ["safety", "Staying safe?"],
];

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

function control(label, action) {
  const button = el("button", "", label);
  button.type = "button";
  button.onclick = action;
  return button;
}

const press = (buttons, chosen) =>
  buttons.forEach((button, index) =>
    button.setAttribute("aria-pressed", String(index === chosen)),
  );

// Play or pause, in one button. Touching anything else on the stage pauses.
function playbackControl(stage, changed = () => {}) {
  const playback = {
    playing: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    set(playing) {
      const turned = playing !== playback.playing;
      playback.playing = playing;
      stage.dataset.playing = String(playing);
      button.textContent = playing ? "Pause" : "Play";
      button.setAttribute("aria-label", playing ? "Pause tour" : "Play tour");
      button.setAttribute("aria-pressed", String(playing));
      if (turned) changed(playing);
    },
  };
  const button = control("", () => playback.set(!playback.playing));
  playback.button = button;
  playback.set(playback.playing);
  const pause = (event) => {
    if (!button.contains(event.target)) playback.set(false);
  };
  for (const type of ["pointerdown", "keydown"])
    stage.addEventListener(type, pause);
  return playback;
}

// The stops of a tour along the top, the scene, and its words below.
function guided(stage, label) {
  const playback = playbackControl(stage);
  const canvas = el("canvas", "cap-3d-canvas");
  const caption = el("span", "showcase-caption");
  caption.setAttribute("role", "status");
  const strip = el("div", "showcase-row showcase-steps");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", label);
  const controls = el("div", "showcase-row");
  let steps = [];
  return {
    playback,
    canvas,
    caption,
    strip,
    controls,
    mount() {
      stage.append(strip, canvas, controls);
    },
    setSteps(names, select) {
      steps = names.map((name, index) => {
        const button = control(name, () => select(index));
        button.dataset.step = index;
        return button;
      });
      strip.replaceChildren(...steps);
    },
    mark(step) {
      press(steps, step);
      const item = steps[step];
      if (item)
        strip.scrollLeft =
          item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2;
    },
  };
}

function showTrace(stage, data) {
  const view = guided(stage, "Steps of the material");
  let selected = 0;
  const select = (step) => {
    view.playback.set(false);
    model.select(step);
  };
  view.setSteps(
    data.trace.map(([title]) => title),
    select,
  );
  const model = traceScene(data, installed, view.playback, (step, words) => {
    selected = step;
    view.caption.textContent = words;
    view.mark(step);
  });
  view.controls.append(
    control("Back", () => select(selected - 1)),
    view.caption,
    view.playback.button,
    control("Next", () => select(selected + 1)),
  );
  view.mount();
  return showModel(view.canvas, { scene: model, page: true });
}

const nameOf = (floor, { job, index }) =>
  jobName(floor, job, job === "operator" ? 0 : index);
const byJob = (crew, job) =>
  crew.find(({ group }) => group.userData.contact.job === job);

function showWatch(stage, data) {
  const floor = installed.halls[data.hall];
  const view = guided(stage, "Places in the hall");
  const select = (step) => {
    view.playback.set(false);
    model.select(step);
  };
  view.caption.textContent = "Opening the hall";
  const model = hallScene(floor, {
    playback: view.playback,
    changed(step, place) {
      view.caption.textContent = place.words;
      view.mark(step);
    },
    picked({ person, station }) {
      const contact = person?.group.userData.contact;
      view.caption.textContent = contact
        ? `${nameOf(floor, contact)}, working at ${contact.site}.`
        : `${station.spec.title}, ${station.state.running ? "running" : "waiting"}.`;
    },
    stops(crew) {
      const places = [
        {
          name: "Whole hall",
          eye: [15, 11.5, 17.5],
          target: [0.5, 0.3, -0.8],
          words: `${floor.name}. ${floor.input} come in, and ${floor.output.toLowerCase()} go out.`,
        },
      ];
      for (const [job, name, shot] of [
        ["operator", "At a machine", { distance: 2.5, side: 2.3, height: 1.7 }],
        ["helper", "Moving work", { distance: 3.1, side: 1.1, height: 1.7 }],
        ["desk", "Line office", { distance: 3.2, side: 0.7, height: 1.9 }],
      ]) {
        const person = byJob(crew, job);
        if (person)
          places.push({
            name,
            ...facing(person, shot),
            words: `${nameOf(floor, person.group.userData.contact)}. ${data.crew[job]}.`,
          });
      }
      view.setSteps(
        places.map(({ name }) => name),
        select,
      );
      return places;
    },
  });
  view.controls.append(view.caption, view.playback.button);
  view.mount();
  return showModel(view.canvas, { scene: model, page: true });
}

function showAsk(stage, data) {
  const floor = installed.halls[data.hall];
  const view = guided(stage, "People on this floor");
  const asked = el("div", "showcase-row showcase-steps");
  asked.setAttribute("role", "group");
  asked.setAttribute("aria-label", "Questions");
  let places = [],
    speaker = 0,
    question = 0;
  const answer = () => {
    const { person } = places[speaker];
    const { job } = person.group.userData.contact;
    const name = nameOf(floor, person.group.userData.contact);
    press([...asked.children], question);
    view.mark(speaker);
    model.speak(person);
    const [topic, words] = QUESTIONS[question];
    if (topic === "job")
      return void (view.caption.textContent = `I’m the ${name.toLowerCase()}. ${data.crew[job]}.`);
    view.caption.textContent = localAnswer(words, {
      f: floor,
      name,
      job,
      site: floor.name,
      station: job === "operator" ? floor.equipment[0] : floor.name,
      assignmentCode: floor.code,
      covered: true,
    });
  };
  const choose = (step) => {
    view.playback.set(false);
    model.select(step);
  };
  asked.append(
    ...QUESTIONS.map(([, words], index) =>
      control(words, () => {
        if (!places.length) return;
        question = index;
        answer();
      }),
    ),
  );
  view.caption.textContent = "Calling the crew";
  const model = hallScene(floor, {
    playback: view.playback,
    changed(step) {
      speaker = step;
      // Left to play, each person answers the next question in turn.
      if (view.playback.playing) question = step % QUESTIONS.length;
      answer();
    },
    picked({ person }) {
      const job = person?.group.userData.contact.job;
      const at = places.findIndex(
        (place) => place.person.group.userData.contact.job === job,
      );
      if (at >= 0) model.select(at);
    },
    stops(crew) {
      places = [
        ["operator", { distance: 2.1, side: 0.75, height: 1.45 }],
        ["helper", { distance: 2.4, side: -0.5, height: 1.6 }],
        ["desk", { distance: 2.6, side: 0.6, height: 1.6 }],
      ]
        .map(([job, shot]) => {
          const person = byJob(crew, job);
          return person && { person, ...facing(person, shot) };
        })
        .filter(Boolean);
      view.setSteps(
        places.map(({ person }) =>
          nameOf(floor, person.group.userData.contact),
        ),
        choose,
      );
      return places;
    },
  });
  view.strip.classList.add("showcase-people");
  view.controls.append(view.caption, view.playback.button);
  view.mount();
  stage.append(asked);
  return showModel(view.canvas, { scene: model, page: true });
}

function showPark(stage) {
  const map = createLiveMapPreview({
    onAutoChange: (playing) => playback.set(playing),
  });
  const playback = playbackControl(stage, (playing) => {
    if (playing !== map.isAuto()) map.setAuto(playing);
  });
  const controls = el("div", "showcase-row");
  map.label.classList.add("showcase-caption");
  controls.append(
    control("Whole park", () => map.reset()),
    map.label,
    playback.button,
  );
  stage.append(map.element, controls);
  const sight = new IntersectionObserver(([entry]) =>
    map.setVisible(entry.isIntersecting),
  );
  sight.observe(stage);
  map.setActive(true);
  map.setAuto(playback.playing);
  return {
    dispose() {
      sight.disconnect();
      map.dispose();
    },
  };
}

function showOperate(stage, data) {
  return mountObjectViewer(
    stage,
    {
      models: data.machines.map((name) => ({
        code: name,
        group: { name },
        hall: {},
        item: { x: 0, z: 0, along: "x" },
      })),
    },
    { enforceAccess: false, page: true, guarded: true, demo: true },
  );
}

const SHOW = {
  watch: showWatch,
  operate: showOperate,
  trace: showTrace,
  crew: showAsk,
  park: showPark,
};

export function createShowcasePreview(sector = SECTOR_CLUSTER) {
  const data = PRESENTATIONS[sector.slug];
  let active = null,
    stage = null;
  function dispose() {
    active?.dispose();
    active = null;
    stage?.remove();
    stage = null;
  }
  return {
    dispose,
    mountInto(host, mode) {
      if (
        !host ||
        !data ||
        !SHOW[mode] ||
        (stage?.parentElement === host && stage.dataset.mode === mode)
      )
        return;
      dispose();
      stage = el("div", "cap-3d-stage");
      stage.dataset.mode = mode;
      host.append(stage);
      try {
        active = SHOW[mode](stage, data);
        host.classList.add("has-3d");
      } catch {
        // Without 3D drawing the host keeps its photograph.
        dispose();
        host.classList.remove("has-3d");
      }
    },
  };
}
