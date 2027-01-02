import assert from "node:assert/strict";
import { objectKinds } from "../core/object-kinds.js";
import { audit, origin } from "./kit.mjs";

// The isolated model audit proves every registered mesh can be drawn. This
// audit follows every registered kind through the visitor-facing Object
// Library page as well, so the inventory match, viewer mount, and final canvas
// are checked together.
const inventoryRows = (snapshot) => [
  ...(snapshot.inventory?.campuses ?? []).flatMap((campus) =>
    (campus.floors ?? []).flatMap((floor) =>
      (floor.objects ?? []).map((object) => ({ ...object, floor: floor.code })),
    ),
  ),
  ...(snapshot.inventory?.commons ?? []).flatMap(
    (common) => common.objects ?? [],
  ),
];

const touch = process.argv.includes("--finger");
const landscape = process.argv.includes("--landscape");
const auditName = landscape
  ? "object-pages-landscape"
  : touch
    ? "object-pages-touch"
    : "object-pages";

await audit(
  auditName,
  async ({ page, mark, report }) => {
    if (touch)
      await page.setViewportSize(
        landscape ? { width: 844, height: 390 } : { width: 390, height: 844 },
      );
    const snapshot = await (await fetch(origin + "/api/status")).json();
    const rows = inventoryRows(snapshot);
    const selected = objectKinds.all().map((kind) => {
      const row = rows.find(
        (entry) =>
          entry.category === kind.category &&
          kind.registeredAs.includes(entry.title),
      );
      assert.ok(row, `No inventory page for ${kind.id}`);
      return { kind, row };
    });
    report.kinds = selected.map(({ kind, row }) => ({
      id: kind.id,
      objectId: row.id,
      title: row.title,
      floor: row.floor ?? "commons",
    }));

    for (const [{ kind, row }, index] of selected.map((entry, index) => [
      entry,
      index,
    ])) {
      const url = origin + "/library/object/" + encodeURIComponent(row.id);
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForFunction(
        () =>
          Boolean(document.querySelector(".lib-viewer-box canvas")) ||
          // "Loading" wears the same box, with a spinner in it.
          Boolean(
            document.querySelector(".viewer-empty:not(:has(.viewer-spinner))"),
          ),
        null,
        { timeout: 15000 },
      );
      assert.equal(
        await page.locator(".lib-hero h1").innerText(),
        row.title,
        `${kind.id} title`,
      );
      const viewer = page.locator(".lib-viewer-box");
      assert.equal(await viewer.count(), 1, `${kind.id} viewer shell`);
      assert.equal(
        await viewer.locator(".viewer-empty").count(),
        0,
        `${kind.id} viewer error`,
      );
      const canvas = viewer.locator("canvas");
      assert.equal(await canvas.count(), 1, `${kind.id} viewer canvas`);
      const box = await canvas.boundingBox();
      assert.ok(
        box && box.width >= 180 && box.height >= 120,
        `${kind.id} canvas layout`,
      );
      const imageSize = await canvas.evaluate((element) => {
        const data = element.toDataURL("image/png");
        return {
          dataLength: data.length,
          width: element.width,
          height: element.height,
        };
      });
      assert.ok(
        imageSize.width > 0 && imageSize.height > 0,
        `${kind.id} canvas size`,
      );
      assert.ok(imageSize.dataLength > 1500, `${kind.id} rendered pixels`);
      if (
        index === 0 ||
        (index + 1) % 24 === 0 ||
        index + 1 === selected.length
      )
        mark(
          `${index + 1}/${selected.length} object pages rendered (${kind.id})`,
        );
    }
  },
  { touch },
);
