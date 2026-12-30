// A visitor who is already signed in sees their own name at the top of the
// landing page (request 220): from there they enter the park, open their
// profile and passes, or log out. The page asks the park who is signed in;
// nobody signed in leaves the page as it is.
const $ = (selector) => document.querySelector(selector);

// Whether someone signed in from this browser and has not logged out. Only
// then does the page ask the park, so a newcomer's first page sends nothing
// the park must refuse.
const SIGNED_IN = "tourfactory.signed-in";
const hint = {
  get: () => {
    try {
      return localStorage.getItem(SIGNED_IN) === "1";
    } catch {
      return true;
    }
  },
  set: (on) => {
    try {
      if (on) localStorage.setItem(SIGNED_IN, "1");
      else localStorage.removeItem(SIGNED_IN);
    } catch {
      // Storage refused: the page simply asks the park each time.
    }
  },
};

export function createLandingAccount({ session, enter, profile, logout }) {
  const desk = $("#desk"),
    box = $("#landing-account"),
    chip = $("#account-open"),
    menu = $("#account-options");
  let current = null;

  function shut() {
    menu.hidden = true;
    chip.setAttribute("aria-expanded", "false");
  }
  function show(signedIn) {
    current = signedIn;
    box.hidden = !signedIn;
    $("#open-signin").hidden = Boolean(signedIn);
    if (signedIn) desk.dataset.signedIn = "true";
    else delete desk.dataset.signedIn;
    if (!signedIn) return shut();
    const name = signedIn.name || signedIn.username;
    box.querySelector(".account-name").textContent = name;
    box.querySelector(".account-initial").textContent = name
      .trim()
      .charAt(0)
      .toUpperCase();
  }
  chip.onclick = () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    chip.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector("button")?.focus();
  };
  // A menu's keys: Escape closes it, the arrows and Home and End move
  // between its items, and leaving it by Tab closes it.
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll("button")],
      at = items.indexOf(document.activeElement),
      to = {
        ArrowDown: (at + 1) % items.length,
        ArrowUp: (at + items.length - 1) % items.length,
        Home: 0,
        End: items.length - 1,
      }[event.key];
    if (event.key === "Escape") {
      shut();
      chip.focus();
    } else if (to !== undefined) {
      event.preventDefault();
      items[to].focus();
    }
  });
  box.addEventListener("focusout", (event) => {
    if (!box.contains(event.relatedTarget)) shut();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!box.contains(event.target)) shut();
  });
  // One press enters once, however quickly it is pressed again.
  let entering = false;
  const go = async () => {
    shut();
    if (!current) {
      document.querySelector("#open-signin")?.click();
      return;
    }
    if (entering) return;
    entering = true;
    try {
      await enter(current);
    } finally {
      entering = false;
    }
  };
  const openPicker = () => {
    shut();
    if (!current) return;
    window.dispatchEvent(new CustomEvent("wt:open-cluster-picker"));
  };
  window.addEventListener("wt:enter-cluster", go);
  $("#account-enter").onclick = openPicker;
  $("#hero-enter").onclick = openPicker;
  $("#account-profile").onclick = () => {
    shut();
    profile();
  };
  $("#account-signout").onclick = async () => {
    shut();
    hint.set(false);
    try {
      await logout();
    } finally {
      show(null);
      $("#open-signin").focus();
    }
  };

  return {
    // Ask the park again, as the landing page shows itself.
    refresh: () =>
      hint.get()
        ? session().then(show, () => {
            hint.set(false);
            show(null);
          })
        : show(null),
    // Update the header and hero Visit controls immediately after login/signup.
    show(signedIn) {
      hint.set(Boolean(signedIn));
      show(signedIn);
    },
    // A visitor entered the park, or logged out inside it.
    remember: (on) => hint.set(on),
    signedIn: () => current,
  };
}
