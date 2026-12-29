// What to do now and what comes next, always one press away: a button in the
// visitor bar that opens a small panel, and the same line at the head of the
// map. Which floor comes next is shared/next-floor.js; this shows it.
import { nextFloor, progressOf } from "../shared/next-floor.js";

const $ = (selector) => document.querySelector(selector);
const html = (tag, text, name) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (name) node.className = name;
  return node;
};

// Why that floor, in a sentence.
const REASONS = {
  start: () => "The process starts here.",
  after: ({ from }) => `What leaves ${from.name} goes here next.`,
  order: ({ from }) => `It comes after ${from.name} on this campus.`,
  route: () => "The next stop of the product you are following.",
  unseen: () => "The first floor you have not seen yet.",
};

// Draws a part again. What had the focus has it afterwards, though it is a
// new button, so that the keyboard does not lose its place.
function redraw(box, ...parts) {
  const held = box.contains(document.activeElement) && document.activeElement,
    goes = held && held.classList.contains("go-next");
  box.replaceChildren(...parts.filter(Boolean));
  if (held)
    (goes && box.querySelector(".go-next")
      ? box.querySelector(".go-next")
      : box.querySelector("button")
    )?.focus({ preventScroll: true });
}

// `go(id, signal)` takes the visitor to a floor's door and answers with a
// message when it cannot; `openMap()` opens the map.
export function createNextStep({ site, links, go, openMap }) {
  const button = $("#next-step"),
    panel = $("#next-panel"),
    brief = $("#map-next");
  let seen = new Set(),
    allowed = [],
    // The floor the visitor is on, the last one they were on, and the one
    // whose door they were taken to.
    floor = null,
    at = null,
    door = null,
    route = null,
    on = false,
    canGo = false,
    hasMap = true,
    // The trip now being checked, if any.
    trip = null,
    riding = false,
    message = "";
  const advice = () =>
    nextFloor({
      floors: site.floors,
      links,
      seen,
      allowed: new Set(allowed),
      at: floor ?? at,
      route,
    });
  const atDoor = (next) => !floor && next.floor && door === next.floor.id;

  // `brief` is the short word for the map's narrow panel.
  function goButton(next, brief = false) {
    const words = riding ? "Drive there" : "Go to the door",
      press = html(
        "button",
        trip ? (brief ? "…" : "Going…") : brief ? words.split(" ")[0] : words,
        "go-next",
      );
    if (brief) press.setAttribute("aria-label", trip ? "Going…" : words);
    press.type = "button";
    press.setAttribute("aria-disabled", String(Boolean(trip)));
    press.onclick = async () => {
      if (trip) return;
      const asked = (trip = new AbortController());
      message = "";
      render();
      const answer = await go(next.floor.id, asked.signal);
      if (trip !== asked) return;
      trip = null;
      message = answer ?? "";
      render();
      if (!message) close();
    };
    return press;
  }
  // Why the last trip could not be made.
  function note() {
    if (!message) return null;
    const said = html("p", message, "note");
    said.setAttribute("role", "status");
    return said;
  }
  function headline(next) {
    if (next.done) return "You have seen every floor here";
    if (next.locked) return "The other floors need a pass";
    return `${next.floor.code} · ${next.floor.name}`;
  }
  function reason(next) {
    if (next.done) return "Choose another campus on the map.";
    if (next.locked)
      return `Next would be ${next.floor.code} · ${next.floor.name}. Its card reader offers the pass.`;
    return REASONS[next.why](next);
  }
  // The steps of a visit to a floor, with the present one marked.
  function steps(next) {
    const list = html("ol"),
      present = atDoor(next) ? 1 : 0;
    [
      canGo
        ? "Go to the door."
        : hasMap
          ? "Walk to the door. The map shows the way."
          : "Walk to the door.",
      "Show your card: click the reader beside the door.",
      "Walk in. Click a machine to see it at work, or a person to ask.",
    ].forEach((text, i) => {
      const item = html("li", text);
      if (i === present) item.setAttribute("aria-current", "step");
      list.append(item);
    });
    return list;
  }
  function render() {
    const next = advice(),
      reached = progressOf(site.floors, seen);
    button.hidden = !on || riding;
    const label = atDoor(next)
      ? "Show your card"
      : next.floor && !next.locked
        ? next.floor.code
        : next.done
          ? "All seen"
          : "Pass";
    button.querySelector("b").textContent = label;
    button.title = atDoor(next)
      ? "Click the reader beside the door"
      : `${headline(next)}. ${reason(next)}`;

    brief.hidden = !on;
    const open = next.floor && !next.locked;
    redraw(
      brief,
      html("small", open ? "Next floor" : "Next"),
      html("strong", headline(next)),
      html("p", reason(next)),
      canGo && open && goButton(next, true),
      note(),
    );

    const here = floor && site.floor(floor),
      foot = html("footer"),
      map = html("button", "Open the map");
    if (canGo && open && !atDoor(next)) foot.append(goButton(next));
    map.type = "button";
    map.onclick = () => {
      close();
      openMap();
    };
    if (hasMap) foot.append(map);
    const track = html("progress");
    track.max = reached.of;
    track.value = reached.seen;
    track.setAttribute("aria-hidden", "true");
    redraw(
      panel.querySelector("div"),
      here && html("p", `You are on ${here.code} · ${here.name}.`, "here"),
      html("strong", headline(next)),
      html("p", atDoor(next) ? "You are at its door." : reason(next)),
      open && !here && steps(next),
      here &&
        html(
          "p",
          "Here: click a machine to see it at work, or a person to ask. When you are ready, go on.",
        ),
      note(),
      track,
      html("small", `${reached.seen} of ${reached.of} floors seen`),
      foot,
    );
  }
  function close(restore = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restore) button.focus({ preventScroll: true });
  }
  function open() {
    message = "";
    render();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    // Under its button, or beside it where the view is too low for that: it
    // never covers the button that closes it.
    const from = button.getBoundingClientRect(),
      gap = 8,
      { offsetWidth: wide, offsetHeight: high } = panel,
      beside =
        from.bottom + high + gap > innerHeight &&
        from.right + wide + gap * 2 <= innerWidth,
      put = (at, size, room) => Math.max(gap, Math.min(at, room - size - gap));
    panel.style.left =
      put(beside ? from.right + gap : from.left, wide, innerWidth) + "px";
    panel.style.top = put(from.bottom + 6, high, innerHeight) + "px";
    (panel.querySelector("footer button") ?? $("#next-close")).focus({
      preventScroll: true,
    });
  }
  button.onclick = () => (panel.hidden ? open() : close());
  $("#next-close").onclick = () => close(true);
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!panel.contains(event.target) && !button.contains(event.target))
        close();
    },
    true,
  );

  // The map opened or closed: a trip asked for before that is not made.
  function forget() {
    trip?.abort();
    trip = null;
    message = "";
    close();
    render();
  }

  return {
    // A visit begins. `grants` is the visitor's own list, which grows when
    // they buy a pass; `history` the floors they saw on earlier visits.
    start({ grants, enabled, travel, map }) {
      // The same visit shown again, after a pass was bought or ran out.
      if (grants === allowed && on) return render();
      allowed = grants;
      on = enabled;
      canGo = travel;
      hasMap = map;
      seen = new Set();
      floor = at = door = null;
      riding = false;
      message = "";
      render();
    },
    // The floors in the visitor's profile.
    saw(floors) {
      for (const { floor } of floors) seen.add(floor);
      render();
    },
    // What the engine announced.
    entered(id) {
      floor = at = id;
      door = null;
      seen.add(id);
      render();
    },
    left() {
      floor = null;
      render();
    },
    arrived(id) {
      door = id;
      render();
    },
    away() {
      door = null;
      render();
    },
    ride(value) {
      riding = value;
      door = null;
      if (value) close();
      render();
    },
    follow(floors) {
      route = floors ?? null;
      render();
    },
    forget,
    stop() {
      on = false;
      allowed = [];
      forget();
    },
  };
}

// What the engine announces of a visit, told to the guidance.
export function followVisit(on, next) {
  on("floor:entered", ({ floor }) => next.entered(floor));
  on("floor:left", () => next.left());
  on("door:arrived", ({ floor }) => next.arrived(floor));
  on("door:left", () => next.away());
  on("cart:boarded", () => next.ride(true));
  on("cart:left", () => next.ride(false));
}
