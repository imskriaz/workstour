// The industries of Works Tour, each one entry here. The front page, the
// picker, the visit links and the certificates all read this list: a new
// industry is added by its entry, and opens when it is no longer `planned`.
// `motif` is the pattern its certificates carry (see src/certificate.js).
//
// A visit selects a sector. Campus arrivals and floor permissions are handled
// independently by the tour, including when a saved place is restored.
export const SECTOR_CLUSTER = Object.freeze({
  slug: "textile-garment",
  code: "CL-01",
  title: "Textile & Garment",
  description:
    "21 connected industrial campuses covering fibre, yarn, weaving, dyeing, denim, knit, garments, labs and offices.",
  motif: "weave",
});

export const SECTORS = Object.freeze([
  SECTOR_CLUSTER,
  Object.freeze({
    slug: "food-beverage",
    code: "CL-02",
    title: "Food & Beverage",
    description:
      "Clean-room processing, cold-chain bays, bottling lines and QA rooms.",
    planned: true,
  }),
  Object.freeze({
    slug: "pharmaceuticals",
    code: "CL-03",
    title: "Pharmaceuticals",
    description:
      "GMP production suites, airlocks, granulation lines and stability labs.",
    planned: true,
  }),
  Object.freeze({
    slug: "custom",
    code: "CL-04",
    title: "Your industry",
    description: "Ask for a park of your own sector or factory.",
    planned: true,
  }),
]);
export const sectorOf = (slug) => SECTORS.find((s) => s.slug === slug);

export const visitClusters = SECTORS.filter((sector) => !sector.planned);
export function visitPath(cluster = SECTOR_CLUSTER) {
  return "/visit/" + encodeURIComponent(cluster.code);
}

export function visitCluster(path) {
  const match = /^\/visit\/([a-z0-9-]+)\/?$/i.exec(path);
  if (!match) return undefined;
  const id = match[1].toLowerCase();
  return visitClusters.find(
    (c) => c.code.toLowerCase() === id || c.slug === id,
  );
}
