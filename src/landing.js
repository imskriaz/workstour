// The first page: what the park is, what a pass costs, and the way in. The
// sign-in form lives in a dialog that the Sign in buttons open, so the page
// itself can explain before it asks.
import { ADDONS } from "../shared/addons.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { freeTimeName } from "../shared/free-time.js";
import { price } from "./passes.js";
import { mountSupportWidget } from "./support-widget.js";
import { createFeedbackFlyout } from "./feedback-flyout.js";
import { bindWebsiteFeedbackForm } from "./landing-contact.js";
import { createClusterPicker } from "./cluster-picker.js";
import { SECTORS, visitCluster, visitPath } from "../core/visit-clusters.js";

const $ = (selector) => document.querySelector(selector);
const listInEnglish = new Intl.ListFormat("en-GB");

// What each pass is, in the words of the landing page.
const PASSES = {
  floor: {
    name: "One floor",
    covers: "Any one production floor you choose at its door.",
  },
  campus: {
    name: "A whole campus",
    covers: "Every floor of one campus.",
  },
  all: {
    name: "Every campus",
    covers: "Every public campus and floor across the cluster.",
  },
};

// One industry: an open one with its ways in, a planned one with a way to ask.
function sectorRow(sector) {
  const row = document.createElement("article"),
    name = document.createElement("h3"),
    about = document.createElement("p"),
    ways = document.createElement("div"),
    way = (text, href, quiet) => {
      const link = document.createElement("a");
      link.className = quiet ? "cta quiet" : "cta";
      link.href = href;
      link.textContent = text;
      return link;
    };
  row.className = "sector";
  name.textContent = sector.title;
  about.textContent = sector.description;
  ways.className = "sector-ways";
  if (sector.planned) {
    row.dataset.planned = "";
    ways.append(way("Ask for it", "#contact", true));
  } else
    ways.append(
      way("Visit", visitPath(sector)),
      way("Library", `/library/cluster/${sector.slug}`, true),
    );
  row.append(name, about, ways);
  return row;
}

// `buy(plan)` opens the checkout for a pass; `selling()` says whether one
// can be bought here at all.
export function createLanding({ buy, selling }) {
  let enabled = {};
  const mast = $("#desk .mast"),
    menu = $("#landing-menu"),
    nav = $("#landing-nav"),
    menuOpen = () => menu.getAttribute("aria-expanded") === "true",
    setMenu = (open) => menu.setAttribute("aria-expanded", String(open));
  menu.onclick = () => setMenu(!menuOpen());
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  mast.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menuOpen()) return;
    setMenu(false);
    menu.focus();
  });
  mast.addEventListener("focusout", (event) => {
    if (!mast.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (!mast.contains(event.target)) setMenu(false);
  });
  matchMedia("(min-width: 880px)").addEventListener("change", () =>
    setMenu(false),
  );

  $("#landing-sectors").append(...SECTORS.map(sectorRow));
  const fact = (name) => $(`[data-fact="${name}"]`);
  fact("campuses").textContent = PUBLIC_CAMPUSES.length;
  fact("floors").textContent = PUBLIC_CAMPUSES.reduce(
    (count, campus) => count + campus.floors.length,
    0,
  ).toLocaleString("en");

  // The masthead lifts once the page moves.
  addEventListener(
    "scroll",
    () => mast.toggleAttribute("data-scrolled", scrollY > 4),
    { passive: true },
  );

  // The presentations: one 3D stage, loaded when the section comes near, that
  // moves to the chosen tab. A tab whose feature is switched off is hidden.
  const capSection = $("#capabilities");
  const capTabs = [...document.querySelectorAll("#capabilities [role='tab']")];
  if (capTabs.length) {
    let preview = null;
    let loadingPreview = false;
    let activeCapMode = capTabs[0].id.replace(/^cap-tab-/, "") || "watch";

    const mountActivePreview = () => {
      if (!preview) return;
      const panel = document.getElementById(`cap-panel-${activeCapMode}`);
      const host = panel?.querySelector(".cap-media");
      if (host) preview.mountInto(host, activeCapMode);
    };

    const ensurePreview = () => {
      if (preview || loadingPreview) {
        mountActivePreview();
        return;
      }
      loadingPreview = true;
      import("./showcase-preview.js")
        .then(({ createShowcasePreview }) => {
          preview = createShowcasePreview();
          mountActivePreview();
        })
        .catch(() => {
          // Keep static plate images if WebGL or module fails.
        })
        .finally(() => {
          loadingPreview = false;
        });
    };

    const activateCap = (selected) => {
      for (const tab of capTabs) {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(
          tab.getAttribute("aria-controls"),
        );
        if (panel) panel.hidden = !active;
      }
      activeCapMode = selected.id.replace(/^cap-tab-/, "") || "watch";
      ensurePreview();
      selected.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    };
    for (const tab of capTabs) {
      tab.addEventListener("click", () => activateCap(tab));
      tab.addEventListener("keydown", (event) => {
        const shown = capTabs.filter((item) => !item.hidden),
          at = shown.indexOf(tab),
          target = {
            ArrowRight: shown[(at + 1) % shown.length],
            ArrowLeft: shown.at(at - 1),
            Home: shown[0],
            End: shown.at(-1),
          }[event.key];
        if (!target) return;
        event.preventDefault();
        activateCap(target);
        target.focus();
      });
    }
    if (capSection && "IntersectionObserver" in window) {
      const capIo = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            capIo.disconnect();
            ensurePreview();
          }
        },
        { rootMargin: "240px" },
      );
      capIo.observe(capSection);
    } else {
      ensurePreview();
    }
  }

  bindWebsiteFeedbackForm();
  const jumpToContact = () => {
    const t = $("#contact");
    if (!t || t.hidden) return false;
    t.scrollIntoView({ behavior: "smooth" });
    $("#website-feedback-form textarea")?.focus({ preventScroll: true });
    return true;
  };
  const webFeedback = createFeedbackFlyout({
    source: "website",
    className: "is-web",
    showTab: false,
    getContext: () => ({ page: location.pathname, title: document.title }),
    onTrigger: jumpToContact,
  });
  webFeedback.setInWorld(true);
  // The world mounts its own Support after createLanding. Keep the home
  // instance separate so its feedback action always returns to Contact.
  const support = mountSupportWidget({
    platform: null,
    onFeedback: () => webFeedback.open(),
  });
  const homeSupport = $(".wt-support");
  homeSupport.remove();
  const popover = homeSupport.querySelector(".wt-support-card");
  popover.id = "landing-support-popover";
  homeSupport
    .querySelector(".wt-support-fab")
    .setAttribute("aria-controls", popover.id);
  homeSupport.addEventListener("click", () => setMenu(false));
  const clusterPicker = createClusterPicker();
  const brandLink = $(".mast .brand");
  if (brandLink) {
    brandLink.setAttribute("aria-haspopup", "dialog");
    brandLink.title = "Choose industrial cluster";
    brandLink.addEventListener("click", (e) => {
      e.preventDefault();
      clusterPicker.open();
    });
  }
  window.addEventListener("wt:open-cluster-picker", () => clusterPicker.open());

  // One dialog for both ways in: signing in, and making an account.
  const dialog = $("#signin-dialog"),
    form = $("#signin");
  let freeHours = 0,
    // The website's links arrive with the form they ask for.
    asked = ["#signin", "#join"].includes(location.hash) ? location.hash : null;
  function mode(joining) {
    form.dataset.joining = joining ? "true" : "";
    $("#signin-title").textContent = joining
      ? "Create your account"
      : "Welcome back";
    // The chosen tab is the one Tab reaches; the arrow keys move between them.
    for (const [tab, chosen] of [
      ["#signin-tab", !joining],
      ["#signin-switch", joining],
    ]) {
      $(tab).setAttribute("aria-selected", String(chosen));
      $(tab).tabIndex = chosen ? 0 : -1;
    }
    $("#signin-intro").textContent = !joining
      ? "Log in to walk the factory and visit the floors on your pass."
      : freeHours
        ? `Every floor of every campus is free for ${freeTimeName(freeHours)} from now. No payment is needed.`
        : "Choose a name and a password. The grounds and the sample floors are free.";
    $("#password").autocomplete = joining ? "new-password" : "current-password";
    $("#password").placeholder = joining ? "Min 8 characters" : "";
    $("#password").minLength = joining ? 8 : 0;
    $("#person-contact").hidden = $("#person-contact").disabled = !joining;
    $("#error").hidden = true;
    settle();
  }
  // The submit button as it reads when nothing is being asked.
  function settle() {
    $("#enter").firstChild.textContent = form.dataset.joining
      ? "Create account "
      : "Log in ";
  }
  function open(joining = false) {
    mode(joining);
    if (!dialog.open) dialog.showModal();
    // On a short screen the form still opens at its heading.
    $(joining ? "#person-name" : "#username").focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  for (const button of document.querySelectorAll("[data-signin]"))
    button.onclick = () => open();
  for (const button of document.querySelectorAll("[data-join]"))
    button.onclick = () => open(true);
  // Two tabs: the one pressed is the form shown.
  for (const [tab, joining] of [
    ["#signin-tab", false],
    ["#signin-switch", true],
  ])
    $(tab).onclick = () => {
      mode(joining);
      $(joining ? "#person-name" : "#username").focus();
    };
  $(".entry-tabs").addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = [$("#signin-tab"), $("#signin-switch")].filter(
      (t) => !t.hidden,
    );
    const at = tabs.indexOf(document.activeElement),
      next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : (at + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) %
              tabs.length;
    event.preventDefault();
    // The form changes, and the focus stays on the tab, as tabs do.
    mode(tabs[next].id === "signin-switch");
    tabs[next].focus();
  });
  const cancelSignIn = () => {
    if (visitCluster(location.pathname)) location.replace("/");
  };
  $("#signin-close").onclick = () => {
    dialog.close();
    cancelSignIn();
  };
  dialog.addEventListener("cancel", cancelSignIn);

  return {
    open,
    // A message has come for the form: show it as it stands.
    reopen() {
      if (!dialog.open) open();
    },
    joining: () => Boolean(form.dataset.joining),
    settle,
    close() {
      if (dialog.open) dialog.close();
    },
    // A feature the park has switched off is not on the list of features.
    setFeatures(features = {}) {
      enabled = features;
      for (const item of document.querySelectorAll("[data-feature]"))
        item.hidden = features[item.dataset.feature] !== true;
    },
    setPlatform(platform) {
      $(".mast-end").prepend(homeSupport);
      support.update(platform);
      webFeedback.setEnabled(platform?.feedbackEnabled !== false);
      webFeedback.setShowTab(
        platform?.supportEnabled === false &&
          platform.feedbackEnabled !== false,
      );
    },
    // What is on sale, as the server set it: the three passes and their
    // prices, or a line saying none is on sale.
    setOffer(offer, campus) {
      const list = $("#landing-passes"),
        plans = offer?.plans ?? [],
        canBuy = enabled.payments === true && selling();
      freeHours = offer?.signupFreeHours ?? 0;
      for (const button of document.querySelectorAll("[data-join]")) {
        button.hidden = enabled.signup !== true;
        button.textContent = freeHours
          ? `Start free for ${freeTimeName(freeHours)}`
          : "Create an account";
      }
      for (const link of document.querySelectorAll(
        ".hero-actions a[href='#passes']",
      ))
        link.textContent = canBuy ? "See passes and buy" : "See passes";
      list.replaceChildren();
      for (const plan of plans) {
        const card = document.createElement("li"),
          name = document.createElement("h3"),
          cost = document.createElement("p"),
          span = document.createElement("p"),
          covers = document.createElement("p");
        card.dataset.plan = plan.id;
        // A pass, or one of the add-ons the server has on sale.
        const extra = offer.addons?.find((item) => item.id === plan.id),
          about = extra
            ? { name: extra.title + " add-on", covers: extra.does }
            : PASSES[plan.id];
        name.textContent = about.name;
        cost.className = "pass-price";
        cost.textContent = price(plan.price, offer.currency);
        covers.textContent = about.covers;
        if (plan.includes?.length)
          covers.textContent +=
            " Includes " +
            plan.includes
              .map(
                (id) =>
                  ADDONS.find((item) => item.id === id)?.title.toLowerCase() ??
                  id,
              )
              .join(", ") +
            ".";
        span.className = "pass-span";
        span.textContent =
          offer.months === 1 ? "for one month" : `for ${offer.months} months`;
        covers.className = "pass-covers";
        card.append(name, cost, span, covers);
        if (canBuy) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "cta";
          button.textContent = "Buy this pass";
          button.setAttribute("aria-label", "Buy: " + about.name);
          button.onclick = () => buy(plan.id);
          card.append(button);
        }
        list.append(card);
      }
      // The cheapest pass on sale, so the opening facts never quote a price
      // the server does not charge.
      const passes = plans.filter((plan) => PASSES[plan.id]),
        cheapest = passes.length
          ? Math.min(...passes.map((plan) => plan.price))
          : undefined;
      $("[data-fact-price]").hidden = cheapest === undefined;
      if (cheapest !== undefined)
        fact("price").textContent = price(cheapest, offer.currency);
      const months = offer?.months ?? 1,
        span = months === 1 ? "one month" : `${months} months`,
        wallets = (offer?.wallets ?? []).map((wallet) => wallet.name);
      for (const note of document.querySelectorAll("[data-pass-duration]"))
        note.textContent =
          note.dataset.passDuration === "sentence"
            ? span[0].toUpperCase() + span.slice(1)
            : span;
      const free = (offer?.freeFloors ?? [])
        .filter((id) => campus.floor(id))
        .map((id) => campus.floor(id).code);
      const freeParts = ["the grounds", "the roads"];
      if (
        enabled.atlas &&
        !offer?.addons?.some((addon) => addon.id === "atlas")
      )
        freeParts.push("the atlas");
      if (free.length)
        freeParts.push(free.length === 1 ? "a sample floor" : "sample floors");
      const freeAccess = listInEnglish.format(freeParts);
      for (const note of document.querySelectorAll("[data-free-visit]"))
        note.textContent =
          freeAccess[0].toUpperCase() + freeAccess.slice(1) + " are free.";
      $("#landing-free").textContent =
        `Free for everyone: ${freeAccess}${free.length ? ", " + free.join(", ") : ""}.` +
        (freeHours
          ? ` A new account also opens every floor free for ${freeTimeName(freeHours)}.`
          : "");
      $("#landing-terms").textContent = !plans.length
        ? "No pass is on sale at the moment. Ask the park for access."
        : `Each pass lasts ${span} from the day the park confirms your payment.` +
          (canBuy
            ? ` Pay by Send Money with ${listInEnglish.format(wallets)}. Buy here, or inside at a floor's card reader.`
            : " Paying online is not set up yet; ask the park for access.");
      if (asked) {
        open(asked === "#join" && enabled.signup === true);
        asked = null;
        history.replaceState(null, "", location.pathname + location.search);
      }
    },
  };
}
