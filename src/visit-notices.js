// What the visit itself has to tell: a short line that goes by itself, and a
// book the visitor opened, such as the floor's entry register. A book is a
// page of the park's information panel (AGENTS.md, one information panel
// rule). A short line stands at the top of the panel while it is open, or in
// a small strip in its place: it never opens a page, takes the focus or
// enters a conversation.
const NOTE_MS = 3400;

export function createVisitNotices() {
  const note = document.querySelector("#access-note"),
    strip = document.createElement("aside"),
    pages = document.createElement("div");
  strip.className = "talk-window together-glass visit-notices";
  strip.setAttribute("aria-label", "Visit information");
  strip.hidden = true;
  note.before(strip);
  strip.append(note);
  let timeout, current, view;

  function clear() {
    clearTimeout(timeout);
    note.hidden = true;
    note.lastElementChild.textContent = "";
    strip.append(note);
    strip.hidden = true;
  }
  function drop() {
    const previous = current;
    current = null;
    previous?.element.remove();
    previous?.onClose();
    return Boolean(previous);
  }
  function close() {
    if (drop()) view.changed();
    clear();
  }
  return {
    get active() {
      return Boolean(current);
    },
    close,
    clear,
    // The panel comes with the park and goes with it.
    attach(panel) {
      view = panel.add({
        id: "visit",
        order: 0,
        element: pages,
        tabs: () => (current ? [{ key: "book", title: current.title }] : []),
        key: () => "book",
        select() {},
        closed: drop,
      });
    },
    show(element, title, onClose) {
      drop();
      current = { element, title, onClose };
      pages.replaceChildren(element);
      view.open();
    },
    say(text, colour) {
      clear();
      const open = document.querySelector(
        "#info-panel:not([hidden]) .talk-top",
      );
      if (open) open.after(note);
      else strip.hidden = false;
      const chip = note.querySelector(".id-chip");
      chip.hidden = !colour;
      chip.style.background = colour || "";
      note.hidden = false;
      note.lastElementChild.textContent = text;
      timeout = setTimeout(clear, NOTE_MS);
    },
  };
}
