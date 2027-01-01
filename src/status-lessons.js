const root = () => document.getElementById("lesson-board-root");
const byId = (id) => document.getElementById(id);
let index;
let loading;

const node = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

function column(key, label, entries, type, empty, doneCount = 0) {
  const section = node("section", "kanban-column lesson-column");
  section.dataset.lessonColumn = key;
  const header = node("div", "column-heading");
  const title = node("h3", "", label);
  title.id = `lesson-column-${key}`;
  const badge = node("span", "column-count", `${doneCount}/${entries.length}`);
  badge.title = `${doneCount} linked of ${entries.length}`;
  header.append(title, badge);
  section.setAttribute("aria-labelledby", title.id);
  const stack = node("div", "task-stack");
  if (entries.length) {
    entries.forEach((item) => {
      const a = node("a", "task-card lesson-row");
      a.href = `/library/${type}/${encodeURIComponent(item.id)}`;
      a.title = `Open ${type} ${item.id} · ${item.title}`;
      const meta =
        type === "lesson"
          ? `${item.category} · ${item.stepCount ?? 0} steps · ${item.floorCount ?? 0} floors`
          : `${item.type} · ${item.fromCode} → ${item.toCode}`;
      a.append(
        node("span", "lesson-link-mark", "↗"),
        node("span", "card-id", item.code ?? item.shortId ?? item.id),
        node("span", "lesson-card-title", item.title),
        node("small", "lesson-card-meta", meta),
      );
      stack.append(a);
    });
  } else stack.append(node("p", "column-empty", empty));
  section.append(header, stack);
  return section;
}

function draw(query = "") {
  const host = root();
  if (!host || !index) return;
  const q = query.trim().toLowerCase();
  const matches = (item) =>
    !q ||
    `${item.id} ${item.title} ${item.category ?? ""} ${item.type ?? ""} ${item.fromCode ?? ""} ${item.toCode ?? ""}`
      .toLowerCase()
      .includes(q);
  const lessons = index.academy.filter(matches);
  const processes = index.processes.filter(matches);
  const unlinked = processes.filter((process) => !process.academicIds?.length);
  const board = node("div", "kanban lesson-board");
  board.append(
    column(
      "lessons",
      "Lessons",
      lessons,
      "lesson",
      "No lessons match.",
      lessons.filter((l) => (l.floorCount ?? 0) > 0).length,
    ),
    column(
      "processes",
      "Processes",
      processes,
      "process",
      "No processes match.",
      processes.filter((p) => p.academicIds?.length).length,
    ),
    column(
      "unlinked",
      "Processes · no lesson",
      unlinked,
      "process",
      "Every matching process has a lesson.",
      0,
    ),
  );
  const result = byId("lesson-filter-result");
  if (result)
    result.textContent = `${lessons.length} lessons · ${processes.length} processes · ${unlinked.length} without a linked lesson`;
  host.replaceChildren(board);
  host.dataset.lessonRevision = index.revision ?? "";
}

export async function loadLessonBoard(query = "") {
  const host = root();
  if (!host) return;
  if (!index) {
    if (!loading) {
      loading = fetch("/api/library/index", { cache: "no-cache" })
        .then((response) => {
          if (!response.ok) throw Error("Library index unavailable.");
          return response.json();
        })
        .then((data) => {
          if (!Array.isArray(data.academy) || !Array.isArray(data.processes))
            throw Error("Invalid Library index.");
          index = data;
        })
        .finally(() => {
          loading = undefined;
        });
    }
    try {
      await loading;
    } catch (error) {
      host.replaceChildren(node("p", "empty-state", error.message));
      return;
    }
  }
  draw(query);
}
