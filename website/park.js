// The park, as the website reaches it: whether it is open, and its answers.
// The website keeps nothing. The visitor's browser asks the park itself, at
// the address in the page's head, and the park keeps the session.
export const PARK = document.querySelector('meta[name="park"]').content;

const CHECK_EVERY = 60_000,
  GIVE_UP_AFTER = 12_000,
  SAYS = {
    checking: ["Checking whether the app is online…", ""],
    open: ["The app is online.", "App online"],
    closed: [
      "The app is offline at the moment. This page keeps checking and shows the way in when it is back.",
      "App offline",
    ],
  };

// `data` makes it a message to the park rather than a question. A refusal
// carries the park's own words, and its number as `status`.
export async function ask(path, data) {
  let answer, json;
  try {
    answer = await fetch(`${PARK}/api/${path}`, {
      method: data === undefined ? "GET" : "POST",
      headers: data === undefined ? {} : { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
      cache: "no-store",
      credentials: "include",
      signal: AbortSignal.timeout(GIVE_UP_AFTER),
    });
    json = await answer.json();
  } catch (cause) {
    throw Object.assign(
      Error("The park did not answer. Try again in a moment.", { cause }),
      { status: 0 },
    );
  }
  if (!answer.ok)
    throw Object.assign(Error(json.error || "The park could not do that."), {
      status: answer.status,
    });
  return json;
}

// Cloudflare answers with a page of its own when the park is off, so an
// answer is not enough: the park itself must say it is well. The session
// cookie is not sent with this question. The answer also says which of the
// park's features are switched on; a closed park offers none.
async function isOpen() {
  try {
    const answer = await fetch(`${PARK}/api/health`, {
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(GIVE_UP_AFTER),
    });
    const said = answer.ok ? await answer.json() : {};
    return said.ok === true
      ? { open: true, features: said.features ?? {} }
      : CLOSED;
  } catch {
    return CLOSED;
  }
}
const CLOSED = Object.freeze({ open: false, features: {} });

// Asks now, every minute, and when the visitor comes back to the page, and
// shows the state wherever the page has a place for it. `changed(open)` is
// told each time the park opens or closes; if it fails, it is told again at
// the next check.
export function watchPark(changed) {
  // In whole beside the way in, and in short at the foot of the page. A line
  // that already says it is left alone, so it is not read out again.
  const say = ([whole, short]) => {
    for (const line of document.querySelectorAll("[data-state]")) {
      const text = line.dataset.state === "short" ? short : whole;
      if (line.textContent !== text) line.textContent = text;
    }
  };
  let asking = false,
    last = null;
  async function check() {
    if (asking || document.hidden) return;
    asking = true;
    const { open, features } = await isOpen();
    // A way in that needs a feature, such as Sign up, shows only while the
    // park has that feature switched on.
    for (const way of document.querySelectorAll("[data-way-in][data-feature]"))
      way.hidden = !open || features[way.dataset.feature] !== true;
    if (open !== last) await show(open);
    asking = false;
  }
  async function show(open) {
    last = open;
    document.body.dataset.park = open ? "open" : "closed";
    say(open ? SAYS.open : SAYS.closed);
    for (const way of document.querySelectorAll(
      "[data-way-in]:not([data-feature])",
    ))
      way.hidden = !open;
    try {
      await changed(open);
    } catch {
      last = null;
    }
  }
  say(SAYS.checking);
  check();
  setInterval(check, CHECK_EVERY);
  document.addEventListener("visibilitychange", check);
}

// "BDT 20"
export const price = (amount, currency) =>
  `${currency} ${amount.toLocaleString("en")}`;

// What each pass opens. An add-on is described by the park.
const PASSES = {
  floor: { name: "One floor", opens: "The floor you choose." },
  campus: { name: "One campus", opens: "Every floor of one campus." },
  all: { name: "Every campus", opens: "Every floor in the park." },
};
export function passOf(plan, offer) {
  if (PASSES[plan.id]) return PASSES[plan.id];
  const addon = offer.addons?.find((item) => item.id === plan.id);
  return { name: addon?.title ?? plan.id, opens: addon?.does ?? "" };
}

// A part of a page: element("p", "words", "class").
export function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
