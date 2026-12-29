import { gateReception, entranceSecurity } from "./entrance-kit.js";
import { furnishedDoorPost } from "./door-post.js";

export default {
  slug: "buying-office",
  name: "Buying office",
  campus: 13,
  size: "about 90 staff across the office and sample room, design counts per working day",
  serviceYards: false,
  deliveryTraffic: false,
  rearCartRoad: true,
  sections: [
    entranceSecurity({
      name: "Security gate: office entrance and security",
      id: "office-gate-and-security",
      cameras: 4,
      readers: 3,
    }),
    gateReception(),
    furnishedDoorPost(),
    {
      name: "Reception and showroom sample wall",
      id: "reception-and-showroom",
      equipment: [
        ["Reception desk", 1],
        ["Sample wall, hanging rail", 1],
        ["Waiting sofa", 2],
      ],
      kind: "office",
      machines: [
        ["Telephone exchange", 1],
        ["Display screen, range presentation", 2],
      ],
    },
    {
      name: "Country management and office management",
      id: "country-management",
      equipment: [
        ["Meeting table", 1],
        ["Filing cabinet", 6],
      ],
      kind: "office",
      machines: [
        ["Office computer", 3],
        ["Printer and scanner, A3", 1],
      ],
    },
    {
      name: "Merchandising desks and time-and-action boards",
      id: "merchandising",
      kind: "design",
      machines: [
        ["Merchandising desk computer", 18],
        ["Plotter, A0", 1],
      ],
    },
    {
      name: "Costing and factory sourcing",
      id: "costing-and-sourcing",
      equipment: [["Factory file cabinet", 4]],
      kind: "office",
      machines: [
        ["Costing workstation", 3],
        ["Factory audit tablet", 2],
      ],
    },
    {
      name: "Fabric and trims sourcing",
      id: "fabric-and-trims-sourcing",
      kind: "office",
      machines: [["Swatch scanner", 1]],
    },
    {
      name: "Quality assurance and inspection",
      id: "quality-assurance",
      equipment: [["Inspection desk", 6]],
      kind: "quality",
      machines: [
        ["Inspection light table", 2],
        ["Measuring board, garment", 2],
        ["QA workstation", 3],
      ],
    },
    {
      name: "Compliance and social audit",
      id: "compliance-and-audit",
      equipment: [["Audit file cabinet", 2]],
      kind: "safety",
      machines: [["Audit workstation", 2]],
    },
    {
      name: "Logistics, shipping and export documents",
      id: "logistics-and-documentation",
      equipment: [
        ["Document shelf", 3],
        ["Sample despatch box", 40],
      ],
      kind: "despatch",
      machines: [
        ["Document scanner, A3", 1],
        ["Document workstation, shipping", 3],
      ],
    },
    {
      name: "Finance and accounts",
      id: "finance",
      equipment: [["Fireproof safe", 1]],
      kind: "office",
      machines: [
        ["Accounting software workstation", 3],
        ["Bank payment terminal", 1],
      ],
    },
    {
      name: "Administration and human resources",
      id: "administration-and-human-resources",
      equipment: [
        ["Personnel file cabinet", 3],
        ["Stationery store cupboard", 1],
      ],
      kind: "office",
      machines: [["Office computer, HR", 1]],
    },
    {
      name: "Information technology and network",
      id: "information-technology",
      kind: "office",
      machines: [
        ["Office server", 1],
        ["Network switch", 2],
        ["Uninterruptible power supply", 1],
        ["Network backup unit", 1],
      ],
    },
    {
      name: "Office cleaning, drinking water and first aid",
      id: "buying-office-cleaning-and-welfare",
      equipment: [
        ["Waste bin, office", 12],
        ["Pantry cupboard", 1],
      ],
      kind: "welfare",
      machines: [
        ["Drinking water cooler", 2],
        ["Water boiler, pantry", 2],
        ["Refrigerator, pantry", 1],
      ],
    },
    {
      name: "Artwork and print approval",
      id: "artwork-and-print-approval",
      kind: "design",
      machines: [
        ["Digital proof printer, A3", 1],
        ["Artwork workstation", 2],
      ],
    },
    {
      name: "Meeting rooms",
      id: "meeting-rooms",
      equipment: [["Meeting table", 2]],
      kind: "office",
      machines: [
        ["Video conference unit", 2],
        ["Projector and screen", 2],
      ],
    },
    {
      name: "Prayer room and ablution area",
      id: "prayer-room",
      equipment: [["Shoe rack", 2]],
      kind: "welfare",
      machines: [["Ablution water pump", 1]],
    },
    {
      name: "Swatch and trim library",
      id: "swatch-and-trim-library",
      upperStorey: true,
      equipment: [
        ["Library shelf unit", 12],
        ["Swatch card index drawer", 20],
        ["Trim card rack", 10],
      ],
      kind: "store",
      machines: [["Barcode scanner, library", 1]],
    },
    {
      name: "Colour room and lab-dip approval",
      id: "colour-lab-and-lab-dip",
      upperStorey: true,
      equipment: [["Shielded bench, grey walls", 2]],
      kind: "laboratory",
      machines: [
        ["Light box, daylight D65", 1],
        ["Light box, store lamp TL84", 1],
        ["Spectrophotometer, colour", 1],
      ],
    },
    {
      name: "Pattern room",
      id: "pattern-room",
      upperStorey: true,
      equipment: [
        ["Pattern table", 2],
        ["Pattern paper roll", 6],
      ],
      kind: "design",
      machines: [
        ["Pattern plotter, CAD", 1],
        ["Digitiser", 1],
        ["CAD pattern workstation", 2],
      ],
    },
    {
      name: "Sample room: proto, fit, size set and pre-production samples",
      id: "sample-room",
      upperStorey: true,
      equipment: [
        ["Sample rack", 6],
        ["Cutting table", 2],
        ["Pressing iron, steam", 4],
        ["Sample tag", 300],
        ["Fire extinguisher, CO2", 2],
      ],
      kind: "sample",
      machines: [
        ["Single-needle lockstitch sewing head", 5],
        ["Overlock machine", 2],
        ["Button attaching machine", 1],
        ["Sample cutting machine, band knife", 1],
      ],
    },
    {
      name: "Technical and fit department",
      id: "technical-and-fit",
      upperStorey: true,
      kind: "design",
      machines: [
        ["Digital measurement tablet", 2],
        ["Fit sample scanner", 1],
      ],
    },
  ],
};
