// Two design stations from the raw-jute-grading register, in local metres.
// Readings belong to repeatable teaching samples. They never determine a grade.
export const gradingBenches = [
  { x: -4.3, z: 5, readings: [13, 15, 14] },
  { x: 4.3, z: 5, readings: [17, 14, 16] },
];
export const gradingBenchSize = { width: 2.5, depth: 1.25 };
export const gradingDesk = { x: -12, z: -0.38, width: 1.3, depth: 0.62 };
export const gradingStock = [
  {
    x: -8,
    z: -9,
    width: 4.3,
    depth: 1.9,
    name: "Incoming bales",
    description: "From the weighbridge and purchase depot",
  },
  {
    x: 8,
    z: -9,
    width: 4.3,
    depth: 1.9,
    name: "Graded stock",
    description: "To the raw-jute godown after grading",
  },
];
export const meterStand = { x: 0.59, base: 0.96, z: -0.36 };
export const meterButtons = {
  read: { u: 0.27, label: "READ", color: "#fbf8e9" },
  test: { u: 0.73, label: "TEST", color: "#a73226" },
};
// A raised clipboard beside the meter keeps the filing area clear of the bale.
export const gradeSheet = { x: 0.99, y: 1.36, z: -0.18, w: 0.51, h: 0.33 };
export const gradingControls = {
  rail: { y: 0.78, z: 0.635, view: 0.73, inspect: -0.04, compare: -0.79 },
  probe: { y: 1.125, z: 0.45 },
};
export const probeMarks = [-0.78, -0.47, -0.16];

export function startGrading(saved) {
  return {
    phase: 0,
    count: 0,
    running: false,
    point: null,
    filed: false,
    compared: false,
    reversed: false,
    compartment: false,
    batteryTest: false,
    feedback: "Select a probe point",
    ...saved,
    readings: [...(saved?.readings ?? [null, null, null])],
  };
}

export function gradeAction(state, action, lot, point) {
  if (action === "inspect") {
    if (state.compartment)
      return (state.feedback = "Close the battery cover first");
    state.reversed = !state.reversed;
    state.point = null;
    state.batteryTest = false;
    return (state.feedback = state.reversed
      ? "Electrode unplugged · rear cover accessible"
      : "Meter connected · select a probe point");
  }
  if (action === "cover" && state.reversed) {
    state.compartment = !state.compartment;
    return (state.feedback = state.compartment
      ? "Battery compartment open · 9 V cell"
      : "Battery cover closed");
  }
  if (action === "compare") {
    state.compared = true;
    return (state.feedback = "Purchase sample compared with this lot");
  }
  if (action === "file") {
    if (!state.compared)
      return (state.feedback = "Compare the purchase sample first");
    if (state.readings.some((reading) => reading === null))
      return (state.feedback = "Read all three probe points first");
    state.filed = true;
    state.count = 1;
    return (state.feedback = "Recorded for stack grading");
  }
  if (state.reversed || state.compartment)
    return (state.feedback = "Close the cover and reconnect the meter");
  if (action === "test") {
    state.batteryTest = true;
    return (state.feedback = "Battery check · needle in test range");
  }
  state.batteryTest = false;
  if (
    action === "probe" &&
    Number.isInteger(point) &&
    point >= 0 &&
    point < lot.length
  ) {
    state.point = point;
    return (state.feedback =
      "Probe " + "ABC"[point] + " in bale · press white");
  }
  if (action === "read") {
    if (state.point === null)
      return (state.feedback = "Select a probe point first");
    state.readings[state.point] = lot[state.point];
    return (state.feedback =
      "Point " + "ABC"[state.point] + " · " + lot[state.point] + "% regain");
  }
  return state.feedback;
}
