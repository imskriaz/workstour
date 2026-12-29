// Conceptual functional interlock; never a machine-specific servicing procedure.
export function initialState() {
  return {
    running: true,
    trip: false,
    isolated: false,
    locked: false,
    stored: true,
    verified: false,
    open: false,
    removed: false,
    feedback: "Production run",
    count: 0,
    phase: 0,
  };
}
export function operate(s, k) {
  const refuse = (msg) => {
    s.feedback = msg;
    return false;
  };
  switch (k) {
    case "stop":
      s.running = false;
      break;
    case "estop":
      s.running = false;
      s.trip = true;
      break;
    case "reset":
      if (s.open || s.locked || s.isolated)
        return refuse("Guard or isolation active");
      s.trip = false;
      break;
    case "start":
      if (s.trip || s.isolated || s.locked || s.open || s.removed)
        return refuse("Start inhibited");
      s.running = true;
      s.stored = true;
      s.verified = false;
      break;
    case "isolate":
      if (s.running || s.locked || s.open) return refuse("Disconnect held");
      s.isolated = !s.isolated;
      s.verified = false;
      if (!s.isolated) s.stored = true;
      break;
    case "lock":
      if (!s.isolated || s.open || s.removed)
        return refuse("Isolate first / close guard");
      s.locked = !s.locked;
      s.verified = false;
      break;
    case "release":
      if (!s.locked || !s.isolated) return refuse("Isolation lock required");
      s.stored = false;
      break;
    case "verify":
      if (!s.isolated || !s.locked || s.stored)
        return refuse("Energy not secured");
      s.verified = true;
      break;
    case "guard":
      if (s.removed) return refuse("Refit cassette");
      if (
        !s.open &&
        !(s.verified && s.locked && !s.stored && s.isolated && !s.running)
      )
        return refuse("Guard interlocked");
      s.open = !s.open;
      break;
    case "cassette":
      if (!s.open || !s.verified) return refuse("Guard interlocked");
      s.removed = !s.removed;
      break;
    default:
      return false;
  }
  s.feedback = {
    start: "Production run",
    stop: "Stopped • supplies present",
    estop: "E-stop latched",
    reset: "Reset • manual start required",
    isolate: s.isolated ? "Sources isolated" : "Supplies restored",
    lock: s.locked ? "Personal lock fitted" : "Personal lock removed",
    release: "Stored energy relieved",
    verify: "Zero energy verified",
    guard: s.open ? "Guard released" : "Guard secured",
    cassette: s.removed ? "Cassette withdrawn" : "Cassette refitted",
  }[k];
  return true;
}
export function advanceMachine(s, dt, hz = 1) {
  if (s.running) {
    s.phase += dt * hz;
    while (s.phase >= 1) {
      s.phase--;
      s.count++;
    }
  }
}
