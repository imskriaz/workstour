import { engineeringGuide, guideSections } from "./teaching-text.js";

const receiptStudy = [
  "",
  "## What the receipt establishes",
  "A goods receipt note records what arrived at the store and who counted it. The purchase order describes what the buyer requested. The supplier’s delivery note describes what the supplier dispatched. Keeping these three quantities separate makes a shortage visible even when the invoice agrees with the order.",
  "",
  "## Receiving and inspection",
  "1. Identify the supplier, order line, delivery document, date and lot. Use the same unit as the order or document the conversion. A package count alone cannot establish net mass.",
  "2. Count each lot separately and record any damage or shortage on the delivery document. Keep disputed material identifiable while the receiving team resolves the discrepancy.",
  "3. Give the receipt a unique number. Record who checked it and link any inspection result to the same lot. Post only the released balance as stock available for issue.",
  "",
  "## Worked example",
  "A delivery note lists 50 bags of yarn. The store counts 49 bags, two of which have wet packaging. The receipt shows 49 received, one short and two held for inspection. If the remaining bags pass the checks, 47 are available for issue. Counting the held bags as missing would overstate the supplier shortage.",
  "",
  "## Reconciliation",
  "The received quantity must equal the sum of the quantities released, still held and rejected at inspection. Purchasing follows up the shortage. Stores records the inspection decision against the original receipt so a later release cannot be counted as a second delivery.",
  "",
  "## Sources",
  "- [Logistics Cluster · Goods flow management](https://log.logcluster.org/en/goods-flow-management) covers counting against the waybill, inspection, discrepancies and recording stock.",
  "- [SMEDA Pakistan · Purchases and payables](https://smeda.org/index.php?Itemid=308&download=594%3Achapter-5-purchases-and-payables-improve-your-margins&id=76%3Aaccounting-handbook&option=com_phocadownload&view=category#page=6) illustrates receipt fields with a yarn purchase. The shortage and inspection figures above are a teaching example.",
];

const sectionFlow = (s) => [
  ...(s.input ? [`- **Input** · ${s.input}`] : []),
  ...(s.output ? [`- **Output** · ${s.output}`] : []),
];
const reference = (s) => `Campus register · \`${s.register}\` · \`${s.id}\``;
const groups = [
  ["role", "People"],
  ["machine", "Machinery"],
  ["equipment", "Equipment"],
  ["record", "Records"],
];
export function inventoryLinks(item) {
  const rows = groups.map(([category, heading]) => ({
    heading,
    kind: "object",
    entries: (item.related ?? [])
      .filter((o) => o.category === category)
      .map((o) => ({
        id: o.id,
        label: o.title,
        note: o.duty ? "× " + o.count + " · " + o.duty : "",
      })),
  }));
  rows.push(
    {
      heading: "Processes",
      kind: "process",
      entries: (item.processes ?? []).map((p) => ({
        id: p.id,
        label: (p.shortId || p.id) + " · " + p.title,
        note: p.fromCode + " → " + p.toCode,
      })),
    },
    {
      heading: "Lessons",
      kind: "lesson",
      entries: (item.academicLessons ?? []).map((l) => ({
        id: l.id,
        label: l.code ? l.code + " · " + l.title : l.title,
      })),
    },
  );
  return rows.filter((row) => row.entries.length);
}

export function floorArticle(item) {
  const lines = [`# ${item.code} · ${item.title}`, item.setup];
  for (const s of item.workflows ?? []) {
    lines.push("", `## ${s.name}`, ...sectionFlow(s), "", reference(s));
  }
  if (!item.workflows?.length)
    lines.push(...(item.sections ?? []).map((s) => `- ${s}`));
  return lines.join("\n");
}

export function inventoryArticle(item) {
  const { object, workflow } = item;
  const guide = engineeringGuide(object);
  const lines = [`# ${object.title}`, object.detail];
  if (object.category === "record" && object.title === "Goods receipt note")
    lines.push(...receiptStudy);
  if (guide) {
    for (const [key, heading] of guideSections())
      lines.push("", `## ${heading}`, guide[key]);
  }
  lines.push("", `## ${object.section}`);
  if (workflow) lines.push(...sectionFlow(workflow));
  lines.push(`- **Register quantity** · ${object.count} (${object.basis})`);
  if (workflow) lines.push("", reference(workflow));
  lines.push(
    "",
    "## Verification scope",
    object.acceptance
      ? "A factory acceptance record is attached to this entry. Check its named source and scope before treating any installed claim as transferable."
      : "Unverified. The register describes the planned section. Confirm the equipment, count, layout, clearances and staffing on site.",
  );
  return lines.join("\n");
}
