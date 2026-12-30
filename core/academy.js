import { YARN } from "./academy-yarn.js";
import { FABRIC } from "./academy-fabric.js";
import { APPAREL } from "./academy-apparel.js";
import { EXTENSION } from "./academy-extension.js";
import { EXTENSION_SUPPORT } from "./academy-extension-support.js";

export const ACADEMY = Object.freeze([
  ...YARN,
  ...FABRIC,
  ...APPAREL,
  ...EXTENSION,
  ...EXTENSION_SUPPORT,
]);

export function buildAcademyIndex(floorById) {
  const lessons = [],
    academyById = new Map(),
    lessonIdsByFloor = new Map();
  for (const { match, ...data } of ACADEMY) {
    if (
      !/^[a-z0-9-]+$/.test(data.id) ||
      academyById.has(data.id) ||
      match.global ||
      match.sticky
    )
      throw Error("Invalid lesson " + data.id);
    const lesson = { ...data, linkedFloors: [], linkedObjects: [] };
    lessons.push(lesson);
    academyById.set(data.id, lesson);
  }
  for (const f of floorById.values()) {
    const ids = [];
    const machines = (f.objects ?? []).filter((o) =>
      ["machine", "equipment"].includes(o.category),
    );
    const names = new Set([f.title, ...(f.sections ?? [])].filter(Boolean));
    for (const { id, match } of ACADEMY) {
      const sectionMatches = new Set([...names].filter((n) => match.test(n)));
      const objects = machines.filter(
        (o) =>
          match.test(o.title) ||
          (o.category === "machine" && sectionMatches.has(o.section)),
      );
      if (!objects.length && !sectionMatches.size) continue;
      ids.push(id);
      const lesson = academyById.get(id);
      lesson.linkedFloors.push({
        code: f.code,
        title: f.title,
        clusterSlug: f.clusterSlug,
      });
      for (const o of objects)
        lesson.linkedObjects.push({
          id: o.id,
          title: o.title,
          code: o.objectCode || f.code,
        });
    }
    lessonIdsByFloor.set(Number(f.id), ids);
  }
  return { lessons, academyById, lessonIdsByFloor };
}

import {
  buildFormulaRegistry,
  curriculumIdForLesson,
  formulaIdsForLesson,
} from "./teaching-map.js";

export function lessonSummary(
  { id, title, category, steps, linkedFloors, linkedObjects, formulas },
  index = 0,
  formulaRegistry = null,
) {
  const registry = formulaRegistry ?? buildFormulaRegistry(ACADEMY);
  return {
    id,
    code: `L${index + 1}`,
    title,
    category,
    curriculumId: curriculumIdForLesson({ id }),
    stepCount: steps?.length ?? 0,
    floorCount: linkedFloors?.length ?? 0,
    objectCount: linkedObjects?.length ?? 0,
    formulaIds: formulaIdsForLesson({ id, formulas }, registry),
  };
}
