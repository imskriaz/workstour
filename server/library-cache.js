// Cached Object Library index, access checks & changelog builder extracted
// from server/community-routes.js so each module stays under 400 lines.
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
    else if (obj.review) software++;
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
  if (obj.review) return { lane: "software", status: "Checked" };
  return { lane: "unverified", status: "Unverified" };
}

export function floorAccess(floorId, session, freeFloors, isAdmin) {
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
        stats: summarizeObjects(floor.objects),
        objects: floor.objects,
      };
      building.floors.push(floorEntry);
      floorByCode.set(floor.code, floorEntry);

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

  const totals = {
    sectorClusters: 1,
    campuses: clusters.length,
    clusters: clusters.length,
    buildings: buildingByCode.size,
    floors: floorByCode.size,
    objects: objectById.size,
    checked: 0,
    accepted: 0,
  };
  for (const item of objectById.values()) {
    if (item.object.acceptance) totals.accepted++;
    else if (item.object.review) totals.checked++;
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
    objectById,
    sameNameIndex,
  };
}

const escapeRe = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matchChecks(checks, { codes = [], exact = [], limit = 20 }) {
  if (!checks?.length) return [];
  const codeRes = codes
    .filter((c) => c && c.length >= 2)
    .map((c) => new RegExp(`\\b${escapeRe(c)}\\b`, "i"));
  const needles = exact
    .filter((s) => s && s.length >= 4)
    .map((s) => s.toLowerCase());
  const out = [];
  for (const c of checks) {
    const hay = `${c.check ?? ""} ${c.result ?? ""} ${c.report ?? ""}`;
    const hit =
      (!codeRes.length && !needles.length) ||
      codeRes.some((re) => re.test(hay)) ||
      needles.some((n) => hay.toLowerCase().includes(n));
    if (!hit) continue;
    out.push({
      kind: "check",
      author: c.report || "Project log",
      title: c.check,
      body: c.result,
      date: c.date || "",
      status: "recorded",
      diff: null,
      note: "",
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function changelogsFor(lib, type, meta, posts) {
  const entries = posts.map((p) => ({
    kind: p.kind,
    author: p.author,
    title: p.title || "",
    body: p.body,
    date: p.at,
    status: p.status,
    diff: p.proposedChanges ?? null,
    note: p.moderatorNote || "",
    mediaData: p.mediaData || null,
    mediaCaption: p.mediaCaption || "",
  }));
  if (type === "object" && meta.object) {
    const obj = meta.object;
    if (obj.acceptance)
      entries.push({
        kind: "accepted",
        author: "Registry",
        title: "Acceptance passed",
        body:
          typeof obj.acceptance === "string"
            ? obj.acceptance
            : obj.acceptance.note || obj.acceptance.result || "Accepted.",
        date: obj.acceptance.date || "",
        status: "approved",
        diff: null,
        note: "",
      });
    if (obj.review?.software)
      entries.push({
        kind: "software",
        author: "Registry",
        title: "Software check",
        body: obj.review.software,
        date: obj.review.date || "",
        status: "verified",
        diff: null,
        note: "",
      });
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: "Registered entry",
        body: `${obj.title} (${obj.category}) · ${obj.count} (${obj.basis}) · ${obj.section}`,
        date: "",
        status: "active",
        diff: null,
        note: meta.location || "",
      },
      ...matchChecks(lib.checks, {
        codes: [obj.objectCode, meta.floorCode].filter(Boolean),
        exact: [obj.id],
        limit: 15,
      }),
    );
  } else if (type === "floor") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} floor register`,
        body: `${meta.stats.total} object groups · ${meta.stats.software} software checked · ${meta.stats.accepted} accepted`,
        date: "",
        status: "active",
        diff: null,
        note: meta.setup || "",
      },
      ...matchChecks(lib.checks, { codes: [meta.code], limit: 20 }),
    );
  } else if (type === "building") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} ${meta.name}`,
        body: `${meta.floors.length} floors · ${meta.stats.total} object groups`,
        date: "",
        status: "active",
        diff: null,
        note: "",
      },
      ...matchChecks(lib.checks, {
        codes: meta.floors.map((f) => f.code),
        exact: [meta.name],
        limit: 20,
      }),
    );
  } else if (type === "campus") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} ${meta.title}`,
        body: `${meta.buildingCount} buildings · ${meta.floorCount} floors · ${meta.stats.total} object groups`,
        date: "",
        status: "active",
        diff: null,
        note: "",
      },
      ...matchChecks(lib.checks, {
        codes: [meta.code],
        exact: [meta.title],
        limit: 25,
      }),
    );
  } else {
    entries.push(...matchChecks(lib.checks, { limit: 25 }));
  }
  return entries;
}
