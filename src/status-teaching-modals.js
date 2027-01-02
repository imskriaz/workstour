// Modal builders for Curriculum and Lesson rows in /status#teaching,
// matching the exact #status-detail dialog, tabs, Details ↗ link & 3D stage.
import { element, findFocus } from "./status-columns.js";
import { openStatusDetail } from "./status-detail.js";
import { cleanMasterText } from "../core/teaching-map.js";

const byId = (id) => document.getElementById(id);

export function listBlock(items, ordered = false) {
  const ul = element(ordered ? "ol" : "ul", "status-interactions");
  for (const text of items) ul.append(element("li", "", text));
  return ul;
}

export function curriculumModal(mod) {
  const chapters = mod.submodules ?? [];
  const topics = mod.topics ?? [];
  return {
    kind: "curriculum",
    code: mod.code || `M${mod.id}`,
    title: mod.title,
    href: `/library/curriculum/${encodeURIComponent(mod.id)}`,
    badge: { label: mod.roleTrack, lane: "software" },
    rows: [
      ["Module", mod.code || `M${mod.id}`],
      ["Track", mod.roleTrack],
      ["Chapters", chapters.length],
      ["Topics", topics.length],
      ["Lessons", mod.lessonIds?.length ?? 0],
      ["Formulas", mod.formulaIds?.length ?? 0],
    ],
    description: mod.assignment || "",
    pages: [
      ...(chapters.length
        ? [
            {
              title: "Chapters",
              draw: () =>
                chapters.map((c) => {
                  const det = element("details");
                  det.append(element("summary", "", `${c.id} · ${c.title}`));
                  if (c.lessons)
                    det.append(
                      element(
                        "p",
                        "",
                        `Lessons: ${cleanMasterText(c.lessons)}`,
                      ),
                    );
                  if (c.assets)
                    det.append(
                      element("p", "", `Assets: ${cleanMasterText(c.assets)}`),
                    );
                  if (c.task)
                    det.append(
                      element("p", "", `Task: ${cleanMasterText(c.task)}`),
                    );
                  return det;
                }),
            },
          ]
        : []),
      ...(topics.length
        ? [
            {
              title: "Topics",
              draw: () => [
                listBlock(
                  topics.map((t) => `${t.id} · ${t.title}`),
                  true,
                ),
              ],
            },
          ]
        : []),
    ],
  };
}

export function openLessonModal(lesson, mod, restoreKey, fetchDetail) {
  const restore = () => findFocus(restoreKey);
  openStatusDetail({
    kind: "lesson",
    code: lesson.code ?? lesson.id,
    title: lesson.title,
    href: `/library/lesson/${encodeURIComponent(lesson.id)}`,
    badge: { label: lesson.category, lane: "software" },
    rows: [
      ["Lesson", lesson.code ?? lesson.id],
      ["Module", mod ? `${mod.code || `M${mod.id}`} · ${mod.title}` : "—"],
      ["Category", lesson.category],
      ["Steps", lesson.stepCount ?? 0],
      ["Floors", lesson.floorCount ?? 0],
      ["Formulas", lesson.formulaIds?.length ?? 0],
    ],
    returnTo: restore,
  });
  void fetchDetail(lesson.id).then((detail) => {
    if (!detail) return;
    const dlg = byId("status-detail");
    if (!dlg?.open || dlg.dataset.detailKind !== "lesson") return;
    openStatusDetail({
      kind: "lesson",
      code: detail.code ?? detail.id,
      title: detail.title,
      href: `/library/lesson/${encodeURIComponent(detail.id)}`,
      badge: { label: detail.category, lane: "software" },
      view: {
        object: {
          title: detail.title,
          category: "lesson",
          section: detail.category,
        },
        status: "Schematic",
        lane: "software",
        models: [],
        specimen: {
          entityType: "lesson",
          code: detail.code ?? detail.id,
          title: detail.title,
          floors: detail.linkedFloors,
        },
      },
      rows: [
        [
          "Module",
          detail.curriculum
            ? `${detail.curriculum.code} · ${detail.curriculum.title}`
            : "—",
        ],
        ["Inputs", detail.inputs],
        ["Outputs", detail.outputs],
        ["Steps", detail.steps?.length ?? 0],
        ["Formulas", detail.formulas?.length ?? 0],
        ["Floors", detail.linkedFloors?.length ?? 0],
      ],
      description: detail.lesson,
      pages: [
        {
          title: detail.checks?.length ? "Steps & checks" : "Steps",
          draw: () => [
            listBlock(detail.steps ?? [], true),
            ...(detail.checks?.length
              ? [element("h3", "", "Checks"), listBlock(detail.checks)]
              : []),
          ],
        },
        ...(detail.formulas?.length
          ? [
              {
                title: "Formulas",
                draw: () => [
                  listBlock(
                    detail.formulas.map(
                      (f) =>
                        `${f.code ?? "F"} ${f.name}: ${f.expression} (${f.units})`,
                    ),
                  ),
                ],
              },
            ]
          : []),
        ...(detail.references?.length
          ? [
              {
                title: "Sources",
                draw: () => {
                  const ul = element("ul", "status-interactions");
                  for (const ref of detail.references) {
                    const li = element("li");
                    if (ref?.url) {
                      const a = document.createElement("a");
                      a.href = ref.url;
                      a.target = "_blank";
                      a.rel = "noopener noreferrer";
                      a.textContent = ref.title || ref.url;
                      li.append(a);
                    } else li.textContent = String(ref);
                    ul.append(li);
                  }
                  return [ul];
                },
              },
            ]
          : []),
      ],
      returnTo: restore,
    });
  });
}
