import { el } from "./library-home.js";

export function curriculumTree({ indexData, currentRoute, query, category }) {
  const lessons = (indexData.academy ?? []).filter(
    (lesson) =>
      (category === "all" || category === "lesson") &&
      (!query ||
        `${lesson.id} ${lesson.title} ${lesson.category}`
          .toLowerCase()
          .includes(query)),
  );
  const processes = indexData.processes ?? [];
  const activeProcessLesson = (lesson) =>
    currentRoute?.type === "process" &&
    processes.some(
      (process) =>
        process.id === currentRoute.id &&
        process.academicIds?.includes(lesson.id),
    );
  const curriculum = el("details", "t-node t-records");
  curriculum.open = Boolean(
    query ||
      currentRoute?.type === "lesson" ||
      currentRoute?.type === "process" ||
      category === "lesson",
  );
  const curriculumSummary = el("summary");
  curriculumSummary.title = "Curriculum and lesson hierarchy";
  curriculumSummary.append(
    el("span", "t-code", "CUR"),
    el(
      "span",
      "t-label",
      `Curriculum (${indexData.curriculum?.length ?? 0} modules)`,
    ),
  );
  const curriculumKids = el("div", "t-kids");
  const curriculumOverview = el("a", "t-leaf t-process-link t-overview-link");
  curriculumOverview.href = "/library#curriculum";
  curriculumOverview.title = "Open the curriculum directory";
  curriculumOverview.append(
    el("span", "t-code", "CUR"),
    el("span", "t-label", "Overview"),
  );
  curriculumKids.append(curriculumOverview);

  const lessonGroup = el("details", "t-node t-records");
  lessonGroup.open = Boolean(
    query ||
      currentRoute?.type === "lesson" ||
      currentRoute?.type === "process",
  );
  const lessonSummary = el("summary");
  lessonSummary.title = `${lessons.length} lessons`;
  lessonSummary.append(
    el("span", "t-code", "L"),
    el("span", "t-label", `Lessons (${lessons.length})`),
  );
  const lessonKids = el("div", "t-kids");
  const lessonOverview = el("a", "t-leaf t-process-link t-overview-link");
  lessonOverview.href = "/library#academy";
  lessonOverview.title = "Open the lesson catalogue";
  lessonOverview.append(
    el("span", "t-code", "L"),
    el("span", "t-label", "Overview"),
  );
  lessonKids.append(lessonOverview);

  for (const lesson of lessons) {
    const linkedProcesses = processes.filter((process) =>
      process.academicIds?.includes(lesson.id),
    );
    const lessonDet = el("details", "t-node t-records");
    const lessonActive =
      currentRoute?.type === "lesson" && currentRoute.id === lesson.id;
    const processActive = activeProcessLesson(lesson);
    lessonDet.open = Boolean(query || lessonActive || processActive);
    const lessonSum = el("summary");
    lessonSum.title = `${lesson.code ?? lesson.id} · ${lesson.title}`;
    lessonSum.append(
      el("span", "t-code", lesson.code ?? lesson.id),
      el("span", "t-label", lesson.title),
    );
    const lessonNodeKids = el("div", "t-kids");
    const lessonLink = el("a", "t-leaf t-process-link");
    lessonLink.href = `/library/lesson/${encodeURIComponent(lesson.id)}`;
    lessonLink.title = `${lesson.id} · ${lesson.title}`;
    lessonLink.append(
      el("span", "t-code", lesson.code ?? lesson.id),
      el("span", "t-label", "Lesson overview"),
    );
    if (lessonActive) lessonLink.setAttribute("aria-current", "page");
    lessonNodeKids.append(lessonLink);
    const formulaLink = el("a", "t-leaf t-process-link");
    formulaLink.href = `/library/lesson/${encodeURIComponent(lesson.id)}#content`;
    formulaLink.title = `${lesson.id} · Steps, formulas and sources`;
    formulaLink.append(
      el("span", "t-code", "F"),
      el("span", "t-label", "Content · formula"),
    );
    lessonNodeKids.append(formulaLink);
    if (linkedProcesses.length) {
      const processGroup = el("details", "t-node t-records");
      processGroup.open = Boolean(query || processActive);
      const processSummary = el("summary");
      processSummary.title = `${linkedProcesses.length} linked processes`;
      processSummary.append(
        el("span", "t-code", "P"),
        el("span", "t-label", `Processes (${linkedProcesses.length})`),
      );
      const processKids = el("div", "t-kids");
      for (const process of linkedProcesses) {
        const processLink = el("a", "t-leaf t-process-link");
        processLink.href = `/library/process/${encodeURIComponent(process.id)}`;
        processLink.title = `${process.shortId ?? process.id} · ${process.title}`;
        processLink.append(
          el("span", "t-code", process.shortId ?? process.id),
          el("span", "t-label", process.title),
        );
        if (currentRoute?.type === "process" && currentRoute.id === process.id)
          processLink.setAttribute("aria-current", "page");
        processKids.append(processLink);
      }
      processGroup.append(processSummary, processKids);
      lessonNodeKids.append(processGroup);
    }
    lessonDet.append(lessonSum, lessonNodeKids);
    lessonKids.append(lessonDet);
  }
  lessonGroup.append(lessonSummary, lessonKids);
  curriculumKids.append(lessonGroup);
  curriculum.append(curriculumSummary, curriculumKids);
  return curriculum;
}
