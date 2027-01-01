import { DIVISIONS, FLOORS } from "../shared/campus.js";
import { mapCode, mapName } from "./map-names.js";

function normalize(value) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const typeOrder = ["campus", "building", "floor", "equipment"];

const campusResult = (campus) => ({
  type: "campus",
  label: mapName(campus),
  context: `${mapCode(campus)} · ${campus.name}`,
  campus,
});

export function createMapSearch(campuses, installed) {
  let rows;
  const directory = campuses.map(campusResult);
  // The primary name ranks an exact match highest; a building's is its full
  // name, so a floor named like its building still comes first.
  function add(result, names, parents = [], primary = result.label) {
    const fields = [primary, ...names].filter(Boolean).map(normalize);
    rows.push({
      result,
      fields,
      ownWords: fields.flatMap((field) => field.split(" ")),
      parentWords: parents.flatMap((name) => normalize(name).split(" ")),
    });
  }

  // Thousands of machines are indexed at the first search, not at every start.
  function index() {
    rows = [];
    for (const [i, campus] of campuses.entries()) {
      const name = mapName(campus),
        code = mapCode(campus),
        campusNames = [name, campus.name, campus.slug, code];
      add(directory[i], campusNames);
      for (const buildingId of campus.buildings) {
        const building = DIVISIONS[buildingId - 1],
          address = `${campus.slug}/${building.code}`,
          buildingNames = [building.short, building.code, address],
          floorParents = [...campusNames, building.name, ...buildingNames];
        add(
          {
            type: "building",
            label: building.short,
            context: `${building.code} · ${name}`,
            campus,
            building,
          },
          buildingNames,
          campusNames,
          building.name,
        );
        for (let id = building.first; id <= building.last; id++) {
          const floor = FLOORS[id - 1],
            context = `${floor.code} · ${building.code} · ${name}`,
            // A shared shed is found by each of its sections' names too.
            floorNames = [
              floor.code,
              // Within its campus a floor is still found as F7.
              floor.code.replace(/^C\d+/, ""),
              floor.address,
              `Storey ${floor.level + 1}`,
              ...(floor.sections?.length > 1
                ? floor.sections.map((s) => s.name)
                : []),
            ];
          add(
            {
              type: "floor",
              label: floor.name,
              context,
              campus,
              building,
              floor,
            },
            floorNames,
            floorParents,
          );
          const fit = installed?.programmes?.[id]?.name === "fit-out";
          const stations =
            installed?.programmes?.[id]?.equipment ??
            installed?.byTemplate?.[floor.template]?.map(
              ({ title }) => title,
            ) ??
            [];
          const unique = new Map();
          for (const label of stations)
            unique.set(normalize(label), { label, stationTitle: label });
          for (const label of installed?.registerNames?.[id] ?? []) {
            const key = normalize(label);
            if (!unique.has(key)) unique.set(key, { label });
          }
          const matches = fit
            ? installed.programmes[id].stations.map(({ title, id }) => ({
                label: title,
                stationTitle: id,
                code: floor.code + "E" + Number(id),
              }))
            : [...unique.values()];
          for (const { label, stationTitle, code } of matches) {
            add(
              {
                type: "equipment",
                label,
                context: `${floor.name} · ${context}${code ? " · " + code : stationTitle ? "" : " · Campus register"}`,
                campus,
                building,
                floor,
                stationTitle,
              },
              code ? [code] : [],
              [...floorParents, floor.name, ...floorNames],
            );
          }
        }
      }
    }
  }

  function rank({ fields, ownWords, parentWords }, term, tokens) {
    if (fields[0] === term) return 6;
    if (fields.includes(term)) return 5;
    if (fields.some((field) => field.startsWith(`${term} `))) return 4;
    if (fields.some((field) => ` ${field} `.includes(` ${term} `))) return 3;
    if (fields.some((field) => field.startsWith(term))) return 2;

    let own = 0;
    for (const token of tokens) {
      if (ownWords.some((word) => word.startsWith(token))) own++;
      else if (ownWords.some((word) => word.includes(token))) own += 0.5;
      else if (!parentWords.some((word) => word.includes(token))) return 0;
    }
    // A place may qualify an equipment search, but must not match its whole inventory.
    return own / tokens.length;
  }

  return (query) => {
    if (!query.trim()) return directory;
    const term = normalize(query);
    if (!term) return [];
    const tokens = term.split(" ");
    if (!rows) index();
    return rows
      .map((row) => ({ result: row.result, rank: rank(row, term, tokens) }))
      .filter(({ rank }) => rank)
      .sort(
        (a, b) =>
          b.rank - a.rank ||
          typeOrder.indexOf(a.result.type) - typeOrder.indexOf(b.result.type),
      )
      .map(({ result }) => result);
  };
}
