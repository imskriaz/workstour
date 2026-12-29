// The public catalogue and the visitor's floor panel describe the same working section.
// On a floor several sections share, each register is headed by its name.
// `fold` puts the section behind its name, open or closed: the map's panel
// lists the sections of a floor and shows one when it is asked for.
function sectionRegister(section, title, fold, detail) {
  const box = document.createElement(fold ? "details" : "div");
  box.className = "section-register";
  function part(tag, text) {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  }
  if (fold) box.open = fold.open;
  let head = part("h4", title);
  if (fold) {
    const line = document.createElement("summary");
    line.append(head, part("small", inBrief(section)));
    head = line;
  }
  box.append(head);
  if (detail) box.append(part("p", detail));
  box.append(
    part("p", "In · " + section.in),
    part("p", "Out · " + section.out),
  );
  for (const [title, entries] of [
    [
      "Machines",
      (section.machines ?? []).map(
        (m) =>
          `${m.name} × ${m.count} · ${m.basis === "sourced" ? "sourced" : "design"} quantity · ${m.does}`,
      ),
    ],
    [
      "Handling equipment",
      (section.equipment ?? []).map((m) => `${m.name} × ${m.count}`),
    ],
    [
      "Crew per shift",
      (section.people ?? []).map((p) => `${p.role} × ${p.count} · ${p.does}`),
    ],
    ["Records", section.records ?? []],
  ]) {
    if (!entries.length) continue;
    const group = document.createElement("details"),
      list = document.createElement("ul");
    for (const entry of entries) list.append(part("li", entry));
    group.append(part("summary", title), list);
    box.append(group);
  }
  return box;
}

const total = (entries = []) =>
  entries.reduce((sum, { count }) => sum + (Number(count) || 0), 0);
// How much there is in a section, before it is opened.
function inBrief({ machines, people }) {
  return [
    [total(machines), "machine", "machines"],
    [total(people), "person", "people"],
  ]
    .filter(([count]) => count)
    .map(([count, one, many]) => `${count}\u00a0${count === 1 ? one : many}`)
    .join(" · ");
}

// "Visitor reception: welcome, passes and safety briefing" is called Visitor
// reception in a list, as long as no other section there has that name; the
// rest of the name is the first line inside.
export function listName(name, names) {
  const at = name.indexOf(": ");
  if (at < 0) return [name];
  const short = name.slice(0, at);
  if (names.filter((other) => other.split(": ")[0] === short).length > 1)
    return [name];
  const rest = name.slice(at + 2);
  return [short, rest[0].toUpperCase() + rest.slice(1)];
}

export function sectionRegisters(record, { folded = false } = {}) {
  const sections = record.registers?.length
      ? record.registers
      : [record.register],
    alone = sections.length === 1,
    names = sections.map(({ name }) => name),
    panels = sections.map((section) => {
      const [title, detail] = alone
        ? ["Section register"]
        : folded
          ? listName(section.name, names)
          : [section.name];
      return sectionRegister(section, title, folded && { open: alone }, detail);
    });
  if (record.doorPost)
    panels.push(
      sectionRegister(
        record.doorPost,
        "Floor door security",
        folded && { open: false },
      ),
    );
  return panels;
}
