// Compact Teaching (Curriculum → Lessons) and Processes (by flow
// type) branches for the Library sidebar tree. Zero duplicate rows.
import { el } from "./library-home.js";

const PROC_CODE = {
  material: "MAT",
  design: "DES",
  sample: "SMP",
  service: "SRV",
  utility: "UTL",
  effluent: "EFF",
  recycling: "REC",
  register: "REG",
};

export function buildTeachingTreeBranch({
  indexData,
  currentRoute,
  query,
  openDefault,
  makeTreeBranch,
  makeTreeLeaf,
  collapseOtherBranches,
}) {
  const modules = indexData.curriculum ?? [];
  const lessons = indexData.academy ?? [];
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  const teachBranch = makeTreeBranch({
    code: "TEACH",
    codeKind: "curriculum",
    label: "Teaching",
    countText: `${modules.length}M`,
    href: "/library/modules",
    open: openDefault,
    className: "t-group",
  });

  let anyShown = 0;
  for (const mod of modules) {
    const modCode = mod.code || `M${mod.id}`;
    const modLessons = (mod.lessonIds ?? [])
      .map((id) => lessonById.get(id))
      .filter(Boolean);
    const hitMod =
      !query ||
      `${modCode} ${mod.title} ${mod.roleTrack}`.toLowerCase().includes(query);
    const matchedLessons = query
      ? modLessons.filter((l) =>
          `${l.code ?? l.id} ${l.title} ${l.category}`
            .toLowerCase()
            .includes(query),
        )
      : modLessons;
    if (query && !hitMod && !matchedLessons.length) continue;
    anyShown++;
    const isModActive =
      (currentRoute?.type === "curriculum" && currentRoute.id === mod.id) ||
      modLessons.some(
        (l) => currentRoute?.type === "lesson" && currentRoute.id === l.id,
      );
    const mBranch = makeTreeBranch({
      code: modCode,
      codeKind: "curriculum",
      label: mod.title,
      href: `/library/curriculum/${encodeURIComponent(mod.id)}`,
      countText: `${modLessons.length}L`,
      open: Boolean(query || isModActive),
      active: currentRoute?.type === "curriculum" && currentRoute.id === mod.id,
      className: "t-mod",
      onToggle: (isOpen, wrap) => {
        if (!query && isOpen)
          collapseOtherBranches(wrap, teachBranch.kids, ":scope > .t-mod");
      },
    });
    if (!query && isModActive) mBranch.style.order = "-1";
    const chapterList = mod.submodules ?? [];
    if (chapterList.length) {
      const chapterGroup = makeTreeBranch({
        code: "CH",
        codeKind: "curriculum",
        label: "Source chapters",
        countText: String(chapterList.length),
        open: Boolean(query || isModActive),
        className: "t-chapters",
      });
      for (const chapter of chapterList) {
        const chapterHit =
          !query ||
          `${chapter.id} ${chapter.title} ${chapter.lessons ?? ""}`
            .toLowerCase()
            .includes(query);
        if (!chapterHit) continue;
        chapterGroup.kids.append(
          makeTreeLeaf({
            code: chapter.id,
            codeKind: "curriculum",
            label: chapter.title,
            href: `/library/curriculum/${encodeURIComponent(mod.id)}#chapter-${encodeURIComponent(chapter.id)}`,
            title: `${chapter.id} · ${chapter.title}`,
          }),
        );
      }
      if (chapterGroup.kids.children.length) mBranch.kids.append(chapterGroup);
    }
    const drawLessons = query && !hitMod ? matchedLessons : modLessons;
    for (const l of drawLessons) {
      const lActive =
        currentRoute?.type === "lesson" && currentRoute.id === l.id;
      const leaf = makeTreeLeaf({
        code: l.code ?? l.id,
        codeKind: "lesson",
        label: l.title,
        href: `/library/lesson/${encodeURIComponent(l.id)}`,
        active: lActive,
      });
      if (!query && lActive) leaf.style.order = "-1";
      mBranch.kids.append(leaf);
    }
    teachBranch.kids.append(mBranch);
  }
  if (!anyShown && query) {
    teachBranch.kids.append(
      el("p", "lib-muted lib-tree-empty", "No matching teaching items."),
    );
  }
  return teachBranch;
}

export function buildProcessTreeBranch({
  indexData,
  currentRoute,
  query,
  openDefault,
  makeTreeBranch,
  makeTreeLeaf,
  collapseOtherBranches,
}) {
  const processes = indexData.processes ?? [];
  const filtered = query
    ? processes.filter((p) =>
        `${p.shortId ?? p.id} ${p.id} ${p.title} ${p.type} ${p.fromCode} ${p.toCode} ${p.campusCode ?? ""}`
          .toLowerCase()
          .includes(query),
      )
    : processes;
  if (!processes.length) return null;
  const byType = new Map();
  for (const p of filtered) {
    const key = p.type || "material";
    if (!byType.has(key)) byType.set(key, []);
    byType.get(key).push(p);
  }
  const procBranch = makeTreeBranch({
    code: "PROC",
    codeKind: "process",
    label: "Process flows",
    href: "/library/processes",
    countText: String(filtered.length),
    open: openDefault,
    className: "t-group",
  });
  if (!filtered.length) {
    procBranch.kids.append(
      el("p", "lib-muted lib-tree-empty", "No matching processes."),
    );
    return procBranch;
  }
  for (const [typeKey, list] of [...byType.entries()].sort()) {
    const hasActive =
      currentRoute?.type === "process" &&
      list.some((p) => p.id === currentRoute.id);
    const tBranch = makeTreeBranch({
      code: PROC_CODE[typeKey] ?? typeKey.slice(0, 3).toUpperCase(),
      codeKind: "process",
      label: `${typeKey[0].toUpperCase()}${typeKey.slice(1)}`,
      countText: String(list.length),
      open: Boolean(query || hasActive),
      className: "t-proc-type",
      onToggle: (isOpen, wrap) => {
        if (!query && isOpen)
          collapseOtherBranches(wrap, procBranch.kids, ":scope > .t-proc-type");
      },
    });
    if (!query && hasActive) tBranch.style.order = "-1";
    const titleCounts = new Map();
    for (const p of list) {
      const key = String(p.title || "")
        .trim()
        .toLowerCase();
      titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
    }
    const cap = query ? list.length : 80;
    for (const p of list.slice(0, cap)) {
      const isActive =
        currentRoute?.type === "process" && currentRoute.id === p.id;
      const repeats =
        (titleCounts.get(
          String(p.title || "")
            .trim()
            .toLowerCase(),
        ) || 0) > 1;
      const from = p.fromCode ?? p.from;
      const to = p.toCode ?? p.to;
      const label =
        repeats && from && to ? `${from} to ${to} · ${p.title}` : p.title;
      const leaf = makeTreeLeaf({
        code: p.shortId ?? p.id,
        codeKind: "process",
        label,
        href: `/library/process/${encodeURIComponent(p.id)}`,
        title: `${p.shortId ?? p.id} · ${p.title} (${from} → ${to})`,
        active: isActive,
      });
      if (!query && isActive) leaf.style.order = "-1";
      tBranch.kids.append(leaf);
    }
    if (list.length > cap) {
      tBranch.kids.append(
        makeTreeLeaf({
          code: "ALL",
          codeKind: "muted",
          label: `+${list.length - cap} more in Process tree`,
          href: "/library/processes",
        }),
      );
    }
    procBranch.kids.append(tBranch);
  }
  return procBranch;
}
