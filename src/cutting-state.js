import { initialState, operate } from "./safety.js";

const settings = {
  "vector-ix": { duration: 8, continuous: true },
  "rexel-r1250": { duration: 7, continuous: true },
  "eastman-629x": { duration: 4 },
  "atom-se20c": { duration: 5 },
  "cardinal-534": { duration: 4 },
  "knife-sharpener": { duration: 5 },
  "cutting-table": { duration: 0 },
};

export function initialCuttingState(variant) {
  const { duration, continuous = false } = settings[variant];
  return {
    ...initialState(),
    duration,
    continuous,
    running: continuous,
    layReady: true,
    resetRequired: false,
    phase: 0,
    feedback: continuous
      ? "Demonstration running"
      : duration
        ? "Demonstration ready"
        : "Lay ready for marker",
  };
}

export function useCuttingControl(state, command) {
  const feedback = (text, result = true) => {
    state.feedback = text;
    return result;
  };
  switch (command) {
    case "lay":
      state.layReady = !state.layReady;
      return feedback(
        state.layReady ? "Lay aligned" : "Panels cleared for handoff",
      );
    case "start":
    case "demo":
      if (state.running)
        return feedback("Demonstration already running", false);
      if (state.resetRequired) return feedback("Reset before starting", false);
      if (!operate(state, "start")) return false;
      state.phase = 0;
      return feedback(
        command === "demo"
          ? "Supervised demonstration running"
          : "Demonstration running",
      );
    case "guard":
      if (!operate(state, command)) return false;
      if (state.open) state.resetRequired = true;
      return true;
    case "reset":
      if (!operate(state, command)) return false;
      state.resetRequired = false;
      return true;
    default:
      return operate(state, command);
  }
}

export function stepCuttingState(state, seconds) {
  if (!state.running || !state.duration) return;
  const phase = state.phase + seconds / state.duration;
  if (phase < 1) {
    state.phase = phase;
    return;
  }
  state.count += state.continuous ? Math.floor(phase) : 1;
  state.phase = state.continuous ? phase % 1 : 0;
  if (!state.continuous) {
    state.running = false;
    state.feedback = "Demonstration complete";
  }
}
