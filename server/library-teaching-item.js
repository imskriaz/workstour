// Payload builders for Teaching & Process Library entries (curriculum,
// lesson, formula, process) extracted from server/library-item.js.
import { fail } from "./router.js";
import { changelogsFor, objectStatusOf } from "./library-cache.js";
import { briefFloorObjects } from "./library-processes.js";

export function buildTeachingOrProcessPayload({
  type,
  id,
  lib,
  posts,
  baseAccess,
  libCrumb,
  sectorCrumb,
}) {
  if (type === "curriculum") {
    const mod = lib.curriculumById?.get(id);
    if (!mod) throw fail(404, "Curriculum module not found.");
    const lessons = (mod.lessonIds ?? [])
      .map((lid) => lib.academyById?.get(lid))
      .filter(Boolean)
      .map((l) => ({
        id: l.id,
        code: `L${lib.lessons.indexOf(l) + 1}`,
        title: l.title,
        category: l.category,
        stepCount: l.steps?.length ?? 0,
        floorCount: l.linkedFloors?.length ?? 0,
        objectCount: l.linkedObjects?.length ?? 0,
        formulaIds: l.formulaIds ?? [],
      }));
    const formulas = (mod.formulaIds ?? [])
      .map((fid) => lib.formulaById?.get(fid))
      .filter(Boolean);
    const lessonSet = new Set(mod.lessonIds ?? []);
    const processes = lib.processSummaries
      .filter((p) => p.academicIds.some((lid) => lessonSet.has(lid)))
      .slice(0, 36);
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: "Modules", href: "/library/modules" },
        {
          label: `${mod.code} · ${mod.title}`,
          href: `/library/curriculum/${encodeURIComponent(mod.id)}`,
        },
      ],
      item: { ...mod, lessons, formulas, processes },
      posts,
      changelogs: changelogsFor(lib, "curriculum", mod, posts),
      access: baseAccess,
    };
  }
  if (type === "formula") {
    const formula = lib.formulaById?.get(id);
    if (!formula) throw fail(404, "Formula not found.");
    const modules = (formula.curriculumIds ?? [])
      .map((cid) => lib.curriculumById?.get(cid))
      .filter(Boolean)
      .map((m) => ({
        id: m.id,
        code: m.code,
        title: m.title,
        roleTrack: m.roleTrack,
      }));
    const lessons = (formula.lessonIds ?? [])
      .map((lid) => lib.academyById?.get(lid))
      .filter(Boolean)
      .map((l) => ({
        id: l.id,
        code: `L${lib.lessons.indexOf(l) + 1}`,
        title: l.title,
        category: l.category,
      }));
    const lessonSet = new Set(formula.lessonIds ?? []);
    const processes = lib.processSummaries
      .filter((p) => p.academicIds.some((lid) => lessonSet.has(lid)))
      .slice(0, 24);
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: "Toolkit", href: "/library/tools" },
        { label: "Formulas", href: "/library/formulas" },
        {
          label: `${formula.code} · ${formula.name}`,
          href: `/library/formula/${encodeURIComponent(formula.id)}`,
        },
      ],
      item: { ...formula, title: formula.name, modules, lessons, processes },
      posts,
      changelogs: changelogsFor(lib, "formula", formula, posts),
      access: baseAccess,
    };
  }
  if (type === "process") {
    const process = lib.processById.get(id);
    if (!process) throw fail(404, "Process not found.");
    const fromFull = lib.floorById.get(Number(process.from)),
      toFull = lib.floorById.get(Number(process.to));
    const fromFid = Number(process.fromFloor?.id ?? process.from);
    const toFid = Number(process.toFloor?.id ?? process.to);
    const upstream = (lib.incomingByFloorId?.get(fromFid) ?? [])
      .filter((p) => p.id !== process.id)
      .slice(0, 12);
    const downstream = (lib.outgoingByFloorId?.get(toFid) ?? [])
      .filter((p) => p.id !== process.id)
      .slice(0, 12);
    const groupBySection = (floor) => {
      const map = new Map();
      for (const o of floor?.objects ?? []) {
        const key = o.section || "General";
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({
          id: o.id,
          objectCode: o.objectCode || null,
          title: o.title,
          category: o.category,
          count: o.count,
        });
      }
      return [...map.entries()].map(([section, objects]) => ({
        section,
        objects: objects.slice(0, 12),
        total: objects.length,
      }));
    };
    const relatedMap = new Map();
    for (const fid of [fromFid, toFid])
      for (const p of lib.processesByFloorId.get(fid) ?? [])
        if (p.id !== process.id && !relatedMap.has(p.id))
          relatedMap.set(p.id, p);
    const academicLessons = (process.academicIds ?? [])
      .map((lid) => lib.academyById?.get(lid))
      .filter(Boolean)
      .map((l) => ({ ...l, code: `L${lib.lessons.indexOf(l) + 1}` }));
    const formulas = [
      ...new Set(academicLessons.flatMap((l) => l.formulaIds ?? [])),
    ]
      .map((fid) => lib.formulaById?.get(fid))
      .filter(Boolean);
    const modules = [...new Set(academicLessons.map((l) => l.curriculumId))]
      .filter(Boolean)
      .map((cid) => lib.curriculumById?.get(cid))
      .filter(Boolean)
      .map((m) => ({ id: m.id, code: m.code, title: m.title }));
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: "Processes", href: "/library/processes" },
        {
          label: `${process.shortId ?? process.id} · ${process.title}`,
          href: `/library/process/${process.id}`,
        },
      ],
      item: {
        ...process,
        shortId: process.shortId ?? process.id,
        academicLessons,
        formulas,
        modules,
        fromObjects: briefFloorObjects(fromFull, objectStatusOf, 18),
        toObjects: briefFloorObjects(toFull, objectStatusOf, 18),
        fromSections: groupBySection(fromFull),
        toSections: groupBySection(toFull),
        upstream,
        downstream,
        fromObjectTotal: fromFull?.objects?.length ?? 0,
        toObjectTotal: toFull?.objects?.length ?? 0,
        relatedProcesses: [...relatedMap.values()].slice(0, 14),
      },
      posts,
      changelogs: changelogsFor(lib, "process", process, posts),
      access: baseAccess,
    };
  }
  const lesson = lib.academyById?.get(id);
  if (!lesson) throw fail(404, "Lesson not found.");
  const mod = lib.curriculumById?.get(lesson.curriculumId);
  const linkedFormulas = (lesson.formulaIds ?? [])
    .map((fid) => lib.formulaById?.get(fid))
    .filter(Boolean);
  return {
    type,
    id,
    breadcrumbs: [
      libCrumb,
      sectorCrumb,
      ...(mod
        ? [
            {
              label: `${mod.code} · ${mod.title}`,
              href: `/library/curriculum/${encodeURIComponent(mod.id)}`,
            },
          ]
        : [{ label: "Lessons", href: "/library/lessons" }]),
      {
        label: `L${lib.lessons.indexOf(lesson) + 1} · ${lesson.title}`,
        href: `/library/lesson/${encodeURIComponent(lesson.id)}`,
      },
    ],
    item: {
      ...lesson,
      code: `L${lib.lessons.indexOf(lesson) + 1}`,
      curriculum: mod
        ? {
            id: mod.id,
            code: mod.code,
            title: mod.title,
            roleTrack: mod.roleTrack,
          }
        : null,
      formulas: linkedFormulas.length
        ? linkedFormulas
        : (lesson.formulas ?? []),
      processes: lib.processSummaries.filter((p) => p.academicIds.includes(id)),
    },
    posts,
    changelogs: changelogsFor(lib, "lesson", lesson, posts),
    access: baseAccess,
  };
}
