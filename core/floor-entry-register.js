export const FLOOR_VISIT_PURPOSE = "Visitor centre visit";

export function checkFloorPresentation(expected, presented) {
  const { floor, visitor, purpose } = expected ?? {};
  if (
    !Number.isInteger(floor) ||
    floor < 1 ||
    typeof visitor !== "string" ||
    !visitor.trim() ||
    purpose !== FLOOR_VISIT_PURPOSE ||
    presented?.floor !== floor ||
    presented.visitor !== visitor ||
    presented.purpose !== purpose
  )
    return null;
  return Object.freeze({ floor, visitor, purpose });
}

// Each book keeps private practice records for this sign-in. A reference
// identifies a crossing pair in the register and never confers floor access.
export function createFloorEntryRegister({
  floors,
  visitor,
  signal,
  now = Date.now,
}) {
  const books = new Map(floors.map(({ id, code }) => [id, { code, rows: [] }]));
  const listeners = new Set();
  let sequence = 0;
  const time = () => new Date(now()).toISOString();
  const presentation = (floor) =>
    books.has(floor)
      ? Object.freeze({ floor, visitor, purpose: FLOOR_VISIT_PURPOSE })
      : null;

  function write(floor, book, row, replace) {
    if (replace) book.rows.pop();
    book.rows.push(Object.freeze(row));
    for (const listener of listeners) listener(floor);
  }

  function close(floor, status) {
    const book = books.get(floor);
    const last = book?.rows.at(-1);
    if (last?.status !== "Inside") return;
    write(
      floor,
      book,
      { ...last, exit: status === "Left" ? time() : null, status },
      true,
    );
  }

  function discard() {
    books.clear();
    listeners.clear();
  }
  if (signal?.aborted) discard();
  else signal?.addEventListener("abort", discard, { once: true });

  return {
    has: (floor) => books.has(floor),
    rows: (floor) => books.get(floor)?.rows.slice() ?? [],
    presentation,
    listen(listener) {
      if (signal?.aborted) return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    crossed({ floor, direction, presentation: presented }) {
      if (direction === "out") {
        close(floor, "Left");
        return;
      }
      const book = books.get(floor);
      if (direction !== "in" || !book || book.rows.at(-1)?.status === "Inside")
        return;
      const checked = checkFloorPresentation(presentation(floor), presented);
      write(floor, book, {
        pass: `FP-${String(++sequence).padStart(3, "0")}`,
        visitor,
        floor: book.code,
        entry: time(),
        exit: null,
        purpose: FLOOR_VISIT_PURPOSE,
        status: "Inside",
        ...(checked && { checked: true }),
      });
    },
    interrupted: ({ floor }) => close(floor, "Interrupted"),
  };
}
