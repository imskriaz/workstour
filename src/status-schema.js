const isText = (value) => typeof value === "string";
const optionalText = (value) => value == null || isText(value);
const textList = (value) => Array.isArray(value) && value.every(isText);
const isCard = (card) =>
  card && isText(card.id) && isText(card.title) && isText(card.status);
const isReview = (review) =>
  review !== null &&
  (review.reference === undefined ||
    (review.reference != null &&
      [
        review.reference.name,
        review.reference.scope,
        review.reference.url,
      ].every((v) => isText(v) && v.trim()) &&
      /^https:\/\/[^/\s]+\//.test(review.reference.url))) &&
  [review.software, review.comparison, review.evidence].every(
    (field) => isText(field) && field.trim().length > 0,
  ) &&
  /^docs\/evidence\/(?:[\w-]+\/)*[\w-]+\.md#[\w-]+$/.test(review.evidence);
const isInventoryGroup = (value) =>
  value &&
  isText(value.id) &&
  isText(value.title) &&
  ["machine", "equipment", "role", "record"].includes(value.category) &&
  isText(value.section) &&
  Number.isSafeInteger(value.count) &&
  value.count > 0 &&
  isText(value.basis) &&
  isText(value.detail) &&
  (value.review === undefined || isReview(value.review)) &&
  (value.acceptance === undefined ||
    (value.review &&
      value.basis === "measured" &&
      value.review.reference &&
      isText(value.acceptance?.finding) &&
      value.acceptance.finding.trim().length > 0 &&
      isText(value.acceptance.source) &&
      /^docs\/evidence\/real-world\/campus-[a-z0-9-]+-route\.md#L\d+$/.test(
        value.acceptance.source,
      )));
const isInventoryFloor = (value) =>
  value &&
  isText(value.id) &&
  isText(value.code) &&
  isText(value.title) &&
  isText(value.building) &&
  isText(value.setup) &&
  isText(value.routeTask) &&
  Array.isArray(value.objects) &&
  value.objects.every(isInventoryGroup);
const isInventoryCampus = (value) =>
  value &&
  isText(value.id) &&
  isText(value.slug) &&
  isText(value.code) &&
  isText(value.title) &&
  Number.isSafeInteger(value.buildings) &&
  value.buildings >= 0 &&
  Array.isArray(value.floors) &&
  value.floors.every(isInventoryFloor);

export function isSnapshot(value) {
  return (
    value &&
    ["current", "incomplete"].includes(value.sourceState) &&
    isText(value.generatedAt) &&
    Number.isFinite(Date.parse(value.generatedAt)) &&
    optionalText(value.latestSourceAt) &&
    optionalText(value.revision) &&
    ["current", "archived", "milestones", "planTasks"].every(
      (key) =>
        Number.isSafeInteger(value.summary?.[key]) && value.summary[key] >= 0,
    ) &&
    Array.isArray(value.tasks) &&
    value.tasks.every(
      (task) =>
        isCard(task) &&
        (isText(task.label) || Number.isInteger(task.request)) &&
        optionalText(task.milestoneId) &&
        optionalText(task.milestone) &&
        optionalText(task.statusText) &&
        optionalText(task.date),
    ) &&
    Array.isArray(value.milestones) &&
    value.milestones.every(
      (milestone) =>
        isCard(milestone) &&
        optionalText(milestone.description) &&
        optionalText(milestone.gate) &&
        (milestone.tasks == null ||
          (Array.isArray(milestone.tasks) &&
            milestone.tasks.every(
              (task) => isCard(task) && optionalText(task.description),
            ))),
    ) &&
    Array.isArray(value.planOutline) &&
    value.planOutline.every(
      (section) =>
        section &&
        isText(section.title) &&
        (section.entries == null || textList(section.entries)),
    ) &&
    Array.isArray(value.checks) &&
    value.checks.every(
      (check) =>
        check &&
        isText(check.check) &&
        isText(check.result) &&
        optionalText(check.report) &&
        optionalText(check.date),
    ) &&
    Array.isArray(value.testCatalog) &&
    value.testCatalog.every(
      (check) =>
        check &&
        isText(check.name) &&
        isText(check.command) &&
        isText(check.covers),
    ) &&
    (value.handover?.queue == null || textList(value.handover.queue)) &&
    optionalText(value.inventoryRevision) &&
    value.inventory &&
    Array.isArray(value.inventory.commons) &&
    value.inventory.commons.every(
      (entry) =>
        entry &&
        ["commons", "grounds"].includes(entry.id) &&
        ((entry.id === "commons" && entry.title === "Commons") ||
          (entry.id === "grounds" &&
            entry.title === "Grounds and surroundings")) &&
        Array.isArray(entry.objects) &&
        entry.objects.every(isInventoryGroup),
    ) &&
    Array.isArray(value.inventory.campuses) &&
    value.inventory.campuses.every(isInventoryCampus)
  );
}
