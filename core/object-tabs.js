// Which tabs a kind of object has in the information panel, what each shows
// and which controls belong to it (owner, 26 December: tabs and contents as
// they matter for the object). A kind of object is one entry here, and a note
// (core/object-notes.js) names its kind. `shows` are the blocks drawn by
// src/info-blocks.js, `controls` the ids of what the object can do in the
// park. A note may give a tab the word used for it at work: a sewing
// machine's first tab of steps is "Stitch". A tab with nothing to show is left out.
// Four tabs at most (owner, 2 January 2027): what is read together stands in
// one tab, so the parts follow the steps that move them, and everything that
// keeps the thing right is "Care".
const tab = (key, title, shows, controls = []) =>
  Object.freeze({ key, title, shows, controls });

// The first tab of every object is its summary: what it is, its main figures
// and everything that can be done with it.
const ABOUT = "About";
const glance = (controls, ...first) =>
  tab("glance", ABOUT, [...first, "what", "figures", "more"], controls);

const PARTS = ["parts", "simplified"],
  CARE = ["safety", "settings", "checks", "faults"];

export const OBJECT_TABS = Object.freeze({
  // Something runs, and the visitor wants to see it run.
  machine: [
    glance(["run", "xray", "apart"]),
    tab("use", "Steps", ["flow", ...PARTS], ["run", "xray", "apart"]),
    tab("setup", "Care", CARE),
    tab("learn", "Learn", ["principle", "formula", "question", "course"]),
  ],
  // A sample goes in and an answer comes out, so its reading comes next.
  instrument: [
    glance(["test", "xray", "apart"]),
    tab("use", "Test", ["flow", ...PARTS], ["test", "xray", "apart"]),
    tab("learn", "Result", ["formula", "principle", "question", "course"]),
    tab("setup", "Care", CARE),
  ],
  // For an emergency: how it is used, and whether it is ready.
  emergency: [
    glance(["practise"]),
    tab("use", "Use", ["flow", "safety"], ["practise"]),
    tab("setup", "Checks", ["checks", "settings", "parts"]),
    tab("learn", "Learn", ["principle", "question", "course"]),
  ],
  // A bench or a place of work: the job done on it.
  workplace: [
    glance([]),
    tab("use", "Tasks", ["flow", "checks", "safety"]),
    tab("setup", "Setup", ["settings", "faults", "parts"]),
    tab("learn", "Learn", ["principle", "formula", "question", "course"]),
  ],
  // Something that holds things: one page says all there is to say.
  store: [
    tab("glance", ABOUT, ["what", "figures", "more", "checks"], ["open"]),
  ],
  // A form or a book: the page itself comes first.
  record: [
    tab(
      "glance",
      ABOUT,
      ["page", "what", "figures", "more", "checks"],
      ["turn"],
    ),
  ],
});
const PLAIN = [
  tab("glance", ABOUT, ["what", "page", "figures", "more", "unwritten"]),
];

// The summary opens with one sentence. What else there is to say of the
// object follows its figures.
export function whatOf({ note, facts }) {
  const words = note?.what ?? facts.use ?? facts.does ?? "",
    end = words.search(/[.!?]\s+(?=[A-Z])/);
  return end < 0
    ? [words, ""]
    : [words.slice(0, end + 1), words.slice(end + 1).trim()];
}
const has = {
  what: (subject) => whatOf(subject)[0],
  more: (subject) => whatOf(subject)[1],
  page: ({ facts }) => facts.page,
  flow: ({ note }) => note?.flow,
  parts: ({ note }) => note?.parts?.length,
  simplified: ({ note, inspection }) =>
    inspection?.simplified ?? note?.simplified,
  settings: ({ note }) => note?.work?.settings?.length,
  checks: ({ note }) => note?.work?.checks?.length,
  faults: ({ note }) => note?.work?.faults?.length,
  safety: ({ note }) => note?.work?.safety?.length,
  principle: ({ note }) => note?.study?.principle,
  formula: ({ note }) => note?.study?.formula,
  question: ({ note }) => note?.study?.question,
  course: ({ note }) => note?.study?.course,
  unwritten: ({ note, facts }) => !note && !facts.use,
  figures: () => true,
};
export const BLOCKS = Object.freeze(Object.keys(has));

// The tabs of one subject: { note, facts, inspection }.
export function tabsOf(subject) {
  const { note } = subject,
    kind = note ? OBJECT_TABS[note.kind] : PLAIN;
  return kind
    .map((entry) => {
      const shows = entry.shows.filter((block) => has[block](subject)),
        // Without its steps the tab is named by what is left in it.
        only = entry.key === "use" && shows[0] === "parts" ? "Parts" : null;
      return {
        ...entry,
        title: only ?? note?.words?.[entry.key] ?? entry.title,
        shows,
      };
    })
    .filter(({ shows }) => shows.length);
}
