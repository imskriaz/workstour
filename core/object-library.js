// An exact name is a way to find candidate models. A register entry and
// a model never prove a physical installation, even with a unique match.
import { objectKinds, DESIGN_VALUE, checkObjectKind } from "./object-kinds.js";
import { PRACTICE_MARK } from "./record-pages.js";
import { DOCUMENT_SIZE } from "./work-record-kinds.js";

const keyOf = (category, title) => JSON.stringify([category, title]);

// This is the visitor's practice folder. It does not assert that the original
// document is paper, kept in a binder, or has any particular fields.
function practiceFolder(title) {
  const folder = {
    name: title,
    category: "record",
    registeredAs: [title],
    mount: "desk",
    basis: DESIGN_VALUE,
    form: "binder",
    size: [...DOCUMENT_SIZE.binder],
    use: "Use this practice folder to identify the record and the work area that requires it.",
    page: {
      heading: title,
      lines: [
        PRACTICE_MARK,
        "Find the work area in the register.",
        "What would you need to check there?",
      ],
    },
  };
  checkObjectKind(folder);
  return folder;
}

export function objectLibrary({ commons, campuses }) {
  const candidates = new Map(),
    entries = new Map(),
    types = new Map();
  for (const kind of objectKinds.all()) {
    for (const name of kind.registeredAs) {
      const key = keyOf(kind.category, name);
      if (!candidates.has(key)) candidates.set(key, new Set());
      candidates.get(key).add(kind.id);
    }
  }

  function collect(objects, location) {
    for (const row of objects) {
      const { id, title, category, count } = row;
      if (!id || entries.has(id))
        throw Error("Missing or duplicate library entry " + id);
      if (
        !title?.trim() ||
        !category?.trim() ||
        !Number.isSafeInteger(count) ||
        count < 1
      )
        throw Error("Invalid library entry " + id);
      const key = keyOf(category, title);
      if (!types.has(key)) {
        const models = [...(candidates.get(key) ?? [])];
        types.set(key, {
          category,
          title,
          models,
          entries: [],
          ...(category === "record" &&
            !models.length && { practice: practiceFolder(title) }),
        });
      }
      const type = types.get(key);
      type.entries.push(id);
      entries.set(id, { ...location, ...row, type: key });
    }
  }
  for (const group of commons) collect(group.objects, { standard: group.id });
  for (const campus of campuses)
    for (const floor of campus.floors)
      collect(floor.objects, { campus: campus.slug, floor: floor.code });

  return { entries, types };
}

export { grounds, outdoorCommons } from "./outdoor-library.js";
