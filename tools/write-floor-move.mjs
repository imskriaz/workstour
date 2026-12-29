// Writes the fixed map a database step applies: each floor of the dated old
// numbering to the floor that holds its register section in the park as it
// stands. Run after the last change to the campuses before the release that
// renumbers, and commit the file: node tools/write-floor-move.mjs <date>
import { readFileSync, writeFileSync } from "node:fs";
import { SHELL, WORLD } from "../core/world.js";
import { floorMoveRows } from "../server/floor-move.js";

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? ""))
  throw Error("Give the date of the old numbering, like 2026-12-12");
const history = JSON.parse(
  readFileSync(`server/floor-history/${date}.json`, "utf8"),
);
const offices = process.argv[3] === "--offices";
const campusScopes = offices ? officesScopes(history) : [];
const floors = floorMoveRows(
  history,
  new Map(campusScopes.map(({ from, to }) => [from, to])),
);
const file = `server/floor-history/${date}-move.json`;
writeFileSync(
  file,
  JSON.stringify({
    from: date,
    columns: [
      "old floor",
      "new floor",
      "campus",
      "old code",
      "new code",
      "old address",
      "new address",
    ],
    ...(offices ? { campuses: campusScopes } : {}),
    floors,
  }).replace(/\],\[/g, "],\n[") + "\n",
  { flag: "wx" },
);
console.log(`${file}: ${floors.length} floors`);

function officesScopes(history) {
  const { id: to, buildings } = WORLD.arrival;
  return buildings.map((id) => {
    const building = WORLD.buildings[id - 1];
    const { registerId: from, name, x, z, shell } = building;
    if (!history.campuses.some(([old]) => old === from))
      throw Error(`Floor history: ${name} has no former campus`);
    // Saved places use local coordinates. Put visitors at the apron between
    // the translated building frontage and its access road.
    const place = {
      x,
      z: +(z + (shell.south + SHELL.road) / 2).toFixed(2),
      yaw: 0,
    };
    return {
      from,
      to,
      name,
      ...(from === to ? {} : { place }),
      ...(building.registerSlug === "teaching-block"
        ? { freeRequiresAll: true }
        : {}),
    };
  });
}
