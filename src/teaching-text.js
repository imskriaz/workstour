// The machine guides and the working notes are long and grow with every one
// written. They are fetched once, when the first object that may have one is
// opened, and not by every page on arrival.
let guides = null,
  notes = null,
  coming = null;

export function loadTeaching() {
  coming ??= Promise.all([
    import("../core/engineering-guides.js"),
    import("../core/notes/index.js"),
  ]).then(
    ([guideText, noteText]) => {
      guides = guideText;
      notes = noteText;
    },
    (error) => {
      // A lost connection: the next object opened asks again.
      coming = null;
      throw error;
    },
  );
  return coming;
}

// What is known of an object once `loadTeaching` has finished.
export const engineeringGuide = (object) => guides?.engineeringGuide(object);
export const guideSections = () => guides?.guideSections ?? [];
export const noteFor = (title) => notes?.noteFor(title);
