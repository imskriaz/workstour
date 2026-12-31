import { objectKinds, placeKind } from "../core/object-kinds.js";
import { visitorFixture } from "../core/visitor-centre-layout.js";

// Examples are matched by subject and category, never by a substring or floor.
// They cannot be used as scene targets, counts, or evidence of site placement.
const equipment = new Map([
  ["Under-vehicle inspection mirror", "mirror"],
  ["Security post cabin", "cabin"],
  ["Key cabinet", "keys"],
  ["Visitor safety kit rack (vest, cap, ear plugs, mask)", "kit-rack"],
  ["Clamp truck", "clamp-truck"],
  ["Bale tag and ticket book", "ticket-book"],
  ["Glassware set, titration", "glassware"],
  ["Burette and stand", "burette"],
  ["Eye-wash station", "eyewash"],
  ["Spill containment tray", "tray"],
  ["Chemical-resistant apron", "apron"],
  ["Safety shower", "shower"],
  ["Sliding room door with staff card reader", "sliding-door"],
]);
const machines = new Map([
  ["Boom barrier", "barrier"],
  ["Vehicle boom barrier", "barrier"],
  ["Bale weighing platform", "platform"],
  // Bangladesh dye-house suppliers describe a stainless, reversible main
  // circulation pump as part of the dye-liquor loop.  This is an online
  // reference envelope only until the installed pump and its drawing are
  // supplied for the floor.
  ["Dye liquor pump", "dye-liquor-pump"],
  ["Package dyeing machine (Fong's or Thies type)", "package-dyeing-machine"],
  ["Dye dosing unit", "dye-dosing-unit"],
]);
const fixtures = new Set([
  "Visitor pass printer",
  "Walk-through metal detector",
  "Intercom and telephone set",
  "Reception counter",
  "Locker for phones and bags",
  "Visitor waiting sofa",
  "Drinking water dispenser",
]);
const catalog = new Map();
for (const k of objectKinds.all()) {
  for (const name of new Set([k.name, ...k.registeredAs])) {
    const key = k.category + "/" + name;
    catalog.set(key, catalog.has(key) ? null : k.id);
  }
}
const forms = new Map([
  ["Gate pass book", "Pass no.|Holder|Authorised by|Return"],
  ["Gate pass", "Pass no.|Holder|Destination|Expiry"],
  ["Visitor register", "Visitor|Host|Arrival|Departure"],
  ["Visitor register book", "Visitor|Host|Arrival|Departure"],
  ["Vehicle entry and exit log", "Vehicle|Driver|Time in|Time out"],
  ["CCTV retention log", "Camera|Recorded|Retain until|Reviewed"],
  ["Security patrol register", "Officer|Checkpoint|Time|Finding"],
  ["Incident report", "Time|Location|Observation|Follow-up"],
  ["Visitor pass", "Pass no.|Visitor|Host|Area"],
  ["Safety kit issue and return log", "Visitor|Items|Issued|Returned"],
  ["Courier and parcel register", "Tracking no.|Received|Recipient|Signature"],
  ["Induction sign-off", "Visitor|Briefing|Date|Signature"],
  [
    "Bale ticket (bale number, origin, weight)",
    "Bale no.|Origin|Weight (kg)|Checked by",
  ],
  ["Weighment slip", "Scale|Gross (kg)|Tare (kg)|Net (kg)"],
  ["Truck challan received", "Challan|Supplier|Vehicle|Received by"],
  [
    "Student practical log, titration",
    "Trial|Initial (mL)|Final (mL)|Titre (mL)",
  ],
  ["Safety data sheet file", "Product|Supplier|Revision|Location"],
  ["Reagent register", "Reagent|Lot|Quantity|Expiry"],
  ["Chemical incident record", "Date|Chemical|Event|Follow-up"],
  ["Fume hood check record", "Hood ID|Date|Reading|Checked by"],
]);

export function designReference(object) {
  const { title, category, review } = object;
  const reference = review?.reference ? "online" : true;
  const view = (data, reference = "design") => [
    {
      reference,
      code: reference === "online" ? "Reference model" : "Design preview",
      ...data,
    },
  ];
  if (category === "role") {
    const job = /guard|security|vehicle search/i.test(title)
      ? "guard"
      : /supervisor|instructor/i.test(title)
        ? "supervisor"
        : "operator";
    return view(
      {
        code: "Uniform example",
        pieces: [{ form: "person", job, name: title, size: [0.52, 1.8, 0.4] }],
      },
      reference,
    );
  }

  if (category === "record")
    return view(
      {
        paper: {
          title,
          fields: (forms.get(title) ?? "Date|Subject|Checked by|Notes").split(
            "|",
          ),
        },
      },
      reference,
    );
  if (forms.has(title))
    return view(
      { paper: { title, fields: forms.get(title).split("|") } },
      reference,
    );
  const kind = (
    category === "machine"
      ? machines
      : category === "equipment"
        ? equipment
        : null
  )?.get(title);
  if (kind) return view({ kind }, reference);
  if (category === "equipment" || category === "machine") {
    const fitting =
      title === "Visitor waiting bench"
        ? { name: title, length: 1.8, width: 0.55, height: 0.82 }
        : fixtures.has(title) && visitorFixture(title);
    if (fitting) return view({ fitting }, reference);
  }
  const id = catalog.get(category + "/" + title);
  // A catalog kind is enough for records and simple equipment forms. It is
  // not enough for a visitor-facing machine render. Machines need a dedicated
  // sourced assembly in the map above or a measured installation model.
  if (id && category !== "machine")
    return view({ pieces: [placeKind(id, { x: 0, y: 0, z: 0 })] }, reference);
  return [];
}
