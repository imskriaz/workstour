import { floorRoutes } from "./floor-flow.js";

const labels = [
  [/input|comes? in\b|receive/, "input", "I receive "],
  [/output|goes? out\b|release/, "output", "I release "],
];
const workQuestion =
  /^(?:who are you|what (?:do you do|(?:is|are) your (?:job|role|dut(?:y|ies)|assignment))|what['’]s your (?:job|role|duty|assignment)|where (?:do you work|are you assigned)|(?:which|what) station (?:do you work at|are you assigned to))(?: here)?[.!?]*$/i;
const POST_DUTY = Object.freeze({
  "Gate receptionist":
    "Visitors sign in with me, collect a pass and a safety kit, and hear the safety briefing before going in.",
  "Gate security guard":
    "I check passes, bags and vehicles in and out of this gate and keep the vehicle log.",
});

export function localAnswer(q, actor) {
  const { f, name, role, site, station, assignmentCode, job, covered } = actor;
  if (f && job === "guard")
    return (
      "I’m the " +
      name.toLowerCase() +
      " for " +
      f.code +
      ", " +
      f.name +
      ". I check passes at this door, log who and what comes in and out, and keep the exits clear. " +
      (covered
        ? "This floor is on your pass."
        : "This floor is not on your pass, so I cannot let you in.")
    );
  if (!f && POST_DUTY[name])
    return (
      "I’m the " +
      name.toLowerCase() +
      ". " +
      POST_DUTY[name] +
      " Open the map to find a floor or call the campus cart."
    );
  if (!f)
    return (
      "I’m the " +
      name.toLowerCase() +
      ". Open the map to find a floor or call the campus cart. Once aboard, press a building on the map on its screen and the cart drives you there."
    );
  const duty = role?.does;
  if (/safe|guard|protect|emergency|risk/i.test(q))
    return (
      (f.family === "sew"
        ? "I keep the needle guard and belt cover in place, and stop before clearing a jam or changing a needle."
        : "I keep the guards and covers closed, and stop and isolate the machine before anyone clears or opens it.") +
      " The marked aisle and exits stay clear, and the supervisor hears of anything unsafe."
    );
  if (assignmentCode && duty && workQuestion.test(q.replace(/\s+/g, " ")))
    return `${name} at ${station} (${assignmentCode}). ${duty}.`;
  if (/next|after|where|flow|order|sequence/i.test(q)) {
    if (f.programme === "jute-grading")
      return f.input + ". " + f.explain + " " + f.output + ".";
    if (f.programme === "line" || f.fitOut) return f.explain;
    const routes = floorRoutes(f);
    const route =
      routes.find((r) =>
        r.stages.flat().includes(f.equipment.indexOf(station) + 1),
      ) || routes[0];
    return (
      route.name +
      ". " +
      route.stages
        .map((ids) => ids.map((i) => f.equipment[i - 1]).join(" or "))
        .join(" → ") +
      "."
    );
  }
  for (const [asked, field, label] of labels)
    if (asked.test(q.toLowerCase())) return label + f[field] + ".";
  if (duty) return name + ". " + duty + ". " + f.explain;
  return "I’m the " + name.toLowerCase() + " at " + site + ". " + f.explain;
}
