// Where payment requests are kept. The park's verify tool (server/verify.js)
// and its admin page decide the same requests while the server runs.
import { FLOORS } from "../shared/campus.js";
import { WORLD } from "../core/world.js";
import { formerOfficeName } from "./offices-move.js";
import {
  addRequest,
  decideRequest,
  paidAddons,
  paidFloors,
  paidPlans,
  paymentStatus,
  requestStatus,
} from "../shared/payments.js";

export const paymentCampusName = ({ campus, sourceCampus }) =>
  (sourceCampus == null ? undefined : formerOfficeName(sourceCampus)) ??
  WORLD.campusById(campus)?.name ??
  `Campus ${campus}`;

export function createPayments(kept) {
  const now = () => new Date().toISOString(),
    load = () => kept.all();
  return {
    // The number of a request is the next one; if somebody takes it first,
    // the rules are checked again against what they kept.
    async request(username, payment, offer) {
      for (;;) {
        const { entry } = addRequest(load(), username, payment, offer, now());
        if (await kept.add(entry)) return entry;
      }
    },
    decide: (id, verdict) =>
      kept.change(
        id,
        (found) =>
          decideRequest(found ? [found] : [], id, verdict, now()).entry,
      ),
    status: (username, floor) =>
      paymentStatus(load(), username, floor, FLOORS, now()),
    // The floors paid for, verified and not yet run out.
    floors: (username) => paidFloors(load(), username, FLOORS, now()),
    // Every pass and add-on paid for, verified and not yet run out.
    plans: (username) => paidPlans(load(), username, now()),
    // The add-ons paid for, verified and not yet run out.
    addons: (username) => paidAddons(load(), username, now()),
    // Where one request stands, by its number.
    request_status: (username, id) =>
      requestStatus(load(), username, id, FLOORS, now()),
    all: load,
  };
}
