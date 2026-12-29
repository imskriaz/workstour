// The codes a visitor reads on every floor and object (request 212). A floor
// is named by its campus and its place in that campus, C1F1; an object on it
// by its place on the floor, C1F1E1. The park-wide floor number stays inside
// the program: passes, payments and the visitor log are stored by it.
export const floorCodeOf = (campus, floor) => `C${campus}F${floor}`;
export const objectCode = (floorCode, object) => `${floorCode}E${object}`;
// "C1F1E1" or "C1F1" back into its numbers, or null.
export function readCode(text) {
  const m = /^C(\d+)F(\d+)(?:E(\d+))?$/i.exec(String(text).trim());
  return m && { campus: +m[1], floor: +m[2], object: m[3] ? +m[3] : null };
}
// A template floor's station id, "03" or a repeat's "03b", as its object
// code: C1F1E3, C1F1E3b.
export const stationCode = (floorCode, id) =>
  objectCode(floorCode, parseInt(id, 10)) + String(id).replace(/^\d+/, "");
// A floor in a link, C1F2, or as older links wrote it within the campus,
// F02, read in the campus the link names.
export function linkCode(text, campus) {
  const code = text?.trim().toUpperCase();
  return /^F\d+$/.test(code ?? "")
    ? floorCodeOf(campus, parseInt(code.slice(1), 10))
    : code;
}
