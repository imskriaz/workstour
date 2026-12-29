export const lanes = new Map([
  ["plan", "Plan"],
  ["running", "Running"],
  ["completed", "Completed"],
]);

export const laneByStatus = new Map([
  ["queued", "plan"],
  ["in-progress", "running"],
  ["partly", "running"],
  ["built", "completed"],
]);

const completionSymbols = {
  plan: "○",
  running: "◐",
  completed: "✓",
  unverified: "?",
  software: "</>",
};

export function completionIcon(lane, label = lanes.get(lane)) {
  const icon = document.createElement("span");
  icon.className = `completion-icon completion-${lane}`;
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", label);
  icon.title = label;
  icon.textContent = completionSymbols[lane];
  return icon;
}
