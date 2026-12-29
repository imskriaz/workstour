// Writes the park's floor numbering as it stands, so that stored floor
// numbers (accounts, payments, the visitor log) can be moved to the floor
// that holds the same section after the campuses change. Run once before a
// change that renumbers floors: node tools/write-floor-history.mjs <date>
import { readFileSync, writeFileSync } from "node:fs";
import { WORLD } from "../core/world.js";

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? ""))
  throw Error("Give the date of the numbering, like 2026-12-12");
// Preserve each register's name even when its floors are on a shared campus.
const registers = new Map(
  WORLD.floors
    .filter((f) => f.registerSlug)
    .map((f) => [f.registerId, f.registerSlug]),
);
const perFloor = [...registers].flatMap(([id, slug]) => {
  const file = `docs/campus-register/${String(id).padStart(2, "0")}-${slug}.json`;
  const sections = JSON.parse(readFileSync(file, "utf8")).sections;
  return sections.filter((s) => s.perFloor).map((s) => `${slug}/${s.id}`);
});
const floors = WORLD.floors.map((f) => [
  f.id,
  WORLD.campusById(f.campus).slug,
  f.address,
  (f.sections ?? []).flatMap((section) =>
    section.id === undefined ? [] : [section.id],
  ),
  f.section ?? f.name,
  f.registerSlug !== WORLD.campusById(f.campus).slug
    ? (f.registerSlug ?? null)
    : null,
  f.code,
]);
const campuses = WORLD.campuses.map(({ id, slug }) => [id, slug]);
const file = `server/floor-history/${date}.json`;
writeFileSync(
  file,
  JSON.stringify({ date, campuses, perFloor, floors }).replace(
    /\],\[/g,
    "],\n[",
  ) + "\n",
  { flag: "wx" },
);
console.log(`${file}: ${floors.length} floors, ${campuses.length} campuses`);
