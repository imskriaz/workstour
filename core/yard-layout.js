// The painted road footprint in metres. These are campus design values.
export const CAMPUS_ROAD = Object.freeze({
  eastWestWidth: 11,
  northSouthWidth: 7,
  northExtension: 8,
  southInset: 5,
});

// The dimensions of an individual planned service plot in metres.
export const SERVICE_PLOT = Object.freeze({ width: 12, depth: 8 });

// The reserved width of a pedestrian approach to a gate or floor door.
export const YARD_APPROACH_WIDTH = 6;

// Installed slabs in the compact park, which has regular fenced utility bays.
export const COMPACT_SERVICE_PLOTS = Object.freeze({
  power: { x: -31, z: -21, width: 42, depth: 12.1 },
  boiler: { x: 30, z: -21, width: 42, depth: 12.1 },
  water: { x: 90, z: -21, width: 43, depth: 11.9 },
});
