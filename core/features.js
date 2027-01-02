// The features the park can be run with or without. Each is a module the
// server can switch on or off from configuration, with no code change: a
// switched-off feature's routes answer that it is off, and the browser is
// told so it can hide the controls.
//
// Resources are never a reason to remove a feature. If one is heavy, it gets
// a switch here and adapts to the machine (see quality.js); it is not cut.
import { createRegistry } from "./kernel.js";

export const features = createRegistry("feature", (feature) => {
  if (!feature.title) throw Error("it needs a title");
  if (typeof feature.default !== "boolean")
    throw Error("it needs a default of true or false");
  if (!feature.cost) throw Error("it needs a note on what it costs to run");
  for (const other of feature.needs ?? [])
    if (!features.has(other))
      throw Error(`it needs "${other}", which is not defined before it`);
});

features.define("crew-talk", {
  title: "Talk to the crew",
  default: true,
  cost: "One short reply per question, from the floor's own notes. No outside service",
});
features.define("crew-ai", {
  title: "AI answers from the crew",
  default: true,
  needs: ["crew-talk"],
  cost: "One call per question to the AI service set on the server. With no service set, the crew answer from the floor's notes",
});
features.define("crew-voice", {
  title: "Speak to the crew and hear replies",
  default: true,
  needs: ["crew-talk"],
  cost: "An audio upload per question and two calls to the AI service",
});

features.define("payments", {
  title: "Pay at a card reader to add a floor to a pass",
  default: true,
  cost: "A small file of payment requests on the server. The visitor sends money to the park's number and gives the transaction ID; the park verifies each by hand. No outside service",
});

features.define("signup", {
  title: "Visitors make their own account",
  default: true,
  cost: "One small record per account in the park's database. A new account has no floors until a pass is bought",
});

features.define("campus-map", {
  title: "Browse campuses, buildings and floors on the map",
  default: true,
  cost: "A diagram of the public campuses. The detailed register loads when a visitor selects a floor",
});

features.define("next-step", {
  title: "Show a visitor what to do now and which floor comes next",
  default: true,
  cost: "Worked out in the browser from the process links. With the visitors' log on, one request for the floors already seen",
});

features.define("together", {
  title: "Visit together: see, talk to and ride with other visitors",
  default: true,
  cost: "A position report from each signed-in visitor four times a second, relayed only to those near them; messages kept in the park's database",
});

features.define("cart", {
  title: "The campus cart",
  default: true,
  cost: "One vehicle, its stops and its lifts on each campus",
});
features.define("atlas", {
  title: "The atlas: site map, floor directory and routes",
  default: true,
  cost: "Drawn only while it is open",
});
features.define("campus-process-links", {
  title: "Trace material transfers between campuses",
  default: true,
  needs: ["atlas", "campus-map"],
  cost: "One labelled trace row at a linked floor in the atlas",
});
features.define("regional-travel", {
  title: "Ride between campuses",
  default: true,
  needs: ["atlas", "cart"],
  cost: "The shared vehicle and the selected inter-campus road journey",
});
features.define("go-to-door", {
  title: "Go to an assigned door from the atlas",
  default: true,
  needs: ["atlas"],
  cost: "One session check and one landing collision check per trip",
});
features.define("sound", {
  title: "The sound of machines, vehicles and places",
  default: true,
  cost: "Made in the browser from a few short loops, with at most twelve sounding at once and fewer on a weak device. Nothing is downloaded",
});
features.define("trucks", {
  title: "Delivery trucks on the roads",
  default: true,
  cost: "A few vehicles moved every frame on each campus",
});

features.define("ground-run", {
  title: "Double-click or double-tap the ground to run",
  default: true,
  cost: "One previous selection per visitor. Running uses the walking route and collision checks.",
});

features.define("jute-grading", {
  title: "Practise measuring a raw-jute bale",
  default: true,
  cost: "Two analogue meters, sampling controls and grading records in the receiving room",
});

features.define("first-visit", {
  title: "A guided first minute at the gate",
  default: true,
  cost: "Three steps on screen until done or skipped, remembered in the visitor's browser",
});

features.define("last-place", {
  title: "Log in where you left off",
  default: true,
  cost: "One small row for each visitor, written at most every few seconds while they walk",
});

features.define("room-readers", {
  title: "Staff card practice at restricted rooms",
  default: true,
  cost: "One reader per restricted doorway on the active floor",
});

features.define("visitor-checkin", {
  title: "Visitor centre check-in lesson",
  default: true,
  cost: "Practice check-in and floor crossing records held in the browser until sign-out",
});
features.define("visitor-log", {
  title:
    "A log of each visit, on the visitor's profile and for the administrator",
  default: true,
  cost: "A few short entries a minute for each visitor, kept in the database",
});
features.define("campus-guide", {
  title: "Campus liaison guide",
  default: true,
  needs: ["crew-ai"],
  cost: "One named liaison guide per campus, destination requests and AI answers through the configured crew service",
});

features.define("app-install", {
  title: "Install Works Tour as an app and read opened pages offline",
  default: true,
  cost: "A copy of the files already downloaded, kept in the visitor's browser. Switched off, browsers remove theirs on their next visit",
});

features.define("status", {
  title: "Public project status",
  default: true,
  cost: "Reads the project records when the board refreshes",
});

features.define("library", {
  title: "Public wiki-style object library",
  default: true,
  cost: "Reads the cluster inventory and approved community notes",
});

features.define("share-tags", {
  title: "A shared link shows its own title, words and picture",
  default: true,
  cost: "Reads the page's public record when the page is opened",
});

features.define("feedback", {
  title: "Website contact form and in-app feedback flyout",
  default: true,
  cost: "Stores visitor feedback entries and optional screenshots in the database",
});

features.define("live-support", {
  title: "Live support and WhatsApp chat widget",
  default: true,
  cost: "A floating support widget linking to the configured WhatsApp number",
});

// Which features are on. `spec` is what the operator wrote: empty for the
// defaults, "all", "none", or names with + or - in front, separated by commas
// or spaces: "-crew-voice" or "none +crew-talk". A feature whose need is off
// is off too.
export function resolveFeatures(spec = "") {
  const on = Object.fromEntries(
    features.all().map((feature) => [feature.id, feature.default]),
  );
  for (const word of String(spec)
    .split(/[\s,]+/)
    .filter(Boolean)) {
    if (word === "all" || word === "none") {
      for (const name of Object.keys(on)) on[name] = word === "all";
      continue;
    }
    const off = word.startsWith("-"),
      name = word.replace(/^[+-]/, "");
    // Keep older deployments' carousel setting valid after its removal.
    if (name === "landing-scene") continue;
    if (!features.has(name))
      throw Error(
        `Unknown feature "${name}". Known: ${features.ids().join(", ")}`,
      );
    on[name] = !off;
  }
  for (const feature of features.all())
    if ((feature.needs ?? []).some((other) => !on[other]))
      on[feature.id] = false;
  return Object.freeze(on);
}
