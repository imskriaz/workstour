// What a visitor should see next: worked out from how material moves between
// the floors, the floors on their pass and the ones they have already seen.

// The links that say what comes after a floor: material handed on, and the
// order of a campus's register.
const ONWARD = new Set(["material", "register"]);

// `floors` are the campus's, in order; `links` the process links; `seen` and
// `allowed` are sets of floor ids. `at` is the floor the visitor is on, or
// was on last, and `route` the floors of a process they follow, in order.
// Answers { floor, why } with `why` one of:
//   start  nothing seen yet: the first floor
//   after  material from `from` goes there next
//   order  it follows `from` in the campus's register, which need not mean
//          that material goes there
//   route  the next stop of the process they follow
//   unseen the first floor not seen yet
// or { done: true } when every floor is seen, or { locked: true, floor } when
// only floors that are not on the pass are left.
export function nextFloor({ floors, links, seen, allowed, at, route }) {
  const open = (id) => allowed.has(id) && !seen.has(id),
    byId = new Map(floors.map((floor) => [floor.id, floor]));
  if (route) {
    const place = route.indexOf(at),
      later = route.slice(place + 1).find(open) ?? route.find(open);
    if (later !== undefined) return { floor: byId.get(later), why: "route" };
  }
  if (byId.has(at)) {
    const onward = links.find(
      (link) =>
        link.from === at &&
        ONWARD.has(link.type) &&
        byId.has(link.to) &&
        open(link.to),
    );
    if (onward)
      return {
        floor: byId.get(onward.to),
        why: onward.type === "material" ? "after" : "order",
        from: byId.get(at),
      };
  }
  const unseen = floors.filter(({ id }) => !seen.has(id)),
    first = unseen.find(({ id }) => allowed.has(id));
  if (first)
    return {
      floor: first,
      why: unseen.length === floors.length ? "start" : "unseen",
    };
  return unseen.length ? { locked: true, floor: unseen[0] } : { done: true };
}

// How far a visitor is through a campus.
export const progressOf = (floors, seen) => ({
  seen: floors.filter(({ id }) => seen.has(id)).length,
  of: floors.length,
});
