// What is known about each kind of object, for the information panel. One
// note serves every floor where the object stands: it is found by the name
// the register gives the object. A note holds words and numbers only. The
// panel (src/info-subject.js) draws it, so a new kind of object is a new
// record in core/notes/ and no new code.
import { createRegistry } from "./kernel.js";
import { OBJECT_TABS } from "./object-tabs.js";

const text = (value, name, most = 420) => {
  if (typeof value !== "string" || !value.trim())
    throw Error(`${name} is empty`);
  if (value.length > most) throw Error(`${name} is over ${most} characters`);
};
const list = (value, name, least, most) => {
  if (!Array.isArray(value) || value.length < least || value.length > most)
    throw Error(`${name} needs ${least} to ${most} entries`);
  return value;
};

export const objectNotes = createRegistry("object note", (note) => {
  text(note.title, "title", 60);
  text(note.what, "what");
  // The kind says which tabs it has; `words` are its own names for them.
  const tabs = OBJECT_TABS[note.kind];
  if (!tabs) throw Error(`kind "${note.kind}" has no tabs`);
  for (const [key, word] of Object.entries(note.words ?? {})) {
    if (!tabs.some((tab) => tab.key === key))
      throw Error(`a word for ${key}, which is no tab of a ${note.kind}`);
    text(word, "tab word", 14);
  }
  if (!Array.isArray(note.names) || !note.names.length)
    throw Error("names must list the register names it serves");
  for (const pattern of note.names)
    if (!(pattern instanceof RegExp)) throw Error("names must be patterns");

  // Every source was opened. `gives` says what was taken from it.
  const sources = list(note.sources, "sources", 1, 12);
  for (const { title, url, gives } of sources) {
    text(title, "source title", 160);
    text(gives, "source gives", 240);
    if (!/^https?:\/\//.test(url ?? "")) throw Error(`${title} has no address`);
  }
  const cited = (entry, name) => {
    if (!Number.isInteger(entry.source) || !sources[entry.source])
      throw Error(`${name} names no source`);
  };

  // The way of the material, or the steps of using it. A step may name the
  // part that does it, so that the panel can light that part.
  const parts = new Set();
  for (const part of list(note.parts ?? [], "parts", 0, 12)) {
    text(part.name, "part name", 48);
    text(part.does, `part ${part.name}`, 200);
    parts.add(part.name);
  }
  if (note.flow) {
    text(note.flow.in, "flow in", 48);
    text(note.flow.out, "flow out", 48);
    for (const step of list(note.flow.steps, "flow steps", 2, 8)) {
      text(step.name, "step name", 32);
      text(step.does, `step ${step.name}`, 200);
      if (step.part && !parts.has(step.part))
        throw Error(`step ${step.name} names an unknown part, ${step.part}`);
    }
  }

  const work = note.work ?? {};
  if (work.who) text(work.who, "who", 160);
  for (const setting of list(work.settings ?? [], "settings", 0, 10)) {
    text(setting.name, "setting name", 60);
    text(setting.value, `setting ${setting.name}`, 90);
    cited(setting, `setting ${setting.name}`);
  }
  for (const check of list(work.checks ?? [], "checks", 0, 8))
    text(check, "check", 160);
  for (const fault of list(work.faults ?? [], "faults", 0, 8)) {
    text(fault.sign, "fault sign", 80);
    text(fault.cause, `cause of ${fault.sign}`, 160);
    text(fault.remedy, `remedy of ${fault.sign}`, 160);
    cited(fault, `fault ${fault.sign}`);
  }
  for (const rule of list(work.safety ?? [], "safety", 0, 6))
    text(rule, "safety", 160);

  const study = note.study;
  if (study) {
    text(study.course, "course", 90);
    text(study.principle, "principle", 700);
    if (study.formula) {
      text(study.formula.says, "formula", 120);
      for (const [symbol, meaning] of list(
        study.formula.where,
        "where",
        1,
        8,
      )) {
        text(symbol, "symbol", 16);
        text(meaning, `symbol ${symbol}`, 90);
      }
      text(study.formula.example, "worked example", 420);
      cited(study.formula, "formula");
    }
    if (study.question) {
      text(study.question.ask, "question", 240);
      text(study.question.answer, "answer", 420);
    }
  }
  if (note.simplified) text(note.simplified, "simplified", 200);
});

export function noteFor(name) {
  return (
    objectNotes.all().find(({ names }) => names.some((p) => p.test(name))) ??
    null
  );
}
