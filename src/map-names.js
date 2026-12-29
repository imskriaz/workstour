const mapNames = {
  spinning: "Cotton spinning",
  "man-made-fibre": "Man-made fibre",
  "accessories-estate": "Accessories estate",
  "home-textile-terry": "Home textiles",
  "woven-garments-washing": "Garments & washing",
  "intimates-socks": "Intimates & socks",
  "nonwovens-technical": "Technical nonwovens",
  "commission-dye-house": "Commission dyeing",
  "embroidery-printing": "Embroidery & print",
  "jute-mill": "Jute mill",
  "woven-fabric-mill": "Woven fabric",
  "denim-mill": "Denim",
  "knit-composite": "Knit composite",
  "sweater-factory": "Sweater factory",
  "testing-laboratory": "Testing lab",
  "container-depot": "Container depot",
  wool: "Wool",
  silk: "Silk",
  "fibre-recycling": "Fibre recycling",
  "loom-cluster": "Loom cluster",
  "visitor-centre": "Offices",
};
const mapCodes = Object.freeze({
  spinning: "SP",
  "jute-mill": "JU",
  "man-made-fibre": "MF",
  "accessories-estate": "AC",
  "woven-fabric-mill": "WV",
  "denim-mill": "DN",
  "home-textile-terry": "HT",
  "knit-composite": "KN",
  "woven-garments-washing": "GW",
  "sweater-factory": "SW",
  "intimates-socks": "IS",
  "testing-laboratory": "TL",
  "container-depot": "CD",
  "nonwovens-technical": "NW",
  wool: "WO",
  silk: "SI",
  "fibre-recycling": "FR",
  "commission-dye-house": "DY",
  "embroidery-printing": "EP",
  "loom-cluster": "LC",
  "visitor-centre": "OF",
});
export function mapName(campus) {
  return mapNames[campus.slug] || campus.name.split(":")[0];
}
export function mapCode(campus) {
  return mapCodes[campus.slug] || `C${String(campus.id).padStart(2, "0")}`;
}

// Campuses grouped by where they sit in the movement of material, in that
// order: fibre and yarn feed fabric, fabric feeds garments, and the services
// test, sell, ship and teach. The map colours and legend follow this list.
export const MAP_STAGES = Object.freeze([
  {
    id: "fibre",
    name: "Fibre & yarn",
    slugs: [
      "spinning",
      "jute-mill",
      "man-made-fibre",
      "wool",
      "silk",
      "fibre-recycling",
    ],
  },
  {
    id: "fabric",
    name: "Fabric & finishing",
    slugs: [
      "woven-fabric-mill",
      "denim-mill",
      "home-textile-terry",
      "loom-cluster",
      "nonwovens-technical",
      "commission-dye-house",
    ],
  },
  {
    id: "garment",
    name: "Garments",
    slugs: [
      "knit-composite",
      "woven-garments-washing",
      "sweater-factory",
      "intimates-socks",
      "embroidery-printing",
      "accessories-estate",
    ],
  },
  {
    id: "service",
    name: "Services",
    slugs: ["visitor-centre", "testing-laboratory", "container-depot"],
  },
]);
export function mapStage(campus) {
  return (
    MAP_STAGES.find((stage) => stage.slugs.includes(campus.slug)) ??
    MAP_STAGES.at(-1)
  );
}
