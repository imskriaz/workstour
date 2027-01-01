// The visitor-centre route keeps session-local practice records. The counter
// relays the simulated Administration reply before the visitor can proceed.
import {
  issuePracticePass,
  practiceVisitHandoff,
} from "./visitor-centre-pass.js";

const refusedDeparture = {
  title: "Refused visit closed",
  message: "Departure time recorded.",
};

const STEP_DEFINITIONS = [
  {
    id: "arrival",
    fixtures: ["Security desk", "Visitor register book"],
    title: "Arrival recorded",
    message: "Ask security to call from the reception intercom.",
    data: (timestamp, { visitor }) => ({
      visitor,
      organization: "Example organisation",
      purpose: "Escorted factory visit",
      host: "Site host",
      time: timestamp,
      simulated: true,
    }),
  },
  {
    id: "call",
    fixtures: ["Intercom and telephone set"],
    title: "Security called admin",
    message: "Sit on the visitor sofa while approval is pending.",
    data: () => ({
      contact: "Administration",
      status: "notification recorded",
      simulated: true,
    }),
  },
  {
    id: "wait",
    fixtures: ["Visitor waiting sofa", "Reception counter"],
    title: "Host approval recorded",
    message: "Collect your pass at the reception printer.",
    refused: {
      title: "Host refused the visit",
      message: "Return to Security to record your departure.",
    },
    data: (timestamp, { hostDecision }) => ({
      status: `host ${hostDecision === "approved" ? "approval" : "refusal"} recorded for simulation`,
      hostDecision,
      waited: true,
      simulated: true,
    }),
  },
  {
    id: "pass",
    fixtures: ["Visitor pass printer"],
    title: "Temporary pass issued",
    message: "Wear pass visibly. Read the briefing display.",
    data: (timestamp, journey) => {
      const pass = issuePracticePass(journey.visitor, timestamp);
      journey.pass = pass;
      return {
        pass,
        passId: pass.id,
        issuedAt: timestamp,
        simulated: true,
      };
    },
  },
  {
    id: "briefing",
    fixtures: ["Briefing display screen"],
    title: "Briefing complete",
    message: "Stay escorted. Keep exits clear. Sign at safety board.",
    data: (_timestamp, { pass }) => ({
      ...practiceVisitHandoff(pass),
      rules: [
        `Visit only ${pass.floor} · ${pass.destination}.`,
        `Stay with ${pass.guide}.`,
        "Follow marked routes and keep exits clear.",
        "Identify the site alarm signal and muster point before entry.",
        "Report to the designated muster point on alarm.",
      ],
    }),
  },
  {
    id: "sign",
    fixtures: ["Safety induction board"],
    title: "Safety acknowledged",
    message: "Collect the safety kit at the kit rack.",
    data: () => ({ acknowledged: true, simulated: true }),
  },
  {
    id: "kit",
    fixtures: ["Visitor safety kit rack (vest, cap, ear plugs, mask)"],
    title: "Kit issued",
    message: "Use the dispatch desk when your guide is ready.",
    data: () => ({
      items: ["vest", "cap", "ear plugs", "mask"],
      status: "issued",
      simulated: true,
    }),
  },
  {
    id: "dispatch",
    fixtures: ["Trip dispatch desk"],
    title: "Practice trip request",
    message: "Gate pickup. Practise kit return at the rack.",
    data: (_timestamp, { pass }) => ({
      ...practiceVisitHandoff(pass),
      requisition: "simulated",
      pickup: "gate",
      ride: "not booked",
    }),
  },
  {
    id: "return-kit",
    fixtures: ["Visitor safety kit rack (vest, cap, ear plugs, mask)"],
    title: "Kit returned",
    message: "Ask staff to notify the host by intercom.",
    data: () => ({
      items: ["vest", "cap", "ear plugs", "mask"],
      status: "returned",
      simulated: true,
    }),
  },
  {
    id: "notify",
    fixtures: ["Intercom and telephone set"],
    title: "Departure notified",
    message: "Return the pass at security and sign out.",
    data: () => ({
      contact: "Administration",
      status: "departure notification recorded",
      simulated: true,
    }),
  },
  {
    id: "departure",
    fixtures: ["Security desk", "Visitor register book"],
    title: "Visit closed",
    message: "Pass returned and departure time recorded.",
    refused: refusedDeparture,
    data: (timestamp, journey) => {
      const { pass } = journey;
      journey.pass = null;
      return {
        ...(pass && {
          pass: { ...pass, returnedAt: timestamp, status: "returned" },
        }),
        time: timestamp,
        simulated: true,
      };
    },
  },
];

const STEPS = Object.freeze(
  STEP_DEFINITIONS.map((step) =>
    Object.freeze({
      ...step,
      fixtures: Object.freeze([...step.fixtures]),
    }),
  ),
);

// What the guide asks for at each step, and the fixture it is done at. The
// screening and the two halves of the wait are steps of their own here.
const ASKS = Object.freeze({
  arrival: ["Security desk", "Sign in at the security desk"],
  screening: ["Walk-through metal detector", "Pass the metal detector"],
  call: ["Intercom and telephone set", "Have security call your host"],
  seat: ["Visitor waiting sofa", "Wait on the visitor sofa"],
  reply: ["Reception counter", "Ask reception for the reply"],
  pass: ["Visitor pass printer", "Collect your pass at the printer"],
  briefing: ["Briefing display screen", "Read the safety briefing"],
  sign: ["Safety induction board", "Sign the safety board"],
  kit: [
    "Visitor safety kit rack (vest, cap, ear plugs, mask)",
    "Put on the safety kit",
  ],
  dispatch: ["Trip dispatch desk", "Go to the dispatch desk"],
  "return-kit": [
    "Visitor safety kit rack (vest, cap, ear plugs, mask)",
    "Return the safety kit",
  ],
  notify: ["Intercom and telephone set", "Tell your host you are leaving"],
  departure: ["Security desk", "Hand in the pass and sign out"],
});
const ASKED = Object.keys(ASKS),
  ARRIVING = ASKED.slice(0, ASKED.indexOf("return-kit")),
  LEAVING = ASKED.slice(ARRIVING.length);

const fixtures = new Set([
  ...STEPS.flatMap((step) => step.fixtures),
  "Walk-through metal detector",
  "Locker for phones and bags",
]);
const REFUSED_STEPS = STEPS.filter(({ id }) =>
  ["arrival", "call", "wait", "departure"].includes(id),
);

export const visitorCentreJourneySteps = Object.freeze(
  STEPS.map(({ id, fixtures, title, message }) =>
    Object.freeze({ id, name: fixtures[0], fixtures, title, message }),
  ),
);

const freezeData = (data) => {
  if (Array.isArray(data)) return Object.freeze(data.map(freezeData));
  if (!data || typeof data !== "object") return data;
  return Object.freeze(
    Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, freezeData(value)]),
    ),
  );
};

export function createVisitorCentreJourney({
  now = Date.now,
  onChange,
  askHost,
  signal,
  visitor = "Fictitious visitor",
} = {}) {
  const journey = {
    visitor,
    pass: null,
    waiting: false,
    hostDecision: null,
    screening: null,
  };
  const records = [];
  let hostReply = null;
  let awaitingHost = false;
  let signInRequired = false;

  const route = () =>
    journey.hostDecision === "refused" ? REFUSED_STEPS : STEPS;
  const state = () => {
    const steps = route();
    return Object.freeze({
      completed: records.length,
      total: steps.length,
      current: steps[records.length]?.id ?? "closed",
      done: records.length === steps.length,
      waiting: journey.waiting,
      hostDecision: journey.hostDecision,
      pass: signal?.aborted ? null : journey.pass,
      hostReplyReady:
        journey.hostDecision === "pending" &&
        hostReply !== null &&
        !signal?.aborted,
      screening: journey.screening,
      records: Object.freeze([...records]),
    });
  };

  async function requestHost() {
    if (!askHost || signal?.aborted) return;
    awaitingHost = true;
    try {
      const reply = await askHost();
      if (!signal?.aborted && (reply === "approved" || reply === "refused"))
        hostReply = reply;
    } catch (error) {
      if (!signal?.aborted && error?.status === 401) signInRequired = true;
    } finally {
      awaitingHost = false;
    }
  }

  const required = () => {
    const step = route()[records.length];
    if (!step) return null;
    if (step.id === "wait")
      return journey.waiting ? "Reception counter" : "Visitor waiting sofa";
    if (step.id === "kit" || step.id === "return-kit") return "safety kit rack";
    return step.fixtures[0];
  };
  // The one thing to do now, for the guide, or nothing once the visit is
  // closed. `leaving` says it belongs to the way out.
  function next() {
    const step = route()[records.length];
    if (!step || signal?.aborted) return null;
    const refused = journey.hostDecision === "refused",
      id =
        step.id === "call" && !journey.screening
          ? "screening"
          : step.id === "wait"
            ? journey.waiting
              ? "reply"
              : "seat"
            : step.id,
      [control, words] = ASKS[id],
      leaving = LEAVING.includes(id),
      part = leaving ? LEAVING : ARRIVING;
    return refused
      ? {
          id,
          control,
          words: "Sign out at the security desk",
          at: 1,
          of: 1,
          leaving: false,
        }
      : {
          id,
          control,
          words,
          at: part.indexOf(id) + 1,
          of: part.length,
          leaving,
        };
  }
  // What pressing a fixture does now, or nothing when its turn is not now.
  function prompt(name) {
    const now = next(),
      step = route()[records.length];
    if (!now) return null;
    if (name === now.control) return now.words;
    return step.id !== "wait" && step.fixtures.includes(name)
      ? now.id === "screening"
        ? ASKS.call[1]
        : now.words
      : null;
  }
  const has = (name) => fixtures.has(name) && !signal?.aborted;

  function use(name) {
    const step = route()[records.length];
    if (!fixtures.has(name))
      return {
        changed: false,
        blocked: false,
        title: "Unknown control",
        message: "No visitor action is assigned here.",
      };
    if (signal?.aborted)
      return {
        changed: false,
        blocked: true,
        title: "Visit ended",
        message: "Start a new visit to continue.",
      };
    let feedback;
    if (
      name === "Walk-through metal detector" &&
      !journey.screening &&
      (records[0]?.id === "arrival" || step?.id === "call")
    ) {
      journey.screening = Object.freeze({
        visitor: journey.visitor,
        identityChecked: true,
        purposeRecorded: records[0].data.purpose,
        bagsScreened: true,
        detector: "passed",
        belongings: "locker available",
        time: new Date(now()).toISOString(),
      });
      feedback = {
        changed: true,
        blocked: false,
        title: "Screening recorded",
        message: "Security checked identity, purpose and bags.",
      };
    } else if (
      step?.id === "wait" &&
      name === "Visitor waiting sofa" &&
      !journey.waiting
    ) {
      journey.waiting = true;
      feedback = {
        changed: true,
        blocked: false,
        title: "Waiting recorded",
        message: "Seated. Check the reception counter for a host reply.",
      };
    } else if (
      !step?.fixtures.includes(name) ||
      (step.id === "wait" && name !== required())
    ) {
      const notice = step
        ? {
            // Its turn comes later: the guide shows the step to do now.
            early: true,
            title: "Not yet",
            message: next().words + " first.",
          }
        : journey.hostDecision === "refused"
          ? refusedDeparture
          : {
              title: "Visit closed",
              message: "Your practice pass has been returned.",
            };
      feedback = {
        changed: false,
        blocked: true,
        ...notice,
      };
    } else if (step.id === "wait" && !hostReply) {
      feedback = {
        changed: false,
        blocked: true,
        title: "Host reply pending",
        message: "Wait for Administration. Check here again.",
      };
      if (signInRequired) {
        feedback.title = "Sign-in required";
        feedback.message = "Sign in again before checking in.";
      } else if (!awaitingHost) {
        feedback.title = "Host reply unavailable";
        feedback.message = askHost
          ? "Asked Administration again. Check here shortly."
          : "No reply from Administration. Check here again.";
        void requestHost();
      }
    } else {
      const timestamp = new Date(now()).toISOString();
      if (step.id === "call") journey.hostDecision = "pending";
      if (step.id === "wait") journey.hostDecision = hostReply;
      const data = step.data(timestamp, journey);
      journey.waiting = false;
      records.push(freezeData({ id: step.id, timestamp, data }));
      const { title, message } =
        journey.hostDecision === "refused" ? (step.refused ?? step) : step;
      feedback = {
        changed: true,
        blocked: false,
        title,
        message,
      };
      if (step.id === "call") void requestHost();
    }
    onChange?.(feedback, state());
    return feedback;
  }
  return Object.freeze({ state, next, has, prompt, use });
}
