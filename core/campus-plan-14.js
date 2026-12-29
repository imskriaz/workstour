import { gateReception } from "./entrance-kit.js";
import { floorSecurityPost } from "./door-post.js";
export default {
  slug: "container-depot",
  name: "Container depot",
  campus: 14,
  size: "one shed with four docks, a stuffing bay, a warehouse and an open yard for about 60 containers a day (design counts per shift)",
  sections: [
    {
      name: "Security gate: depot gate, security post and gate office",
      id: "depot-gate-and-security",
      kind: "gate",
      machines: [
        ["Boom barrier, lane in", 1],
        ["Boom barrier, lane out", 1],
        ["CCTV camera, gate and yard", 12],
        ["Number plate reader", 2],
      ],
    },
    gateReception(),
    floorSecurityPost(),
    {
      name: "Weighbridge and verified gross mass",
      id: "weighbridge",
      kind: "receiving",
      machines: [
        ["Weighbridge platform, 60 t", 1],
        ["Weighbridge indicator and printer", 1],
        ["Weighbridge, in-motion lane", 1],
      ],
    },
    {
      name: "Receiving docks and cargo count",
      id: "receiving-docks",
      equipment: [["Pallet", 400]],
      kind: "receiving",
      machines: [
        ["Dock leveller", 4],
        ["Pallet truck, electric", 4],
        ["Pallet truck, hand", 8],
        ["Platform scale, pallet", 2],
        ["Handheld barcode scanner", 4],
      ],
    },
    {
      name: "Customs examination area",
      id: "customs-examination",
      equipment: [["Examination table", 2]],
      kind: "inspection",
      machines: [
        ["Platform scale, examination", 1],
        ["Examination light, portable", 2],
        ["Cargo and container scanner", 1],
      ],
    },
    {
      name: "Stuffing bays and container loading",
      id: "stuffing-bays",
      equipment: [
        ["Container, 20 ft dry, ISO 668", 4],
        ["Container, 40 ft dry, ISO 668", 2],
        ["Dunnage bag, air", 20],
      ],
      kind: "despatch",
      machines: [
        ["Stuffing dock leveller", 2],
        ["Pallet truck, electric", 2],
        ["Container load scale, floor", 1],
      ],
    },
    {
      name: "Warehouse and bonded store",
      id: "warehouse-and-cfs",
      equipment: [["Pallet racking bay", 200]],
      kind: "store",
      machines: [
        ["Reach truck", 2],
        ["Forklift, 3 t", 4],
        ["Barcode scanner, warehouse", 6],
      ],
    },
    {
      name: "Cold store for chilled goods",
      id: "cold-store",
      kind: "store",
      machines: [
        ["Cold room chiller", 2],
        ["Reefer monitoring unit", 2],
      ],
    },
    {
      name: "Container yard, handling equipment and reefer points",
      id: "container-yard",
      kind: "despatch",
      machines: [
        ["Reach stacker", 2],
        ["Empty container handler", 1],
        ["Forklift, 5 t", 3],
        ["Terminal tractor", 2],
        ["Chassis trailer", 2],
        ["Reefer plug point, 380 V (only where reefer cargo is taken)", 2],
        ["Yard light tower", 4],
        ["Reefer plug point, 380 V", 12],
      ],
    },
    {
      name: "Truck parking and holding lane",
      id: "truck-parking-and-holding-lane",
      kind: "transport",
    },
    {
      name: "Depot office and operations",
      id: "depot-office",
      equipment: [
        ["Document shelf", 6],
        ["Filing cabinet", 4],
        ["Office meeting table", 1],
      ],
      kind: "office",
      machines: [
        ["Depot management system workstation", 4],
        ["Printer, A4 and label", 2],
        ["Scanner, A3", 1],
      ],
    },
    {
      name: "Customs clearing agents' desks",
      id: "clearing-agents-office",
      equipment: [["Clearing agent desk", 4]],
      kind: "office",
      machines: [
        ["Clearing agent workstation", 4],
        ["Document scanner", 1],
      ],
    },
    {
      name: "Handling equipment workshop",
      id: "equipment-workshop",
      equipment: [["Tool cabinet", 2]],
      kind: "maintenance",
      machines: [
        ["Hydraulic jack, workshop", 2],
        ["Tyre changer", 1],
        ["Welding set, arc", 1],
        ["Air compressor", 1],
        ["Grease gun pump", 1],
      ],
    },
    {
      name: "Container repair bay",
      id: "container-repair-bay",
      kind: "maintenance",
      machines: [
        ["Welding set, container repair", 2],
        ["Pressure washer, container", 1],
      ],
    },
    {
      name: "Fuel and spares store",
      id: "fuel-and-spares-store",
      equipment: [
        ["Diesel bulk tank, bunded", 1],
        ["Spare parts bin", 60],
      ],
      kind: "store",
      machines: [
        ["Fuel dispensing pump, diesel", 1],
        ["Barcode scanner, spares", 1],
      ],
    },
    {
      name: "Fire and safety in the depot",
      id: "depot-fire-and-safety",
      kind: "safety",
      machines: [
        ["Fire alarm control panel", 1],
        ["Smoke detector, shed", 40],
        ["Fire pump, electric", 1],
        ["Fire pump, diesel", 1],
      ],
    },
    {
      name: "Depot electrical supply and lighting",
      id: "depot-electrical-supply",
      kind: "utilities",
      machines: [
        ["Distribution transformer, 11 kV to 400 V", 1],
        ["Low-voltage main switchboard", 1],
        ["Standby generator set, diesel, 500 kVA", 1],
      ],
    },
    {
      name: "Depot welfare, first aid and cleaning",
      id: "depot-welfare-and-cleaning",
      equipment: [["Waste bin, yard", 10]],
      kind: "welfare",
      machines: [
        ["Drinking water cooler", 3],
        ["Industrial vacuum cleaner", 1],
        ["Pressure washer", 1],
      ],
    },
    {
      name: "Depot IT and server room",
      id: "depot-it-and-server-room",
      kind: "office",
      machines: [
        ["Server rack, depot system", 1],
        ["Uninterruptible power supply, server", 1],
        ["Network switch, managed", 2],
      ],
    },
  ],
};
