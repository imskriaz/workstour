// What a card reader tells the visitor. A card that is read and accepted gets
// a short note that does not stop them walking in. A card that is refused
// opens a dialog: what the door is, what their pass covers, and a checkout.
// Three passes are sold, each for a set number of months: this floor, the
// whole campus, or every campus. Paying is by sending money to the park's
// number for the wallet used and giving the transaction ID; the park checks
// it and the access is then on the pass. A coupon from the park lowers the
// price. The browser only reports and asks: prices, coupons and what is paid
// and verified are all decided on the server.
import { FLOOR_PLANS } from "../shared/payments.js";
import { FLOOR_VISIT_PURPOSE } from "../core/floor-entry-register.js";
import { passItem, passName, price, untilDay } from "./passes.js";

const $ = (selector) => document.querySelector(selector);

// `floorOf(id)` gives a floor's code and name; `campus` is the campus being
// visited, with its name and floors; `pay(order)` gives the server a payment
// to check, `quote(plan, coupon)` asks what a pass costs and `status(floor)`
// where a payment stands; `onGranted(floors)` is told when the park has
// verified one; `onOpen` when the dialog is about to cover the view.
export function createAccess({
  notices,
  floorOf,
  campus,
  pay,
  quote,
  status,
  onGranted = () => {},
  onOpen = () => {},
}) {
  const dialog = $("#access-dialog"),
    payButton = $("#access-pay"),
    answer = $("#access-answer"),
    transaction = $("#access-transaction"),
    couponBox = $("#access-coupon"),
    couponNote = $("#access-coupon-note"),
    plans = $("#access-plans");
  let features = {},
    offer = { currency: "", months: 1, wallets: [], plans: [] },
    shown = null,
    floor = null,
    // The coupon the server has accepted for the pass now chosen, if any.
    discount = null;
  // The dialog has three views: why the card was refused, the checkout, and
  // where a payment stands.
  function view(name) {
    for (const part of ["refused", "order", "waiting"])
      $("#access-" + part).hidden = part !== name;
  }
  const picked = (name) =>
    dialog.querySelector(`input[name="${name}"]:checked`)?.value;
  const chosen = () =>
    offer.plans.find((plan) => plan.id === picked("access-plan"));
  // The order as it stands for the pass, wallet and coupon now chosen.
  function order() {
    const plan = chosen(),
      wallet =
        offer.wallets.find((item) => item.name === picked("access-mode")) ??
        offer.wallets[0];
    if (!plan || !wallet) return;
    const cost = discount?.plan === plan.id ? discount.price : plan.price,
      span = offer.months === 1 ? "one month" : offer.months + " months";
    $("#access-item").textContent = passItem(plan.id, floor, campus);
    $("#access-price").textContent =
      `${price(cost, offer.currency)} for ${span}` +
      (cost < plan.price
        ? `, down from ${price(plan.price, offer.currency)}`
        : "");
    $("#access-send").textContent =
      `Send ${price(cost, offer.currency)} by Send Money to ${wallet.number} with ${wallet.name}. Then give the transaction ID from the wallet's message here. The park checks it and adds this to your pass.`;
  }
  // Ask the server what the chosen pass costs with the coupon typed in.
  async function applyCoupon() {
    const plan = chosen(),
      code = couponBox.value.trim();
    discount = null;
    couponNote.textContent = "";
    if (plan && code)
      try {
        const cost = await quote(plan.id, code);
        discount = { plan: plan.id, code: cost.coupon, price: cost.price };
        couponNote.textContent = `${cost.coupon} takes ${price(cost.off, offer.currency)} off.`;
      } catch (error) {
        couponNote.textContent = error.message;
      }
    order();
  }

  // Where a payment covering this floor stands, as the server reports it.
  function report(state) {
    if (state.status === "verified") {
      onGranted(state.floors);
      $("#access-state").textContent = "Paid and verified";
      $("#access-detail").textContent =
        `${passName(state.plan, floor, campus)} is on your pass until ${untilDay(state.until)}. Close this and present your card again.`;
      $("#access-check").hidden = true;
      view("waiting");
    } else if (state.status === "pending") {
      $("#access-state").textContent = "Waiting for the park to check";
      $("#access-detail").textContent =
        `You gave ${state.mode} transaction ${state.transaction} for ${passName(state.plan, floor, campus).toLowerCase()}. The park checks it against its own statement; it is on your pass when it is verified.`;
      $("#access-check").hidden = false;
      view("waiting");
    } else if (state.status === "rejected")
      $("#access-last").textContent =
        `Your last payment, ${state.mode} transaction ${state.transaction}, could not be verified. Check the transaction ID and give it again.`;
    else if (state.status === "expired")
      $("#access-last").textContent =
        `Your pass for this ran out on ${untilDay(state.until)}.`;
  }
  async function refresh() {
    const asked = shown;
    try {
      const state = await status(asked.floor);
      if (shown === asked && dialog.open) report(state);
    } catch {
      // The reader's answer still stands; the payment line stays as it was.
    }
  }

  $("#access-close").onclick = $("#access-done").onclick = () => dialog.close();
  $("#access-back").onclick = () => view("refused");
  // An answer about the last try does not outlive the next keystroke.
  transaction.oninput = () => (answer.textContent = "");
  $("#access-check").onclick = refresh;
  $("#access-apply").onclick = applyCoupon;
  $("#access-modes").onchange = order;
  $("#access-checkout").onclick = () => {
    view("order");
    ($("#access-how").hidden ? $("#access-back") : transaction).focus();
  };
  $("#access-order").onsubmit = async (event) => {
    event.preventDefault();
    payButton.disabled = true;
    answer.textContent = "Giving it to the park…";
    try {
      await pay({
        floor: shown.floor,
        plan: chosen()?.id,
        mode: picked("access-mode") ?? "",
        transaction: transaction.value,
        coupon: discount?.plan === chosen()?.id ? discount.code : undefined,
      });
      transaction.value = "";
      answer.textContent = "";
      await refresh();
    } catch (error) {
      answer.textContent = error.message;
    } finally {
      payButton.disabled = false;
    }
  };

  // `event` is what the engine announced: { floor, granted, point }.
  function read(event, session, card) {
    floor = floorOf(event.floor);
    const title = `${floor.code} · ${floor.name}`;
    if (event.granted) {
      notices.say(
        event.passChecked
          ? `${floor.code} · Access granted. Guard checked ${session.username} · ${FLOOR_VISIT_PURPOSE}.`
          : `${title} — on your pass. Access granted.`,
        card.colour,
      );
      return;
    }
    shown = event;
    onOpen();
    notices.clear();
    $("#access-title").textContent = title;
    $("#access-status").textContent =
      event.point === "lift"
        ? "Not on your pass. The lift will not take you to this floor."
        : "Not on your pass. The floor guard turns you away and the door stays shut.";
    dialog.querySelector(".id-chip").style.background = card.colour;
    $("#access-card").textContent = `${card.label} card · ${session.username}`;
    const localGrants = session.grants.filter((id) => campus.floor(id)).length;
    $("#access-pass").textContent =
      `Your pass covers ${localGrants} of ${campus.floors.length} floors.`;
    $("#access-last").textContent = "";
    $("#access-for").textContent = `${session.username}, ${card.label} card`;
    // What is on sale, for this floor.
    const ready = Boolean(
      features.payments && offer.wallets.length && offer.plans.length,
    );
    plans.replaceChildren(plans.querySelector("legend"));
    offer.plans.forEach((plan, i) => {
      const item = document.createElement("label"),
        input = document.createElement("input"),
        name = document.createElement("span"),
        cost = document.createElement("b");
      input.type = "radio";
      input.name = "access-plan";
      input.value = plan.id;
      input.checked = i === 0;
      // A coupon is for one pass: another pass is quoted afresh.
      input.onchange = applyCoupon;
      name.textContent = passName(plan.id, floor, campus);
      cost.textContent = price(plan.price, offer.currency);
      item.append(input, name, cost);
      plans.append(item);
    });
    discount = null;
    couponBox.value = couponNote.textContent = "";
    $("#access-how").hidden = payButton.hidden = !ready;
    if (ready) order();
    else {
      $("#access-item").textContent = `Access to ${title}`;
      $("#access-price").textContent = "Not on sale yet";
    }
    answer.textContent = ready
      ? ""
      : !features.payments
        ? "Paying here is switched off at this park. Ask at the gate reception to have this floor added to your pass."
        : "The park has not set up payment yet. Ask at the gate reception to have this floor added to your pass.";
    transaction.value = "";
    view("refused");
    if (!dialog.open) dialog.showModal();
    if (ready) refresh();
  }

  return {
    read,
    setFeatures(next) {
      features = next ?? {};
    },
    // What is on sale and where to send the money, as the server set them.
    setOffer(next) {
      offer = { currency: "", months: 1, wallets: [], plans: [], ...next };
      // At a door, only the passes that open it are offered.
      offer.plans = offer.plans.filter((plan) => FLOOR_PLANS.includes(plan.id));
      const modes = $("#access-modes");
      modes.replaceChildren(modes.querySelector("legend"));
      offer.wallets.forEach((wallet, i) => {
        const item = document.createElement("label"),
          input = document.createElement("input");
        input.type = "radio";
        input.name = "access-mode";
        input.value = wallet.name;
        input.checked = i === 0;
        item.append(input, wallet.name);
        modes.append(item);
      });
    },
    close() {
      notices.clear();
      if (dialog.open) dialog.close();
    },
  };
}
