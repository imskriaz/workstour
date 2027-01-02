// Buying a pass from the first page, before going in. The visitor picks the
// pass, makes an account or uses the one they have, sends the money with a
// wallet and gives its transaction ID. The request then waits for the park to
// verify it; they may go in meanwhile and find the floors open once it has.
// Prices, coupons and what is paid are the server's to decide.
import { passItem, passName, price, untilDay } from "./passes.js";
import { PUBLIC_CAMPUSES } from "../shared/campus.js";
import { siteOf } from "../shared/site.js";

const $ = (selector) => document.querySelector(selector);

// `campus` is the campus on sale, with its name and floors. `api` asks the
// server: register(person), login(person), pay(order),
// quote(plan, coupon) and status(floor). `enter(session)` goes into the park.
export function createBuy({ campus: entrance, api, enter }) {
  const dialog = $("#buy-dialog"),
    form = $("#buy-form"),
    answer = $("#buy-answer"),
    couponNote = $("#buy-coupon-note"),
    campusPick = $("#buy-campus"),
    floorPick = $("#buy-floor"),
    submit = $("#buy-submit");
  let offer = { currency: "", months: 1, wallets: [], plans: [] },
    // Who is signed in, once an account has been made or used here.
    session = null,
    discount = null,
    bought = null,
    campus = entrance;
  const campuses = entrance.slug === "park" ? [entrance] : PUBLIC_CAMPUSES;
  for (const site of campuses) campusPick.add(new Option(site.name, site.slug));
  campusPick.value = campus.slug;
  function showFloors() {
    floorPick.replaceChildren(
      ...campus.floors.map(
        (floor) => new Option(`${floor.code} · ${floor.name}`, floor.id),
      ),
    );
  }
  showFloors();

  const picked = (name) =>
      dialog.querySelector(`input[name="${name}"]:checked`)?.value,
    chosen = () => offer.plans.find((plan) => plan.id === picked("buy-plan")),
    floor = () => campus.floor(Number(floorPick.value));
  function view(name) {
    form.hidden = name !== "order";
    $("#buy-waiting").hidden = name !== "waiting";
  }
  // The order as it stands for the pass, wallet and coupon now chosen.
  function order() {
    const plan = chosen(),
      wallet =
        offer.wallets.find((item) => item.name === picked("buy-mode")) ??
        offer.wallets[0];
    $("#buy-campus-row").hidden =
      campuses.length < 2 || !["campus", "floor"].includes(plan?.id);
    $("#buy-floor-row").hidden = plan?.id !== "floor";
    if (!plan || !wallet) return;
    const cost = discount?.plan === plan.id ? discount.price : plan.price,
      span = offer.months === 1 ? "one month" : offer.months + " months";
    $("#buy-price").textContent =
      `${passItem(plan.id, floor(), campus)}: ${price(cost, offer.currency)} for ${span}` +
      (cost < plan.price
        ? `, down from ${price(plan.price, offer.currency)}`
        : "");
    $("#buy-send").textContent =
      `Send ${price(cost, offer.currency)} by Send Money to ${wallet.number} with ${wallet.name}. Then give the transaction ID from the wallet's message below.`;
  }
  async function applyCoupon() {
    const plan = chosen(),
      code = $("#buy-coupon").value.trim();
    discount = null;
    couponNote.textContent = "";
    if (plan && code)
      try {
        const cost = await api.quote(plan.id, code);
        discount = { plan: plan.id, code: cost.coupon, price: cost.price };
        couponNote.textContent = `${cost.coupon} takes ${price(cost.off, offer.currency)} off.`;
      } catch (error) {
        couponNote.textContent = error.message;
      }
    order();
  }
  // Whether the visitor is making an account or using one they have.
  function accountMode() {
    const have = picked("buy-account") === "have";
    $("#buy-password").autocomplete = have
      ? "current-password"
      : "new-password";
    $("#buy-contact").hidden = $("#buy-contact").disabled = have;
    $("#buy-account-hint").textContent = have
      ? "The pass is added to this account."
      : "You will sign in with this username and password. The password is at least 8 characters.";
  }

  // Whoever is signed in buys for their own account and is not asked again.
  function signedIn() {
    $("#buy-account").hidden = true;
    $("#buy-signed").hidden = false;
    $("#buy-signed").textContent =
      `Signed in as ${session.username}. The pass is added to this account.`;
    $("#buy-contact").disabled = true;
    $("#buy-username").required = $("#buy-password").required = false;
  }

  // Where the payment stands, as the server reports it.
  function report(state) {
    const name = bought.name;
    if (state.status === "verified") {
      $("#buy-state").textContent = "Paid and verified";
      $("#buy-detail").textContent =
        `${name} is on your pass until ${untilDay(state.until)}.`;
      $("#buy-check").hidden = true;
    } else if (state.status === "rejected") {
      $("#buy-state").textContent = "Could not be verified";
      $("#buy-detail").textContent =
        `The park could not verify ${state.mode} transaction ${state.transaction}. Check the transaction ID and buy again.`;
      $("#buy-check").hidden = true;
    } else {
      $("#buy-state").textContent = "Waiting for the park to check";
      $("#buy-detail").textContent =
        `You gave ${bought.mode} transaction ${bought.transaction} for ${name.toLowerCase()}. The park checks it against its own statement. You can go in now; it is on your pass when it is verified.`;
      $("#buy-check").hidden = false;
    }
    view("waiting");
  }
  async function refresh() {
    try {
      report(await api.request(bought.id));
    } catch (error) {
      $("#buy-detail").textContent = error.message;
    }
  }

  $("#buy-plans").onchange = applyCoupon;
  $("#buy-modes").onchange = order;
  campusPick.onchange = () => {
    campus = siteOf(campusPick.value);
    showFloors();
    order();
  };
  floorPick.onchange = order;
  $("#buy-apply").onclick = applyCoupon;
  $("#buy-accounts").onchange = accountMode;
  $("#buy-check").onclick = refresh;
  $("#buy-close").onclick = $("#buy-later").onclick = () => dialog.close();
  $("#buy-enter").onclick = async () => {
    try {
      // Ask afresh, so a pass verified meanwhile is on the card going in.
      session = await api.session();
    } catch {
      // The session made here still stands.
    }
    dialog.close();
    enter(session);
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const plan = chosen(),
      selectedFloor = floor();
    if (!plan) return;
    const name = passName(plan.id, selectedFloor, campus),
      sent = {
        plan: plan.id,
        floor:
          plan.id === "floor" || plan.id === "campus"
            ? selectedFloor.id
            : undefined,
        mode: picked("buy-mode") ?? "",
        transaction: $("#buy-transaction").value,
        coupon: discount?.plan === plan.id ? discount.code : undefined,
      };
    submit.disabled = true;
    answer.textContent = "Giving it to the park…";
    try {
      // The account first, once: a second try at paying must not make another.
      if (!session) {
        const person = {
          username: $("#buy-username").value,
          password: $("#buy-password").value,
        };
        session =
          picked("buy-account") === "have"
            ? await api.login(person)
            : await api.register({
                ...person,
                name: $("#buy-name").value,
                email: $("#buy-email").value,
                phone: $("#buy-phone").value,
              });
        signedIn();
      }
      const taken = await api.pay(sent);
      bought = {
        ...sent,
        name,
        id: taken.id,
        transaction: sent.transaction.replace(/\s+/g, "").toUpperCase(),
      };
      answer.textContent = "";
      await refresh();
    } catch (error) {
      answer.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };

  return {
    // Open the checkout with one pass chosen.
    open(plan) {
      if (!offer.plans.length || !offer.wallets.length) return;
      for (const input of dialog.querySelectorAll('input[name="buy-plan"]'))
        input.checked = input.value === (plan ?? offer.plans[0].id);
      discount = null;
      $("#buy-coupon").value = couponNote.textContent = answer.textContent = "";
      accountMode();
      order();
      view(bought ? "waiting" : "order");
      if (!session)
        api.session().then(
          (found) => {
            if (!found?.username || session) return;
            session = found;
            signedIn();
          },
          () => {
            // Nobody is signed in: the account is made or used here.
          },
        );
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
    // The visitor has gone into the park: what was bought here is done with,
    // and whoever opens the checkout next signs in for themselves. The name
    // of the account just used is offered, since the next thing bought on
    // this browser is most likely for it.
    reset(username = "") {
      session = bought = discount = null;
      $("#buy-account").hidden = false;
      $("#buy-signed").hidden = true;
      $("#buy-username").required = $("#buy-password").required = true;
      $("#buy-username").value = username;
      $("#buy-password").value = $("#buy-transaction").value = "";
      for (const input of dialog.querySelectorAll('input[name="buy-account"]'))
        input.checked = input.value === (username ? "have" : "new");
    },
    // Whether anything can be bought here: a pass on sale and a wallet set.
    selling: () => offer.plans.length > 0 && offer.wallets.length > 0,
    setOffer(next) {
      offer = { currency: "", months: 1, wallets: [], plans: [], ...next };
      const fill = (id, name, items, label) => {
        const group = $(id);
        group.replaceChildren(group.querySelector("legend"));
        items.forEach((item, i) => {
          const row = document.createElement("label"),
            input = document.createElement("input"),
            text = document.createElement("span");
          input.type = "radio";
          input.name = name;
          input.value = item.id ?? item.name;
          input.checked = i === 0;
          text.textContent = label(item);
          row.append(input, text);
          if (item.price !== undefined) {
            const cost = document.createElement("b");
            cost.textContent = price(item.price, offer.currency);
            row.append(cost);
          }
          group.append(row);
        });
      };
      fill("#buy-plans", "buy-plan", offer.plans, (plan) =>
        plan.id === "floor"
          ? "One floor"
          : plan.id === "campus" && campuses.length > 1
            ? "One campus"
            : passName(plan.id, campus.floors[0], campus),
      );
      // Passes sit in a row of three; an add-on takes a row of its own.
      $("#buy-plans").classList.toggle("with-addon", offer.plans.length > 3);
      fill("#buy-modes", "buy-mode", offer.wallets, (wallet) => wallet.name);
    },
  };
}
