// Builds /api/library/item/:type/:id payloads for cluster, campus, building,
// floor and object pages. Kept separate so library-routes.js stays compact.
import { fail } from "./router.js";
import {
  SECTOR_CLUSTER,
  changelogsFor,
  floorAccess,
  objectStatusOf,
  summarizeObjects,
} from "./library-cache.js";

export function buildLibraryItemPayload({
  type,
  id,
  lib,
  posts,
  session,
  freeFloors,
  isAdmin,
}) {
  const baseAccess = {
    signedIn: Boolean(session),
    isAdmin,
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
      },
      posts,
      changelogs: changelogsFor(lib, "cluster", SECTOR_CLUSTER, posts),
      access: baseAccess,
    };
  }
  if (type === "campus" || type === "cluster") {
    const c = lib.clusterBySlug.get(id);
    if (!c) throw fail(404, "Campus not found.");
    return {
      type: "campus",
      id,
      breadcrumbs: [
        libCrumb,
        sectorCrumb,
        {
          label: `${c.code} · ${c.title}`,
          href: `/library/campus/${c.slug}`,
        },
      ],
      item: c,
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
          access: floorAccess(f.id, session, freeFloors, isAdmin),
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
    const access = floorAccess(f.id, session, freeFloors, isAdmin);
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
        {
          label: `${f.code} · ${f.title}`,
          href: `/library/floor/${f.code}`,
        },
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
        stats: f.stats,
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
  const e = lib.objectById.get(id);
  if (!e) throw fail(404, "Object not found.");
  const access = floorAccess(e.floorId, session, freeFloors, isAdmin);
  const otherLocations = (
    lib.sameNameIndex.get(`${e.object.category}::${e.object.title}`) ?? []
  ).filter((l) => l.id !== id);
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
