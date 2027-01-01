import { engineeringGuide, guideSections } from "../core/engineering-guides.js";

const link = (kind, id, label) => `[[${kind}:${id}|${label}]]`;
const sectionFlow = (s) => [
  ...(s.input ? [`- **Input** · ${s.input}`] : []),
  ...(s.output ? [`- **Output** · ${s.output}`] : []),
];
const reference = (s) => `Campus register · \`${s.register}\` · \`${s.id}\``;
const groups = [
  ["role", "People and responsibilities"],
  ["machine", "Machinery"],
  ["equipment", "Supporting equipment"],
  ["record", "Records"],
];
function sectionLinks(objects, showDuties) {
  const rows = [];
  const linked = [];
  for (const [category, heading] of groups) {
    const members = objects.filter((o) => o.category === category);
    if (!members.length) continue;
    const name = (o) => link("object", o.id, o.title);
    if (category === "role" && showDuties) {
      rows.push(
        "",
        `## ${heading}`,
        ...members.map((o) => `- ${name(o)} × ${o.count} · ${o.duty}`),
      );
    } else linked.push(`- **${heading}** · ${members.map(name).join(" · ")}`);
  }
  if (showDuties && linked.length) rows.push("", "## In the same section");
  return [...rows, ...linked];
}

function routes(item) {
  return item.processes?.length
    ? [
        "",
        "## Processes on this floor",
        ...item.processes.map(
          (p) =>
            `- ${link("process", p.id, `${p.shortId || p.id} · ${p.title}`)} · ${p.fromCode} → ${p.toCode}`,
        ),
      ]
    : [];
}

export function floorArticle(item) {
  const lines = [
    `# ${item.code} · ${item.title}`,
    item.clusterSlug === "commons"
      ? item.setup
      : `${link("campus", item.clusterSlug, item.clusterTitle)} · ${link("building", item.clusterSlug + "--" + item.buildingCode, item.buildingCode + " " + item.buildingName)} · ${item.setup}`,
  ];
  for (const s of item.workflows ?? []) {
    lines.push(
      "",
      `## ${s.name}`,
      ...sectionFlow(s),
      ...sectionLinks(
        item.objects.filter((o) => o.sectionId === s.id),
        false,
      ),
      "",
      reference(s),
    );
  }
  if (!item.workflows?.length)
    lines.push(...(item.sections ?? []).map((s) => `- ${s}`));
  return [...lines, ...routes(item)].join("\n");
}

export function inventoryArticle(item) {
  const { object, workflow } = item;
  const guide = engineeringGuide(object);
  const lines = [`# ${object.title}`, object.detail];
  if (guide) {
    for (const [key, heading] of guideSections)
      lines.push("", `## ${heading}`, guide[key]);
  }
  lines.push("", `## ${object.section}`);
  if (workflow) lines.push(...sectionFlow(workflow));
  lines.push(
    `- **Register quantity** · ${object.count} (${object.basis})`,
    `- **Location** · ${item.floorCode ? link("floor", item.floorCode, `${item.floorCode} · ${item.floorTitle}`) : item.location}`,
  );
  if (workflow)
    lines.push(
      "",
      reference(workflow),
      "Quantities and duties describe the planned section. Actual staffing, equipment and placement require site evidence.",
    );
  lines.push(...sectionLinks(item.related ?? [], true), ...routes(item));
  if (item.academicLessons?.length)
    lines.push(
      "",
      "## Related lessons",
      ...item.academicLessons.map(
        ({ id, title, code }) =>
          `- ${link("lesson", id, code ? code + " · " + title : title)}`,
      ),
    );
  return lines.join("\n");
}
