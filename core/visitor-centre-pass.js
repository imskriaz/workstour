import { WORLD } from "./world.js";

const destinationSection = "jute-mill/raw-jute-grading";

export const VISITOR_GUIDE = Object.freeze({
  role: "Visitor guide",
  seat: 0,
  name: "Visitor guide 1",
  meetingPoint: "Reception waiting area",
});

export function issuePracticePass(visitor, issuedAt) {
  const destination = WORLD.floorAtSection(destinationSection);
  if (!destination)
    throw Error(`Practice visit floor missing: ${destinationSection}`);
  // Display identifier for the practice records, independent of clock resolution.
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return Object.freeze({
    id: `TEMP-${suffix.toUpperCase()}`,
    visitor,
    issuedAt,
    floor: destination.code,
    destination: destination.name,
    guide: VISITOR_GUIDE.name,
    simulated: true,
    status: "issued",
  });
}

export function practiceVisitHandoff({ floor, destination, guide }) {
  return {
    floor,
    destination,
    guide,
    meetingPoint: VISITOR_GUIDE.meetingPoint,
    simulated: true,
  };
}
