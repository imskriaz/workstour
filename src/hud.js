// What is on screen inside the park besides the park itself. The row at the
// The visitor bar, account menu and contextual information panel.
const $ = (selector) => document.querySelector(selector);

// The first-minute guide is finished or skipped once per browser, until
// accounts can store it.
const GUIDED = "tourfactory.guided";
const GUIDE_STEPS = ["walk", "talk", "kit", "atlas"];
// What doing one thing settles: a visitor with the kit has been to reception,
// and one inside a floor is past the gate, whether the guide took them or not.
const SETTLES = {
  talk: ["walk", "talk"],
  kit: ["walk", "talk", "kit"],
  inside: ["walk", "talk", "kit"],
};
// How long the receptionist's briefing stands over the next step.
const BRIEF_MS = 12000;
const MOVE_KEYS = /^(Arrow(Up|Down|Left|Right)|[wasd])$/i;
const READY_MS = 4200;

// `signOut()` leaves the park; `changeFigure()` opens the figure dialog and
// `openProfile()` the visitor's profile;
// `firstStep(name)` does a step of the first-minute guide;
// `onOpen()` is told when a dialog is about to cover the view.
export function createHud({
  notices,
  signOut,
  changeFigure,
  changeView,
  openProfile = () => {},
  firstStep = () => {},
  onOpen = () => {},
  onInfo,
}) {
  const chip = $("#id-card"),
    menu = $("#account-menu"),
    hint = $("#hud-hint"),
    help = $("#help-dialog");
  const visitLine = hint.querySelector("[data-visit-step]"),
    briefed = hint.querySelector('[data-guide="talk"]');
  let timer = 0,
    briefTimer = 0,
    // The check-in step shown in place of the first minute's, if any.
    visit = null,
    guiding = false,
    covered = false,
    readyLater = false;
  const done = new Set();
  function place() {
    hint.hidden = covered || !(guiding || visit);
  }
  function endBrief() {
    clearTimeout(briefTimer);
    briefed.removeAttribute("data-brief");
  }
  function endHint() {
    clearTimeout(timer);
    endBrief();
    guiding = false;
    place();
    window.removeEventListener("keydown", moveKey, true);
  }
  function moveKey(event) {
    if (MOVE_KEYS.test(event.key) && !event.target.closest?.("input, dialog"))
      step("walk");
  }
  // Each step done stays done on the next visit too.
  function remember(all = true) {
    try {
      localStorage.setItem(GUIDED, all ? "1" : [...done].join());
    } catch {
      // Storage is unavailable: the guide may return on the next visit.
    }
  }
  // The first step not done yet is the one to do now.
  function markPresent() {
    const present = visit ? null : GUIDE_STEPS.find((name) => !done.has(name));
    for (const item of hint.querySelectorAll("[data-guide]"))
      if (item.dataset.guide === present)
        item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
  }
  // A step the visitor has just done. The last one leaves "you are ready"
  // on screen for a moment, then the guide goes.
  function step(name) {
    const settled = (SETTLES[name] ?? [name]).filter((one) => !done.has(one));
    if (!guiding || !settled.length) return;
    endBrief();
    for (const one of settled) {
      done.add(one);
      hint
        .querySelector(`[data-guide="${one}"]`)
        ?.setAttribute("data-done", "");
    }
    if (name === "talk") {
      briefed.dataset.brief = "";
      briefTimer = setTimeout(endBrief, BRIEF_MS);
    }
    markPresent();
    if (done.size < GUIDE_STEPS.length) return remember(false);
    remember();
    hint.dataset.complete = "";
    window.removeEventListener("keydown", moveKey, true);
    showReady();
  }
  // "You are ready" stays its full time once it can be seen: a guide finished
  // while the atlas covers it waits for the atlas to close.
  function showReady() {
    clearTimeout(timer);
    readyLater = covered;
    if (!covered) timer = setTimeout(endHint, READY_MS);
  }
  // Each step's button does the step; doing it in the park ticks it too.
  for (const item of hint.querySelectorAll("[data-guide]"))
    item.querySelector("button").onclick = () => firstStep(item.dataset.guide);
  $("#guide-skip").onclick = () => {
    if (visit) return visit.skip();
    remember();
    endHint();
  };

  // The account menu, under the ID chip.
  function closeMenu(restore = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    chip.setAttribute("aria-expanded", "false");
    if (restore) chip.focus({ preventScroll: true });
  }
  function openMenu() {
    onOpen();
    menu.hidden = false;
    chip.setAttribute("aria-expanded", "true");
    const at = chip.getBoundingClientRect(),
      gap = 8;
    menu.style.left =
      Math.max(
        gap,
        Math.min(at.left, window.innerWidth - menu.offsetWidth - gap),
      ) + "px";
    menu.style.top =
      Math.min(at.bottom + 6, window.innerHeight - menu.offsetHeight - gap) +
      "px";
    menu.querySelector("button:not([hidden])").focus({ preventScroll: true });
  }
  chip.onclick = () => (menu.hidden ? openMenu() : closeMenu());
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!menu.contains(event.target) && !chip.contains(event.target))
        closeMenu();
    },
    true,
  );
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll("button:not([hidden])")],
      at = items.indexOf(document.activeElement);
    if (event.code === "Escape") closeMenu(true);
    else if (event.code === "ArrowDown")
      items[(at + 1) % items.length]?.focus();
    else if (event.code === "ArrowUp")
      items[(at - 1 + items.length) % items.length]?.focus();
    else return;
    event.preventDefault();
  });
  $("#menu-profile").onclick = () => {
    closeMenu();
    onOpen();
    openProfile();
  };
  $("#menu-figure").onclick = () => {
    closeMenu();
    changeFigure();
  };
  $("#menu-view").onclick = () => {
    closeMenu();
    changeView();
  };
  function openInfo() {
    closeMenu();
    onOpen();
    help.showModal();
    onInfo();
  }
  $("#menu-help").onclick = openInfo;
  $("#menu-signout").onclick = () => {
    closeMenu();
    signOut();
  };
  $("#help-close").onclick = $("#help-done").onclick = () => help.close();

  return {
    openInfo,
    infoOpen: () => help.open,
    // Entering the park. Until the visitor has finished or skipped it, the
    // guide stays with them and ticks each step as it is done.
    show({ guide = true } = {}) {
      let seen = true,
        before = [];
      try {
        const kept = localStorage.getItem(GUIDED) ?? "";
        seen = kept === "1";
        before = kept.split(",").filter((name) => GUIDE_STEPS.includes(name));
      } catch {
        // Storage is unavailable: no guide, rather than one on every visit.
      }
      if (seen || !guide) return;
      done.clear();
      for (const name of before) done.add(name);
      for (const item of hint.querySelectorAll("[data-guide]"))
        item.toggleAttribute("data-done", done.has(item.dataset.guide));
      markPresent();
      delete hint.dataset.complete;
      readyLater = false;
      guiding = true;
      place();
      window.addEventListener("keydown", moveKey, true);
    },
    step,
    // The check-in step to do now: { words, at, of, note, press(), skip() },
    // or nothing. It takes the line until there is none left.
    visit(next) {
      visit = next;
      hint.toggleAttribute("data-visit", Boolean(next));
      if (next) {
        const button = visitLine.querySelector("button"),
          note = visitLine.querySelector(".guide-more");
        visitLine.dataset.step = `${next.at}/${next.of}`;
        visitLine.setAttribute("aria-current", "step");
        button.textContent = next.words;
        button.onclick = next.press;
        note.textContent = next.note;
      } else visitLine.removeAttribute("aria-current");
      markPresent();
      place();
    },
    hide() {
      visit = null;
      hint.removeAttribute("data-visit");
      visitLine.removeAttribute("aria-current");
      endHint();
      closeMenu();
      notices.close();
      if (help.open) help.close();
    },
    // The atlas covers the view; what floats over the park steps aside.
    cover(on) {
      covered = Boolean(on);
      if (on) {
        closeMenu();
        notices.close();
      }
      place();
      if (!guiding) return;
      if (hint.dataset.complete !== undefined && (covered || readyLater))
        showReady();
    },
    // The line in the menu that says who is signed in and what their pass is.
    account(text) {
      $("#menu-who").textContent = text;
    },
    // A short message that goes by itself.
    toast: notices.say,
  };
}

export function svgElement(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  return node;
}

export function createMapMarkers(atlas = false) {
  const group = svgElement("g", {
      "pointer-events": "none",
      "aria-hidden": "true",
    }),
    walking = svgElement("polyline", { class: "map-walking" }),
    regional = svgElement("polyline", { class: "map-regional-route" }),
    transport = svgElement("g", atlas ? { id: "map-transport" } : {}),
    cartRoute = svgElement("polyline", { class: "map-cart-route" }),
    pickup = svgElement("path", {
      class: "map-pickup",
      d: "M0 -3L3 0L0 3L-3 0Z",
    }),
    vehicle = svgElement("rect", {
      class: "map-cart",
      x: -2,
      y: -3,
      width: 4,
      height: 6,
      rx: 1,
    }),
    player = svgElement("g"),
    arrow = svgElement("path", {
      class: "map-player",
      d: "M0 -5L3 3L0 2L-3 3Z",
    });
  if (atlas) {
    const defs = svgElement("defs");
    for (const dir of ["in", "out"]) {
      const mark = svgElement("marker", {
        id: "atlas-arrow-" + dir,
        viewBox: "0 0 6 6",
        refX: 5,
        refY: 3,
        markerWidth: 4,
        markerHeight: 4,
        orient: "auto",
      });
      mark.append(
        svgElement("path", { class: "map-arrow-" + dir, d: "M0 0L6 3L0 6Z" }),
      );
      defs.append(mark);
    }
    group.append(defs, svgElement("g", { class: "map-process" }));
  }
  transport.append(cartRoute, pickup, vehicle);
  player.append(arrow);
  group.append(walking, regional, transport, player);
  let previousRoute, previousCartRoute, regionalPath, latest, project;
  const at = (x, z) => (project ? project(x, z) : [x, z]);
  const points = (path) =>
    path
      ?.flatMap(({ x, z }) => {
        const p = at(x, z);
        return p ? [p.join(",")] : [];
      })
      .join(" ") || "";
  function place(node, { x, z }, yaw = 0) {
    const p = at(x, z);
    node.toggleAttribute("data-behind-camera", !p);
    if (!p) return;
    const forward = at(x - Math.sin(yaw), z - Math.cos(yaw));
    const angle = forward
      ? (Math.atan2(forward[0] - p[0], p[1] - forward[1]) * 180) / Math.PI
      : 0;
    node.setAttribute(
      "transform",
      "translate(" + p.join(" ") + ") rotate(" + angle + ")",
    );
  }
  const bases = new WeakMap();
  function process() {
    for (const node of group.querySelectorAll(
      ".map-process > :is(path, polyline, circle)",
    )) {
      let original = bases.get(node);
      if (!original) {
        const attribute =
          node.localName === "path"
            ? "d"
            : node.localName === "polyline"
              ? "points"
              : "cx";
        const value = node.getAttribute(attribute);
        const y = node.getAttribute("cy");
        let path;
        if (attribute === "d") {
          const length = node.getTotalLength();
          path = Array.from({ length: 13 }, (_, i) => {
            const p = node.getPointAtLength((i * length) / 12);
            return { x: p.x, z: p.y };
          });
        } else if (attribute === "points") {
          path = value.split(" ").map((pair) => {
            const [x, z] = pair.split(",").map(Number);
            return { x, z };
          });
        }
        original = { attribute, value, y, path };
        bases.set(node, original);
      }
      const { attribute, value, y, path } = original;
      if (!project) {
        node.setAttribute(attribute, value);
        if (y !== null) node.setAttribute("cy", y);
        node.removeAttribute("data-behind-camera");
      } else if (y !== null) {
        const p = at(Number(value), Number(y));
        node.toggleAttribute("data-behind-camera", !p);
        if (p) {
          node.setAttribute("cx", p[0]);
          node.setAttribute("cy", p[1]);
        }
      } else {
        const line = points(path);
        node.setAttribute(
          attribute,
          attribute === "d" && line ? "M" + line : line,
        );
      }
    }
  }
  return {
    group,
    project(transform) {
      project = transform;
      previousRoute = previousCartRoute = null;
      regional.setAttribute("points", points(regionalPath));
      process();
      if (latest) this.update(latest);
    },
    process,
    regionalRoute(path) {
      regionalPath = path;
      regional.setAttribute("points", points(path));
      group.toggleAttribute("data-regional", Boolean(path?.length));
    },
    scale(metresPerPixel) {
      arrow.setAttribute("transform", "scale(" + metresPerPixel + ")");
    },
    update(state) {
      latest = state;
      const { player: position, shuttle: bus, route } = state;
      place(player, position, position.yaw);
      if (previousRoute !== route) {
        previousRoute = route;
        walking.setAttribute("points", points(route));
      }
      transport.style.display = bus ? "" : "none";
      if (!bus) return;
      if (previousCartRoute !== bus.route) {
        previousCartRoute = bus.route;
        cartRoute.setAttribute("points", points(bus.route));
      }
      pickup.style.display = bus.pickup ? "" : "none";
      if (bus.pickup) place(pickup, bus.pickup);
      place(vehicle, bus, bus.heading);
    },
  };
}
