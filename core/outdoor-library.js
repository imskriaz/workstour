import { outdoorObjects, fixedLengths } from "./outdoor-objects.js";
export const grounds = Object.freeze({
  id: "grounds",
  name: "Grounds and surroundings",
});
export function outdoorCommons(sites, networkLength) {
  return outdoorObjects.map((item) => {
    const length =
      fixedLengths[item.id] ??
      (item.id === "regional"
        ? networkLength
        : Math.max(...sites.map((s) => s.lengths[item.id] ?? 0)));
    const size = length
      ? `${item.size} · ${Math.round(length)} m ${item.id === "regional" ? "network" : fixedLengths[item.id] ? "full length" : "longest run"}`
      : item.size;
    return {
      id: `commons-grounds-${item.id}`,
      title: item.name,
      category: "equipment",
      sectionId: grounds.id,
      section: grounds.name,
      count: 1,
      basis: "design",
      detail: `${item.description} ${item.where}. ${size} (design dimensions).`,
      outdoor: item.id,
      exampleOnly: item.where === "Design example only",
      outdoorCategory: item.category,
      outdoorSize: size,
      ...(item.source !== "design" && {
        outdoorSource: {
          ...item.source,
          scope:
            "Reference for use or appearance only. All dimensions are design values.",
        },
      }),
      campusCounts: Object.fromEntries(
        sites.map((site) => [site.slug, site.counts[item.id] ?? 0]),
      ),
    };
  });
}
