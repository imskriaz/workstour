// An object selected in the park, shown in the information panel. A scene
// says what was selected as a `subject`:
//   { code, name, floor, section?, count?, size, basis, use?, holds?, page?,
//     notice?, drawn?, item? }
// Its note is found by its name, its register entry comes with its floor,
// and the panel is drawn at once with what is known already.
import { registerFacts, sizeWords } from "../shared/object-facts.js";
import { subjectView } from "./info-subject.js";
import { drawPracticePage } from "./practice-page.js";

const PAGE = { width: 1040, height: 640 };

// A record's practice page, as wide as the panel.
function pageOf(page) {
  if (!page) return null;
  const canvas = document.createElement("canvas");
  Object.assign(canvas, PAGE);
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    ["Practice page.", page.heading, ...page.lines].join(" "),
  );
  drawPracticePage(
    canvas.getContext("2d"),
    page,
    0,
    0,
    PAGE.width,
    PAGE.height,
    PAGE.width * 0.75,
  );
  return canvas;
}

export function createParkInfo(panel, { get, look, inspect = () => null }) {
  // A new click can arrive before the last floor departure is announced.
  // Keep the pending request separate from the subject still on screen.
  let selected = null,
    displayed = null,
    clearing = false;
  const view = subjectView(panel, () => {
      displayed = null;
      if (!clearing) selected = null;
    }),
    floors = new Map();
  let noteFor = () => null;
  // The notes are only words, and many: they follow the park in.
  const notes = import("../core/notes/index.js").then((m) => {
    noteFor = m.noteFor;
  });
  const registers = (floor) => {
    if (!get || !floor) return Promise.resolve(null);
    if (!floors.has(floor))
      floors.set(
        floor,
        get("floors/" + floor)
          .then((detail) => detail.registers)
          .catch(() => {
            // Asked for again with the next selection.
            floors.delete(floor);
            return null;
          }),
      );
    return floors.get(floor);
  };

  async function show(subject) {
    const request = { floor: subject.floor };
    selected = request;
    await notes.catch(() => {});
    if (selected !== request) return;
    displayed = request;
    const { code, name, count, size, basis, use, holds, page, notice } =
        subject,
      facts = {
        code,
        name,
        count,
        use,
        holds,
        page: pageOf(page),
        size: size && sizeWords(size, basis),
      };
    view.show({
      note: noteFor(name),
      facts,
      notice,
      inspection: inspect(subject),
    });
    look(subject, panel.aside());
    const sections = await registers(subject.floor);
    if (selected !== request || displayed !== request) return;
    const entry = registerFacts(
      sections,
      subject.registeredAs ?? name,
      subject.section,
    );
    // Its own count, where the floor holds more than one lot of a kind.
    if (entry) view.update({ code, ...entry, count: count ?? entry.count });
  }
  return {
    show,
    leave({ floor }) {
      if (selected?.floor === floor) selected = null;
      if (displayed?.floor !== floor) return;
      displayed = null;
      // An empty panel closes automatically. Preserve a different floor's
      // selection while that close runs.
      clearing = true;
      try {
        view.clear();
      } finally {
        clearing = false;
      }
    },
    dispose() {
      selected = displayed = null;
      view.clear();
    },
    state: () =>
      view.code
        ? { code: view.code, tab: view.tab, inspection: view.inspection }
        : null,
  };
}
