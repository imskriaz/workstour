// Room dimensions and crew assignments are part of the campus plan, in metres.
const rooms = {
  1: ["Bale receipts", "Stores clerk", "stores"],
  9: ["Bale despatch", "Despatch clerk", "stores"],
  12: ["Knitting office", "Knitting supervisor", "production"],
  17: ["Weaving office", "Weaving supervisor", "production"],
  20: ["Dosing orders", "Dyehouse supervisor", "production"],
  27: ["Roll release", "Warehouse coordinator", "stores"],
  28: ["Design review", "Sample coordinator", "design"],
  34: ["Line office", "Sewing supervisor", "production"],
  40: ["Quality records", "Quality supervisor", "quality"],
  43: ["Laundry control room", "Laundry supervisor", "production"],
  49: ["Audit room", "Quality auditor", "quality"],
  51: ["Shipping office", "Shipping coordinator", "stores"],
  56: ["Sample receipt", "Laboratory coordinator", "quality"],
  58: ["Analytical records", "Laboratory supervisor", "quality"],
  59: ["Production planning office", "Production manager", "planning"],
  60: ["Maintenance office", "Maintenance planner", "planning"],
  61: ["Electrical control room", "Shift engineer", "planning"],
  63: ["Environmental records", "Environmental technician", "quality"],
  64: ["Weighbridge office", "Logistics coordinator", "stores"],
};
export function floorRoom(floor) {
  const v = rooms[floor];
  return v
    ? {
        name: v[0],
        role: v[1],
        type: v[2],
        x: 18.8,
        z: -8.6,
        width: 5.15,
        depth: 5.42,
        doorWidth: 1.6,
      }
    : null;
}
export const lineRole = [
  "",
  "Spinning operator",
  "Jute mill operator",
  "Filament operator",
  "Textile machine operator",
  "Dyehouse operator",
  "Cutting operator",
  "Sewing operator",
  "Laundry operator",
  "Finishing operator",
  "Laboratory technician",
  "Engineering technician",
  "Plant operator",
];
export const helperRole = [
  "",
  "Fibre handler",
  "Bast fibre handler",
  "Package handler",
  "Beam and yarn handler",
  "Batching assistant",
  "Bundle handler",
  "Line helper",
  "Laundry trolley attendant",
  "Packing assistant",
  "Sample technician",
  "Engineering assistant",
  "Works attendant",
];
export const yardRoles = [
  "Visitor liaison",
  "Works technician",
  "Materials handler",
  // At every campus gate.
  "Gate receptionist",
  "Gate security guard",
];
// On every floor, at its entrance.
export const FLOOR_GUARD = "Floor security guard";
export function handlingBay(f) {
  let type;
  if ([2, 3, 4, 8].includes(f.template)) type = "Sliver can";
  if ([9, 15, 16, 17].includes(f.template)) type = "Warp beam";
  if ([12, 13, 14, 19, 21, 24, 25, 27, 30, 31, 32].includes(f.template))
    type = "Fabric roll";
  if ([29, 33, 34, 35, 36, 37, 38, 39, 40, 47, 48, 49, 50].includes(f.template))
    type = "Cut work";
  if ([22, 41, 42, 43, 44, 45, 46].includes(f.template)) type = "Laundry";
  if ([6, 11, 51, 55, 64].includes(f.template)) type = "Platform";
  if (!type) return null;
  const pair = [
    2, 8, 12, 16, 17, 19, 22, 27, 30, 33, 34, 35, 36, 37, 43, 44, 46, 51, 55,
    64,
  ].includes(f.template);
  return {
    type,
    positions: pair ? [-19.72, -17.13] : [-19.72],
    z: -11.66,
    width: type === "Warp beam" ? 2.1 : 1.12,
    depth: 0.77,
  };
}
const receivingJobs = new Map([
  ["operator", "quality"],
  ["helper", "helper"],
  ["desk", "supervisor"],
  ["cleaner", "cleaner"],
]);

export function jobName(floor, job, index = 0) {
  if (!floor) return yardRoles[index] ?? null;
  if (floor.programme === "jute-grading" && job !== "guard") {
    const post = floor.crew.find(
      (entry) => entry.level === receivingJobs.get(job),
    );
    return post && Number.isInteger(index) && index >= 0 && index < post.count
      ? post.role
      : null;
  }
  // In a production hall the crew are the register's own roles, one
  // contact for each role.
  if (floor.fitOut && job !== "guard")
    return job === "crew" && Number.isInteger(index)
      ? (floor.fitOut.crew[index]?.role ?? null)
      : null;
  if (floor.programme === "line" && job !== "guard")
    return job === "crew" && Number.isInteger(index)
      ? (floor.crew?.[index]?.role ?? null)
      : null;
  if (job === "operator") return lineRole[floor.group];
  if (job === "helper") return helperRole[floor.group];
  if (job === "desk") return floorRoom(floor.template)?.role ?? null;
  if (job === "guard") return FLOOR_GUARD;
  return null;
}
