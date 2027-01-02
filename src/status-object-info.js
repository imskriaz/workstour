// A register group, a candidate model and an accepted installation are
// separate facts. Only the selected row supplies installation evidence.
import { engineeringGuide, guideSections, noteFor } from "./teaching-text.js";
import { objectKinds, basisText } from "../core/object-kinds.js";
import {
  PRACTICE_MARK,
  recordPageFor,
  recordVariantFor,
} from "../core/record-pages.js";
import { tabsOf } from "../core/object-tabs.js";
import { drawBlocks, node } from "./info-blocks.js";
import { globalRegister, objectInteractions } from "./status-object.js";

const heading = (title) => node("h3", title);
const list = (items, style) =>
  node(
    "ul",
    items.map((item) => node("li", item)),
    style,
  );
const details = (rows) =>
  node(
    "dl",
    rows
      .filter(([, v]) => v != null)
      .flatMap(([name, value]) => [node("dt", name), node("dd", value)]),
  );
const page = (title, draw) => ({ title, draw });

export function sectionPages(objects) {
  return [
    page("Sections", () =>
      [...Map.groupBy(objects, (o) => o.section)].map(([name, rows]) =>
        node("details", [
          node("summary", name + " · " + rows.length),
          details(rows.map((o) => [o.category, o.title + " × " + o.count])),
        ]),
      ),
    ),
    page("Notes", () => review(objects)),
  ];
}

function referenceNotes(reference) {
  if (!reference) return [];
  const link = node("a", reference.name);
  link.href = reference.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.style.display = "inline-flex";
  link.style.alignItems = "center";
  link.style.minHeight = "44px";
  link.style.overflowWrap = "anywhere";
  return [heading("Online reference"), link, node("p", reference.scope)];
}

function review(objects) {
  const pending = objects.filter((o) => !o.acceptance),
    checked = objects.filter((o) => o.review);
  return [
    heading("Next check"),
    node(
      "p",
      pending.length
        ? pending.length +
            (pending.length === 1
              ? " group still needs"
              : " groups still need") +
            " a factory comparison. Start with " +
            pending[0].title +
            " in " +
            pending[0].section +
            "."
        : "Repeat comparisons after any change to the installation.",
    ),
    ...checked.map((o) =>
      node("details", [
        node("summary", o.floorCode ? o.floorCode + " · " + o.title : o.title),
        node("p", o.review.software),
        ...referenceNotes(o.review.reference),
        node("p", o.acceptance?.finding ?? o.review.comparison),
      ]),
    ),
  ];
}

export function placePages(floors, tasks) {
  // A campus can have the same section and job on several floors.
  const objects = floors.flatMap((floor) =>
    floors.length === 1
      ? floor.objects
      : floor.objects.map((row) => ({
          ...row,
          section: floor.code + " · " + row.section,
          floorCode: floor.code,
        })),
  );
  const drawSections = () =>
    [...Map.groupBy(objects, (o) => o.section)].map(([name, rows]) =>
      node("details", [
        node("summary", name + " · " + rows.length),
        details(rows.map((o) => [o.category, o.title + " × " + o.count])),
      ]),
    );
  return [
    floors.length > 1
      ? page("Floors", () => [
          details(
            floors.map((f) => [
              f.code,
              f.title + " · " + f.objects.length + " groups",
            ]),
          ),
          heading("Sections"),
          ...drawSections(),
        ])
      : page("Sections", drawSections),
    page("Notes", () => [
      ...review(objects),
      ...tasks
        .filter(Boolean)
        .flatMap((t) => [
          heading(t.reference + " · " + t.title),
          node("p", t.description || "Route review pending."),
        ]),
    ]),
  ];
}

function modelNotes(object, models = []) {
  const example = models.find((model) => model.reference)?.pieces?.[0]?.kind;
  const candidates = objectKinds
    .all()
    .filter(
      (k) =>
        k.category === object.category &&
        (example ? k.id === example : k.registeredAs.includes(object.title)),
    );
  if (!candidates.length) return [];
  return [
    heading("Library references"),
    node(
      "p",
      "These models share the register name. Confirm the variant and its location on site.",
    ),
    ...candidates.flatMap((k) => {
      const variants = [
        ...new Set(
          models
            .flatMap(({ pieces }) => pieces ?? [])
            .filter((piece) => piece.kind === k.id)
            .map((piece) => piece.recordVariant)
            .filter(Boolean),
        ),
      ];
      return (variants.length ? variants : [undefined]).map((variant) => {
        const page = recordPageFor(k.id, variant);
        const form = recordVariantFor(k.id, variant);
        const source = node(
          "span",
          basisText(k) === "design" ? "Design dimensions" : basisText(k),
        );
        if (k.basis.citation) {
          const link = node("a", source.textContent);
          link.href = k.basis.citation;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          source.replaceChildren(link);
        }
        return node("details", [
          node(
            "summary",
            k.name +
              (variant ? " · " + variant : "") +
              " · " +
              k.size.join(" × ") +
              " m",
          ),
          node("p", "Width × height × depth"),
          node("p", form?.use ?? k.use),
          source,
          ...(page
            ? [
                heading(PRACTICE_MARK),
                ...(form ? [node("p", form.title)] : []),
                node("p", page.heading),
                ...page.lines.map((line) => node("p", line)),
              ]
            : []),
        ]);
      });
    }),
  ];
}

function guideNotes(object) {
  const guide = engineeringGuide(object);
  if (!guide) return [];
  const sources = guide.sources.map(({ title, url, supports }) => {
    const link = node("a", title, "product-source");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return node("li", [link, node("p", supports)]);
  });
  return [
    node(
      "details",
      [
        node("summary", "Engineering guide"),
        ...guideSections().flatMap(([key, title]) => [
          heading(title),
          node("p", guide[key]),
        ]),
        node(
          "details",
          [node("summary", "Sources and scope"), node("ul", sources)],
          "product-note",
        ),
      ],
      "product-note",
    ),
  ];
}

export function objectPages(object, location, locations, models = []) {
  const { review, acceptance } = object;
  return [
    page("Actions", () => {
      const { label, actions } = objectInteractions(object);
      return [node("p", label), list(actions, "status-interactions")];
    }),
    page("Notes", () => [
      node("p", object.detail),
      ...(object.outdoor
        ? [
            node("details", [
              node("summary", "Campus counts · " + object.outdoorCategory),
              list(
                Object.entries(object.campusCounts).map(
                  ([slug, n]) => slug.replaceAll("-", " ") + " · " + n,
                ),
              ),
            ]),
          ]
        : []),
      ...guideNotes(object),
      ...(models[0]?.reference
        ? [
            node(
              "p",
              "Reference model only. Design dimensions and appearance require comparison with the installation.",
            ),
          ]
        : []),
      ...(review?.state === "reset"
        ? [
            node(
              "details",
              [node("summary", "Previous review"), node("p", review.software)],
              "product-note",
            ),
          ]
        : review
          ? [
              heading(
                review.level === "reference"
                  ? "Reference check"
                  : "Software check",
              ),
              node("p", review.software),
            ]
          : []),
      ...(object.variants?.length
        ? [
            heading("Products & models"),
            ...object.variants.map((variant) => {
              const link = node("a", variant.source, "product-source");
              link.href = variant.url;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              return node(
                "details",
                [
                  node(
                    "summary",
                    variant.name +
                      " · " +
                      variant.id +
                      (variant.match === "closest"
                        ? " · Closest match"
                        : " · Alternative"),
                  ),
                  node("p", variant.note),
                  link,
                ],
                "product-note",
              );
            }),
          ]
        : []),
      ...referenceNotes(review?.reference ?? models[0]?.source),
      heading(acceptance ? "Factory finding" : "Next check"),
      node(
        "p",
        acceptance?.finding ??
          review?.comparison ??
          "Confirm the count, location and use of " +
            object.title +
            " in " +
            object.section +
            " against a named factory reference.",
      ),
      details([
        ["Object", object.id],
        ["Evidence", review?.evidence],
        ["Sign-off", acceptance?.source],
      ]),
      ...modelNotes(object, models),
    ]),
    page("Locations", () => {
      // otherLocations already deduplicates sections on the same floor.
      const commons =
        location === globalRegister ||
        locations.some((loc) => (loc.name ?? loc) === globalRegister);
      const floors = locations.length + 1 - Number(commons);
      return [
        heading(
          floors +
            (floors === 1 ? " floor" : " floors") +
            (commons ? " + Commons" : ""),
        ),
        node(
          "p",
          "Same name and category. Check the model and installation at each site.",
        ),
        heading("Selected"),
        node("p", location),
        ...(locations.length
          ? [
              heading("Other locations"),
              (() => {
                const wrap = document.createElement("ul");
                wrap.className = "info-loc-chips";
                // A name, or { name, href } where the place has a page.
                for (const place of locations) {
                  const loc = place.name ?? place,
                    item = document.createElement("li"),
                    chip = place.href ? document.createElement("a") : item;
                  if (place.href) {
                    chip.href = place.href;
                    item.append(chip);
                  }
                  chip.className = "info-loc-chip";
                  const parts = String(loc).split(" · ");
                  const tail = parts.at(-1)?.trim() || loc;
                  chip.textContent =
                    loc === globalRegister
                      ? "Commons / global register"
                      : /^C\d+F\d+$/i.test(tail)
                        ? tail.toUpperCase()
                        : tail;
                  chip.title = loc;
                  wrap.append(item);
                }
                return wrap;
              })(),
            ]
          : []),
      ];
    }),
    ...teachingPages(object),
  ];
}

function teachingPages(object) {
  const note = noteFor(object.title);
  if (!note) return [];
  const subject = {
      note,
      facts: {
        code: object.objectCode,
        name: object.title,
        count: object.count,
        section: object.section,
        does:
          object.detail === note.what || object.detail === object.title
            ? null
            : object.detail,
      },
    },
    tabs = tabsOf(subject);
  return tabs.map((tab, index) => ({
    title: tab.title,
    draw: () => drawBlocks(tab, subject, index === 0),
  }));
}

// Status detail dialogs always keep at most four tabs (Status + 3 pages).
// When an object has a teaching guide, its Actions appear in Status and its
// teaching tabs fold cleanly inside one Guide tab so nothing is dropped.
export function statusObjectDetail(object, location, locations, models = []) {
  const [actionsPage, notesPage, locationsPage, ...teaching] = objectPages(
    object,
    location,
    locations,
    models,
  );
  if (!teaching.length) {
    return {
      extra: [],
      pages: [actionsPage, notesPage, locationsPage],
    };
  }
  const guidePage = page("Guide", () => {
    const stops = [];
    const wrap = node("div", [], "wt-folds");
    teaching.forEach((entry, index) => {
      const det = node("details", [], "wt-fold");
      if (index === 0) det.open = true;
      det.append(node("summary", entry.title, "wt-fold-head"));
      const body = node("div", [], "wt-fold-body info-body");
      const nodes = entry.draw();
      for (const n of nodes) if (n?.stop) stops.push(n.stop);
      body.append(...nodes);
      det.append(body);
      wrap.append(det);
    });
    if (stops.length) wrap.stop = () => stops.forEach((s) => s());
    return [wrap];
  });
  return {
    extra: [heading("Actions"), ...actionsPage.draw()],
    pages: [guidePage, notesPage, locationsPage],
  };
}
