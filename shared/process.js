import { CAMPUSES, DIVISIONS, FLOORS } from "./campus.js";
import { range } from "../core/math.js";
import { WORLD } from "../core/world.js";
const edges = new Map();
const PARK_FLOORS = FLOORS.filter((floor) => floor.campus === 0);
const PARK_DIVISIONS = DIVISIONS.filter((division) => division.campus === 0);
function link(a, b, label, type = "material") {
  for (const from of [].concat(a))
    for (const to of [].concat(b))
      if (from !== to)
        edges.set(`${from}/${to}/${type}`, { from, to, type, label });
}
function chain(seq, labels) {
  seq.slice(1).forEach((n, i) => link(seq[i], n, labels[i]));
}
chain(
  [1, 2, 3, 4, 5, 6],
  [
    "Opened tufts",
    "Card sliver",
    "Drawn sliver",
    "Roving for ring routes",
    "Spun packages",
  ],
);
link(3, 5, "Drawn sliver for direct spinning");
link(6, range(12, 17), "Wound yarn supply");
link(6, 23, "Packages for yarn dyeing");
link(23, 16, "Dyed yarn for warp preparation");
chain([7, 8, 9], ["Conditioned stricks", "Drawn bast sliver"]);
link(9, 64, "Baled hessian for dispatch");
link(9, 19, "Bast reinforcement");
link(10, 11, "As-spun filament packages");
link(11, range(12, 17), "Processed filament supply");
link(11, 18, "Filament yarn for reinforced web products");
link(10, 18, "Polymer feed for the direct-laid routes");
link(range(12, 15), 19, "Grey knitted fabric");
link(16, 17, "Sized or prepared warp beams");
link(17, 19, "Grey woven rolls");
link(18, 19, "Bonded web stock");
link(19, 21, "Grey goods for preparation");
link(20, [21, 22, 23, 24, 25], "Metered auxiliaries");
link(
  26,
  [20, 21, 22, 23, 24, 25],
  "Approved color / construction reference",
  "design",
);
link(21, [22, 23, 24], "Prepared substrate");
link(21, 25, "Prepared yarn-dyed goods for finishing");
link([22, 23, 24], 25, "Colored or printed goods");
link(25, 27, "Finished rolls");
link(28, 29, "Pattern and design brief", "design");
link(29, [30, 31, 32], "Approved sample / marker", "design");
link(27, 30, "Released fabric rolls");
link(30, [31, 32], "Relaxed shade-grouped lays");
link([31, 32], 33, "Cut component bundles");
link(33, range(34, 38), "Matched panel bundles");
link(range(34, 38), 39, "Parts requiring decoration");
link(39, range(34, 38), "Decorated components");
link(range(34, 39), 40, "Assembled garments");
link(40, [41, 42, 43], "Wash route as specified");
link(40, 47, "Direct finish; bypass wash");
link(41, 42, "Optional second dry process");
link([41, 42], 43, "Dry-processed garments");
link(43, 44, "Wet garments");
link(44, 45, "Optional specialty finish");
link(45, 44, "Conditioned garments for drying");
link([44, 45], 46, "Washed / dried garments");
link(46, 47, "Shade-sorted trolleys");
link([52, 53, 54], 55, "Manufactured trims");
link(55, [34, 35, 36, 37, 38, 47, 48, 49, 50, 51], "Issued trims or packaging");
chain(
  [47, 48, 49, 50, 51, 64],
  [
    "Pressed garments",
    "Trimmed garments",
    "Released audit lots",
    "Packed units",
    "Sealed cartons to dock",
  ],
);
for (const f of PARK_FLOORS) {
  const d = f.division;
  if (d <= 3) link(f.id, 56, "Fiber / yarn sample", "sample");
  if (d >= 4 && d <= 9) link(f.id, 57, "Fabric / garment specimen", "sample");
  if (d <= 9) link(59, f.id, "Planning & compliance", "service");
  link(60, f.id, "Maintenance service", "service");
}
link(58, [20, 43, 63], "Formulation / analytical verification", "sample");
for (const d of PARK_DIVISIONS)
  for (const n of [61, 62, 63])
    link(
      n,
      range(d.first, d.last),
      {
        61: "Electrical distribution",
        62: "Thermal / air services",
        63: "Treated water",
      }[n],
      "utility",
    );
link([...range(21, 25), 43], 63, "Return effluent", "effluent");
link([31, 32, 40], 64, "Separated textile scrap", "recycling");
link(64, [1, 18], "Recovered fiber bales", "recycling");
// Register-derived campuses keep their own process order. The section names
// and machine detail live on the installed floor, while this chain supplies a
// readable material trace until a reviewed multi-route flow replaces it.
for (const campus of CAMPUSES.slice(1)) {
  const ids = campus.floors;
  ids.slice(1).forEach((to, i) => {
    const from = ids[i];
    const previous = FLOORS[from - 1],
      next = FLOORS[to - 1];
    if (
      previous.registerSlug === next.registerSlug &&
      !previous.fitOut &&
      !next.fitOut &&
      !previous.line?.handoffs &&
      !next.line?.handoffs
    )
      link(from, to, "Register section order", "register");
  });
  for (const id of ids) {
    const floor = FLOORS[id - 1];
    for (const handoff of floor.fitOut?.handoffs ??
      floor.line?.handoffs ??
      []) {
      const { from, to, label, type } = handoff;
      const section = WORLD.floorAtSection(
        (floor.registerSlug ?? campus.slug) + "/" + (from ?? to),
      );
      if (!section) throw Error(floor.address + " has an unknown handoff");
      link(from ? section.id : id, to ? section.id : id, label, type);
    }
  }
}
export const LINKS = [...edges.values()];
export const neighbors = (id, dir = "out", types = null) =>
  LINKS.filter(
    (e) =>
      (dir === "out" ? e.from : e.to) === id &&
      (!types || types.includes(e.type)),
  );
