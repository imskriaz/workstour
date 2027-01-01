// Takes a visitor through the visitor centre's check-in, one step at a time,
// in the guide's own line: each step's button walks to the right desk and
// does it there. A step done by hand counts the same, and nothing done is
// asked for again.
const GUIDED = "tourfactory.checkin-guided";

const remembered = () => {
  try {
    return localStorage.getItem(GUIDED) === "1";
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    localStorage.setItem(GUIDED, "1");
  } catch {
    // Storage is unavailable: the guide may return on the next visit.
  }
};

// `floors` are the floors the check-in stands on, `use(name)` walks to a
// fixture and uses it, and `show(step)` puts a step in the guide, or takes it
// away with nothing. Returns what ends it.
export function createVisitGuide({ journey, on, floors, use, show }) {
  let inside = false,
    // Been through the check-in or skipped it, on this visit or before.
    quiet = remembered(),
    // Out on the visit since checking in: the way out is asked for only then.
    visited = false,
    note = "";
  function draw() {
    const next = inside ? journey.next() : null;
    if (!next || quiet || (next.leaving && !visited)) return show(null);
    show({
      ...next,
      note,
      press: () => use(next.control),
      skip() {
        quiet = true;
        remember();
        draw();
      },
    });
  }
  const off = [
    on("floor:entered", ({ floor }) => {
      inside = floors.includes(floor);
      draw();
    }),
    on("floor:left", () => {
      if (inside && journey.next()?.leaving) {
        visited = true;
        quiet = false;
      }
      inside = false;
      draw();
    }),
    on("visitor:journey", ({ title }) => {
      note = journey.state().hostDecision === "refused" ? title + "." : "";
      if (journey.next()?.leaving ?? true) remember();
      draw();
    }),
    // Something whose turn is later, or a reply that is not there yet.
    on("visitor:refused", ({ early, message }) => {
      note = early ? "" : message;
      if (journey.next()) quiet = false;
      draw();
    }),
  ];
  return () => {
    for (const stop of off) stop();
    show(null);
  };
}
