const escapeRe = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matchChecks(checks, { codes = [], exact = [], limit = 20 }) {
  if (!checks?.length) return [];
  const codeRes = codes
    .filter((c) => c && c.length >= 2)
    .map((c) => new RegExp(`\\b${escapeRe(c)}\\b`, "i"));
  const needles = exact
    .filter((s) => s && s.length >= 4)
    .map((s) => s.toLowerCase());
  const out = [];
  for (const c of checks) {
    const hay = `${c.check ?? ""} ${c.result ?? ""} ${c.report ?? ""}`;
    const hit =
      (!codeRes.length && !needles.length) ||
      codeRes.some((re) => re.test(hay)) ||
      needles.some((n) => hay.toLowerCase().includes(n));
    if (!hit) continue;
    out.push({
      kind: "check",
      author: c.report || "Project log",
      title: c.check,
      body: c.result,
      date: c.date || "",
      status: "recorded",
      diff: null,
      note: "",
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function changelogsFor(lib, type, meta, posts) {
  const entries = posts.map((p) => ({
    id: p.id,
    kind: p.kind,
    author: p.author,
    title: p.title || "",
    body: p.body,
    date: p.at,
    status: p.status,
    diff: p.proposedChanges ?? null,
    note: p.moderatorNote || "",
    mediaData: p.mediaData || null,
    mediaCaption: p.mediaCaption || "",
  }));
  if (type === "object" && meta.object) {
    const obj = meta.object;
    if (obj.acceptance)
      entries.push({
        kind: "accepted",
        author: "Registry",
        title: "Acceptance passed",
        body:
          typeof obj.acceptance === "string"
            ? obj.acceptance
            : obj.acceptance.note || obj.acceptance.result || "Accepted.",
        date: obj.acceptance.date || "",
        status: "approved",
        diff: null,
        note: "",
      });
    if (obj.review?.software)
      entries.push({
        kind: "software",
        author: "Registry",
        title:
          obj.review.state === "reset"
            ? "Review reset"
            : obj.review.level === "reference"
              ? "Reference check"
              : "Software check",
        body: obj.review.software,
        date: obj.review.date || "",
        status:
          obj.review.state === "reset" || obj.review.level === "reference"
            ? "recorded"
            : "verified",
        diff: null,
        note: "",
      });
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: "Registered entry",
        body: `${obj.title} (${obj.category}) · ${obj.count} (${obj.basis}) · ${obj.section}`,
        date: "",
        status: "active",
        diff: null,
        note: meta.location || "",
      },
      ...matchChecks(lib.checks, {
        codes: [obj.objectCode, meta.floorCode].filter(Boolean),
        exact: [obj.id],
        limit: 15,
      }),
    );
  } else if (type === "lesson") {
    entries.push({
      kind: "registered",
      author: "Library",
      title: meta.title,
      body: meta.category,
      date: "",
      status: "active",
      diff: null,
      note: meta.references.length + " sources",
    });
  } else if (type === "curriculum") {
    entries.push({
      kind: "registered",
      author: "Library",
      title: `${meta.code} ${meta.title}`,
      body: `${meta.roleTrack} · ${meta.chapterCount} source chapters · ${meta.lessonIds?.length ?? 0} lessons`,
      date: "",
      status: "active",
      diff: null,
      note: `${meta.formulaIds?.length ?? 0} formulas`,
    });
  } else if (type === "formula") {
    entries.push({
      kind: "registered",
      author: "Library",
      title: `${meta.code} ${meta.name}`,
      body: `${meta.expression} (${meta.units})`,
      date: "",
      status: "active",
      diff: null,
      note: meta.example || "",
    });
  } else if (type === "process") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.id} ${meta.title}`,
        body: meta.description,
        date: "",
        status: "active",
        diff: null,
        note: meta.type,
      },
      ...matchChecks(lib.checks, {
        codes: [meta.fromFloor?.code, meta.toFloor?.code].filter(Boolean),
        exact: [meta.title],
        limit: 15,
      }),
    );
  } else if (type === "floor") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} floor register`,
        body: `${meta.stats.total} object groups · ${meta.stats.software} software checked · ${meta.stats.accepted} accepted`,
        date: "",
        status: "active",
        diff: null,
        note: meta.setup || "",
      },
      ...matchChecks(lib.checks, { codes: [meta.code], limit: 20 }),
    );
  } else if (type === "building") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} ${meta.name}`,
        body: `${meta.floors.length} floors · ${meta.stats.total} object groups`,
        date: "",
        status: "active",
        diff: null,
        note: "",
      },
      ...matchChecks(lib.checks, {
        codes: meta.floors.map((f) => f.code),
        exact: [meta.name],
        limit: 20,
      }),
    );
  } else if (type === "campus") {
    entries.push(
      {
        kind: "registered",
        author: "Registry",
        title: `${meta.code} ${meta.title}`,
        body: `${meta.buildingCount} buildings · ${meta.floorCount} floors · ${meta.stats.total} object groups`,
        date: "",
        status: "active",
        diff: null,
        note: "",
      },
      ...matchChecks(lib.checks, {
        codes: [meta.code],
        exact: [meta.title],
        limit: 25,
      }),
    );
  } else {
    entries.push(...matchChecks(lib.checks, { limit: 25 }));
  }
  return entries;
}
