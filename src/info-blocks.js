// The blocks the information panel is built from. Each draws one sort of
// thing a note or a floor's register can say (core/object-tabs.js says which
// tab of which kind of object shows it).
import { whatOf } from "../core/object-tabs.js";
import { flowView } from "./info-flow.js";

export function node(tag, content, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (Array.isArray(content)) element.append(...content.filter(Boolean));
  else if (content !== undefined && content !== null)
    element.textContent = content;
  return element;
}
const heading = (words) => node("h3", words);
const points = (title, items) => [
  heading(title),
  node(
    "ul",
    items.map((item) => node("li", item)),
  ),
];
// Pairs of a name and its value.
const facts = (pairs) =>
  node(
    "dl",
    pairs
      .filter(([, value]) => value)
      .flatMap(([name, value]) => [node("dt", name), node("dd", value)]),
  );
// Short answers side by side, and a long one across the whole width.
const HALF = 34;
const tiles = (pairs) =>
  node(
    "dl",
    pairs
      .filter(([, value]) => value)
      .map(([name, value]) =>
        node(
          "div",
          [node("dt", name), node("dd", value)],
          String(value).length > HALF ? "is-wide" : undefined,
        ),
      ),
    "info-figures",
  );
// The number of a source, as it stands in the list at the foot.
const from = ({ source }) => ` [${source + 1}]`;

// A part is pressed to be lit on the machine, where it can be opened.
function partList({ note, inspection }) {
  const list = node("ul", undefined, "info-parts");
  for (const { name, does } of note.parts) {
    const words = [node("b", name), " ", does];
    if (!inspection) {
      list.append(node("li", words));
      continue;
    }
    const button = node("button", words);
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      const on = button.getAttribute("aria-pressed") !== "true";
      for (const other of list.querySelectorAll("button"))
        other.setAttribute("aria-pressed", String(on && other === button));
      inspection.light(on ? name : null);
    };
    list.append(node("li", [button]));
  }
  list.stop = () => inspection?.light(null);
  return list;
}

const blocks = {
  what: (subject) => node("p", whatOf(subject)[0], "info-lead"),
  more: (subject) => node("p", whatOf(subject)[1]),
  page: ({ facts: f }) => node("div", [f.page], "info-page"),
  figures: ({ note, facts: f }) => {
    const { flow, work } = note ?? {},
      // The steps say what goes in and comes out, where there are any.
      goes = flow ? [] : [f.in, f.out];
    return tiles([
      ["In and out", goes.length && goes.every(Boolean) && goes.join(" → ")],
      ["Here it", note || f.use ? f.does : null],
      ["On this floor", [f.count, f.section].filter(Boolean).join(" · ")],
      ["Holds", f.holds],
      // The settings a note puts first are the ones it is known by.
      ...(work?.settings ?? [])
        .slice(0, 2)
        .map((s) => [s.name, s.value + from(s)]),
      ["Worked by", work?.who],
      ["Size", f.size],
      ["Number", f.code],
    ]);
  },
  unwritten: () =>
    node(
      "p",
      "Its teaching notes are not written yet. The facts above come from this floor's register.",
      "info-quiet",
    ),
  flow: ({ note, inspection }) => flowView(note, inspection),
  parts: partList,
  simplified: ({ note, inspection }) =>
    node("p", inspection?.simplified ?? note.simplified, "info-quiet"),
  settings: ({ note: { work } }) => [
    heading("Settings in production"),
    facts(work.settings.map((s) => [s.name, s.value + from(s)])),
  ],
  checks: ({ note: { work } }) => points("Routine checks", work.checks),
  safety: ({ note: { work } }) => points("Safety", work.safety),
  faults: ({ note: { work } }) =>
    work.faults.map((fault) =>
      node("details", [
        node("summary", fault.sign),
        facts([
          ["Cause", fault.cause],
          ["Remedy", fault.remedy + from(fault)],
        ]),
      ]),
    ),
  principle: ({ note: { study } }) => node("p", study.principle),
  formula: ({ note: { study } }) => [
    node("p", study.formula.says + from(study.formula), "info-formula"),
    facts(study.formula.where),
    heading("Worked example"),
    node("p", study.formula.example),
  ],
  question: ({ note: { study } }) =>
    node("details", [
      node("summary", study.question.ask),
      node("p", study.question.answer),
    ]),
  course: ({ note: { study } }) =>
    node("p", "Taught in: " + study.course, "info-quiet"),
};

// Every source, folded at the foot of each tab, so that a number beside a
// value is answered where it is read.
function sources({ note }) {
  const count = note.sources.length;
  return node(
    "details",
    [
      node("summary", count === 1 ? "1 source" : count + " sources"),
      node(
        "ol",
        note.sources.map(({ title, url, gives }) => {
          const link = node("a", title);
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          return node("li", [link, node("span", gives)]);
        }),
      ),
    ],
    "info-sources",
  );
}

export function drawBlocks(tab, subject, first) {
  const { notice, note } = subject;
  return [
    first &&
      notice &&
      node(
        "div",
        [node("strong", notice.title), node("p", notice.message)],
        notice.blocked ? "info-notice is-blocked" : "info-notice",
      ),
    ...tab.shows.flatMap((block) => blocks[block](subject)),
    note && sources(subject),
  ].filter(Boolean);
}
