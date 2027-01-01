// What to do now and what comes next, always one press away: a button in the
// visitor bar, a small panel and the same line at the head of the map. Every
// button says what the present step is and does it: go to the door, stop,
// scan the card, walk in, and so on with the next floor. Which floor comes
// next is shared/next-floor.js; this shows it.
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
  route: ({ stop, of, process }) => `Stop ${stop} of ${of}: ${process}.`,
  unseen: () => "The first floor you have not seen yet.",
  here: () => "The floor you chose.",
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

// `go(id, signal)` sends the visitor to a floor's door and answers with a
// message when it cannot; `stop()` ends that walk; `car` takes
// them there on wheels where it `serves(id)`: `take(id)` calls it and
// `board()` gets in; `scan(id)` shows the card
// to the door's reader; `enter(id)` walks in; `openMap()` opens the map.
export function createNextStep({
  site,
  links,
  go,
  stop,
  car,
  scan,
  enter,
  openMap,
}) {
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
    // The floor they are on the way to, the one whose card is being read and
    // the one whose door stands open.
    walkingTo = null,
    reading = null,
    opened = null,
    // The floor the car takes them to, and whether it stands there to board.
    carTo = null,
    carReady = false,
    // The process they follow, and its floors that are done.
    route = null,
    passed = new Set(),
    on = false,
    canGo = false,
    hasMap = true,
    // The trip now being checked, if any.
    trip = null,
    riding = false,
    message = "";
  // A floor chosen by going to its door comes before the one advised.
  const advice = () => {
    const stop = route && processStop(),
      // Standing at the door of a floor already seen chooses nothing.
      near = seen.has(door) && stop?.floor.id !== door ? null : door,
      chosen = floor ? null : (walkingTo ?? carTo ?? opened ?? near);
    for (const next of [stop, nextFloor(asked())])
      if (next && (!chosen || (next.floor?.id === chosen && !next.locked)))
        return next;
    return allowed.includes(chosen)
      ? { floor: site.floor(chosen), why: "here" }
      : stop || nextFloor(asked());
  };
  // The next stop of the process they follow, or nothing once it is done.
  function processStop() {
    const next = nextFloor({
      ...asked(),
      seen: passed,
      route: route.floors,
    });
    return (
      next.why === "route" && {
        ...next,
        stop: route.floors.indexOf(next.floor.id) + 1,
        of: route.floors.length,
        process: route.name,
      }
    );
  }
  const asked = () => ({
    floors: site.floors,
    links,
    seen,
    allowed: new Set(allowed),
    at: floor ?? at,
  });
  // The step the visitor is at with the floor advised.
  function stage(next) {
    if (walkingTo) return "walk";
    if (carTo) return carReady ? "board" : "wait";
    if (floor || !next.floor || next.locked) return "go";
    if (opened === next.floor.id) return "enter";
    return door === next.floor.id ? "scan" : "go";
  }
  // What each step's button says, in full and for the map's narrow panel, and
  // what it does. The bar's button names the next floor while there is one to
  // go to, and opens the panel that says why.
  const ACTIONS = {
    walk: { words: "Stop walking", short: "Stop", press: () => stop() },
    wait: { words: "Cancel car", short: "Cancel", press: () => stop() },
    board: { words: "Board car", short: "Board", press: () => car.board() },
    scan: { words: "Scan card", short: "Scan card", press: (id) => scan(id) },
    enter: { words: "Walk in", short: "Walk in", press: (id) => enter(id) },
  };
  function stepButton(next, brief = false) {
    const at = stage(next);
    if (at === "go") return canGo ? goButton(next, brief) : null;
    const { words, short, press } = ACTIONS[at],
      busy = at === "scan" && reading === next.floor.id,
      node = html(
        "button",
        busy ? "Reading card…" : brief ? short : words,
        "go-next",
      );
    node.type = "button";
    node.setAttribute("aria-disabled", String(busy));
    node.onclick = () => {
      if (busy) return;
      const { id } = next.floor;
      close();
      press(id);
    };
    return node;
  }

  // `brief` is the short word for the map's narrow panel.
  function goButton(next, brief = false) {
    const words = riding ? "Drive there" : "Walk to the door",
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
  function carButton({ floor: { id } }) {
    const take = html("button", "Take the car");
    take.type = "button";
    take.onclick = () => {
      message = car.take(id) ?? "";
      if (message) render();
      else close();
    };
    return take;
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
      present = { scan: 1, enter: 2 }[stage(next)] ?? 0;
    [
      canGo
        ? walkingTo
          ? "You are on your way to the door."
          : "Go to the door, on foot or by car."
        : hasMap
          ? "Walk to the door. The map shows the way."
          : "Walk to the door.",
      "Scan your card at the reader beside the door.",
      "Walk in. Click a machine to see it at work, or a person to ask.",
    ].forEach((text, i) => {
      const item = html("li", text);
      if (i < present) item.dataset.done = "";
      if (i === present) item.setAttribute("aria-current", "step");
      list.append(item);
    });
    return list;
  }
  function render() {
    const next = advice(),
      reached = progressOf(site.floors, seen);
    button.hidden = !on || riding;
    const act = ACTIONS[stage(next)],
      busy = act && reading === next.floor.id;
    button.firstChild.textContent = act ? "" : "Next ";
    button.querySelector("b").textContent = busy
      ? "Reading card…"
      : act
        ? act.words
        : next.floor && !next.locked
          ? next.floor.code
          : next.done
            ? "All seen"
            : "Pass";
    button.title = act ? headline(next) : `${headline(next)}. ${reason(next)}`;
    // It opens the panel only while it names a floor to go to.
    if (act) {
      button.removeAttribute("aria-haspopup");
      button.removeAttribute("aria-expanded");
    } else {
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute("aria-expanded", String(!panel.hidden));
    }

    brief.hidden = !on;
    const open = next.floor && !next.locked;
    redraw(
      brief,
      html("small", open ? "Next floor" : "Next"),
      html("strong", headline(next)),
      html("p", reason(next)),
      open && stepButton(next, true),
      note(),
    );

    const here = floor && site.floor(floor),
      foot = html("footer"),
      map = html("button", "Map");
    const press = open && stepButton(next);
    if (press) foot.append(press);
    if (open && canGo && stage(next) === "go" && car.serves(next.floor.id))
      foot.append(carButton(next));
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
      html(
        "p",
        {
          scan: "You are at its door.",
          enter: "Its door is open.",
          walk: "You are walking there.",
          wait: "The car is on its way to you.",
          board: "The car is here. It drives to the floor and lets you out.",
        }[stage(next)] ?? reason(next),
      ),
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
    if (button.hasAttribute("aria-expanded"))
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
  button.onclick = () => {
    const next = advice(),
      act = ACTIONS[stage(next)];
    if (!act) return panel.hidden ? open() : close();
    if (reading !== next.floor.id) act.press(next.floor.id);
  };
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
      passed = new Set();
      floor = at = door = walkingTo = reading = opened = carTo = null;
      riding = false;
      message = "";
      render();
    },
    // Another campus: nothing here is about its doors or its processes.
    moved() {
      route = null;
      floor = at = door = walkingTo = reading = opened = carTo = null;
    },
    // The floors in the visitor's profile.
    saw(floors) {
      for (const { floor } of floors) seen.add(floor);
      if (route && route.floors.some((id) => !seen.has(id)))
        for (const id of route.floors) if (seen.has(id)) passed.add(id);
      render();
    },
    // What the engine announced.
    entered(id) {
      floor = at = id;
      door = walkingTo = reading = opened = carTo = null;
      seen.add(id);
      passed.add(id);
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
      door = reading = null;
      render();
    },
    // The walk to a door began or ended, its card is being read, and the door
    // opened or closed again. Null says it is over.
    walking(id) {
      walkingTo = id;
      render();
    },
    car(id, ready = false) {
      carTo = id;
      carReady = ready;
      render();
    },
    reading(id) {
      reading = id;
      render();
    },
    opened(id) {
      reading = null;
      opened = id;
      render();
    },
    ride(value) {
      riding = value;
      door = walkingTo = reading = opened = carTo = null;
      if (value) close();
      render();
    },
    // `process` is an entry of shared/itineraries.js, or nothing. Floors seen
    // before count as done, unless they all are: then it is walked again.
    follow(process) {
      route = process ?? null;
      const before = route?.floors.filter((id) => seen.has(id)) ?? [];
      passed = new Set(
        before.length < (route?.floors.length ?? 0) ? before : [],
      );
      if (floor) passed.add(floor);
      render();
    },
    // Whether a stop of the followed process is done.
    passed: (id) => passed.has(id),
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
  on("door:near", ({ floor }) => next.arrived(floor));
  on("door:left", () => next.away());
  on("walk:started", ({ floor }) => next.walking(floor));
  on("walk:ended", () => next.walking(null));
  on("car:called", ({ floor }) => next.car(floor));
  on("car:ready", ({ floor, ready }) => next.car(floor, ready));
  on("car:ended", () => next.car(null));
  on("card:presented", ({ floor }) => next.reading(floor));
  on("door:refused", () => next.reading(null));
  on("door:unavailable", () => next.reading(null));
  on("door:opened", ({ floor }) => next.opened(floor));
  on("door:closed", () => next.opened(null));
  on("cart:boarded", () => next.ride(true));
  on("cart:left", () => next.ride(false));
}
