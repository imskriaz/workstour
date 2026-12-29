// What the register says about one object of a floor, for the information
// panel: its job, and what comes into and leaves its section.
const LISTS = ["machines", "equipment", "records"];

export function registerFacts(registers, name, sectionId) {
  const sections = (registers ?? []).filter(Boolean);
  const named = (section) => {
    for (const list of LISTS)
      for (const entry of section[list] ?? [])
        if ((entry.name ?? entry) === name)
          return {
            does: entry.does,
            count: entry.count,
            section: section.name,
            in: section.in,
            out: section.out,
          };
    return null;
  };
  // Two sections of a floor may both have a table: its own comes first.
  const own = sections.find((section) => section.id === sectionId);
  return (own && named(own)) ?? sections.map(named).find(Boolean) ?? null;
}

// Width, depth and height in the unit a person would measure it in.
export function sizeWords([width, height, depth], basis) {
  const small = Math.max(width, height, depth) < 0.5,
    say = (metres) =>
      small
        ? String(Math.round(metres * 10000) / 10)
        : metres.toFixed(metres < 0.1 ? 3 : 2);
  return (
    `${say(width)} wide × ${say(depth)} deep × ${say(height)} high, in ` +
    (small ? "millimetres" : "metres") +
    (basis === "design" ? " (design value)" : basis ? ` (${basis})` : "")
  );
}
