// Builds /api/library/item/:type/:id payloads for cluster, campus, building,
// floor, process and object pages.
import { fail } from "./router.js";
import {
  SECTOR_CLUSTER,
  changelogsFor,
  floorAccess,
  objectStatusOf,
  summarizeObjects,
} from "./library-cache.js";
import { briefFloorObjects } from "./library-processes.js";

export function buildLibraryItemPayload({
  type,
  id,
  lib,
  posts,
  session,
  freeFloors,
  isAdmin,
  public3d = false,
}) {
  const baseAccess = {
    signedIn: Boolean(session),
    isAdmin,
    public3dEnabled: public3d,
    canView3d: public3d || Boolean(session) || isAdmin,
    accessReason: public3d
      ? "public"
      : isAdmin
        ? "admin"
        : session
          ? "signed-in"
          : "login-required",
    canContribute: Boolean(session),
  };
  const sectorCrumb = {
    label: `${SECTOR_CLUSTER.code} · ${SECTOR_CLUSTER.title}`,
    href: `/library/cluster/${SECTOR_CLUSTER.slug}`,
  };
  const libCrumb = { label: "Library", href: "/library" };

  if (type === "cluster" && id === SECTOR_CLUSTER.slug) {
    return {
      type,
      id,
      breadcrumbs: [libCrumb, sectorCrumb],
      item: {
        ...SECTOR_CLUSTER,
        campuses: lib.clusters,
        campusCount: lib.clusters.length,
        buildingCount: lib.totals.buildings,
        floorCount: lib.totals.floors,
        objectCount: lib.totals.objects,
        processCount: lib.totals.processes,
      },
      posts,
      changelogs: changelogsFor(lib, "cluster", SECTOR_CLUSTER, posts),
      access: baseAccess,
    };
  }
  if (type === "campus" || type === "cluster") {
    const c = lib.clusterBySlug.get(id);
    if (!c) throw fail(404, "Campus not found.");
    const campusProcs = lib.processesByCampusSlug.get(c.slug) ?? [];
    return {
      type: "campus",
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: `${c.code} · ${c.title}`, href: `/library/campus/${c.slug}` },
      ],
      item: {
        ...c,
        processCount: campusProcs.length,
        processes: campusProcs.slice(0, 24),
      },
      posts,
      changelogs: changelogsFor(lib, "campus", c, posts),
      access: baseAccess,
    };
  }
  if (type === "building") {
    const b =
      lib.buildingByCode.get(id) ??
      [...lib.buildingByCode.values()].find((x) => x.code === id);
    if (!b) throw fail(404, "Building not found.");
    const stats = summarizeObjects(b.floors.flatMap((f) => f.objects));
    return {
      type,
      id: b.key,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        {
          label: `${b.clusterCode} · ${b.clusterTitle}`,
          href: `/library/campus/${b.clusterSlug}`,
        },
        {
          label: `${b.code} · ${b.name}`,
          href: `/library/building/${encodeURIComponent(b.key)}`,
        },
      ],
      item: {
        key: b.key,
        code: b.code,
        name: b.name,
        label: b.label,
        clusterSlug: b.clusterSlug,
        clusterCode: b.clusterCode,
        clusterTitle: b.clusterTitle,
        stats,
        floors: b.floors.map((f) => ({
          id: f.id,
          code: f.code,
          title: f.title,
          setup: f.setup,
          stats: f.stats,
          access: floorAccess(f.id, session, freeFloors, isAdmin, public3d),
        })),
      },
      posts,
      changelogs: changelogsFor(lib, "building", { ...b, stats }, posts),
      access: baseAccess,
    };
  }
  if (type === "floor") {
    const f = lib.floorByCode.get(id);
    if (!f) throw fail(404, "Floor not found.");
    const access = floorAccess(f.id, session, freeFloors, isAdmin, public3d);
    const processes = lib.processesByFloorId.get(Number(f.id)) ?? [];
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        {
          label: `${f.clusterCode} · ${f.clusterTitle}`,
          href: `/library/campus/${f.clusterSlug}`,
        },
        {
          label: `${f.buildingCode} · ${f.buildingName}`,
          href: `/library/building/${encodeURIComponent(`${f.clusterSlug}--${f.buildingCode}`)}`,
        },
        { label: `${f.code} · ${f.title}`, href: `/library/floor/${f.code}` },
      ],
      item: {
        id: f.id,
        code: f.code,
        title: f.title,
        setup: f.setup,
        clusterSlug: f.clusterSlug,
        clusterCode: f.clusterCode,
        clusterTitle: f.clusterTitle,
        buildingCode: f.buildingCode,
        buildingName: f.buildingName,
        sections: f.sections,
        academicIds: lib.lessonIdsByFloor.get(Number(f.id)),
        stats: f.stats,
        processes,
        objects: f.objects.map((o) => ({
          id: o.id,
          objectCode: o.objectCode || null,
          title: o.title,
          category: o.category,
          section: o.section,
          count: o.count,
          basis: o.basis,
          target: o.target || null,
          ...objectStatusOf(o),
        })),
      },
      posts,
      changelogs: changelogsFor(lib, "floor", f, posts),
      access: { ...access, ...baseAccess },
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
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: "Processes", href: "/library#processes" },
        {
          label: `${process.id} · ${process.title}`,
          href: `/library/process/${process.id}`,
        },
      ],
      item: {
        ...process,
        shortId: process.shortId ?? process.id,
        academicLessons: (process.academicIds ?? [])
          .map((lessonId) => lib.academyById?.get(lessonId))
          .filter(Boolean),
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
      access: {
        ...baseAccess,
        canView3d: public3d || Boolean(session) || isAdmin,
        accessReason: public3d
          ? "public"
          : isAdmin
            ? "admin"
            : session
              ? "signed-in"
              : "login-required",
      },
    };
  }
  if (type === "lesson") {
    const lesson = lib.academyById?.get(id);
    if (!lesson) throw fail(404, "Lesson not found.");
    return {
      type,
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        { label: "Lessons", href: "/library#academy" },
        {
          label: `L${lib.lessons.indexOf(lesson) + 1} · ${lesson.title}`,
          href: `/library/lesson/${encodeURIComponent(lesson.id)}`,
        },
      ],
      item: {
        ...lesson,
        code: `L${lib.lessons.indexOf(lesson) + 1}`,
        // Keep lesson content scoped to formulas authored for that lesson.
        // The full registry remains available on the curriculum directory.
        formulas: lesson.formulas ?? [],
        processes: lib.processSummaries.filter((p) =>
          p.academicIds.includes(id),
        ),
      },
      posts,
      changelogs: changelogsFor(lib, "lesson", lesson, posts),
      access: baseAccess,
    };
  }
  const e = lib.objectById.get(id);
  if (!e) throw fail(404, "Object not found.");
  const access = floorAccess(e.floorId, session, freeFloors, isAdmin, public3d);
  const otherLocations = (
    lib.sameNameIndex.get(`${e.object.category}::${e.object.title}`) ?? []
  ).filter((l) => l.id !== id);
  const processes = e.floorId
    ? (lib.processesByFloorId.get(Number(e.floorId)) ?? []).slice(0, 12)
    : [];
  const crumbs = [libCrumb];
  if (e.clusterSlug !== "commons") {
    crumbs.push(sectorCrumb, {
      label: `${e.clusterCode} · ${e.clusterTitle}`,
      href: `/library/campus/${e.clusterSlug}`,
    });
    if (e.buildingCode)
      crumbs.push({
        label: `${e.buildingCode} · ${e.buildingName}`,
        href: `/library/building/${encodeURIComponent(`${e.clusterSlug}--${e.buildingCode}`)}`,
      });
    if (e.floorCode)
      crumbs.push({
        label: `${e.floorCode} · ${e.floorTitle}`,
        href: `/library/floor/${e.floorCode}`,
      });
  } else crumbs.push({ label: "Global Commons", href: "/library" });
  crumbs.push({
    label: e.object.title,
    href: `/library/object/${encodeURIComponent(id)}`,
  });
  return {
    type,
    id,
    breadcrumbs: crumbs,
    item: {
      object: e.object,
      academicIds: lib.lessons
        .filter((l) => l.linkedObjects.some((o) => o.id === id))
        .map((l) => l.id),
      status: objectStatusOf(e.object),
      clusterSlug: e.clusterSlug,
      clusterCode: e.clusterCode,
      clusterTitle: e.clusterTitle,
      buildingCode: e.buildingCode,
      buildingName: e.buildingName,
      floorId: e.floorId,
      floorCode: e.floorCode,
      floorTitle: e.floorTitle,
      location: e.location,
      otherLocations,
      processes,
      floorDescriptor:
        access.canView3d && e.floor
          ? {
              id: e.floor.id,
              code: e.floor.code,
              title: e.floor.title,
              objects: e.floor.objects,
            }
          : null,
    },
    posts,
    changelogs: changelogsFor(lib, "object", e, posts),
    access: { ...access, ...baseAccess },
  };
}
