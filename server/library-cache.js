// Cached Object Library index, access checks & changelog builder extracted
// from server/community-routes.js. Process links live in library-processes.js.
import { buildProcessIndex } from "./library-processes.js";
import { CURRICULUM } from "../core/curriculum-directory.js";
import { MASTER_LMS_DIRECTORY } from "../core/lms-master-directory.js";
import { TEMPLATE_NAMES } from "../core/floor-templates.js";
import { FLOORS } from "../shared/campus.js";
import {
  buildFormulaRegistry,
  curriculumIdForLesson,
  enrichCurriculumDirectory,
  enrichSourceDirectory,
  formulaIdsForLesson,
} from "../core/teaching-map.js";

export const SECTOR_CLUSTER = Object.freeze({
  slug: "textile-garment",
  code: "CL-01",
  title: "Textile & Garment",
  description:
    "21 connected industrial campuses covering fibre, yarn, weaving, dyeing, denim, knit, garments, labs and offices.",
});

export function summarizeObjects(objects = []) {
  let software = 0,
    accepted = 0;
  const byCategory = { machine: 0, equipment: 0, role: 0, record: 0 };
  for (const obj of objects) {
    if (obj.acceptance) accepted++;
    else if (
      obj.review &&
      obj.review.state !== "reset" &&
      obj.review.level !== "reference"
    )
      software++;
    if (obj.category in byCategory) byCategory[obj.category]++;
  }
  return {
    total: objects.length,
    software,
    accepted,
    unverified: objects.length - software - accepted,
    byCategory,
  };
}

export function objectStatusOf(obj) {
  if (obj.acceptance) return { lane: "completed", status: "Accepted" };
  if (obj.review?.state === "reset")
    return { lane: "unverified", status: "Unverified" };
  if (obj.review?.level === "reference")
    return { lane: "unverified", status: "Reference checked" };
  if (obj.review) return { lane: "software", status: "Software checked" };
  return { lane: "unverified", status: "Unverified" };
}

export function floorAccess(
  floorId,
  session,
  freeFloors,
  isAdmin,
  public3d = false,
) {
  if (public3d) {
    const isFreeFloor = floorId ? freeFloors.includes(Number(floorId)) : false;
    return { canView3d: true, accessReason: "public", isFreeFloor };
  }
  if (!floorId) {
    if (isAdmin)
      return { canView3d: true, accessReason: "admin", isFreeFloor: false };
    if (session)
      return { canView3d: true, accessReason: "signed-in", isFreeFloor: false };
    return {
      canView3d: false,
      accessReason: "login-required",
      isFreeFloor: false,
    };
  }
  const num = Number(floorId);
  const isFreeFloor = freeFloors.includes(num);
  if (isAdmin) return { canView3d: true, accessReason: "admin", isFreeFloor };
  if (!session)
    return { canView3d: false, accessReason: "login-required", isFreeFloor };
  if (isFreeFloor || session.grants?.includes(num))
    return {
      canView3d: true,
      accessReason:
        isFreeFloor && !session.grants?.includes(num) ? "free-floor" : "pass",
      isFreeFloor,
    };
  return { canView3d: false, accessReason: "pass-required", isFreeFloor };
}

export function buildLibraryCache(snapshot) {
  const { inventory, inventoryRevision } = snapshot;
  const clusters = [],
    clusterBySlug = new Map(),
    buildingByCode = new Map(),
    floorByCode = new Map(),
    floorById = new Map(),
    objectById = new Map(),
    sameNameIndex = new Map();

  for (const campus of inventory.campuses) {
    const buildingsMap = new Map();
    for (const floor of campus.floors) {
      const [bCode, ...bRest] = floor.building.split(" · ");
      const bName = bRest.join(" · ") || floor.building;
      let building = buildingsMap.get(bCode);
      if (!building) {
        const bKey = `${campus.slug}--${bCode}`;
        building = {
          key: bKey,
          code: bCode,
          name: bName,
          label: floor.building,
          clusterSlug: campus.slug,
          clusterCode: campus.code,
          clusterTitle: campus.title,
          floors: [],
        };
        buildingsMap.set(bCode, building);
        buildingByCode.set(bKey, building);
      }
      const floorEntry = {
        id: floor.id,
        code: floor.code,
        title: floor.title,
        buildingCode: bCode,
        buildingName: bName,
        buildingLabel: floor.building,
        clusterSlug: campus.slug,
        clusterCode: campus.code,
        clusterTitle: campus.title,
        setup: floor.setup,
        sections: [...new Set(floor.objects.map((o) => o.section))],
        workflows: floor.workflows,
        stats: summarizeObjects(floor.objects),
        objects: floor.objects,
      };
      building.floors.push(floorEntry);
      floorByCode.set(floor.code, floorEntry);
      floorById.set(Number(floor.id), floorEntry);

      for (const obj of floor.objects) {
        objectById.set(obj.id, {
          object: obj,
          clusterSlug: campus.slug,
          clusterCode: campus.code,
          clusterTitle: campus.title,
          buildingCode: bCode,
          buildingName: bName,
          floorId: floor.id,
          floorCode: floor.code,
          floorTitle: floor.title,
          floor,
          location: `${campus.code} ${campus.title} · ${bCode} ${bName} · ${floor.code}`,
        });
        const nameKey = `${obj.category}::${obj.title}`;
        if (!sameNameIndex.has(nameKey)) sameNameIndex.set(nameKey, []);
        sameNameIndex.get(nameKey).push({
          id: obj.id,
          code: obj.objectCode || null,
          title: obj.title,
          clusterSlug: campus.slug,
          clusterCode: campus.code,
          clusterTitle: campus.title,
          floorCode: floor.code,
          floorTitle: floor.title,
          count: obj.count,
          ...objectStatusOf(obj),
        });
      }
    }

    const buildings = [...buildingsMap.values()].map((b) => ({
      key: b.key,
      code: b.code,
      name: b.name,
      label: b.label,
      floorCount: b.floors.length,
      stats: summarizeObjects(b.floors.flatMap((f) => f.objects)),
      floors: b.floors.map((f) => ({
        id: f.id,
        code: f.code,
        title: f.title,
        setup: f.setup,
        sectionCount: f.sections.length,
        stats: f.stats,
      })),
    }));
    const clusterEntry = {
      id: campus.id,
      slug: campus.slug,
      code: campus.code,
      title: campus.title,
      industry: "Textile & Garment",
      buildingCount: buildings.length,
      floorCount: campus.floors.length,
      stats: summarizeObjects(campus.floors.flatMap((f) => f.objects)),
      buildings,
    };
    clusters.push(clusterEntry);
    clusterBySlug.set(campus.slug, clusterEntry);
  }

  const commons = (inventory.commons ?? []).map((common) => {
    for (const obj of common.objects) {
      objectById.set(obj.id, {
        object: obj,
        common,
        clusterSlug: "commons",
        clusterCode: "GLOBAL",
        clusterTitle: "Global Commons",
        buildingCode: null,
        buildingName: null,
        floorId: null,
        floorCode: null,
        floorTitle: null,
        floor: null,
        location: "Global Commons Register",
      });
      const nameKey = `${obj.category}::${obj.title}`;
      if (!sameNameIndex.has(nameKey)) sameNameIndex.set(nameKey, []);
      sameNameIndex.get(nameKey).push({
        id: obj.id,
        code: obj.objectCode || null,
        title: obj.title,
        clusterSlug: "commons",
        clusterCode: "GLOBAL",
        clusterTitle: "Global Commons",
        floorCode: "GLOBAL",
        floorTitle: "Global Commons",
        count: obj.count,
        ...objectStatusOf(obj),
      });
    }
    return {
      id: common.id,
      title: common.title,
      stats: summarizeObjects(common.objects),
      objects: common.objects.map((o) => ({
        id: o.id,
        objectCode: o.objectCode || null,
        title: o.title,
        category: o.category,
        section: o.section,
        count: o.count,
        ...objectStatusOf(o),
      })),
    };
  });

  // Process links still use the compact park floor codes (C0F01–C0F64).
  // Keep those historical training destinations reachable in Library without
  // mixing their fixture floors into the public campus totals or inventing a
  // campus register for them.
  for (const floor of FLOORS.filter((entry) => entry.campus === 0)) {
    if (floorByCode.has(floor.code)) continue;
    floorByCode.set(floor.code, {
      id: floor.id,
      code: floor.code,
      title: floor.name,
      buildingCode: null,
      buildingName: "Training park",
      buildingLabel: "Works Tour park",
      clusterSlug: "commons",
      clusterCode: "GLOBAL",
      clusterTitle: "Global Commons",
      setup: `Park fixture · ${TEMPLATE_NAMES[floor.template - 1] ?? "Teaching floor"}`,
      sections: [],
      stats: summarizeObjects([]),
      objects: [],
      compact: true,
    });
  }

  const procIdx = buildProcessIndex(floorById);
  const formulaRegistry = buildFormulaRegistry(procIdx.lessons);
  const formulaById = new Map(formulaRegistry.map((f) => [f.id, f]));
  const masterDirectory = enrichSourceDirectory(
    MASTER_LMS_DIRECTORY,
    procIdx.lessons,
    procIdx.processSummaries,
  );
  const curriculumModules = enrichCurriculumDirectory(
    CURRICULUM,
    masterDirectory,
    procIdx.lessons,
    formulaRegistry,
  );
  const curriculumById = new Map(curriculumModules.map((m) => [m.id, m]));
  for (const lesson of procIdx.lessons) {
    lesson.curriculumId = curriculumIdForLesson(lesson);
    lesson.formulaIds = formulaIdsForLesson(lesson, formulaRegistry);
  }
  const totals = {
    sectorClusters: 1,
    campuses: clusters.length,
    clusters: clusters.length,
    buildings: buildingByCode.size,
    floors: clusters.reduce((total, cluster) => total + cluster.floorCount, 0),
    objects: objectById.size,
    checked: 0,
    accepted: 0,
    processes: procIdx.processes.length,
    lessons: procIdx.lessons.length,
    curriculum: curriculumModules.length,
    formulas: formulaRegistry.length,
  };
  for (const item of objectById.values()) {
    if (item.object.acceptance) totals.accepted++;
    else if (
      item.object.review &&
      item.object.review.state !== "reset" &&
      item.object.review.level !== "reference"
    )
      totals.checked++;
  }
  return {
    revision: inventoryRevision,
    statusRev: snapshot.revision ?? "",
    checks: snapshot.checks ?? [],
    clusters,
    commons,
    totals,
    clusterBySlug,
    buildingByCode,
    floorByCode,
    floorById,
    objectById,
    sameNameIndex,
    formulaRegistry,
    formulaById,
    masterDirectory,
    curriculumModules,
    curriculumById,
    ...procIdx,
  };
}

export { changelogsFor } from "./library-changelogs.js";
