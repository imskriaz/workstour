// Installed rows are fresh per site. Counts are design values from the registers.
export const securityDesk = () => ["Security desk", 1];
export const camera = (count) => ["CCTV camera", count];
export const counter = () => ["Reception counter", 1];
export const safetyRack = (count) => [
  "Visitor safety kit rack (vest, cap, ear plugs, mask)",
  count,
];
export const lockers = (count) => ["Locker for phones and bags", count];
export const passPrinter = (count) => ["Visitor pass printer", count];
export const intercom = () => ["Intercom and telephone set", 1];

export function entranceSecurity({ name, id, cameras, readers }) {
  return {
    name,
    id,
    equipment: [securityDesk()],
    kind: "gate",
    machines: [
      camera(cameras),
      ["Access card reader", readers],
      ["Turnstile with pass reader", 1],
    ],
  };
}

export function gateReception() {
  return {
    name: "Gate reception",
    id: "gate-reception",
    equipment: [
      counter(),
      ["Visitor waiting bench", 2],
      safetyRack(1),
      lockers(12),
    ],
    kind: "gate",
    machines: [passPrinter(1), intercom()],
  };
}
