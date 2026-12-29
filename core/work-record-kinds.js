// The stationery the records of a room are kept in, by form. Sizes are design
// values in metres.
import { RECORD_PAGES } from "./record-pages.js";

const BINDER_SIZE = Object.freeze([0.27, 0.05, 0.32]);

export const DOCUMENT_SIZE = {
  "bound-book": [0.23, 0.035, 0.315],
  binder: BINDER_SIZE,
  "range-presentation-binder": BINDER_SIZE,
  "tech-pack-binder": BINDER_SIZE,
  clipboard: [0.23, 0.013, 0.33],
  pad: [0.16, 0.02, 0.23],
  "wall-board": [0.9, 0.64, 0.025],
};

export function defineWorkRecord(define, id, name, form, use, extra) {
  define(id, {
    name,
    form,
    use,
    size: DOCUMENT_SIZE[form],
    registeredAs: [name],
    category: "record",
    page: RECORD_PAGES[id],
    ...extra,
  });
}
