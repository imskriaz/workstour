// The way of the material through a machine, or the steps of using a thing:
// one rail from what goes in to what comes out, a mark for each step, and the
// step being shown in words below it. Where the machine itself can be run
// (src/object-inspection.js) the rail follows the machine, and a press on a
// mark brings the machine to that moment. Elsewhere the rail moves by itself
// until a mark is pressed, or stands still for a visitor who asked for less
// motion.
const DWELL = 3200;

export function flowView({ flow, title }, inspection) {
  const { steps } = flow,
    root = document.createElement("section"),
    ends = document.createElement("p"),
    rail = document.createElement("div"),
    words = document.createElement("p"),
    says = [flow.in, flow.out].map((end) => {
      const word = document.createElement("span");
      word.textContent = end;
      return word;
    });
  root.className = "info-flow";
  root.setAttribute("aria-label", `Step by step: ${title}`);
  root.setAttribute("role", "group");
  ends.className = "info-ends";
  ends.append(...says);
  rail.className = "info-rail";
  words.className = "info-step";
  const marks = steps.map((step, index) => {
    const mark = document.createElement("button");
    mark.type = "button";
    mark.textContent = index + 1;
    mark.title = step.name;
    mark.setAttribute("aria-label", `Step ${index + 1}, ${step.name}`);
    mark.onclick = () => {
      rest();
      if (inspection?.moment?.(step.name) === false) return;
      root.changed?.();
      go(index);
      // Read out only when it was asked for, never as the flow runs by.
      words.setAttribute("aria-live", "polite");
    };
    return mark;
  });
  rail.append(...marks);
  root.append(ends, rail, words);

  let at = -1,
    timer = 0,
    unfollow = null;
  function go(index) {
    if (index === at) return;
    at = index;
    marks.forEach((mark, i) => {
      if (i === at) mark.setAttribute("aria-current", "step");
      else mark.removeAttribute("aria-current");
      mark.classList.toggle("is-past", i < at);
    });
    const { name, does, part } = steps[at],
      strong = document.createElement("b");
    strong.textContent = name;
    words.replaceChildren(strong, " ", does);
    inspection?.light?.(part ?? null);
  }
  function rest() {
    clearInterval(timer);
    timer = 0;
  }
  go(0);
  unfollow = inspection?.follow?.((name) => {
    const index = steps.findIndex((step) => step.name === name);
    if (index >= 0) go(index);
  });
  // A model owns the step even when paused. Only static diagrams have a timer.
  if (!unfollow && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    timer = setInterval(() => {
      if (!root.isConnected) return rest();
      go((at + 1) % steps.length);
    }, DWELL);
  // As tall as its longest step, so what stands below never jumps.
  requestAnimationFrame(() => {
    if (!root.isConnected) return;
    const shown = [...words.childNodes];
    let tallest = 0;
    for (const { name, does } of steps) {
      const strong = document.createElement("b");
      strong.textContent = name;
      words.replaceChildren(strong, " ", does);
      tallest = Math.max(tallest, words.offsetHeight);
    }
    words.replaceChildren(...shown);
    words.style.minHeight = tallest + "px";
  });
  root.stop = () => {
    rest();
    unfollow?.();
    inspection?.light?.(null);
  };
  return root;
}
