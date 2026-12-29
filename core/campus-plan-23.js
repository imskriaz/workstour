import {
  securityDesk,
  camera,
  counter,
  safetyRack,
  lockers,
  passPrinter,
  intercom,
} from "./entrance-kit.js";
import { arrivalDoorPost } from "./door-post.js";
import { fitVisitorCentre } from "./visitor-centre-layout.js";

// The visitor centre: where every visit starts, on the river's north bank
// at the middle of the park (requests 192 and 213). A visitor reception of
// its own, apart from any factory's, and the transport pool whose cars take
// visitors to the campuses. Sections from docs/campus-register.
export default {
  slug: "visitor-centre",
  name: "Visitor centre",
  campus: 23,
  arrival: true,
  size: "design counts for about 200 visitors a day arriving in groups of up to 30, received, briefed and driven to the campuses",
  serviceYards: false,
  deliveryTraffic: false,
  rearCartRoad: true,
  groundOnly: true,
  shares: {
    arrival: {
      name: "Visitor reception, amenities and Transport pool",
      profile: "office",
      template: 59,
      ground: true,
      fitLine: fitVisitorCentre,
      basis:
        "Design value for a layout with one accessible ground floor and a covered vehicle bay. A measured site plan is still needed.",
    },
  },
  sections: [
    {
      name: "Security gate: visitor centre entrance",
      id: "visitor-gate-and-security",
      equipment: [securityDesk()],
      fittings: [
        ["Visitor register book", 2],
        ["Vehicle movement register", 1],
        ["Fire extinguisher, dry powder", 2],
      ],
      kind: "gate",
      share: "arrival",
      machines: [
        // The campus boundary holds the vehicle checkpoint. These are the
        // fixtures inside the shared entrance.
        ["Walk-through metal detector", 1],
        camera(6),
      ],
    },
    {
      name: "Visitor reception: welcome, passes and safety briefing",
      id: "visitor-reception",
      equipment: [
        counter(),
        ["Visitor waiting sofa", 6],
        safetyRack(2),
        lockers(40),
        ["Park model table", 1],
      ],
      fittings: [
        ["Safety induction board", 1],
        ["Drinking water dispenser", 2],
      ],
      kind: "gate",
      share: "arrival",
      machines: [
        passPrinter(2),
        ["Self check-in workstation", 2],
        ["Briefing display screen", 1],
        intercom(),
      ],
    },
    arrivalDoorPost(),
    {
      name: "Visitor amenities: toilets, prayer room and tea corner",
      id: "visitor-amenities",
      equipment: [["Tea corner counter", 1]],
      fittings: [
        ["Visitor washroom toilet cubicle", 2],
        ["Accessible visitor washroom toilet cubicle", 1],
        ["Visitor washroom handwashing basin", 2],
        ["Prayer mat", 10],
        ["Ablution tap row", 1],
        ["First aid box", 1],
      ],
      kind: "welfare",
      share: "arrival",
      machines: [["Water purification unit", 1]],
    },
    {
      name: "Transport pool: cars and microbuses to the campuses",
      id: "transport-pool",
      equipment: [
        ["Pool car, sedan", 4],
        ["Microbus, 11-seat", 4],
        ["Vehicle key cabinet", 1],
        ["Trip dispatch desk", 1],
        ["Drivers' rest bench", 2],
      ],
      kind: "transport",
      fittings: [["Vehicle log book", 8]],
      // A covered car park: each vehicle stands in its bay at its own size.
      share: "arrival",
      machines: [["Trip dispatch and vehicle tracking terminal", 1]],
    },
  ],
};
