// Process-flow indexing helpers for the Object Library, built from
// shared/process.js LINKS and linked to campuses, floors and objects.
import { LINKS } from "../shared/process.js";
import { FLOORS } from "../shared/campus.js";

const floorRef = (f) =>
  f
    ? {
        id: f.id,
        code: f.code,
        title: f.title,
        buildingCode: f.buildingCode,
        buildingName: f.buildingName,
        clusterSlug: f.clusterSlug,
        clusterCode: f.clusterCode,
        clusterTitle: f.clusterTitle,
      }
    : null;
const parkFloorRef = (id, installed) => {
  if (installed) return floorRef(installed);
  const f = FLOORS[Number(id) - 1];
  return f
    ? {
        id: f.id,
        code: f.code,
        title: f.name,
        buildingCode: null,
        buildingName: "Works Tour park",
        clusterSlug: "commons",
        clusterCode: "GLOBAL",
        clusterTitle: "Global Commons",
      }
    : null;
};

export const processSummary = (p) => ({
  id: p.id,
  title: p.title,
  type: p.type,
  from: p.from,
  to: p.to,
  fromCode: p.fromFloor?.code ?? String(p.from),
  toCode: p.toFloor?.code ?? String(p.to),
  fromTitle: p.fromFloor?.title ?? "",
  toTitle: p.toFloor?.title ?? "",
  campusCode: p.fromFloor?.clusterCode ?? "GLOBAL",
  campusSlug: p.fromFloor?.clusterSlug ?? "commons",
  campusTitle: p.fromFloor?.clusterTitle ?? "Global Commons",
});

export function buildProcessIndex(floorById) {
  const installedFloors = [...floorById.values()].sort((a, b) => a.id - b.id);
  const processes = LINKS.map((link, index) => {
    const fromFloor =
      floorRef(floorById.get(Number(link.from))) ??
      parkFloorRef(link.from, installedFloors[Number(link.from) - 1]);
    const toFloor =
      floorRef(floorById.get(Number(link.to))) ??
      parkFloorRef(link.to, installedFloors[Number(link.to) - 1]);
    const campuses = [];
    const seen = new Set();
    for (const ref of [fromFloor, toFloor]) {
      if (!ref || seen.has(ref.clusterSlug)) continue;
      seen.add(ref.clusterSlug);
      campuses.push({
        slug: ref.clusterSlug,
        code: ref.clusterCode,
        title: ref.clusterTitle,
      });
    }
    const fromLabel = fromFloor
      ? `${fromFloor.code} ${fromFloor.title}`
      : `floor ${link.from}`;
    const toLabel = toFloor
      ? `${toFloor.code} ${toFloor.title}`
      : `floor ${link.to}`;
    return Object.freeze({
      id: `P${String(index + 1).padStart(4, "0")}`,
      title: link.label,
      type: link.type,
      from: link.from,
      to: link.to,
      fromFloor,
      toFloor,
      campuses,
      description: `${link.type} flow from ${fromLabel} to ${toLabel}.`,
    });
  });

  const processesByFloorId = new Map();
  const processesByCampusSlug = new Map();
  const addFloorProc = (fid, sum) => {
    const k = Number(fid);
    if (!processesByFloorId.has(k)) processesByFloorId.set(k, []);
    processesByFloorId.get(k).push(sum);
  };
  const addCampusProc = (slug, p) => {
    if (!slug) return;
    if (!processesByCampusSlug.has(slug)) processesByCampusSlug.set(slug, []);
    const list = processesByCampusSlug.get(slug);
    if (!list.some((x) => x.id === p.id)) list.push(processSummary(p));
  };
  const incomingByFloorId = new Map();
  const outgoingByFloorId = new Map();
  const addDir = (map, fid, sum) => {
    const k = Number(fid);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(sum);
  };
  for (const p of processes) {
    const sum = processSummary(p);
    addFloorProc(p.fromFloor?.id ?? p.from, { ...sum, direction: "out" });
    addFloorProc(p.toFloor?.id ?? p.to, { ...sum, direction: "in" });
    addDir(outgoingByFloorId, p.fromFloor?.id ?? p.from, sum);
    addDir(incomingByFloorId, p.toFloor?.id ?? p.to, sum);
    for (const c of p.campuses) addCampusProc(c.slug, p);
  }
  return {
    processes,
    processSummaries: processes.map(processSummary),
    processById: new Map(processes.map((p) => [p.id, p])),
    processesByFloorId,
    incomingByFloorId,
    outgoingByFloorId,
    processesByCampusSlug,
  };
}

export function briefFloorObjects(floor, statusOf, limit = 24) {
  if (!floor?.objects?.length) return [];
  const ranked = [...floor.objects].sort((a, b) => {
    const prio = (c) =>
      c === "machine" ? 0 : c === "equipment" ? 1 : c === "record" ? 2 : 3;
    return prio(a.category) - prio(b.category);
  });
  return ranked.slice(0, limit).map((o) => ({
    id: o.id,
    objectCode: o.objectCode || null,
    title: o.title,
    category: o.category,
    section: o.section,
    count: o.count,
    ...statusOf(o),
  }));
}
