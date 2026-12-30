// Compact Teaching (Curriculum → Lessons → Formulas) and Processes (by flow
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
  const formulas =
    indexData.formulas ?? indexData.curriculumMeta?.formulas ?? [];
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const formulaById = new Map(formulas.map((f) => [f.id, f]));

  const teachBranch = makeTreeBranch({
    code: "TEACH",
    codeKind: "curriculum",
    label: "Teaching",
    countText: `${modules.length}M`,
    href: "/library#curriculum",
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
    const modFormulas = (mod.formulaIds ?? [])
      .map((id) => formulaById.get(id))
      .filter(Boolean);
    const matchedFormulas = query
      ? modFormulas.filter((f) =>
          `${f.code ?? f.id} ${f.name} ${f.expression}`
            .toLowerCase()
            .includes(query),
        )
      : modFormulas;
    if (query && !hitMod && !matchedLessons.length && !matchedFormulas.length)
      continue;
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
      const lFormulas = (l.formulaIds ?? [])
        .map((fid) => formulaById.get(fid))
        .filter(Boolean);
      const lActive =
        currentRoute?.type === "lesson" && currentRoute.id === l.id;
      if (lFormulas.length) {
        const lBranch = makeTreeBranch({
          code: l.code ?? l.id,
          codeKind: "lesson",
          label: l.title,
          href: `/library/lesson/${encodeURIComponent(l.id)}`,
          countText: `${lFormulas.length}F`,
          open: Boolean(
            query ||
              lActive ||
              lFormulas.some(
                (f) =>
                  currentRoute?.type === "formula" && currentRoute.id === f.id,
              ),
          ),
          active: lActive,
          className: "t-lesson",
        });
        if (!query && lActive) lBranch.style.order = "-1";
        for (const f of lFormulas)
          lBranch.kids.append(
            makeTreeLeaf({
              code: f.code ?? f.id,
              codeKind: "formula",
              label: f.name,
              href: `/library/formula/${encodeURIComponent(f.id)}`,
              title: `${f.code} · ${f.name} = ${f.expression}`,
              active:
                currentRoute?.type === "formula" && currentRoute.id === f.id,
            }),
          );
        mBranch.kids.append(lBranch);
      } else {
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
    }
    teachBranch.kids.append(mBranch);
  }

  const matchedAllFormulas = query
    ? formulas.filter((f) =>
        `${f.code ?? f.id} ${f.name} ${f.expression} ${f.units}`
          .toLowerCase()
          .includes(query),
      )
    : formulas;
  if (matchedAllFormulas.length) {
    const fActive = currentRoute?.type === "formula";
    const fGroup = makeTreeBranch({
      code: "FORM",
      codeKind: "formula",
      label: "Formulas",
      href: "/library#formulas",
      countText: String(matchedAllFormulas.length),
      open: Boolean(query || fActive),
      className: "t-mod",
      onToggle: (isOpen, wrap) => {
        if (!query && isOpen)
          collapseOtherBranches(wrap, teachBranch.kids, ":scope > .t-mod");
      },
    });
    if (!query && fActive) fGroup.style.order = "-1";
    for (const f of matchedAllFormulas) {
      const leaf = makeTreeLeaf({
        code: f.code ?? f.id,
        codeKind: "formula",
        label: f.name,
        href: `/library/formula/${encodeURIComponent(f.id)}`,
        title: `${f.code} · ${f.name}: ${f.expression} (${f.units})`,
        active: currentRoute?.type === "formula" && currentRoute.id === f.id,
      });
      if (
        !query &&
        currentRoute?.type === "formula" &&
        currentRoute.id === f.id
      )
        leaf.style.order = "-1";
      fGroup.kids.append(leaf);
    }
    teachBranch.kids.append(fGroup);
    anyShown++;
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
    href: "/library#processes",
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
    const cap = query ? list.length : 80;
    for (const p of list.slice(0, cap)) {
      const isActive =
        currentRoute?.type === "process" && currentRoute.id === p.id;
      const leaf = makeTreeLeaf({
        code: p.shortId ?? p.id,
        codeKind: "process",
        label: p.title,
        href: `/library/process/${encodeURIComponent(p.id)}`,
        title: `${p.shortId ?? p.id} · ${p.title} (${p.fromCode} → ${p.toCode})`,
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
          href: "/library#processes",
        }),
      );
    }
    procBranch.kids.append(tBranch);
  }
  return procBranch;
}
